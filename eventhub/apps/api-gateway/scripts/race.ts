import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const API = process.env.API_URL ?? "http://127.0.0.1:3000";
const EVENT = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f";
const CONCURRENCY = 50;

async function main(): Promise<void> {
  const login = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "student@example.com", password: "eventhub-demo-2026" }),
  });
  const { accessToken } = (await login.json()) as { accessToken: string };

  const map = (await (await fetch(`${API}/events/${EVENT}/seats`)).json()) as {
    seats: { id: string; rowLabel: string; number: number; available: boolean }[];
  };
  const target = map.seats.find((s) => s.available);
  if (!target) throw new Error("Немає вільних місць: виконайте db:reset");
  console.log(`Подія: ${EVENT}\nМісце: ${target.rowLabel}-${target.number} (${target.id})\nПотоків: ${CONCURRENCY}`);

  const body = JSON.stringify({ eventId: EVENT, seatIds: [target.id] });
  const started = Date.now();
  // спершу всі обіцянки, потім очікування: запити йдуть паралельно
  const statuses = await Promise.all(
    Array.from({ length: CONCURRENCY }, () =>
      fetch(`${API}/orders`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${accessToken}` },
        body,
      })
        .then((r) => r.status)
        .catch(() => 0),
    ),
  );
  const ms = Date.now() - started;

  const counts = new Map<number, number>();
  for (const s of statuses) counts.set(s, (counts.get(s) ?? 0) + 1);
  console.log("Розподіл кодів відповіді:");
  for (const [code, n] of [...counts].sort()) console.log(`  ${code}: ${n}`);
  console.log(`Час: ${ms} мс`);

  const seat = await prisma.seat.findUniqueOrThrow({ where: { id: target.id } });
  const items = await prisma.orderItem.count({ where: { seatId: target.id } });
  const event = await prisma.event.findUniqueOrThrow({ where: { id: EVENT } });
  const free = await prisma.seat.count({ where: { eventId: EVENT, status: "FREE" } });

  const checks: [string, boolean][] = [
    ["рівно одне 201 Created", counts.get(201) === 1],
    ["решта – 409 Conflict", counts.get(409) === CONCURRENCY - 1],
    ["жодної помилки 5xx", statuses.every((s) => s > 0 && s < 500)],
    ["місце у стані HELD", seat.status === "HELD"],
    ["місце в одному замовленні", items === 1],
    [`лічильник збігається з фактом (${event.availableSeats} = ${free})`, event.availableSeats === free],
  ];
  for (const [name, ok] of checks) console.log(`${ok ? "✔" : "✘"} ${name}`);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}

main().finally(() => prisma.$disconnect());
