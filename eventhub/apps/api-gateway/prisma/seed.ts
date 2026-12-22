import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import * as argon2 from "argon2";

const prisma = new PrismaClient();

const VENUES = [
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00", name: "Філармонія", city: "Вінниця" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01", name: "Клуб «Підвал»", city: "Вінниця" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e02", name: "Театр імені Заньковецької", city: "Львів" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e03", name: "Парк культури", city: "Львів" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e04", name: "Палац спорту", city: "Київ" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e05", name: "Філармонія", city: "Одеса" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e06", name: "Оперний театр", city: "Одеса" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e07", name: "Арена «Дніпро»", city: "Дніпро" },
  { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e08", name: "ЦУМ-майдан", city: "Харків" },
];

// seats — кількість місць (для фестивалів це місткість без нумерації)
const EVENTS = [
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f", title: "Симфонічний вечір", category: "concert", startsAt: "2026-10-12T19:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00", minPriceCents: 25000, seats: 143 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea0", title: "Джазовий квартет", category: "concert", startsAt: "2026-10-19T20:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01", minPriceCents: 18000, seats: 12 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea1", title: "Вистава «Лісова пісня»", category: "theatre", startsAt: "2026-10-19T20:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e02", minPriceCents: 30000, seats: 80 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea2", title: "Осінній фестиваль", category: "festival", startsAt: "2026-10-25T12:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e03", minPriceCents: 15000, seats: 500 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea3", title: "Фінал кубка з волейболу", category: "sport", startsAt: "2026-11-02T16:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e04", minPriceCents: 20000, seats: 200 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea4", title: "Камерний оркестр", category: "concert", startsAt: "2026-11-10T18:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e05", minPriceCents: 22000, seats: 150 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea5", title: "Опера «Запорожець за Дунаєм»", category: "theatre", startsAt: "2026-11-21T17:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e06", minPriceCents: 35000, seats: 90 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea6", title: "Зимовий ярмарок", category: "festival", startsAt: "2026-12-05T10:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e08", minPriceCents: 5000, seats: 1000 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea7", title: "Баскетбольний матч", category: "sport", startsAt: "2026-12-12T15:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e07", minPriceCents: 17000, seats: 66 },
  { id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea8", title: "Різдвяний концерт", category: "concert", startsAt: "2026-12-24T18:00:00Z", venueId: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00", minPriceCents: 28000, seats: 60 },
] as const;

const CANCELLED = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea4";

// Оплачені замовлення для звіту організатора: [id, подія, кількість місць]
const PAID_ORDERS = [
  ["018f2c1e-9999-7c3d-9e1f-2a5b6c7d8e01", "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea3", 5],
  ["018f2c1e-9999-7c3d-9e1f-2a5b6c7d8e02", "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea5", 3],
] as const;

const USERS = [
  { email: "student@example.com", role: Role.USER },
  { email: "organizer@example.com", role: Role.ORGANIZER },
  { email: "organizer2@example.com", role: Role.ORGANIZER },
  { email: "admin@example.com", role: Role.ADMIN },
];

async function main(): Promise<void> {
  // користувачі створюються перед подіями: події посилаються на організатора
  const passwordHash = await argon2.hash("eventhub-demo-2026", { type: argon2.argon2id });
  const userIds: string[] = [];
  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { role: u.role },
      create: { ...u, passwordHash },
    });
    userIds.push(user.id);
  }
  const [, organizer1, organizer2] = userIds;

  for (const v of VENUES) {
    await prisma.venue.upsert({ where: { id: v.id }, update: v, create: v });
  }

  // спершу замовлення, потім місця
  const removedOrders = await prisma.order.deleteMany({});
  await prisma.seat.deleteMany({});

  let seatTotal = 0;
  for (const [index, { seats, startsAt, ...e }] of EVENTS.entries()) {
    const data = {
      ...e,
      organizerId: index < 5 ? organizer1 : organizer2,
      startsAt: new Date(startsAt),
      availableSeats: seats,
      cancelledAt: e.id === CANCELLED ? new Date("2026-10-01T00:00:00Z") : null,
    };
    await prisma.event.upsert({ where: { id: e.id }, update: data, create: data });
    if (e.category === "festival") continue;

    // ряди по 10 місць: A, B, C...
    const rows = Array.from({ length: seats }, (_, i) => ({
      eventId: e.id,
      rowLabel: String.fromCharCode(65 + Math.floor(i / 10)),
      number: (i % 10) + 1,
      priceCents: e.minPriceCents,
    }));
    await prisma.seat.createMany({ data: rows });
    seatTotal += rows.length;
  }

  for (const [id, eventId, count] of PAID_ORDERS) {
    const seats = await prisma.seat.findMany({
      where: { eventId },
      orderBy: [{ rowLabel: "asc" }, { number: "asc" }],
      take: count,
    });
    await prisma.order.create({
      data: {
        id,
        eventId,
        userId: userIds[0]!,
        status: "PAID",
        totalCents: seats.reduce((sum, s) => sum + s.priceCents, 0),
        holdExpiresAt: new Date(),
        items: { create: seats.map((s) => ({ seatId: s.id, priceCents: s.priceCents })) },
      },
    });
    await prisma.seat.updateMany({
      where: { id: { in: seats.map((s) => s.id) } },
      data: { status: "SOLD" },
    });
    await prisma.event.update({ where: { id: eventId }, data: { availableSeats: { decrement: count } } });
  }

  console.log(`Створено ${VENUES.length} майданчиків, ${EVENTS.length} подій, ${seatTotal} місць, ${USERS.length} користувачі, видалено замовлень: ${removedOrders.count}`);
}

main().finally(() => prisma.$disconnect());
