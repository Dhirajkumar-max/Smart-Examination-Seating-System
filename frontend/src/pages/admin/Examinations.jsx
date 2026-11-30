import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, FileText, Layers, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, num, pick } from '@/api/normalize';
import { useExams } from '@/hooks/useExams';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';
import DataTable from '@/components/common/DataTable';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatDate, today } from '@/lib/format';

const SHIFTS = ['Morning', 'Afternoon', 'Evening'];
const EMPTY_FORM = { name: '', subject: '', exam_date: today(), shift: 'Morning', start_time: '09:30', end_time: '12:30' };

export default function Examinations() {
  const { toast } = useToast();
  const { pushActivity } = useAdminSession();
  const { exams, loading, reload } = useExams();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errors, setErrors] = useState({});

  const [groupsFor, setGroupsFor] = useState(null);
  const [groupsState, setGroupsState] = useState({ loading: false, error: null, data: null });

  const rows = useMemo(
    () =>
      exams.map((exam) => ({
        id: String(pick(exam, ['id', 'exam_id'], '')),
        subjectCode: pick(exam, ['subject_code'], ''),
        name: pick(exam, ['subject_name', 'name', 'exam_name'], 'Examination'),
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

  const openGroups = async (row) => {
    setGroupsFor(row);
    setGroupsState({ loading: true, error: null, data: null });
    try {
      const data = await api.getExamStudentsGrouped(row.id);
      setGroupsState({ loading: false, error: null, data });
    } catch (error) {
      setGroupsState({ loading: false, error, data: null });
    }
  };

  const groups = useMemo(() => {
    const list = asList(groupsState.data);
    return list.map((group, index) => ({
      id: String(pick(group, ['group', 'group_name', 'id', 'name', 'key'], `group-${index}`)),
      title: String(pick(group, ['group', 'group_name', 'name', 'label', 'room_number', 'department'], `Group ${index + 1}`)),
      meta: [
        pick(group, ['department'], ''),
        pick(group, ['program'], ''),
        pick(group, ['semester'], '') ? `Sem ${pick(group, ['semester'], '')}` : '',
        pick(group, ['section'], ''),
        pick(group, ['batch'], ''),
        pick(group, ['room_number'], ''),
      ]
        .filter(Boolean)
        .join(' · '),
      count: num(pick(group, ['student_count', 'count', 'total'], null), asList(pick(group, ['students', 'items', 'members', 'allocations'], [])).length),
      students: asList(pick(group, ['students', 'items', 'members', 'allocations'], [])),
    }));
  }, [groupsState.data]);

  const handleCreate = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Give the examination a name.';
    if (!form.exam_date) nextErrors.exam_date = 'Choose the examination date.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {

      await api.createExam({
        subject_code: form.name.trim(),
        subject_name: form.subject.trim() || form.name.trim(),
        exam_date: form.exam_date,
        shift: form.shift,
        start_time: form.start_time,
        end_time: form.end_time,
      });

      toast({ title: 'Examination created', description: `${form.name.trim()} was sent to your backend.` });
      pushActivity(`Created examination ${form.name.trim()}`);
      setCreateOpen(false);
      setForm(EMPTY_FORM);
      reload();
    } catch (error) {
      toast({ variant: 'destructive', title: 'Could not create the examination', description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${row.name}" (Exam ID: ${row.id})? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(row.id);

    try {
      await api.deleteExam(row.id);

      toast({
        title: 'Examination deleted',
        description: `${row.name} was deleted successfully.`,
      });

      pushActivity(`Deleted examination ${row.name}`);
      await reload();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could not delete examination',
        description: error.message,
      });
    } finally {
      setDeletingId(null);
    }
  };

  const columns = [

    {
      key: 'id',
      header: 'Exam ID',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs text-slate-600">
          {row.id || '—'}
        </span>
      ),
    },
    {
      key: 'subjectCode',
      header: 'Subject Code',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-medium text-slate-700">
          {row.subjectCode || '—'}
        </span>
      ),
    },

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
    { key: 'total', header: 'Candidates', sortable: true, render: (row) => (row.total ? row.total : '—') },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <span className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="border-slate-200" onClick={() => openGroups(row)}>
            <Layers className="h-3.5 w-3.5" />
            Candidates
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700">
            <Link to={`/admin/allocation?exam=${row.id}`}>Allocate</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-slate-500">
            <Link to={`/admin/reports?exam=${row.id}`}>
              <FileText className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-rose-600 hover:text-rose-700"
            disabled={deletingId === row.id}
            onClick={() => handleDelete(row)}
            title="Delete examination"
          >
            {deletingId === row.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examinations"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Examinations' }]}
        description="Every paper with its date, shift and reporting time, straight from your examination service."
        actions={
          <>
            <Button variant="outline" className="rounded-xl border-slate-200" onClick={reload} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              Refresh
            </Button>
            <Button className="rounded-xl" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New examination
            </Button>
          </>
        }
      />

      <Panel title="Examination schedule" description={`${rows.length} examination(s) on record.`} bodyClassName="p-0">
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          getRowKey={(row) => row.id}
          searchFields={[(row) => row.name, (row) => row.subject, (row) => row.shift]}
          searchPlaceholder="Search examinations…"
          filters={[
            { key: 'shift', label: 'Shift', options: SHIFTS.map((value) => ({ value, label: value })) },
            { key: 'status', label: 'Status', options: Array.from(new Set(rows.map((row) => row.status).filter(Boolean))).map((value) => ({ value, label: value })) },
          ]}
          pageSize={10}
          emptyTitle="No examinations yet"
          emptyDescription="Create an examination to start configuring rooms and allocations."
          emptyIcon={CalendarDays}
        />
      </Panel>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl rounded-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">New examination</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Posted to <span className="font-mono text-[11px]">POST /exams</span> on your backend.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="exam-name">Examination name *</Label>
              <Input
                id="exam-name"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Data Structures — End Semester"
                aria-invalid={!!errors.name}
                className="h-11 border-slate-200"
              />
              {errors.name && <p className="text-xs font-medium text-rose-600">{errors.name}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-subject">Subject</Label>
              <Input
                id="exam-subject"
                value={form.subject}
                onChange={(event) => setForm((prev) => ({ ...prev, subject: event.target.value }))}
                placeholder="Data Structures"
                className="h-11 border-slate-200"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="exam-date">Date *</Label>
                <Input
                  id="exam-date"
                  type="date"
                  value={form.exam_date}
                  onChange={(event) => setForm((prev) => ({ ...prev, exam_date: event.target.value }))}
                  aria-invalid={!!errors.exam_date}
                  className="h-11 border-slate-200"
                />
                {errors.exam_date && <p className="text-xs font-medium text-rose-600">{errors.exam_date}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-shift">Shift</Label>
                <Select value={form.shift} onValueChange={(value) => setForm((prev) => ({ ...prev, shift: value }))}>
                  <SelectTrigger id="exam-shift" className="h-11 border-slate-200">
                    <SelectValue placeholder="Shift" />
                  </SelectTrigger>
                  <SelectContent>
                    {SHIFTS.map((shift) => (
                      <SelectItem key={shift} value={shift}>
                        {shift}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-start">Start time</Label>
                <Input
                  id="exam-start"
                  type="time"
                  value={form.start_time}
                  onChange={(event) => setForm((prev) => ({ ...prev, start_time: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-end">End time</Label>
                <Input
                  id="exam-end"
                  type="time"
                  value={form.end_time}
                  onChange={(event) => setForm((prev) => ({ ...prev, end_time: event.target.value }))}
                  className="h-11 border-slate-200"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />}
                Create examination
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!groupsFor} onOpenChange={(open) => !open && setGroupsFor(null)}>
        <DialogContent className="max-w-3xl rounded-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{groupsFor ? `${groupsFor.name} — candidates` : 'Candidates'}</DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              GET <span className="font-mono text-[11px]">/exams/{groupsFor?.id}/students/grouped</span>
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[60vh]">
            <div className="space-y-4 pr-3">
              {groupsState.loading && (
                <div className="space-y-3" aria-hidden="true">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="animate-pulse rounded-2xl border border-slate-100 bg-slate-50 p-4 motion-reduce:animate-none">
                      <span className="block h-3.5 w-40 rounded bg-slate-200" />
                      <span className="mt-2 block h-3 w-64 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              )}

              {groupsState.error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-800">
                  {groupsState.error.message}
                </div>
              )}

              {!groupsState.loading && !groupsState.error && groups.length === 0 && (
                <EmptyState
                  icon={Layers}
                  title="No grouped candidates"
                  description="Your backend returned no grouping for this examination — run the allocation first, or check the exam groups you have created."
                />
              )}

              {groups.map((group) => (
                <div key={group.id} className="rounded-2xl border border-slate-200/80 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-semibold text-slate-900">{group.title}</p>
                      {group.meta && <p className="mt-0.5 text-xs text-slate-500">{group.meta}</p>}
                    </div>
                    <StatusBadge status="active" label={`${group.count} candidates`} />
                  </div>
                  {group.students.length > 0 && (
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {group.students.slice(0, 30).map((student, index) => (
                        <li key={`${group.id}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                          <span className="truncate font-medium text-slate-700">
                            {pick(student, ['student_name', 'name', 'full_name'], '—')}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-500">
                            {pick(student, ['enrollment_number', 'enrollment_no', 'enrollment'], '')}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}