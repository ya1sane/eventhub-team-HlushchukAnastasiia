import { Injectable } from "@nestjs/common";
import type { CreateEventBody, Event, UpdateEventBody } from "@eventhub/contracts";
import { Role } from "@prisma/client";
import type { AuthUser } from "../auth/jwt-auth.guard";
import { EventNotFound, VenueNotFound } from "../common/problem/domain-errors";
import { OrganizerRepository, OwnerScope } from "./organizer.repository";

// хто що бачить — в одному місці
function scopeFor(user: AuthUser): OwnerScope {
  return user.role === Role.ADMIN ? undefined : { organizerId: user.id };
}

@Injectable()
export class OrganizerService {
  constructor(private readonly repo: OrganizerRepository) {}

  list(user: AuthUser): Promise<Event[]> {
    return this.repo.list(scopeFor(user));
  }

  async getOne(user: AuthUser, eventId: string): Promise<Event> {
    const event = await this.repo.byId(eventId, scopeFor(user));
    if (!event) throw new EventNotFound(eventId);
    return event;
  }

  async create(user: AuthUser, body: CreateEventBody): Promise<Event> {
    await this.assertVenue(body.venueId);
    return this.repo.create({
      ...body,
      startsAt: new Date(body.startsAt),
      organizerId: user.id, // з токена, не з тіла запиту
    });
  }

  async update(user: AuthUser, eventId: string, body: UpdateEventBody): Promise<Event> {
    if (body.venueId) await this.assertVenue(body.venueId);
    const count = await this.repo.update(eventId, scopeFor(user), {
      ...body,
      startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
    });
    if (count === 0) throw new EventNotFound(eventId);
    return this.getOne(user, eventId);
  }

  private async assertVenue(venueId: string): Promise<void> {
    if (!(await this.repo.venueExists(venueId))) throw new VenueNotFound(venueId);
  }
}
