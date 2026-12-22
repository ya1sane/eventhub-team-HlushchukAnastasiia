import { Injectable } from "@nestjs/common";
import type { CreateOrderBody, Order } from "@eventhub/contracts";
import { CatalogService } from "../catalog/catalog.service";
import * as E from "../common/problem/domain-errors";
import { OrderRepository, StoredOrder } from "./order.repository";

const toOrder = ({ userId: _userId, ...order }: StoredOrder): Order => order;

@Injectable()
export class OrdersService {
  constructor(
    private readonly catalog: CatalogService,
    private readonly repo: OrderRepository,
  ) {}

  async create(userId: string, body: CreateOrderBody): Promise<Order> {
    const event = await this.catalog.getOne(body.eventId);
    if (await this.repo.isEventCancelled(event.id)) throw new E.EventCancelled(event.id);
    return toOrder(await this.repo.create(userId, event.id, [...new Set(body.seatIds)]));
  }

  async getOne(userId: string, orderId: string): Promise<Order> {
    return toOrder(await this.own(userId, orderId));
  }

  async cancel(userId: string, orderId: string): Promise<Order> {
    await this.own(userId, orderId);
    return toOrder(await this.repo.cancel(orderId));
  }

  private async own(userId: string, orderId: string): Promise<StoredOrder> {
    const order = await this.repo.byId(orderId);
    // чуже замовлення відповідає так само, як відсутнє (ADR-006)
    if (!order || order.userId !== userId) throw new E.OrderNotFound(orderId);
    return order;
  }
}
