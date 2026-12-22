import { Injectable } from "@nestjs/common";
import type { SeatMap, Event, EventPage, ListEventsQuery } from "@eventhub/contracts";
import { EventNotFound } from "../common/problem/domain-errors";
import { decodeCursor, encodeCursor } from "./cursor";
import { EventRepository } from "./event.repository";
import { SeatRepository } from "./seat.repository";

@Injectable()
export class CatalogService {
  constructor(
    private readonly repo: EventRepository,
    private readonly seats: SeatRepository,
  ) {}

  async seatMap(eventId: string): Promise<SeatMap> {
    await this.getOne(eventId); // порожня карта — нормально (фестиваль), відсутня подія — 404
    return { eventId, seats: await this.seats.byEvent(eventId) };
  }

  async list(query: ListEventsQuery): Promise<EventPage> {
    const { cursor, ...filters } = query;
    const after = cursor ? decodeCursor(cursor) : undefined;
    const rows = await this.repo.find({ ...filters, after });
    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const last = items.at(-1);
    return { items, nextCursor: hasMore && last ? encodeCursor(last) : null };
  }

  async getOne(eventId: string): Promise<Event> {
    const event = await this.repo.byId(eventId);
    if (!event) throw new EventNotFound(eventId);
    return event;
  }
}
