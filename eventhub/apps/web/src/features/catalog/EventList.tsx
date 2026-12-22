import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { eventKeys } from "../../api/keys";

export function EventList() {
  const events = useQuery({
    queryKey: eventKeys.all,
    queryFn: async () => {
      // openapi-fetch не кидає винятків: помилку перевіряємо самі
      const { data, error } = await api.GET("/events", { params: { query: { limit: 20 } } });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data.items;
    },
  });

  if (events.isPending) return <p>Завантаження…</p>;
  if (events.isError) return <p role="alert">{events.error.message}</p>;
  if (events.data.length === 0) return <p>Подій поки немає.</p>;

  return (
    <ul className="event-list">
      {events.data.map((e) => (
        <li key={e.id}>
          <Link to={`/events/${e.id}`}><strong>{e.title}</strong></Link> — {e.venue.city}, {new Date(e.startsAt).toLocaleString("uk-UA")}
          {" · від "}
          {(e.minPrice.amount / 100).toFixed(2)} грн
        </li>
      ))}
    </ul>
  );
}
