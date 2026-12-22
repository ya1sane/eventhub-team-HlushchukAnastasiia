import { Injectable } from "@nestjs/common";
import type { Event, ListEventsQuery } from "@eventhub/contracts";
import type { Prisma } from "@prisma/client";
import { InvalidCursor } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import type { CursorPosition } from "./cursor";

export type FindParams = Omit<ListEventsQuery, "cursor"> & { after?: CursorPosition };

type EventRow = Prisma.EventGetPayload<{ include: { venue: true } }>;

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description ?? undefined,
    startsAt: row.startsAt.toISOString(),
    venue: { id: row.venue.id, name: row.venue.name, city: row.venue.city },
    minPrice: { amount: row.minPriceCents, currency: row.currency.trim() as "UAH" },
    availableSeats: row.availableSeats,
  };
}

// курсор приходить від клієнта: зіпсований має давати 400, а не помилку бази
function afterCursor({ startsAt, id }: CursorPosition): Prisma.EventWhereInput {
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime()) || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw new InvalidCursor(`${startsAt}|${id}`);
  }
  return { OR: [{ startsAt: { gt: date } }, { startsAt: date, id: { gt: id } }] };
}

@Injectable()
export class EventRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(params: FindParams): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        ...(params.city
          ? { venue: { city: { equals: params.city, mode: "insensitive" } } }
          : {}),
        ...(params.category ? { category: params.category } : {}),
        ...(params.q ? { title: { contains: params.q, mode: "insensitive" as const } } : {}),
        startsAt: {
          ...(params.from ? { gte: new Date(`${params.from}T00:00:00Z`) } : {}),
          ...(params.to ? { lte: new Date(`${params.to}T23:59:59.999Z`) } : {}),
        },
        ...(params.after ? afterCursor(params.after) : {}),
      },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      take: params.limit + 1,
      include: { venue: true },
    });
    return rows.map(toEvent);
  }

  async byId(id: string): Promise<Event | undefined> {
    const row = await this.prisma.event.findUnique({ where: { id }, include: { venue: true } });
    return row ? toEvent(row) : undefined;
  }
}
