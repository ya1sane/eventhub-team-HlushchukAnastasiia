import type { Problem } from "@eventhub/contracts";

export function EventListSkeleton() {
  return (
    <ul className="event-list" aria-busy="true" aria-label="Завантаження">
      {[0, 1, 2].map((i) => (
        <li key={i} className="skeleton">
          <span className="skeleton__line skeleton__line--title" />
          <span className="skeleton__line" />
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({ hasFilters, onReset }: { hasFilters: boolean; onReset: () => void }) {
  return (
    <div className="state state--empty">
      <p>{hasFilters ? "За цими фільтрами подій не знайдено." : "Подій поки немає."}</p>
      {hasFilters && (
        <button type="button" onClick={onReset}>
          Скинути фільтри
        </button>
      )}
    </div>
  );
}

export function titleOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "title" in error) {
    return String((error as Problem).title);
  }
  return "Не вдалося завантажити дані";
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <p>{titleOf(error)}</p>
      <button type="button" onClick={onRetry}>
        Спробувати ще раз
      </button>
    </div>
  );
}
