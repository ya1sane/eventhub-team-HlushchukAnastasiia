import type { Event, EventPage, FavoriteList } from "@eventhub/contracts";
import { api } from "./client";

export const PAGE_SIZE = 6;

export interface CatalogFilters {
  city?: string | undefined;
  from?: string | undefined;
  q?: string | undefined;
}

// Тимчасовий покупець до появи автентифікації (тиждень 5)
const USER = { "x-user-id": "demo-user" };

export async function fetchEvents(
  filters: CatalogFilters,
  cursor?: string | undefined,
): Promise<EventPage> {
  const { data, error } = await api.GET("/events", {
    params: {
      query: {
        ...(filters.city ? { city: filters.city } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.q ? { q: filters.q } : {}),
        ...(cursor ? { cursor } : {}),
        limit: PAGE_SIZE,
      },
    },
  });
  // openapi-fetch повертає помилку значенням, а TanStack Query розпізнає лише викинуту
  if (error) throw error;
  return data;
}

export async function fetchEvent(eventId: string): Promise<Event> {
  const { data, error } = await api.GET("/events/{eventId}", {
    params: { path: { eventId } },
  });
  if (error) throw error;
  return data;
}

export async function fetchFavorites(): Promise<FavoriteList> {
  const { data, error } = await api.GET("/favorites", {
    params: { header: { "x-user-id": USER["x-user-id"] } },
  });
  if (error) throw error;
  return data;
}

export async function setFavorite(eventId: string, on: boolean): Promise<FavoriteList> {
  const params = { path: { eventId }, header: { "x-user-id": USER["x-user-id"] } };
  const { data, error } = on
    ? await api.PUT("/favorites/{eventId}", { params })
    : await api.DELETE("/favorites/{eventId}", { params });
  if (error) throw error;
  return data;
}
