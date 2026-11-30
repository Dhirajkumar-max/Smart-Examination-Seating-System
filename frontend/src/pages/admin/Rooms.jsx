import React, { useMemo, useState } from 'react';
import { Building2, DoorOpen, Grid3x3, Loader2, MoreHorizontal, Plus, RefreshCw, Rows3 } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, num, pick } from '@/api/normalize';
import { DEMO_ROOMS } from '@/api/demoData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';
import DataTable from '@/components/common/DataTable';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import RoomSeatsDialog from '@/components/admin/RoomSeatsDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const EMPTY_ROOM = { building: '', room_number: '', floor: '', rows: '4', benches_per_row: '3', seats_per_bench: '3' };
const EMPTY_BENCH = { row_number: '', bench_number: '', capacity: '3' };

export default function Rooms() {
  const { toast } = useToast();
  const { pushActivity } = useAdminSession();
  const query = useApiQuery(() => api.listRooms(), [], { demo: () => DEMO_ROOMS });
  const { options: examOptions, loading: examsLoading } = useExams();

  const rooms = useMemo(() => asList(query.data), [query.data]);

  const [roomOpen, setRoomOpen] = useState(false);
  const [roomForm, setRoomForm] = useState(EMPTY_ROOM);
  const [roomErrors, setRoomErrors] = useState({});
  const [benchFor, setBenchFor] = useState(null);
  const [benchForm, setBenchForm] = useState(EMPTY_BENCH);
  const [confirm, setConfirm] = useState(null);
  const [seatsFor, setSeatsFor] = useState(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(
    () =>
      rooms.map((room) => {
        const id = String(pick(room, ['id', 'room_id'], ''));
        const number = pick(room, ['room_number', 'room', 'room_name'], id);
        const rowCount = num(pick(room, ['rows', 'total_rows'], null), 0);
        const benches = num(pick(room, ['benches_per_row', 'benches'], null), 0);
        const perBench = num(pick(room, ['seats_per_bench'], null), 0);
        const capacity = num(pick(room, ['capacity', 'total_seats'], null), 0) || rowCount * benches * perBench;
        return {
          id: id || String(number),
          building: pick(room, ['building', 'building_name', 'block'], '—'),
          number: String(number),
          floor: pick(room, ['floor', 'floor_number'], ''),
          rows: rowCount,
          benches,
          perBench,
          capacity,
        };
      }),
    [rooms],
  );

  const handleCreateRoom = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!roomForm.building.trim()) nextErrors.building = 'Enter the building name.';
    if (!roomForm.room_number.trim()) nextErrors.room_number = 'Enter the room number.';
    setRoomErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const totalRows = Number(roomForm.rows) || 0;
    const benchesPerRow = Number(roomForm.benches_per_row) || 0;
    const seatsPerBench = Number(roomForm.seats_per_bench) || 0;

    setBusy(true);
    try {
      await api.createRoom({
        building: roomForm.building.trim(),
        room_number: roomForm.room_number.trim(),
        //floor: roomForm.floor === '' ? null : Number(roomForm.floor),
        total_rows: Number(roomForm.rows) || 0,
        benches_per_row: Number(roomForm.benches_per_row) || 0,
        seats_per_bench: Number(roomForm.seats_per_bench) || 0,
        capacity: totalRows * benchesPerRow * seatsPerBench,
      });
      toast({ title: 'Room created', description: `${roomForm.building} · ${roomForm.room_number} was sent to your backend.` });
      pushActivity(`Created room ${roomForm.room_number}`);
      setRoomOpen(false);
      setRoomForm(EMPTY_ROOM);
      query.reload();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not create the room', description: error.message });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBench = async (event) => {
    event.preventDefault();
    if (!benchForm.row_number || !benchForm.bench_number) return;
    setBusy(true);
    try {
      await api.createBench({
        room_id: benchFor.id,
        row_number: Number(benchForm.row_number),
        bench_number: Number(benchForm.bench_number),
        seat_count: Number(benchForm.capacity) || 0,
      });
      toast({ title: 'Bench added', description: `Row ${benchForm.row_number} · bench ${benchForm.bench_number} sent to your backend.` });
      pushActivity(`Added bench ${benchForm.bench_number} in ${benchFor.number}`);
      setBenchFor(null);
      setBenchForm(EMPTY_BENCH);
      query.reload();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not add the bench', description: error.message });
    } finally {
      setBusy(false);
    }
  };

  const runGenerate = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      if (confirm.kind === 'benches') await api.generateBenches(confirm.room.id, {});
      else await api.generateSeats(confirm.room.id, {});
      toast({
        title: confirm.kind === 'benches' ? 'Bench generation requested' : 'Seat generation requested',
        description: `${confirm.room.number} — your backend builds the records from the room configuration.`,
      });
      pushActivity(`${confirm.kind === 'benches' ? 'Generated benches' : 'Generated seats'} for ${confirm.room.number}`);
      setConfirm(null);
      query.reload();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Generation failed', description: error.message });
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: 'room',
      header: 'Room',
      sortable: true,
      sortValue: (row) => `${row.building} ${row.number}`,
      render: (row) => (
        <span className="block">
          <span className="block font-medium text-slate-800">{row.number}</span>
          <span className="block text-xs text-slate-500">{row.building}</span>
        </span>
      ),
    },
    { key: 'floor', header: 'Floor', render: (row) => (row.floor === '' ? '—' : `Floor ${row.floor}`) },
    {
      key: 'layout',
      header: 'Layout',
      render: (row) =>
        row.rows && row.benches && row.perBench ? (
          <span className="whitespace-nowrap text-slate-600">
            {row.rows} rows · {row.benches} benches · {row.perBench} seats
          </span>
        ) : (
          <span className="text-amber-600">Not configured</span>
        ),
    },
    { key: 'capacity', header: 'Capacity', sortable: true, align: 'right', render: (row) => <span className="font-medium text-slate-800">{row.capacity}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${row.number}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 rounded-xl">
            <DropdownMenuItem className="gap-2" onSelect={() => setConfirm({ kind: 'benches', room: row })}>
              <Grid3x3 className="h-4 w-4" />
              Generate benches
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2" onSelect={() => setConfirm({ kind: 'seats', room: row })}>
              <Rows3 className="h-4 w-4" />
              Generate seats
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="gap-2" onSelect={() => setBenchFor(row)}>
              <Plus className="h-4 w-4" />
              Add a single bench
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2"
              onSelect={() => setSeatsFor(row)}
            >
              <DoorOpen className="h-4 w-4" />
              View available seats
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rooms & benches"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Rooms & benches' }]}
        description="Buildings, rooms, rows, benches and seat positions — the physical layout your allocation is built on."
        actions={
          <>
            <Button variant="outline" className="rounded-xl border-slate-200" onClick={query.reload} disabled={query.loading}>
              <RefreshCw className={`h-4 w-4 ${query.loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              Refresh
            </Button>
            <Button className="rounded-xl" onClick={() => setRoomOpen(true)}>
              <Plus className="h-4 w-4" />
              New room
            </Button>
          </>
        }
      />

      <Panel title="Halls and rooms" description={`${rows.length} room(s) returned by your backend.`} bodyClassName="p-0">
        <DataTable
          columns={columns}
          rows={rows}
          loading={query.loading}
          getRowKey={(row) => row.id}
          searchFields={[(row) => row.number, (row) => row.building]}
          searchPlaceholder="Search rooms or buildings…"
          pageSize={10}
          emptyTitle="No rooms yet"
          emptyDescription="Create a room, then generate its benches and seats so the allocation has somewhere to place candidates."
          emptyIcon={Building2}
        />
      </Panel>

      <Dialog open={roomOpen} onOpenChange={setRoomOpen}>
        <DialogContent className="max-w-xl rounded-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">New room</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Posted to <span className="font-mono text-[11px]">POST /rooms</span>. Benches and seats are generated afterwards from this
              configuration.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRoom} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="room-building">Building *</Label>
                <Input
                  id="room-building"
                  value={roomForm.building}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, building: event.target.value }))}
                  placeholder="Academic Block A"
                  aria-invalid={!!roomErrors.building}
                  className="h-11 border-slate-200"
                />
                {roomErrors.building && <p className="text-xs font-medium text-rose-600">{roomErrors.building}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-number">Room number *</Label>
                <Input
                  id="room-number"
                  value={roomForm.room_number}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, room_number: event.target.value }))}
                  placeholder="A-101"
                  aria-invalid={!!roomErrors.room_number}
                  className="h-11 border-slate-200"
                />
                {roomErrors.room_number && <p className="text-xs font-medium text-rose-600">{roomErrors.room_number}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-floor">Floor</Label>
                <Input
                  id="room-floor"
                  type="number"
                  min="0"
                  value={roomForm.floor}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, floor: event.target.value }))}
                  placeholder="1"
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-rows">Rows</Label>
                <Input
                  id="room-rows"
                  type="number"
                  min="0"
                  value={roomForm.rows}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, rows: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-benches">Benches per row</Label>
                <Input
                  id="room-benches"
                  type="number"
                  min="0"
                  value={roomForm.benches_per_row}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, benches_per_row: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-seats">Seats per bench</Label>
                <Input
                  id="room-seats"
                  type="number"
                  min="0"
                  value={roomForm.seats_per_bench}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, seats_per_bench: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
            </div>
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              Capacity from this layout:{' '}
              <span className="font-semibold text-slate-800">
                {(Number(roomForm.rows) || 0) * (Number(roomForm.benches_per_row) || 0) * (Number(roomForm.seats_per_bench) || 0)} seats
              </span>
            </p>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setRoomOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
                Create room
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!benchFor} onOpenChange={(open) => !open && setBenchFor(null)}>
        <DialogContent className="max-w-md rounded-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Add a bench</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Posted to <span className="font-mono text-[11px]">POST /benches</span> for {benchFor?.number}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBench} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="bench-row">Row</Label>
                <Input
                  id="bench-row"
                  type="number"
                  min="1"
                  value={benchForm.row_number}
                  onChange={(event) => setBenchForm((prev) => ({ ...prev, row_number: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bench-number">Bench</Label>
                <Input
                  id="bench-number"
                  type="number"
                  min="1"
                  value={benchForm.bench_number}
                  onChange={(event) => setBenchForm((prev) => ({ ...prev, bench_number: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bench-capacity">Seats</Label>
                <Input
                  id="bench-capacity"
                  type="number"
                  min="1"
                  value={benchForm.capacity}
                  onChange={(event) => setBenchForm((prev) => ({ ...prev, capacity: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setBenchFor(null)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !benchForm.row_number || !benchForm.bench_number}>
                {busy && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
                Add bench
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === 'benches' ? 'Generate benches for this room?' : 'Generate seats for this room?'}
        description={
          confirm?.kind === 'benches'
            ? `Your backend will create bench records for ${confirm?.room.number} from its saved rows and benches-per-row configuration. Existing benches are not removed.`
            : `Your backend will create seat positions for every bench in ${confirm?.room.number} from its saved configuration.`
        }
        confirmLabel={confirm?.kind === 'benches' ? 'Generate benches' : 'Generate seats'}
        onConfirm={runGenerate}
        loading={busy}
      />

      <RoomSeatsDialog
        room={seatsFor}
        open={!!seatsFor}
        onOpenChange={(open) => !open && setSeatsFor(null)}
        examOptions={examOptions}
        examsLoading={examsLoading}
      />
    </div>
  );
}