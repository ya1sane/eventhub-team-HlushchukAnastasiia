import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { CreateOrderBody, Order } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import * as E from "../common/problem/domain-errors";
import { OrderRepository, StoredOrder } from "./order.repository";

/** Події, скасовані організатором (до появи бази даних). */
const CANCELLED_EVENTS = new Set(["018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea4"]);

const toOrder = ({ userId: _userId, ...order }: StoredOrder): Order => order;

@Injectable()
export class OrdersService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repo: OrderRepository,
  ) {}

  async create(userId: string, body: CreateOrderBody): Promise<Order> {
    const event = await this.catalog.getOne(body.eventId);
    if (CANCELLED_EVENTS.has(event.id)) throw new E.EventCancelled(event.id);

    // між перевіркою місць і записом немає await, тому двоє не займуть одне місце
    const held = this.repo.findActiveSeat(event.id, body.seatIds);
    if (held) throw new E.SeatHeld(held);

    const seatIds = [...new Set(body.seatIds)];
    const order: StoredOrder = {
      id: randomUUID(),
      userId,
      eventId: event.id,
      seatIds,
      status: "pending",
      total: {
        amount: event.minPrice.amount * seatIds.length,
        currency: event.minPrice.currency,
      },
    };
    await this.repo.save(order);
    return toOrder(order);
  }

  async getOne(userId: string, orderId: string): Promise<Order> {
    return toOrder(await this.own(userId, orderId));
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    const order = await this.own(userId, orderId);
    if (order.status === "cancelled") throw new E.OrderNotCancellable(orderId);
    const cancelled: StoredOrder = { ...order, status: "cancelled" };
    await this.repo.save(cancelled);
    return toOrder(cancelled);
  }

  private async own(userId: string, orderId: string): Promise<StoredOrder> {
    const order = await this.repo.byId(orderId);
    if (!order) throw new E.OrderNotFound(orderId);
    if (order.userId !== userId) throw new E.NotOrderOwner(orderId);
    return order;
  }
}
