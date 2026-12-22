import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { organizerKeys } from "../../api/keys";

export function OrganizerList() {
  const events = useQuery({
    queryKey: organizerKeys.list(),
    queryFn: async () => {
      const { data, error } = await api.GET("/organizer/events");
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });

  if (events.isPending) return <p>Завантаження…</p>;
  if (events.isError) return <p role="alert">{events.error.message}</p>;

  return (
    <>
      <h2>Мої події</h2>
      <ul className="event-list">
        {events.data.map((e) => (
          <li key={e.id}>
            <Link to={`/organizer/events/${e.id}`}>{e.title}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
