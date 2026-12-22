import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const VENUE_ID = "018f2c1e-0000-7c3d-9e1f-ffffffffffff";
const TOTAL = 100_000;
const BATCH = 5_000;

async function main(): Promise<void> {
  if (process.argv.includes("--clean")) {
    const { count } = await prisma.event.deleteMany({ where: { venueId: VENUE_ID } });
    await prisma.venue.deleteMany({ where: { id: VENUE_ID } });
    console.log(`Видалено ${count} тестових подій`);
    return;
  }

  const started = Date.now();
  const venue = { id: VENUE_ID, name: "Bench", city: "Bench" };
  await prisma.venue.upsert({ where: { id: VENUE_ID }, update: venue, create: venue });

  for (let from = 0; from < TOTAL; from += BATCH) {
    await prisma.event.createMany({
      data: Array.from({ length: BATCH }, (_, i) => ({
        title: `bench-${from + i}`,
        category: "concert" as const,
        startsAt: new Date(Date.UTC(2027, 0, 1) + (from + i) * 60_000),
        minPriceCents: 10_000,
        venueId: VENUE_ID,
      })),
    });
  }
  console.log(`Створено ${TOTAL} з ${TOTAL}`);
  console.log(`Готово за ${((Date.now() - started) / 1000).toFixed(1)} с`);
}

main().finally(() => prisma.$disconnect());
