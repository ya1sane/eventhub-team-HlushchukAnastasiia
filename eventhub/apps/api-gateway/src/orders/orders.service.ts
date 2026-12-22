import { Injectable } from "@nestjs/common";
import type { CreateOrderBody, Order } from "@eventhub/contracts";
import { Prisma } from "@prisma/client";
import type { AuthUser } from "../auth/jwt-auth.guard";
import { IdempotencyKeyReused, OrderNotFound } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { OrderRow, OrdersRepository } from "./orders.repository";

const uah = (amount: number) => ({ amount, currency: "UAH" as const });

const toOrder = (row: OrderRow): Order => ({
  id: row.id,
  eventId: row.eventId,
  eventTitle: row.event.title,
  status: row.status,
  total: uah(row.totalCents),
  holdExpiresAt: row.holdExpiresAt.toISOString(),
  createdAt: row.createdAt.toISOString(),
  items: row.items.map((i) => ({
    seatId: i.seatId,
    rowLabel: i.seat.rowLabel,
    number: i.seat.number,
    price: uah(i.priceCents),
  })),
});

function isUniqueViolationOn(err: unknown, field: string): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== "P2002") return false;
  return JSON.stringify(err.meta?.["target"] ?? err.meta ?? "").includes(field);
}

@Injectable()
export class OrdersService {
  constructor(private readonly repo: OrdersRepository) {}

  async create(user: AuthUser, body: CreateOrderBody, key: string | undefined) {
    const input = {
      userId: user.id,
      eventId: body.eventId,
      seatIds: body.seatIds,
      holdMinutes: env.ORDER_HOLD_MINUTES,
      idempotencyKey: key ?? null,
    };
    if (!key) return { order: toOrder(await this.repo.createWithHold(input)), replayed: false };

    // швидкий шлях; захистом є унікальний індекс нижче
    const known = await this.repo.findByIdempotencyKey(key);
    if (known) return { order: this.replay(known, user, body), replayed: true };

    try {
      return { order: toOrder(await this.repo.createWithHold(input)), replayed: false };
    } catch (err) {
      // паралельний дублікат може впасти як на індексі ключа, так і на зайнятих місцях
      const row = await this.repo.findByIdempotencyKey(key);
      if (row) return { order: this.replay(row, user, body), replayed: true };
      if (isUniqueViolationOn(err, "idempotencyKey")) throw new IdempotencyKeyReused();
      throw err;
    }
  }

  async list(user: AuthUser): Promise<Order[]> {
    return (await this.repo.listOwn(user.id)).map(toOrder);
  }

  async getOne(user: AuthUser, orderId: string): Promise<Order> {
    const row = await this.repo.findOwn(orderId, user.id);
    if (!row) throw new OrderNotFound(orderId); // чуже = відсутнє (ADR-006)
    return toOrder(row);
  }

  async cancel(user: AuthUser, orderId: string): Promise<Order> {
    return toOrder(await this.repo.cancel(orderId, user.id));
  }

  private replay(row: OrderRow, user: AuthUser, body: CreateOrderBody): Order {
    if (row.userId !== user.id) throw new IdempotencyKeyReused();
    const same =
      row.eventId === body.eventId &&
      row.items.length === body.seatIds.length &&
      row.items.map((i) => i.seatId).sort().join() === [...body.seatIds].sort().join();
    if (!same) throw new IdempotencyKeyReused();
    return toOrder(row);
  }
}
