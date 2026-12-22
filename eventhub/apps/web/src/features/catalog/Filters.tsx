import { useEffect, useRef, useState } from "react";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useCatalogFilters } from "./useCatalogFilters";

const CITIES = ["Вінниця", "Дніпро", "Київ", "Львів", "Одеса", "Харків"];

export function Filters() {
  const { filters, setFilter, reset, isEmpty } = useCatalogFilters();

  // Поле вводу має власний текст, інакше кожна літера писала б в історію.
  // Затримка стоїть ПЕРЕД оновленням ключа (тут), а не в queryFn: queryFn не
  // викликається, поки ключ не змінився, тож пауза всередині нього лише
  // відкладала б відповідь, а запит на кожну літеру усе одно створювався б.
  const [text, setText] = useState(filters.q ?? "");
  const debounced = useDebouncedValue(text.trim(), 400);
  const pushed = useRef(filters.q ?? "");

  useEffect(() => {
    if (debounced !== pushed.current) {
      pushed.current = debounced;
      setFilter("q", debounced || undefined);
    }
  }, [debounced, setFilter]);

  // зміна адреси ззовні (кнопка «назад», скидання) оновлює поле
  useEffect(() => {
    if ((filters.q ?? "") !== pushed.current) {
      pushed.current = filters.q ?? "";
      setText(filters.q ?? "");
    }
  }, [filters.q]);

  return (
    <form className="filters" onSubmit={(e) => e.preventDefault()}>
      <input
        type="search"
        placeholder="Пошук за назвою"
        aria-label="Пошук за назвою"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="filters__cities" role="group" aria-label="Місто">
        {CITIES.map((city) => (
          <button
            key={city}
            type="button"
            aria-pressed={filters.city === city}
            className={filters.city === city ? "chip chip--on" : "chip"}
            onClick={() => setFilter("city", filters.city === city ? undefined : city)}
          >
            {city}
          </button>
        ))}
      </div>
      <label className="filters__date">
        Від
        <input
          type="date"
          value={filters.from ?? ""}
          onChange={(e) => setFilter("from", e.target.value || undefined)}
        />
      </label>
      {!isEmpty && (
        <button type="button" className="link" onClick={reset}>
          Скинути
        </button>
      )}
    </form>
  );
}
