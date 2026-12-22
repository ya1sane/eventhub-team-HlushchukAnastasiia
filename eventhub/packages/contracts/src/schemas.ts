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

export const orderIdParam = z.object({ orderId: uuidLike });
export type OrderIdParam = z.infer<typeof orderIdParam>;

export const createOrderBody = z.object({
  eventId: uuidLike,
  seatIds: z.array(z.string().min(1)).min(1),
});
export type CreateOrderBody = z.infer<typeof createOrderBody>;

const email = z.string().trim().toLowerCase().email();

export const registerBody = z.object({ email, password: z.string().min(10).max(128) });
export type RegisterBody = z.infer<typeof registerBody>;

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });
export type LoginBody = z.infer<typeof loginBody>;
