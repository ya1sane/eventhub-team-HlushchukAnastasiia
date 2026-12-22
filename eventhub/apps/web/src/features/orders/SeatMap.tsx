import type { Seat } from "@eventhub/contracts";

interface Props {
  seats: Seat[];
  selected: Set<string>;
  conflicts: Set<string>;
  onToggle: (id: string) => void;
}

export function SeatMap({ seats, selected, conflicts, onToggle }: Props) {
  const rows = [...new Set(seats.map((s) => s.rowLabel))];
  return (
    <div className="seat-map">
      {rows.map((row) => (
        <div key={row} className="seat-row">
          <span>{row}</span>
          {seats
            .filter((s) => s.rowLabel === row)
            .map((s) => (
              <button
                key={s.id}
                type="button"
                className={`seat${selected.has(s.id) ? " seat--selected" : ""}${conflicts.has(s.id) ? " seat--conflict" : ""}`}
                disabled={!s.available}
                aria-pressed={selected.has(s.id)}
                onClick={() => onToggle(s.id)}
              >
                {s.number}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
