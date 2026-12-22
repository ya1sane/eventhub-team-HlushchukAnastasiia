import { Injectable } from "@nestjs/common";
import type { Event } from "@eventhub/contracts";
import type { Prisma } from "@prisma/client";
import { toEvent } from "../catalog/event.repository";
import { PrismaService } from "../prisma/prisma.service";

/** undefined — без обмеження (адміністратор). */
export type OwnerScope = { organizerId: string } | undefined;

const owned = (eventId: string, scope: OwnerScope): Prisma.EventWhereInput =>
  scope ? { id: eventId, organizerId: scope.organizerId } : { id: eventId };

@Injectable()
export class OrganizerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(scope: OwnerScope): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: scope ?? {},
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      include: { venue: true },
    });
    return rows.map(toEvent);
  }

  async byId(eventId: string, scope: OwnerScope): Promise<Event | undefined> {
    const row = await this.prisma.event.findFirst({ where: owned(eventId, scope), include: { venue: true } });
    return row ? toEvent(row) : undefined;
  }

  async create(data: Prisma.EventUncheckedCreateInput): Promise<Event> {
    return toEvent(await this.prisma.event.create({ data, include: { venue: true } }));
  }

  // умова власника в самому WHERE: чужа подія для бази не існує
  async update(eventId: string, scope: OwnerScope, data: Prisma.EventUncheckedUpdateManyInput): Promise<number> {
    const { count } = await this.prisma.event.updateMany({ where: owned(eventId, scope), data });
    return count;
  }

  async venueExists(id: string): Promise<boolean> {
    return (await this.prisma.venue.count({ where: { id } })) > 0;
  }
}
