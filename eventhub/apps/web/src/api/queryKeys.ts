import type { CatalogFilters } from "./queries";

export const eventKeys = {
  all: ["events"] as const,
  list: (filters: CatalogFilters) => ["events", "list", filters] as const,
  detail: (eventId: string) => ["events", "detail", eventId] as const,
};

export const favoriteKeys = {
  all: ["favorites"] as const,
};
