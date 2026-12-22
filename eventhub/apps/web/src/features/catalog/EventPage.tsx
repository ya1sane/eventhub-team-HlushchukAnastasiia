import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { eventKeys } from "../../api/queryKeys";
import { fetchEvent } from "../../api/queries";
import { FavoriteStar } from "../favorites/FavoriteStar";
import { formatPrice, formatWhen } from "./format";
import { ErrorState } from "./states";

export function EventPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: eventKeys.detail(eventId ?? ""),
    queryFn: () => fetchEvent(eventId!),
    enabled: Boolean(eventId), // без ідентифікатора запит не відправляється
  });

  return (
    <section>
      <Link to="/" className="back">
        ← До каталогу
      </Link>
      {isPending && <p className="state">Завантаження…</p>}
      {isError && <ErrorState error={error} onRetry={() => void refetch()} />}
      {data && (
        <article className="event-detail">
          <h2>
            {data.title} <FavoriteStar eventId={data.id} />
          </h2>
          <p>
            {data.venue.name}, {data.venue.city}
          </p>
          <p>{formatWhen(data.startsAt)}</p>
          <p>
            Від {formatPrice(data.minPrice.amount)} · вільних місць: {data.availableSeats}
          </p>
          {data.description && <p>{data.description}</p>}
        </article>
      )}
    </section>
  );
}
