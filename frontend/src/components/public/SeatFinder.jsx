import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Armchair,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Hash,
  Loader2,
  MonitorCheck,
  RefreshCw,
  ScanSearch,
  SearchX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/api/endpoints';
import { asList, asRecord, normalizeSeats, num, pick, seatGeometry, seatKey } from '@/api/normalize';
import { DEMO_EXAMS, DEMO_ROOMS, demoAvailableSeats, demoSeatLookup } from '@/api/demoData';
import { useApiConfig } from '@/context/ApiProvider';
import { useApiQuery } from '@/hooks/useApiQuery';
import { daysUntil, formatDate, relativeLabel } from '@/lib/format';
import SeatMap from '@/components/seatmap/SeatMap';
import EmptyState from '@/components/common/EmptyState';
import { cn } from '@/lib/utils';

/**
 * Public seat lookup. Talks to GET /exams/{exam_id}/student-seat and renders the
 * student's own position plus a room chart that never exposes other students' data.
 */
export default function SeatFinder({ variant = 'public', className }) {
  const { liveAvailable, demoMode } = useApiConfig();

  const examsQuery = useApiQuery(() => api.listExams(), [], { demo: () => DEMO_EXAMS });
  const exams = useMemo(() => asList(examsQuery.data), [examsQuery.data]);

  const [examId, setExamId] = useState('');
  const [enrollment, setEnrollment] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [search, setSearch] = useState(null);
  const [state, setState] = useState({ status: 'idle', result: null, error: null, isDemo: false });

  /* Default to the nearest upcoming examination. */
  useEffect(() => {
    if (examId || !exams.length) return;
    const upcoming = exams.filter((exam) => {
      const days = daysUntil(pick(exam, ['exam_date', 'date'], ''));
      return days === null || days >= 0;
    });
    const pool = upcoming.length ? upcoming : exams;
    const sorted = [...pool].sort((a, b) =>
      String(pick(a, ['exam_date', 'date'], '')).localeCompare(String(pick(b, ['exam_date', 'date'], ''))),
    );
    setExamId(String(pick(sorted[0], ['id', 'exam_id'], '')));
  }, [exams, examId]);

  const runSearch = useCallback(
    async (query) => {
      setState({ status: 'loading', result: null, error: null, isDemo: false });

      if (!liveAvailable) {
        const demo = demoSeatLookup(query.examId, query.enrollment);
        setState({ status: demo ? 'success' : 'empty', result: demo, error: null, isDemo: !!demo });
        return;
      }

      try {
        const data = await api.findStudentSeat(query.examId, query.enrollment);
        const record = asRecord(data);
        const found = record && Object.keys(record).length ? record : null;
        setState({ status: found ? 'success' : 'empty', result: found, error: null, isDemo: false });
      } catch (error) {
        if (error?.status === 404) {
          setState({ status: 'empty', result: null, error: null, isDemo: false });
          return;
        }
        const demo = demoSeatLookup(query.examId, query.enrollment);
        setState({ status: demo ? 'success' : 'empty', result: demo, error, isDemo: !!demo });
      }
    },
    [liveAvailable],
  );

  useEffect(() => {
    if (search) runSearch(search);
  }, [search, runSearch]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const value = enrollment.trim();
    if (!examId) {
      setFieldError('Choose the examination you are appearing for.');
      return;
    }
    if (!value) {
      setFieldError('Enter your enrollment number.');
      return;
    }
    if (value.length < 3) {
      setFieldError('Enrollment numbers are at least 3 characters long.');
      return;
    }
    if (!/^[A-Za-z0-9/-]+$/.test(value)) {
      setFieldError('Use only letters, numbers, hyphens or slashes — no spaces.');
      return;
    }
    setFieldError('');
    setSearch({ examId, enrollment: value, at: Date.now() });
  };

  const selectedExam = exams.find((exam) => String(pick(exam, ['id', 'exam_id'])) === String(examId)) || null;
  const result = state.result;

  const examInfo = result && result.exam && typeof result.exam === 'object' ? result.exam : {};
  const examName = pick(result, ['exam_name', 'exam_title'], pick(examInfo, ['name'], selectedExam ? pick(selectedExam, ['name', 'exam_name']) : ''));
  const subject = pick(result, ['subject', 'subject_name'], pick(examInfo, ['subject'], selectedExam ? pick(selectedExam, ['subject']) : ''));
  const examDate = pick(result, ['exam_date', 'date'], pick(examInfo, ['exam_date', 'date'], selectedExam ? pick(selectedExam, ['exam_date', 'date']) : ''));
  const shift = pick(result, ['shift', 'exam_shift'], pick(examInfo, ['shift'], selectedExam ? pick(selectedExam, ['shift']) : ''));
  const startTime = pick(result, ['start_time'], pick(examInfo, ['start_time'], selectedExam ? pick(selectedExam, ['start_time']) : ''));
  const endTime = pick(result, ['end_time'], pick(examInfo, ['end_time'], selectedExam ? pick(selectedExam, ['end_time']) : ''));
  const studentName = pick(result, ['student_name', 'name', 'full_name'], '');
  const rollNumber = pick(result, ['roll_number', 'roll_no', 'roll'], '');
  const building = pick(result, ['building', 'building_name', 'hall', 'block'], '');
  const roomNumber = pick(result, ['room_number', 'room', 'room_name'], '');
  const roomId = pick(result, ['room_id', 'roomId'], '');
  const row = num(pick(result, ['row_number', 'row_no', 'row'], null), 0);
  const bench = num(pick(result, ['bench_number', 'bench_no', 'bench'], null), 0);
  const seat = num(pick(result, ['seat_number', 'seat_no', 'seat', 'seat_position'], null), 0);
  const highlightKey = row && bench && seat ? seatKey(row, bench, seat) : null;

  const success = state.status === 'success';

  const roomsQuery = useApiQuery(() => api.listRooms(), [], { demo: () => DEMO_ROOMS, enabled: success });
  const seatsQuery = useApiQuery(() => api.getAvailableSeats(roomId, examId), [roomId, examId], {
    demo: () => demoAvailableSeats(roomId, examId),
    enabled: success && !!roomId && !!examId,
  });

  const availableSeats = useMemo(() => normalizeSeats(asList(seatsQuery.data)), [seatsQuery.data]);

  const geometry = useMemo(() => {
    const rooms = asList(roomsQuery.data);
    const room =
      rooms.find((item) => String(pick(item, ['id', 'room_id'])) === String(roomId)) ||
      rooms.find((item) => String(pick(item, ['room_number', 'room', 'room_name'])) === String(roomNumber)) ||
      {};
    const derived = seatGeometry(availableSeats);
    return {
      rows: Math.max(derived.rows, num(pick(result, ['rows', 'total_rows', 'room_rows'], pick(room, ['rows', 'total_rows'], null)), 0), row),
      benchesPerRow: Math.max(
        derived.benchesPerRow,
        num(pick(result, ['benches_per_row', 'total_benches'], pick(room, ['benches_per_row', 'total_benches'], null)), 0),
        bench,
      ),
      seatsPerBench: Math.max(
        derived.seatsPerBench,
        num(pick(result, ['seats_per_bench'], pick(room, ['seats_per_bench'], null)), 0),
        seat,
      ),
    };
  }, [roomsQuery.data, availableSeats, result, roomId, roomNumber, row, bench, seat]);

  /** Full room grid; seats missing from the available list are occupied (status only). */
  const chartSeats = useMemo(() => {
    if (!availableSeats.length) return [];
    const free = new Set(availableSeats.map((item) => item.key));
    const list = [];
    for (let r = 1; r <= geometry.rows; r += 1) {
      for (let b = 1; b <= geometry.benchesPerRow; b += 1) {
        for (let s = 1; s <= geometry.seatsPerBench; s += 1) {
          const key = seatKey(r, b, s);
          list.push({ key, row: r, bench: b, seat: s, occupied: !free.has(key) });
        }
      }
    }
    return list;
  }, [availableSeats, geometry]);

  const details = [
    { label: 'Examination', value: examName || '—', icon: MonitorCheck, wide: true },
    { label: 'Date', value: examDate ? `${formatDate(examDate)}${relativeLabel(examDate) ? ` · ${relativeLabel(examDate)}` : ''}` : '—', icon: CalendarDays },
    { label: 'Shift', value: [shift, startTime && endTime ? `${startTime} – ${endTime}` : startTime].filter(Boolean).join(' · ') || '—', icon: Clock },
    { label: 'Building', value: building || '—', icon: Building2 },
    { label: 'Room', value: roomNumber || '—', icon: Armchair },
    { label: 'Bench · Row', value: bench && row ? `Bench ${bench} · Row ${row}` : '—', icon: Hash },
  ];

  return (
    <section id="find-seat" className={cn('scroll-mt-24 border-b border-slate-100 bg-gradient-to-b from-white to-slate-50', className)}>
      <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600">Seat finder</span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Where are you sitting?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Choose your examination and enter your enrollment number. Your seat position appears instantly, with a chart of the room so
            you can walk straight to it.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-8 rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-lg shadow-slate-900/5 backdrop-blur-sm sm:p-6"
        >
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr_auto] lg:items-end">
            <div className="space-y-2">
              <Label htmlFor="seat-exam">Examination</Label>
              <Select value={examId} onValueChange={setExamId}>
                <SelectTrigger id="seat-exam" className="h-12 w-full border-slate-200 bg-white text-left">
                  <SelectValue placeholder={examsQuery.loading ? 'Loading examinations…' : 'Select an examination'} />
                </SelectTrigger>
                <SelectContent>
                  {exams.map((exam) => {
                    const id = String(pick(exam, ['id', 'exam_id']));
                    return (
                      <SelectItem key={id} value={id}>
                        {[pick(exam, ['name', 'exam_name', 'subject'], 'Examination'), formatDate(pick(exam, ['exam_date', 'date']))]
                          .filter(Boolean)
                          .join(' · ')}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {!examsQuery.loading && !exams.length && (
                <p className="text-xs text-slate-500">No examinations were returned by the backend yet.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="seat-enrollment">Enrollment number</Label>
              <Input
                id="seat-enrollment"
                value={enrollment}
                onChange={(event) => {
                  setEnrollment(event.target.value);
                  if (fieldError) setFieldError('');
                }}
                placeholder="e.g. 2022CSE001"
                autoComplete="off"
                inputMode="text"
                aria-invalid={!!fieldError}
                aria-describedby={fieldError ? 'seat-error' : undefined}
                className="h-12 border-slate-200 bg-white font-mono tracking-wide"
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={state.status === 'loading'}
              className="h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-7 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition-transform hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
            >
              {state.status === 'loading' ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              ) : (
                <ScanSearch className="h-4 w-4" />
              )}
              Find my seat
            </Button>
          </div>

          {fieldError && (
            <p id="seat-error" role="alert" className="mt-3 flex items-center gap-1.5 text-sm font-medium text-rose-600">
              <AlertCircle className="h-4 w-4" />
              {fieldError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-500" />
              Enrollment numbers are matched exactly as stored
            </span>
            {demoMode && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                Demo data active — not live records
              </span>
            )}
          </div>
        </form>

        <div className="mt-8">
          {state.status === 'idle' && (
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { title: 'Your examination', description: 'Date, shift and reporting time for the paper you selected.' },
                { title: 'Your exact position', description: 'Building, room, bench, row and seat number.' },
                { title: 'A chart of the hall', description: 'See your seat highlighted inside the room layout.' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-5">
                  <p className="font-display text-sm font-semibold text-slate-800">{item.title}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{item.description}</p>
                </div>
              ))}
            </div>
          )}

          {state.status === 'loading' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.25fr]">
              <div className="animate-pulse rounded-3xl border border-slate-200/80 bg-white p-6 motion-reduce:animate-none">
                <span className="block h-4 w-32 rounded bg-slate-200" />
                <span className="mt-3 block h-3 w-48 rounded bg-slate-100" />
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <span key={index} className="block h-16 rounded-xl bg-slate-100" />
                  ))}
                </div>
              </div>
              <div className="animate-pulse rounded-3xl border border-slate-200/80 bg-white p-6 motion-reduce:animate-none">
                <span className="block h-4 w-40 rounded bg-slate-200" />
                <div className="mt-5 space-y-2.5">
                  {Array.from({ length: 4 }).map((_, rowIndex) => (
                    <div key={rowIndex} className="flex gap-2">
                      {Array.from({ length: 3 }).map((__, benchIndex) => (
                        <span key={benchIndex} className="h-11 flex-1 rounded-xl bg-slate-100" />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {state.status === 'empty' && (
            <div className="rounded-3xl border border-slate-200/80 bg-white">
              <EmptyState
                icon={SearchX}
                title="No seat found for that enrollment number"
                description={`We could not find an allocation for "${search?.enrollment || ''}" in ${
                  examName || 'the selected examination'
                }. Check the number for typos, make sure the right examination is selected, and contact the examination cell if you believe a seat should have been allocated.`}
                action={
                  <Button variant="outline" className="border-slate-200" onClick={() => setSearch(null)}>
                    <RefreshCw className="h-4 w-4" />
                    Try another number
                  </Button>
                }
              />
            </div>
          )}

          {success && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
              <div className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm motion-reduce:animate-none">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/25">
                      <Armchair className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-lg font-bold text-slate-900">Seat found</p>
                      <p className="text-xs text-slate-500">
                        {studentName ? `${studentName}${rollNumber ? ` · ${rollNumber}` : ''}` : 'Allocation record from the examination cell'}
                      </p>
                    </div>
                  </div>
                  {state.isDemo && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                      Demo data
                    </span>
                  )}
                </div>

                <div className="mt-6 flex items-end justify-between rounded-2xl bg-slate-900 p-5 text-white">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">Seat number</p>
                    <p className="font-display text-4xl font-bold leading-none">{seat || '—'}</p>
                  </div>
                  <p className="text-right text-sm text-white/70">
                    Bench {bench || '—'}
                    <br />
                    Row {row || '—'}
                  </p>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3">
                  {details.map(({ label, value, icon: Icon, wide }) => (
                    <div key={label} className={cn('rounded-xl border border-slate-100 bg-slate-50/70 p-3.5', wide && 'col-span-2')}>
                      <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </dt>
                      <dd className="mt-1.5 text-sm font-semibold text-slate-800">{value}</dd>
                    </div>
                  ))}
                </dl>

                {!state.isDemo && (
                  <p className="mt-4 text-xs leading-relaxed text-slate-500">
                    Position shown exactly as stored against your enrollment number. Enrollment numbers are never altered by this
                    interface.
                  </p>
                )}
              </div>

              <div className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm motion-reduce:animate-none" style={{ animationDelay: '80ms' }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-base font-semibold text-slate-900">Your room at a glance</p>
                    <p className="text-xs text-slate-500">
                      {[building, roomNumber].filter(Boolean).join(' · ') || 'Room layout'}
                    </p>
                  </div>
                  {seatsQuery.loading && (
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
                      Loading layout
                    </span>
                  )}
                </div>

                <div className="mt-5">
                  <SeatMap
                    rows={geometry.rows}
                    benchesPerRow={geometry.benchesPerRow}
                    seatsPerBench={geometry.seatsPerBench}
                    seats={chartSeats}
                    highlightKey={highlightKey}
                  />
                </div>

                <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-500">
                  Occupied seats are shown by status only — no other student's name, roll number or enrollment number is ever displayed
                  here.
                </p>
              </div>
            </div>
          )}

          {state.error && (
            <div
              role="alert"
              className="mt-6 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="text-sm font-semibold text-rose-900">The backend could not complete this lookup</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-rose-800/90">
                    {state.error.message} {state.isDemo && 'A labelled demo result is shown so the interface can still be previewed.'}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 border-rose-200 bg-white text-rose-700 hover:bg-white"
                onClick={() => search && runSearch(search)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}