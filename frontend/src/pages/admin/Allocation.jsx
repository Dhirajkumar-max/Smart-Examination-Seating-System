import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Armchair, CheckCircle2, Loader2, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, asRecord, countValue, num, pick } from '@/api/normalize';
import { DEMO_ROOMS, demoAllocations, demoAvailableSeats, demoPreview } from '@/api/demoData';
import { useApiConfig } from '@/context/ApiProvider';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';
import DataTable from '@/components/common/DataTable';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import StatCard from '@/components/common/StatCard';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import ExamSelect from '@/components/admin/ExamSelect';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const MAX_ROOMS_PER_RUN = 12;

export default function Allocation() {
  const { toast } = useToast();
  const { demoMode } = useApiConfig();
  const { pushActivity } = useAdminSession();
  const { exams, options, defaultExamId, loading: examsLoading } = useExams();

  const [examId, setExamId] = useState('');
  const [selected, setSelected] = useState([]);
  const [seatInfo, setSeatInfo] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [allocating, setAllocating] = useState(false);
  const [allocateResult, setAllocateResult] = useState(null);

  /* Deep link from the dashboard: /admin/allocation?exam=<id> */
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const requested = urlParams.get('exam');
    if (requested) setExamId(requested);
  }, []);

  useEffect(() => {
    if (!examId && defaultExamId) setExamId(defaultExamId);
  }, [defaultExamId, examId]);

  const roomsQuery = useApiQuery(() => api.listRooms(), [], { demo: () => DEMO_ROOMS });
  const previewQuery = useApiQuery(() => api.getAllocationPreview(examId), [examId], {
    demo: () => demoPreview(examId),
    enabled: !!examId,
  });
  const allocationsQuery = useApiQuery(() => api.getAllocations(examId), [examId], {
    demo: () => demoAllocations(examId),
    enabled: !!examId,
  });

  const preview = useMemo(() => asRecord(previewQuery.data) || {}, [previewQuery.data]);
  const allocations = useMemo(() => asList(allocationsQuery.data), [allocationsQuery.data]);
  const selectedExam = exams.find((exam) => String(pick(exam, ['id', 'exam_id'], '')) === String(examId)) || null;

  const rooms = useMemo(
    () =>
      asList(roomsQuery.data).map((room, index) => {
        const id = String(pick(room, ['id', 'room_id'], `room-${index}`));
        const number = pick(room, ['room_number', 'room', 'room_name'], id);
        const building = pick(room, ['building', 'building_name', 'block'], '');
        const configured = num(pick(room, ['capacity', 'total_seats'], null), 0);
        const derived = num(room.rows, 0) * num(room.benches_per_row, 0) * num(room.seats_per_bench, 0);
        return { id, number: String(number), building: String(building), capacity: configured || derived };
      }),
    [roomsQuery.data],
  );

  const totalCapacity = num(
    pick(preview, ['total_capacity', 'capacity', 'total_seats'], null),
    rooms.reduce((sum, room) => sum + room.capacity, 0),
  );
  const allocatedSeats = num(pick(preview, ['allocated_seats', 'allocated', 'allocated_count'], null), allocations.length);
  const availableSeats = num(
    pick(preview, ['available_seats', 'total_available', 'free_seats'], null),
    Math.max(0, totalCapacity - allocatedSeats),
  );
  const candidatesToSeat = num(pick(preview, ['total_students', 'students', 'pending_students', 'unallocated'], null), 0);

  const loadSeatInfo = async (roomId) => {
    setSeatInfo((prev) => ({ ...prev, [roomId]: { loading: true, count: null, error: null } }));
    if (demoMode) {
      const available = demoAvailableSeats(roomId, examId);
      setSeatInfo((prev) => ({ ...prev, [roomId]: { loading: false, count: available.length, error: null } }));
      return;
    }
    try {
      const data = await api.getAvailableSeats(roomId, examId);
      setSeatInfo((prev) => ({ ...prev, [roomId]: { loading: false, count: asList(data).length, error: null } }));
    } catch (error) {
      setSeatInfo((prev) => ({ ...prev, [roomId]: { loading: false, count: null, error: error.message } }));
    }
  };

  const toggleRoom = (roomId) => {
    const isSelected = selected.includes(roomId);
    if (!isSelected && selected.length >= MAX_ROOMS_PER_RUN) {
      toast({ variant: 'destructive', title: 'Room limit reached', description: `Select up to ${MAX_ROOMS_PER_RUN} rooms in one allocation run.` });
      return;
    }
    setSelected((prev) => (isSelected ? prev.filter((id) => id !== roomId) : [...prev, roomId]));
    if (!isSelected && !seatInfo[roomId]) loadSeatInfo(roomId);
  };

  const selectedFreeSeats = selected.reduce((sum, id) => sum + (seatInfo[id]?.count || 0), 0);

  const runAllocation = async () => {
    setAllocating(true);
    try {
      const result = await api.allocate(examId, { room_ids: selected });
      setAllocateResult(result);
      pushActivity(`Ran allocation for ${selected.length} room(s) — ${pick(selectedExam, ['name', 'exam_name'], 'examination')}`);
      toast({ title: 'Allocation completed', description: `${selected.length} room(s) were sent to your allocation endpoint.` });
      setConfirmOpen(false);
      allocationsQuery.reload();
      previewQuery.reload();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Allocation failed', description: error.message });
    } finally {
      setAllocating(false);
    }
  };

  const allocationSummary = useMemo(() => {
    if (!allocateResult) return '';
    if (typeof allocateResult === 'string') return allocateResult;
    const placed = countValue(allocateResult, ['allocated', 'created', 'allocated_count', 'count'], null);
    const skipped = countValue(allocateResult, ['unallocated', 'skipped', 'failed'], null);
    const message = pick(allocateResult, ['message', 'detail', 'status'], '');
    return [placed !== null ? `${placed} seat(s) allocated` : null, skipped !== null ? `${skipped} not placed` : null, message || null]
      .filter(Boolean)
      .join(' · ');
  }, [allocateResult]);


  const allocationRows = useMemo(
    () =>
      allocations.map((item, index) => {
        // Backend may return room as an object instead of a string
        const roomData =
          item.room && typeof item.room === 'object'
            ? item.room
            : {};

        const roomValue =
          item.room_number ??
          item.room_name ??
          (typeof item.room === 'string' ? item.room : '') ??
          pick(roomData, ['room_number', 'room_name', 'name'], '');

        const buildingValue =
          item.building ??
          item.building_name ??
          pick(roomData, ['building', 'building_name'], '');

        return {
          id: String(pick(item, ['id', 'allocation_id'], `allocation-${index}`)),
          name: pick(item, ['student_name', 'name', 'full_name'], '—'),
          enrollment: pick(item, ['enrollment_number', 'enrollment_no', 'enrollment'], ''),
          roll: pick(item, ['roll_number', 'roll_no', 'roll'], ''),
          building: typeof buildingValue === 'object' ? '' : String(buildingValue || ''),
          room: typeof roomValue === 'object' ? '' : String(roomValue || ''),
          row: pick(item, ['row_number', 'row_no', 'row'], ''),
          bench: pick(item, ['bench_number', 'bench_no', 'bench'], ''),
          seat: pick(item, ['seat_number', 'seat_no', 'seat', 'seat_position'], ''),
        };
      }),
    [allocations],
  );


  const columns = [
    { key: 'enrollment', header: 'Enrollment', render: (row) => <span className="font-mono text-[13px] text-slate-700">{row.enrollment || '—'}</span> },
    { key: 'roll', header: 'Roll number', render: (row) => <span className="font-mono text-[13px] text-slate-500">{row.roll || '—'}</span> },
    { key: 'name', header: 'Student', render: (row) => <span className="font-medium text-slate-800">{row.name}</span> },
    {
      key: 'room',
      header: 'Room',
      render: (row) => (
        <span className="whitespace-nowrap">
          {row.room || '—'}
          {row.building && <span className="block text-xs text-slate-500">{row.building}</span>}
        </span>
      ),
    },
    {
      key: 'position',
      header: 'Position',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-[13px] text-slate-700">
          {[row.row ? `R${row.row}` : '', row.bench ? `B${row.bench}` : '', row.seat ? `S${row.seat}` : ''].filter(Boolean).join(' · ') || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seating allocation"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Seating allocation' }]}
        description="Preview the capacity available for an examination, choose the halls, then trigger the allocation on your backend."
        actions={
          <Button
            variant="outline"
            className="rounded-xl border-slate-200"
            onClick={() => {
              previewQuery.reload();
              allocationsQuery.reload();
            }}
            disabled={previewQuery.loading || allocationsQuery.loading}
          >
            <RefreshCw className={`h-4 w-4 ${previewQuery.loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            Refresh
          </Button>
        }
      />

      <Panel title="Examination" description="Capacity and allocations are always calculated per examination.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-center">
          <ExamSelect value={examId} onChange={setExamId} options={options} loading={examsLoading} id="allocation-exam" />
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs leading-relaxed text-slate-600">
              {selectedExam
                ? `Allocating for ${pick(selectedExam, ['name', 'exam_name'], 'the selected examination')}${pick(selectedExam, ['exam_date', 'date'], '') ? ` on ${pick(selectedExam, ['exam_date', 'date'], '')}` : ''
                }.`
                : 'Select an examination to load its capacity preview.'}
            </p>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total capacity" value={totalCapacity} icon={Armchair} tone="brand" loading={previewQuery.loading} hint="Seats across all halls" />
        <StatCard label="Available seats" value={availableSeats} icon={CheckCircle2} tone="teal" loading={previewQuery.loading} hint="Still free in the selected examination" />
        <StatCard label="Already allocated" value={allocatedSeats} icon={Sparkles} tone="sky" loading={previewQuery.loading} hint="Seats already assigned" />
        <StatCard label="Candidates to seat" value={candidatesToSeat} icon={AlertTriangle} tone="amber" loading={previewQuery.loading} hint="Reported by the preview endpoint" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel
          title="Choose rooms"
          description={`Select up to ${MAX_ROOMS_PER_RUN} halls. Ticking a room asks your backend how many seats are still free for this examination.`}
          bodyClassName="p-0"
        >
          <ScrollArea className="max-h-[460px]">
            {roomsQuery.loading ? (
              <div className="space-y-3 p-5" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="animate-pulse rounded-xl border border-slate-100 p-3 motion-reduce:animate-none">
                    <span className="block h-3.5 w-40 rounded bg-slate-200" />
                    <span className="mt-2 block h-3 w-24 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <EmptyState
                icon={Armchair}
                title="No rooms configured"
                description="Create rooms and their benches first — allocation needs physical seats to hand out."
                action={
                  <Button asChild variant="outline" className="border-slate-200">
                    <Link to="/admin/rooms">Go to rooms</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {rooms.map((room) => {
                  const info = seatInfo[room.id];
                  const isSelected = selected.includes(room.id);
                  return (
                    <li key={room.id} className={cn('flex items-start gap-3 px-5 py-4 transition-colors', isSelected && 'bg-indigo-50/40')}>
                      <Checkbox
                        id={`room-${room.id}`}
                        checked={isSelected}
                        onCheckedChange={() => toggleRoom(room.id)}
                        disabled={!examId}
                        aria-label={`Select ${room.number}`}
                        className="mt-0.5"
                      />
                      <label htmlFor={`room-${room.id}`} className="flex-1 cursor-pointer">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-800">{room.number}</span>
                          <span className="text-xs text-slate-500">capacity {room.capacity}</span>
                        </span>
                        <span className="mt-0.5 block text-xs text-slate-500">{room.building || '—'}</span>
                        <span className="mt-1.5 block text-xs">
                          {info?.loading && (
                            <span className="flex items-center gap-1.5 text-slate-500">
                              <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" />
                              Checking available seats…
                            </span>
                          )}
                          {info && !info.loading && info.error && <span className="text-rose-600">{info.error}</span>}
                          {info && !info.loading && !info.error && (
                            <span className="font-semibold text-teal-700">
                              {info.count} seat(s) available{info.demo ? ' (demo)' : ''}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </ScrollArea>

          <div className="flex flex-col gap-3 border-t border-slate-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">
                {selected.length} room(s) selected · <span className="font-semibold text-slate-800">{selectedFreeSeats}</span> free seats
              </span>
              {selected.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setSelected([])} className="text-slate-500">
                  Clear selection
                </Button>
              )}
            </div>
            <Button
              onClick={() => setConfirmOpen(true)}
              disabled={!examId || selected.length === 0 || demoMode}
              className="h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600"
            >
              <Armchair className="h-4 w-4" />
              Run allocation
            </Button>
            {demoMode ? (
              <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-700">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Allocation writes records, so it stays disabled while the backend is unreachable and demo data is on screen. Connect your
                API to run it.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                Nothing is allocated until you confirm. Re-running an allocation is a write operation on your database — review the plan in
                Validation first if you are unsure.
              </p>
            )}
          </div>
        </Panel>

        <div className="space-y-6">
          {allocateResult && (
            <Alert className="rounded-xl border-teal-200 bg-teal-50">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              <AlertTitle className="text-teal-900">Allocation accepted by the backend</AlertTitle>
              <AlertDescription className="text-xs leading-relaxed text-teal-800">
                {allocationSummary}
                <details className="mt-2">
                  <summary className="cursor-pointer font-medium">Raw response</summary>
                  <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-white/70 p-2 text-[11px] text-slate-600">
                    {typeof allocateResult === 'string' ? allocateResult : JSON.stringify(allocateResult, null, 2)}
                  </pre>
                </details>
              </AlertDescription>
            </Alert>
          )}

          <Panel
            title="Allocation results"
            description={`${allocationRows.length} seat(s) currently recorded for this examination.`}
            bodyClassName="p-0"
            actions={
              <Button asChild variant="outline" size="sm" className="border-slate-200">
                <Link to={`/admin/reports?exam=${examId}`}>PDF reports</Link>
              </Button>
            }
          >
            <DataTable
              columns={columns}
              rows={allocationRows}
              loading={allocationsQuery.loading}
              getRowKey={(row) => row.id}
              searchFields={[(row) => row.enrollment, (row) => row.roll, (row) => row.name, (row) => row.room]}
              searchPlaceholder="Search allocated candidates…"
              pageSize={10}
              emptyTitle="Nothing allocated yet"
              emptyDescription="Choose the halls above and run the allocation to place candidates on seats."
              emptyIcon={Armchair}
            />
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        destructive
        title="Run the seating allocation?"
        description={`Your backend will assign seats for ${pick(selectedExam, ['name', 'exam_name'], 'the selected examination')} across ${selected.length
          } room(s). This writes allocation records to your database and is not reversible from this interface.`}
        confirmLabel="Run allocation"
        onConfirm={runAllocation}
        loading={allocating}
      >
        <ul className="max-h-40 space-y-1.5 overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          {selected.map((id) => {
            const room = rooms.find((item) => item.id === id);
            return (
              <li key={id} className="flex items-center justify-between gap-3">
                <span className="font-medium text-slate-700">{room?.number || id}</span>
                <span>{seatInfo[id]?.count ?? '—'} available</span>
              </li>
            );
          })}
        </ul>
      </ConfirmDialog>
    </div>
  );
}