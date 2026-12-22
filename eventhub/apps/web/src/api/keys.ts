export const eventKeys = { all: ["events"] as const };
export const organizerKeys = {
  all: ["organizer"] as const,
  list: () => ["organizer", "list"] as const,
  one: (id: string) => ["organizer", "event", id] as const,
};
