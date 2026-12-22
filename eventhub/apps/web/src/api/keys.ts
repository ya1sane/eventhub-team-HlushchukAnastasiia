export const eventKeys = { all: ["events"] as const };
export const seatKeys = { map: (eventId: string) => ["seats", eventId] as const };
export const orderKeys = {
  all: ["orders"] as const,
  one: (id: string) => ["orders", id] as const,
};
export const organizerKeys = {
  all: ["organizer"] as const,
  list: () => ["organizer", "list"] as const,
  one: (id: string) => ["organizer", "event", id] as const,
};
