import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { eventKeys } from "../../api/queryKeys";
import { fetchEvents } from "../../api/queries";
import { FavoriteStar } from "../favorites/FavoriteStar";
import { formatPrice, formatWhen } from "./format";
import { EmptyState, ErrorState, EventListSkeleton } from "./states";
import { useCatalogFilters } from "./useCatalogFilters";

export function EventList() {
  const { filters, reset, isEmpty } = useCatalogFilters();

  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: eventKeys.list(filters), // усе, що читає queryFn, має бути в ключі
      queryFn: ({ pageParam }) => fetchEvents(filters, pageParam),
      initialPageParam: undefined as string | undefined,
      // курсор непрозорий: клієнт лише передає його назад
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });

  if (isPending) return <EventListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const events = data.pages.flatMap((page) => page.items);
  if (events.length === 0) return <EmptyState hasFilters={!isEmpty} onReset={reset} />;

  return (
    <>
      <ul className="event-list">
        {events.map((e) => (
          <li key={e.id}>
            <div className="event-card">
              <div>
                <Link to={`/events/${e.id}`} className="event-card__title">
                  {e.title}
                </Link>
                <div className="event-card__meta">
                  {e.venue.city}, {e.venue.name} · {formatWhen(e.startsAt)} · від {formatPrice(e.minPrice.amount)}
                </div>
              </div>
              <FavoriteStar eventId={e.id} />
            </div>
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <button
          type="button"
          className="more"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? "Завантаження…" : "Показати ще"}
        </button>
      )}
    </>
  );
}
