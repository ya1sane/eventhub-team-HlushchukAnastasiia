import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import type { Order } from "@eventhub/contracts";
import { api } from "../../api/client";
import { eventKeys, orderKeys, seatKeys } from "../../api/keys";
import { useCountdown } from "./useCountdown";

function Timer({ deadline }: { deadline: string }) {
  const left = useCountdown(deadline);
  if (left === 0) return <p role="alert">Час вийшов.</p>;
  return <p>Резерв діє ще {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>;
}

export function OrderPage() {
  const { orderId = "" } = useParams();
  const qc = useQueryClient();
  const params = { path: { orderId } };

  const order = useQuery({
    queryKey: orderKeys.one(orderId),
    queryFn: async () => {
      const { data, error } = await api.GET("/orders/{orderId}", { params });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });

  const cancel = useMutation({
    mutationFn: async (current: Order) => {
      const { data, error } = await api.POST("/orders/{orderId}/cancel", { params });
      if (!data) throw new Error(error?.detail ?? current.status);
      return data;
    },
    onSettled: (_data, _error, current) => {
      void qc.invalidateQueries({ queryKey: seatKeys.map(current.eventId) });
      void qc.invalidateQueries({ queryKey: eventKeys.all });
      void qc.invalidateQueries({ queryKey: orderKeys.all });
    },
  });

  if (order.isPending) return <p>Завантаження…</p>;
  if (order.isError) return <p role="alert">{order.error.message}</p>;
  const o = order.data;

  return (
    <section>
      <h2>{o.eventTitle}</h2>
      <p>Стан: {o.status}</p>
      <ul className="event-list">
        {o.items.map((i) => (
          <li key={i.seatId}>Ряд {i.rowLabel}, місце {i.number} — {(i.price.amount / 100).toFixed(2)} грн</li>
        ))}
      </ul>
      <p>Разом: {(o.total.amount / 100).toFixed(2)} грн</p>
      {o.status === "PENDING" && (
        <>
          <Timer deadline={o.holdExpiresAt} />
          <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate(o)}>Скасувати</button>
        </>
      )}
      {cancel.isError && <p role="alert">{cancel.error.message}</p>}
    </section>
  );
}
