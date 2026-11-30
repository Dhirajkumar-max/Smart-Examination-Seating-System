import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { seatKey } from '@/api/normalize';

/**
 * Seating grid for one room: rows of benches, each bench holding several seats.
 *
 * Occupied seats are rendered as status only — never with a student's details.
 * Pass `onSelect` to make cells clickable (used when an administrator picks a seat).
 */
export default function SeatMap({
  rows = 0,
  benchesPerRow = 0,
  seatsPerBench = 0,
  seats = [],
  highlightKey = null,
  selectedKey = null,
  onSelect,
  allowOccupiedClick = false,
  showLegend = true,
  dense = false,
  className,
}) {
  const occupied = useMemo(() => new Set(seats.filter((seat) => seat.occupied).map((seat) => seat.key)), [seats]);
  const known = useMemo(() => new Set(seats.map((seat) => seat.key)), [seats]);

  if (!rows || !benchesPerRow || !seatsPerBench) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-10 text-center">
        <p className="text-sm font-medium text-slate-600">Seating layout not available</p>
        <p className="mt-1 text-xs text-slate-500">This room has no rows, benches or seat positions configured yet.</p>
      </div>
    );
  }

  const seatClass = (key, isOccupied) => {
    if (key === highlightKey) {
      return 'bg-gradient-to-br from-indigo-500 via-blue-600 to-indigo-600 text-white ring-2 ring-indigo-300 shadow-lg shadow-indigo-500/30 animate-seat-glow';
    }
    if (key === selectedKey) return 'bg-teal-500 text-white ring-2 ring-teal-200 shadow-md shadow-teal-500/25';
    if (isOccupied) return 'bg-slate-200 text-slate-500';
    if (!known.has(key)) return 'border border-dashed border-slate-200 bg-slate-50 text-slate-300';
    return 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-400 hover:bg-indigo-50';
  };

  const interactive = typeof onSelect === 'function';

  return (
    <div className={cn('space-y-3', className)}>
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-full flex-col gap-2.5">
          {Array.from({ length: rows }).map((_, rowIndex) => {
            const row = rowIndex + 1;
            return (
              <div key={row} className="flex items-center gap-3">
                <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-500">
                  R{row}
                </span>
                <div className="flex items-center gap-2">
                  {Array.from({ length: benchesPerRow }).map((__, benchIndex) => {
                    const bench = benchIndex + 1;
                    return (
                      <div key={bench} className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-1.5">
                        {Array.from({ length: seatsPerBench }).map((___, seatIndex) => {
                          const seat = seatIndex + 1;
                          const key = seatKey(row, bench, seat);
                          const isOccupied = occupied.has(key);
                          const blocked = isOccupied && !allowOccupiedClick;
                          const label = `Row ${row}, bench ${bench}, seat ${seat}`;
                          const state = isOccupied ? 'occupied' : 'available';
                          if (!interactive || blocked) {
                            return (
                              <span
                                key={key}
                                title={`${label} — ${key === highlightKey ? 'your seat' : state}`}
                                aria-label={`${label}, ${key === highlightKey ? 'assigned seat' : state}`}
                                className={cn(
                                  'flex items-center justify-center rounded-lg text-[11px] font-semibold transition-colors',
                                  dense ? 'h-7 w-7' : 'h-9 w-9',
                                  seatClass(key, isOccupied),
                                )}
                              >
                                {key === highlightKey ? '★' : seat}
                              </span>
                            );
                          }
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => onSelect({ key, row, bench, seat, occupied: isOccupied })}
                              title={`${label} — ${state}`}
                              aria-label={`${label}, ${state}`}
                              aria-pressed={selectedKey === key || highlightKey === key}
                              className={cn(
                                'flex items-center justify-center rounded-lg text-[11px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-1',
                                dense ? 'h-7 w-7' : 'h-9 w-9',
                                seatClass(key, isOccupied),
                              )}
                            >
                              {key === highlightKey ? '★' : seat}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showLegend && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-gradient-to-br from-indigo-500 to-blue-600" aria-hidden="true" />
            {highlightKey ? 'Your seat' : 'Assigned seat'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-slate-200 bg-white" aria-hidden="true" />
            Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-slate-200" aria-hidden="true" />
            Occupied
          </span>
          {selectedKey && (
            <span className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded bg-teal-500" aria-hidden="true" />
              Selected
            </span>
          )}
          <span className="ml-auto text-slate-400">Row · bench · seat numbering shown as configured on your backend</span>
        </div>
      )}
    </div>
  );
}