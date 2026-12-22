import { z } from "zod";

// UUID нашого домену — версії 7. z.string().uuid() у Zod 3 приймає лише
// версії 1–5, тому перевіряємо форму, а не версію.
const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Очікується ідентифікатор у форматі UUID",
  );

export const eventCategory = z.enum(["concert", "theatre", "sport", "festival"]);

export const listEventsQuery = z.object({
  city: z.string().trim().min(1).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  category: eventCategory.optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListEventsQuery = z.infer<typeof listEventsQuery>;

export const eventIdParam = z.object({ eventId: uuidLike });
export type EventIdParam = z.infer<typeof eventIdParam>;

// ─── Замовлення (тиждень 7) ───
export const createOrderBody = z.object({
  eventId: uuidLike,
  seatIds: z
    .array(uuidLike)
    .min(1, "Оберіть хоча б одне місце")
    .max(10, "Не більше десяти місць за раз")
    .refine((ids) => new Set(ids).size === ids.length, { message: "Одне й те саме місце вказано двічі" }),
});
export type CreateOrderBody = z.infer<typeof createOrderBody>;

export const orderIdParam = z.object({ orderId: uuidLike });
export type OrderIdParam = z.infer<typeof orderIdParam>;

export const idempotencyKey = z.string().trim().min(8).max(200);

const email = z.string().trim().toLowerCase().email();

export const registerBody = z.object({ email, password: z.string().min(10).max(128) });
export type RegisterBody = z.infer<typeof registerBody>;

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });
export type LoginBody = z.infer<typeof loginBody>;

// organizerId навмисно не оголошений: власник береться лише з токена
export const createEventBody = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  category: eventCategory,
  startsAt: z.string().datetime(),
  venueId: uuidLike,
  minPriceCents: z.number().int().min(0).max(2_000_000_000),
});
export type CreateEventBody = z.infer<typeof createEventBody>;

export const updateEventBody = createEventBody
  .partial()
  .refine((body) => Object.keys(body).length > 0, "Потрібне хоча б одне поле");
export type UpdateEventBody = z.infer<typeof updateEventBody>;
