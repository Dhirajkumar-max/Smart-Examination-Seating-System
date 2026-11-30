import React, { useEffect, useMemo, useState } from 'react';
import { DoorOpen } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, normalizeSeats, seatGeometry } from '@/api/normalize';
import { demoAvailableSeats } from '@/api/demoData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import SeatMap from '@/components/seatmap/SeatMap';
import EmptyState from '@/components/common/EmptyState';
import ExamSelect from '@/components/admin/ExamSelect';

/**
 * Shows one room's free seat positions for a chosen examination.
 * Seats come from GET /rooms/{room_id}/available-seats?exam_id=…
 */
export default function RoomSeatsDialog({ room, open, onOpenChange, examOptions = [], examsLoading = false }) {
  const [examId, setExamId] = useState('');

  useEffect(() => {
    if (!open) setExamId('');
  }, [open]);

  const query = useApiQuery(() => api.getAvailableSeats(room?.id, examId), [room?.id, examId], {
    demo: () => demoAvailableSeats(room?.id, examId),
    enabled: !!room && !!examId,
  });

  const availableSeats = useMemo(() => normalizeSeats(asList(query.data)), [query.data]);
  const freeKeys = useMemo(() => new Set(availableSeats.map((seat) => seat.key)), [availableSeats]);

  const geometry = useMemo(() => {
    const derived = seatGeometry(availableSeats);
    return {
      rows: Math.max(derived.rows, room?.rows || 0),
      benchesPerRow: Math.max(derived.benchesPerRow, room?.benches || 0),
      seatsPerBench: Math.max(derived.seatsPerBench, room?.perBench || 0),
    };
  }, [availableSeats, room]);

  /** Full room grid; anything missing from the available list counts as occupied. */
  const chartSeats = useMemo(() => {
    if (!availableSeats.length) return [];
    const list = [];
    for (let row = 1; row <= geometry.rows; row += 1) {
      for (let bench = 1; bench <= geometry.benchesPerRow; bench += 1) {
        for (let seat = 1; seat <= geometry.seatsPerBench; seat += 1) {
          const key = `${row}-${bench}-${seat}`;
          list.push({ key, row, bench, seat, occupied: !freeKeys.has(key) });
        }
      }
    }
    return list;
  }, [availableSeats, freeKeys, geometry]);

  const configured = geometry.rows * geometry.benchesPerRow * geometry.seatsPerBench;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl rounded-2xl border-slate-200">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {room ? `${[room.building, room.number].filter(Boolean).join(' · ')} — available seats` : 'Available seats'}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            GET <span className="font-mono text-[11px]">/rooms/{room?.id}/available-seats?exam_id=…</span>
          </DialogDescription>
        </DialogHeader>

        <ExamSelect id="room-exam" value={examId} onChange={setExamId} options={examOptions} loading={examsLoading} label="Examination" />

        <div className="min-h-[220px]">
          {!examId && (
            <EmptyState
              icon={DoorOpen}
              title="Choose an examination"
              description="Available seats are calculated per examination, so pick one to see this room's free positions."
            />
          )}

          {examId && query.loading && (
            <div className="animate-pulse space-y-2.5 motion-reduce:animate-none" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, rowIndex) => (
                <div key={rowIndex} className="flex gap-2">
                  {Array.from({ length: 3 }).map((__, cell) => (
                    <span key={cell} className="h-11 flex-1 rounded-xl bg-slate-100" />
                  ))}
                </div>
              ))}
            </div>
          )}

          {examId && !query.loading && query.error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-800">{query.error.message}</div>
          )}

          {examId && !query.loading && !query.error && (
            <>
              <SeatMap
                rows={geometry.rows}
                benchesPerRow={geometry.benchesPerRow}
                seatsPerBench={geometry.seatsPerBench}
                seats={chartSeats}
              />
              <p className="mt-3 text-xs text-slate-500">
                {availableSeats.length} available seat(s) of {configured} configured positions.
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}