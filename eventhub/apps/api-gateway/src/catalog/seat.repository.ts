import { Injectable } from "@nestjs/common";
import type { Seat } from "@eventhub/contracts";
import { availableSeatWhere } from "../common/seats/seat-availability";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class SeatRepository {
  constructor(private readonly prisma: PrismaService) {}

  async byEvent(eventId: string): Promise<Seat[]> {
    const where = { eventId };
    const orderBy = [{ rowLabel: "asc" as const }, { number: "asc" as const }];
    const [all, free] = await this.prisma.$transaction([
      this.prisma.seat.findMany({ where, orderBy }),
      this.prisma.seat.findMany({ where: { ...where, ...availableSeatWhere(new Date()) }, select: { id: true } }),
    ]);
    const available = new Set(free.map((s) => s.id));
    return all.map((s) => ({
      id: s.id,
      rowLabel: s.rowLabel,
      number: s.number,
      price: { amount: s.priceCents, currency: "UAH" as const },
      available: available.has(s.id),
    }));
  }
}
