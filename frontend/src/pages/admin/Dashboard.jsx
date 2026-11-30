import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  CalendarDays,
  ClipboardCheck,
  DoorOpen,
  FileText,
  ScanSearch,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, asRecord, countValue, num, pick } from '@/api/normalize';
import { DEMO_ROOMS, DEMO_STUDENTS, demoAllocations, demoPreview, demoValidation } from '@/api/demoData';
import { useApiConfig } from '@/context/ApiProvider';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import { daysUntil, formatDate, percent } from '@/lib/format';
import { useAdminSession } from '@/context/AdminSession';
import DataTable from '@/components/common/DataTable';
import Panel from '@/components/common/Panel';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import ExamSelect from '@/components/admin/ExamSelect';
import RoomUtilizationChart from '@/components/admin/RoomUtilizationChart';
import AllocationProgressList from '@/components/admin/AllocationProgressList';
import ActivityFeed from '@/components/admin/ActivityFeed';
import { Button } from '@/components/ui/button';

const QUICK_ACTIONS = [
  { to: '/admin/allocation', label: 'Run allocation', description: 'Preview capacity and allocate seats', icon: Armchair },
  { to: '/admin/validation', label: 'Validate plan', description: 'Check duplicates and conflicts', icon: ClipboardCheck },
  { to: '/admin/reports', label: 'Print reports', description: 'Room-wise seating and attendance', icon: FileText },
  { to: '/admin/seat-lookup', label: 'Test seat lookup', description: 'Search as a student would', icon: ScanSearch },
];

export default function Dashboard() {
  const { demoMode } = useApiConfig();
  const { activity } = useAdminSession();
  const { exams, options, defaultExamId, loading: examsLoading } = useExams();
  const [examId, setExamId] = useState('');

  useEffect(() => {
    if (!examId && defaultExamId) setExamId(defaultExamId);
  }, [defaultExamId, examId]);

  const studentsQuery = useApiQuery(() => api.listStudents(), [], { demo: () => DEMO_STUDENTS });
  const roomsQuery = useApiQuery(() => api.listRooms(), [], { demo: () => DEMO_ROOMS });
  const allocationsQuery = useApiQuery(() => api.getAllocations(examId), [examId], {
    demo: () => demoAllocations(examId),
    enabled: !!examId,
  });
  const previewQuery = useApiQuery(() => api.getAllocationPreview(examId), [examId], {
    demo: () => demoPreview(examId),
    enabled: !!examId,
  });
  const validationQuery = useApiQuery(() => api.validateAllocation(examId), [examId], {
    demo: () => demoValidation(examId),
    enabled: !!examId,
  });

  const students = useMemo(() => asList(studentsQuery.data), [studentsQuery.data]);
  const rooms = useMemo(() => asList(roomsQuery.data), [roomsQuery.data]);
  const allocations = useMemo(() => asList(allocationsQuery.data), [allocationsQuery.data]);
  const preview = useMemo(() => asRecord(previewQuery.data) || {}, [previewQuery.data]);
  const validation = useMemo(() => asRecord(validationQuery.data) || {}, [validationQuery.data]);

  const examRows = useMemo(
    () =>
      exams.map((exam) => ({
        id: String(pick(exam, ['id', 'exam_id'], '')),
        name: pick(exam, ['name', 'exam_name'], 'Examination'),
        subject: pick(exam, ['subject', 'subject_name'], ''),
        date: pick(exam, ['exam_date', 'date'], ''),
        shift: pick(exam, ['shift', 'exam_shift'], ''),
        start: pick(exam, ['start_time'], ''),
        end: pick(exam, ['end_time'], ''),
        status: pick(exam, ['status', 'exam_status'], 'scheduled'),
        total: num(pick(exam, ['total_students', 'student_count'], null), 0),
      })),
    [exams],
  );

  const upcomingCount = useMemo(
    () => examRows.filter((row) => {
      const days = daysUntil(row.date);
      return days === null || days >= 0;
    }).length,
    [examRows],
  );

  const selectedExam = exams.find((exam) => String(pick(exam, ['id', 'exam_id'], '')) === String(examId)) || null;

  const roomRows = useMemo(() => {
    return rooms.map((room) => {
      const id = String(pick(room, ['id', 'room_id'], ''));
      const number = pick(room, ['room_number', 'room', 'room_name'], id);
      const building = pick(room, ['building', 'building_name', 'block'], '');
      const configured = num(pick(room, ['capacity', 'total_seats'], null), 0);
      const derived = num(room.rows, 0) * num(room.benches_per_row, 0) * num(room.seats_per_bench, 0);
      const capacity = configured || derived;
      const allocated = allocations.filter(
        (item) =>
          String(pick(item, ['room_id', 'roomId'], '')) === id ||
          String(pick(item, ['room_number', 'room'], '')) === String(number),
      ).length;
      return {
        id: id || String(number),
        label: String(number),
        building: String(building),
        capacity,
        allocated,
        percent: percent(allocated, capacity),
      };
    });
  }, [rooms, allocations]);

  const totalCapacity = num(
    pick(preview, ['total_capacity', 'capacity', 'total_seats'], null),
    roomRows.reduce((sum, row) => sum + row.capacity, 0),
  );
  const allocatedSeats = num(
    pick(preview, ['allocated_seats', 'allocated', 'allocated_count'], null),
    roomRows.reduce((sum, row) => sum + row.allocated, 0),
  );
  const progress = percent(allocatedSeats, totalCapacity);

  const checks = [
    { label: 'Allocated', value: countValue(validation, ['allocated', 'allocated_count'], allocatedSeats), tone: 'teal' },
    { label: 'Unallocated', value: countValue(validation, ['unallocated', 'unallocated_count'], Math.max(0, students.length - allocatedSeats)), tone: 'amber' },
    { label: 'Duplicates', value: countValue(validation, ['duplicate_count', 'duplicates'], 0), tone: 'slate' },
    { label: 'Conflicts', value: countValue(validation, ['conflict_count', 'conflicts'], 0), tone: 'rose' },
  ];

  const columns = [
    {
      key: 'name',
      header: 'Examination',
      sortable: true,
      render: (row) => (
        <span className="block">
          <span className="block font-medium text-slate-800">{row.name}</span>
          {row.subject && row.subject !== row.name && <span className="block text-xs text-slate-500">{row.subject}</span>}
        </span>
      ),
    },
    { key: 'date', header: 'Date', sortable: true, render: (row) => <span className="whitespace-nowrap">{formatDate(row.date)}</span> },
    {
      key: 'shift',
      header: 'Shift',
      render: (row) => (
        <span className="whitespace-nowrap">
          {row.shift || '—'}
          {row.start && <span className="block text-xs text-slate-500">{row.start}{row.end ? ` – ${row.end}` : ''}</span>}
        </span>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <Button asChild variant="outline" size="sm" className="border-slate-200">
          <Link to={`/admin/allocation?exam=${row.id}`}>Allocate</Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Dashboard' }]}
        description="Live summary of candidates, examinations, halls and seating allocation for your examination service."
        actions={
          <Button asChild className="rounded-xl">
            <Link to="/admin/allocation">
              <Armchair className="h-4 w-4" />
              Seating allocation
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total students" value={students.length} icon={Users} tone="brand" loading={studentsQuery.loading} delay={0} hint="Records in your student table" />
        <StatCard label="Upcoming examinations" value={upcomingCount} icon={CalendarDays} tone="sky" loading={examsLoading} delay={70} hint={`${exams.length} examinations on record`} />
        <StatCard
          label="Active rooms"
          value={rooms.length}
          icon={DoorOpen}
          tone="teal"
          loading={roomsQuery.loading}
          delay={140}
          hint={`${totalCapacity} seats of capacity`}
        />
        <StatCard
          label="Allocation status"
          value={`${progress}%`}
          icon={Armchair}
          tone="amber"
          loading={previewQuery.loading}
          delay={210}
          hint={`${allocatedSeats} of ${totalCapacity} seats allocated`}
          footer={
            <span className="flex items-center gap-2">
              <StatusBadge status={allocatedSeats > 0 ? 'allocated' : 'pending'} label={allocatedSeats > 0 ? 'In progress' : 'Not started'} />
              <span className="truncate">{selectedExam ? pick(selectedExam, ['name', 'exam_name'], '') : 'No examination selected'}</span>
            </span>
          }
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Examination overview" description="Dates, shifts and status for every examination on record." bodyClassName="p-0" actions={<Button asChild variant="ghost" size="sm"><Link to="/admin/examinations">Manage</Link></Button>}>
            <DataTable
              columns={columns}
              rows={examRows}
              loading={examsLoading}
              getRowKey={(row) => row.id}
              searchFields={[(row) => row.name, (row) => row.subject, (row) => row.shift]}
              searchPlaceholder="Search examinations…"
              pageSize={5}
              emptyTitle="No examinations yet"
              emptyDescription="Create your first examination to start allocating seats."
              emptyIcon={CalendarDays}
            />
          </Panel>

          <Panel
            title="Room capacity & utilisation"
            description={selectedExam ? `Capacity against allocated seats for ${pick(selectedExam, ['name', 'exam_name'], '')}.` : 'Capacity against allocated seats.'}
            actions={
              <ExamSelect
                id="dashboard-exam"
                label=""
                value={examId}
                onChange={setExamId}
                options={options}
                loading={examsLoading}
                className="w-[260px] space-y-0"
              />
            }
          >
            <RoomUtilizationChart data={roomRows} loading={roomsQuery.loading || allocationsQuery.loading} />
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Allocation progress" description="Seats filled per hall for the selected examination.">
            <AllocationProgressList rows={roomRows} loading={roomsQuery.loading || allocationsQuery.loading} />
          </Panel>

          <Panel title="Allocation checks" description="Results from your backend's validation endpoint.">
            <div className="grid grid-cols-2 gap-3">
              {checks.map((check) => (
                <div key={check.label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{check.label}</p>
                  <p className="mt-1 font-display text-xl font-bold text-slate-900">{check.value}</p>
                </div>
              ))}
            </div>
            <Button asChild variant="outline" size="sm" className="mt-4 w-full border-slate-200">
              <Link to={`/admin/validation?exam=${examId}`}>
                <ClipboardCheck className="h-3.5 w-3.5" />
                Open validation
              </Link>
            </Button>
          </Panel>

          <Panel title="Recent activity" description="Actions you have taken in this session.">
            <ActivityFeed items={activity} />
          </Panel>

          <Panel title="Quick actions" bodyClassName="p-3">
            <ul className="space-y-1">
              {QUICK_ACTIONS.map(({ to, label, description, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-slate-100">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-800">{label}</span>
                      <span className="block truncate text-xs text-slate-500">{description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      {!exams.length && !examsLoading && (
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <p className="text-sm text-slate-600">
            No examinations were returned by the backend, so allocation figures stay at zero until an examination exists.
            {demoMode ? ' This screen is showing labelled demo data.' : ''}
          </p>
        </div>
      )}
    </div>
  );
}