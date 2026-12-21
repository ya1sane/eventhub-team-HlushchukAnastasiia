import { Injectable } from "@nestjs/common";
import type { Event, ListEventsQuery } from "@eventhub/contracts";
import type { CursorPosition } from "./cursor";
import { EVENTS } from "./seed";

export type FindParams = Omit<ListEventsQuery, "cursor"> & { after?: CursorPosition };

const byStartThenId = (a: Event, b: Event): number => {
  if (a.startsAt !== b.startsAt) return a.startsAt < b.startsAt ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
};

@Injectable()
export class EventRepository {
  private readonly events: Event[] = [...EVENTS].sort(byStartThenId);

  async find(params: FindParams): Promise<Event[]> {
    let rows = this.events;
    if (params.city) {
      const needle = params.city.toLocaleLowerCase("uk");
      rows = rows.filter((e) => e.venue.city.toLocaleLowerCase("uk") === needle);
    }
    if (params.category) rows = rows.filter((e) => e.category === params.category);
    if (params.from) {
      const from = `${params.from}T00:00:00Z`;
      rows = rows.filter((e) => e.startsAt >= from);
    }
    if (params.to) {
      const to = `${params.to}T23:59:59Z`;
      rows = rows.filter((e) => e.startsAt <= to);
    }
    if (params.after) {
      const { startsAt, id } = params.after;
      rows = rows.filter((e) => e.startsAt > startsAt || (e.startsAt === startsAt && e.id > id));
    }
    // на один рядок більше, ніж просили: так видно, чи є наступна сторінка
    return rows.slice(0, params.limit + 1);
  }

  async byId(id: string): Promise<Event | undefined> {
    return this.events.find((e) => e.id === id);
  }
}
