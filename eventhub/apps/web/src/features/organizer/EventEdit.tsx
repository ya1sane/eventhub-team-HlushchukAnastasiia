import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { eventKeys, organizerKeys } from "../../api/keys";

export function EventEdit() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState<string | null>(null);
  const params = { path: { eventId: id } };

  const event = useQuery({
    queryKey: organizerKeys.one(id),
    queryFn: async () => {
      const { data, error } = await api.GET("/organizer/events/{eventId}", { params });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async (value: string) => {
      const { data, error } = await api.PATCH("/organizer/events/{eventId}", { params, body: { title: value } });
      if (!data) throw new Error(error?.title ?? "Помилка");
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
      void qc.invalidateQueries({ queryKey: organizerKeys.all });
      void navigate("/organizer");
    },
  });

  if (event.isPending) return <p>Завантаження…</p>;
  if (event.isError) return <p role="alert">{event.error.message}</p>;

  return (
    <form
      className="auth"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(title ?? event.data.title);
      }}
    >
      <h2>Редагування події</h2>
      <input value={title ?? event.data.title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
      {save.isError && <p role="alert">{save.error.message}</p>}
      <button type="submit" disabled={save.isPending}>Зберегти</button>
    </form>
  );
}
