import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { orderKeys } from "../../api/keys";

export function MyOrdersPage() {
  const orders = useQuery({
    queryKey: orderKeys.all,
    queryFn: async () => {
      const { data, error } = await api.GET("/orders");
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });

  if (orders.isPending) return <p>Завантаження…</p>;
  if (orders.isError) return <p role="alert">{orders.error.message}</p>;
  if (orders.data.length === 0) return <p>Замовлень поки немає.</p>;

  return (
    <ul className="event-list">
      {orders.data.map((o) => (
        <li key={o.id}>
          <Link to={`/orders/${o.id}`}>{o.eventTitle}</Link> — {o.status}, {(o.total.amount / 100).toFixed(2)} грн
        </li>
      ))}
    </ul>
  );
}
