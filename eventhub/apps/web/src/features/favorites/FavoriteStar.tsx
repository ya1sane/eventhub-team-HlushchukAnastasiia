import { useFavorites, useToggleFavorite } from "./useFavorites";

export function FavoriteStar({ eventId }: { eventId: string }) {
  const favorites = useFavorites();
  const toggle = useToggleFavorite();
  const on = favorites.has(eventId);

  return (
    <button
      type="button"
      className={on ? "star star--on" : "star"}
      aria-pressed={on}
      aria-label={on ? "Прибрати з обраного" : "Додати до обраного"}
      onClick={() => toggle.mutate({ eventId, on: !on })}
    >
      {on ? "★" : "☆"}
    </button>
  );
}
