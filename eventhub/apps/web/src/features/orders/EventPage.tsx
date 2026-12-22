import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { eventKeys, orderKeys, seatKeys } from "../../api/keys";
import { useAuth } from "../auth/auth-context";
import { SeatMap } from "./SeatMap";

export function EventPage() {
  const { eventId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [conflicts, setConflicts] = useState<Set<string>>(new Set());
  const params = { path: { eventId } };

  const event = useQuery({
    queryKey: [...eventKeys.all, eventId],
    queryFn: async () => {
      const { data, error } = await api.GET("/events/{eventId}", { params });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });
  const map = useQuery({
    queryKey: seatKeys.map(eventId),
    queryFn: async () => {
      const { data, error } = await api.GET("/events/{eventId}/seats", { params });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: seatKeys.map(eventId) });
    void qc.invalidateQueries({ queryKey: eventKeys.all });
    void qc.invalidateQueries({ queryKey: orderKeys.all });
  };

  const order = useMutation({
    mutationFn: async ({ seatIds, key }: { seatIds: string[]; key: string }) => {
      const { data, error } = await api.POST("/orders", {
        params: { header: { "Idempotency-Key": key } },
        body: { eventId, seatIds },
      });
      if (!data) {
        const taken = new Set(error?.seatIds ?? []);
        setConflicts(taken);
        setSelected((prev) => new Set([...prev].filter((id) => !taken.has(id))));
        throw new Error(error?.detail ?? error?.title ?? "Помилка");
      }
      return data;
    },
    onSuccess: (data) => {
      refresh();
      void navigate(`/orders/${data.id}`);
    },
    onError: refresh,
  });

  if (event.isPending || map.isPending) return <p>Завантаження…</p>;
  if (event.isError) return <p role="alert">{event.error.message}</p>;
  if (map.isError) return <p role="alert">{map.error.message}</p>;

  const total = map.data.seats.filter((s) => selected.has(s.id)).reduce((sum, s) => sum + s.price.amount, 0);

  function toggle(id: string) {
    setConflicts(new Set());
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 10) next.add(id);
      return next;
    });
  }

  return (
    <section>
      <h2>{event.data.title}</h2>
      <p>Вільних місць: {event.data.availableSeats}</p>
      <SeatMap seats={map.data.seats} selected={selected} conflicts={conflicts} onToggle={toggle} />
      <p>Обрано: {selected.size}, сума: {(total / 100).toFixed(2)} грн</p>
      {order.isError && <p role="alert">{order.error.message}</p>}
      {user ? (
        <button
          type="button"
          disabled={selected.size === 0 || order.isPending}
          // ключ народжується тут: один на натискання, спільний для всіх повторів
          onClick={() => order.mutate({ seatIds: [...selected], key: crypto.randomUUID() })}
        >
          Замовити
        </button>
      ) : (
        <Link to="/login">Увійдіть, щоб замовити</Link>
      )}
    </section>
  );
}
