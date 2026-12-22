import { Injectable } from "@nestjs/common";
import { OrderStatus, Prisma, SeatStatus } from "@prisma/client";
import { EventCancelled, EventNotFound, OrderNotFound, OrderStateConflict, SeatsUnavailable } from "../common/problem/domain-errors";
import { availableSeatWhere } from "../common/seats/seat-availability";
import { PrismaService } from "../prisma/prisma.service";

export const ORDER_INCLUDE = {
  event: { select: { title: true } },
  items: {
    include: { seat: { select: { rowLabel: true, number: true } } },
    orderBy: { seat: { number: "asc" } },
  },
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

export interface CreateOrderInput {
  userId: string;
  eventId: string;
  seatIds: string[];
  holdMinutes: number;
  idempotencyKey: string | null;
}

type Tx = Prisma.TransactionClient;

@Injectable()
export class OrdersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createWithHold(input: CreateOrderInput): Promise<OrderRow> {
    // однаковий порядок блокувань у всіх запитів не дає взаємного очікування
    const seatIds = [...input.seatIds].sort();
    return this.prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { id: true, cancelledAt: true },
        });
        if (!event) throw new EventNotFound(input.eventId);
        if (event.cancelledAt) throw new EventCancelled(input.eventId);

        await this.releaseExpired(tx, now, { eventId: input.eventId });

        const holdExpiresAt = new Date(now.getTime() + input.holdMinutes * 60_000);
        // перевірка й дія — одним UPDATE
        const held = await tx.seat.updateMany({
          where: { id: { in: seatIds }, eventId: input.eventId, status: SeatStatus.FREE },
          data: { status: SeatStatus.HELD, holdExpiresAt },
        });
        if (held.count !== seatIds.length) {
          throw new SeatsUnavailable(await this.whichAreTaken(tx, seatIds, input.eventId, holdExpiresAt, now));
        }

        // позиції скасованих замовлень не повинні блокувати повторний продаж (seatId унікальний)
        await tx.orderItem.deleteMany({
          where: { seatId: { in: seatIds }, order: { status: { in: [OrderStatus.CANCELLED, OrderStatus.EXPIRED] } } },
        });

        const seats = await tx.seat.findMany({
          where: { id: { in: seatIds } },
          select: { id: true, priceCents: true },
        });

        await tx.event.update({
          where: { id: input.eventId },
          data: { availableSeats: { decrement: seatIds.length } },
        });

        return tx.order.create({
          data: {
            userId: input.userId,
            eventId: input.eventId,
            totalCents: seats.reduce((sum, s) => sum + s.priceCents, 0),
            holdExpiresAt,
            idempotencyKey: input.idempotencyKey,
            items: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
          },
          include: ORDER_INCLUDE,
        });
      },
      { timeout: 10_000, maxWait: 5_000 },
    );
  }

  /** Лише для тіла помилки: щойно утримані цією транзакцією місця не вважаються зайнятими. */
  private async whichAreTaken(tx: Tx, seatIds: string[], eventId: string, mine: Date, now: Date): Promise<string[]> {
    const free = await tx.seat.findMany({
      where: {
        id: { in: seatIds },
        eventId,
        OR: [availableSeatWhere(now), { status: SeatStatus.HELD, holdExpiresAt: mine }],
      },
      select: { id: true },
    });
    const ok = new Set(free.map((s) => s.id));
    return seatIds.filter((id) => !ok.has(id));
  }

  findByIdempotencyKey(idempotencyKey: string): Promise<OrderRow | null> {
    return this.prisma.order.findUnique({ where: { idempotencyKey }, include: ORDER_INCLUDE });
  }

  findOwn(orderId: string, userId: string): Promise<OrderRow | null> {
    return this.prisma.order.findFirst({ where: { id: orderId, userId }, include: ORDER_INCLUDE });
  }

  listOwn(userId: string): Promise<OrderRow[]> {
    return this.prisma.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: ORDER_INCLUDE });
  }

  async cancel(orderId: string, userId: string): Promise<OrderRow> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        select: { eventId: true, status: true, items: { select: { seatId: true } } },
      });
      if (!order) throw new OrderNotFound(orderId);

      const moved = await tx.order.updateMany({
        where: { id: orderId, status: OrderStatus.PENDING },
        data: { status: OrderStatus.CANCELLED },
      });
      if (moved.count === 0) {
        const fresh = await tx.order.findUnique({ where: { id: orderId }, select: { status: true } });
        throw new OrderStateConflict(fresh?.status ?? order.status);
      }
      await this.releaseSeats(tx, order.eventId, order.items.map((i) => i.seatId));
      return tx.order.findUniqueOrThrow({ where: { id: orderId }, include: ORDER_INCLUDE });
    });
  }

  sweepExpired(batch: number): Promise<number> {
    return this.prisma.$transaction((tx) => this.releaseExpired(tx, new Date(), { batch }), { timeout: 30_000 });
  }

  private async releaseExpired(db: Tx, now: Date, scope: { eventId?: string; batch?: number } = {}): Promise<number> {
    const stale = await db.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        holdExpiresAt: { lt: now },
        ...(scope.eventId ? { eventId: scope.eventId } : {}),
      },
      take: scope.batch ?? 100,
      orderBy: { holdExpiresAt: "asc" },
      select: { id: true, eventId: true, items: { select: { seatId: true } } },
    });

    let expired = 0;
    for (const order of stale) {
      const moved = await db.order.updateMany({
        where: { id: order.id, status: OrderStatus.PENDING },
        data: { status: OrderStatus.EXPIRED },
      });
      if (moved.count === 0) continue;
      await this.releaseSeats(db, order.eventId, order.items.map((i) => i.seatId));
      expired += 1;
    }
    return expired;
  }

  private async releaseSeats(db: Tx, eventId: string, seatIds: string[]): Promise<void> {
    if (seatIds.length === 0) return;
    const released = await db.seat.updateMany({
      where: { id: { in: [...seatIds].sort() }, status: SeatStatus.HELD },
      data: { status: SeatStatus.FREE, holdExpiresAt: null },
    });
    if (released.count > 0) {
      await db.event.update({ where: { id: eventId }, data: { availableSeats: { increment: released.count } } });
    }
  }
}
