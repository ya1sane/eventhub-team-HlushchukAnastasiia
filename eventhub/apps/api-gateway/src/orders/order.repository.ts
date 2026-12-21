import { Injectable } from "@nestjs/common";
import type { Order } from "@eventhub/contracts";

export type StoredOrder = Order & { userId: string };

@Injectable()
export class OrderRepository {
  private readonly orders = new Map<string, StoredOrder>();

  async save(order: StoredOrder): Promise<void> {
    this.orders.set(order.id, order);
  }

  async byId(id: string): Promise<StoredOrder | undefined> {
    return this.orders.get(id);
  }

  findActiveSeat(eventId: string, seatIds: string[]): string | undefined {
    const taken = new Set(
      [...this.orders.values()]
        .filter((o) => o.eventId === eventId && o.status !== "cancelled")
        .flatMap((o) => o.seatIds),
    );
    return seatIds.find((seat) => taken.has(seat));
  }
}
