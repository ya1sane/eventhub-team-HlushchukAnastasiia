import { Injectable } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";
import type { Prisma } from "@prisma/client";
import * as E from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";

export type StoredOrder = Order & { userId: string };

const include = {
  seats: { include: { seat: true }, orderBy: { seat: { number: "asc" } } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof include }>;

const toOrder = (row: OrderRow): StoredOrder => ({
  id: row.id,
  userId: row.userId,
  eventId: row.eventId,
  seatIds: row.seats.map(({ seat }) => `${seat.rowLabel}-${seat.number}`),
  status: row.status,
  total: {
    amount: row.seats.reduce((sum, s) => sum + s.priceCents, 0),
    currency: row.currency.trim() as "UAH",
  },
});

function parseSeat(label: string): { rowLabel: string; number: number } {
  const match = /^([A-Z]+)-(\d{1,4})$/.exec(label);
  if (!match) throw new E.SeatNotFound(label);
  return { rowLabel: match[1]!, number: Number(match[2]) };
}

@Injectable()
export class OrderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isEventCancelled(eventId: string): Promise<boolean> {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    return Boolean(event?.cancelledAt);
  }

  /** Утримує місця та створює замовлення в одній транзакції. */
  async create(userId: string, eventId: string, labels: string[]): Promise<StoredOrder> {
    return this.prisma.$transaction(async (tx) => {
      const seats = await tx.seat.findMany({ where: { eventId, OR: labels.map(parseSeat) } });
      const missing = labels.find(
        (l) => !seats.some((s) => `${s.rowLabel}-${s.number}` === l),
      );
      if (missing) throw new E.SeatNotFound(missing);

      // умова status = FREE в самому UPDATE не дає двом покупцям узяти одне місце
      const { count } = await tx.seat.updateMany({
        where: { id: { in: seats.map((s) => s.id) }, status: "FREE" },
        data: { status: "HELD" },
      });
      if (count !== seats.length) throw new E.SeatHeld(labels.join(", "));

      await tx.event.update({
        where: { id: eventId },
        data: { availableSeats: { decrement: count } },
      });
      const row = await tx.order.create({
        data: {
          userId,
          eventId,
          seats: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
        },
        include,
      });
      return toOrder(row);
    });
  }

  async byId(id: string): Promise<StoredOrder | undefined> {
    const row = await this.prisma.order.findUnique({ where: { id }, include });
    return row ? toOrder(row) : undefined;
  }

  async cancel(id: string): Promise<StoredOrder> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id, status: { not: "cancelled" } },
        data: { status: "cancelled" },
      });
      if (count === 0) throw new E.OrderNotCancellable(id);

      const row = await tx.order.findUniqueOrThrow({ where: { id }, include });
      const freed = await tx.seat.updateMany({
        where: { id: { in: row.seats.map((s) => s.seatId) } },
        data: { status: "FREE" },
      });
      await tx.event.update({
        where: { id: row.eventId },
        data: { availableSeats: { increment: freed.count } },
      });
      return toOrder(row);
    });
  }
}
