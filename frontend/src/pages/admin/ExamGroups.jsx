
import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, num, pick } from '@/api/normalize';
import { DEMO_EXAM_GROUPS } from '@/api/demoData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';
import DataTable from '@/components/common/DataTable';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const EMPTY_GROUP = {
  exam_id: '',
  department: '',
  program: '',
  semester: '',
  section: '',
  batch: '',
};

export default function ExamGroups() {
  const { toast } = useToast();
  const { pushActivity } = useAdminSession();

  const query = useApiQuery(() => api.listExamGroups(), [], {
    demo: () => DEMO_EXAM_GROUPS,
  });

  const {
    options: examOptions,
    defaultExamId,
    loading: examsLoading,
  } = useExams();

  const groups = useMemo(() => asList(query.data), [query.data]);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_GROUP);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (defaultExamId && !form.exam_id) {
      setForm((prev) => ({ ...prev, exam_id: defaultExamId }));
    }
  }, [defaultExamId, form.exam_id]);

  const rows = useMemo(
    () =>
      groups.map((group, index) => {
        const department = pick(group, ['department', 'dept'], '');
        const program = pick(group, ['program', 'course'], '');
        const semester = pick(group, ['semester', 'sem'], '');
        const section = pick(group, ['section', 'sec'], '');

        const generatedName = [
          department,
          semester ? `Semester ${semester}` : '',
          section ? `Section ${section}` : '',
        ]
          .filter(Boolean)
          .join(' · ');

        return {
          id: String(pick(group, ['id', 'group_id'], `group-${index}`)),
          name: pick(group, ['name', 'group_name', 'label'], generatedName || `Group ${index + 1}`),
          department,
          program,
          semester,
          section,
          batch: pick(group, ['batch', 'batch_year'], ''),
          students: num(pick(group, ['student_count', 'count', 'total_students'], null), 0),
        };
      }),
    [groups],
  );

  const filterOptions = (field) => {
    const values = Array.from(
      new Set(rows.map((row) => String(row[field] ?? '')).filter(Boolean)),
    ).sort();

    return values.map((value) => ({ value, label: value }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    const nextErrors = {};

    if (!form.exam_id) {
      nextErrors.exam_id = 'Select an examination.';
    }

    if (!form.department.trim()) {
      nextErrors.department = 'Enter the department.';
    }

    if (!form.semester.trim() || !/^\d+$/.test(form.semester.trim())) {
      nextErrors.semester = 'Enter a valid semester number.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) return;

    const groupName = [
      form.department.trim(),
      `Semester ${form.semester.trim()}`,
      form.section.trim() ? `Section ${form.section.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    setSaving(true);

    try {
      await api.createExamGroup({
        exam_id: Number(form.exam_id),
        department: form.department.trim(),
        program: form.program.trim(),
        semester: Number(form.semester.trim()),
        section: form.section.trim(),
        batch: form.batch.trim(),
      });

      toast({
        title: 'Exam group created',
        description: `${groupName} was created successfully.`,
      });

      pushActivity(`Created exam group ${groupName}`);

      setOpen(false);
      setForm({ ...EMPTY_GROUP, exam_id: defaultExamId });
      setErrors({});
      query.reload();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could not create the group',
        description: error.message,
      });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (group) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${group.name}?`
    );

    if (!confirmed) return;

    try {
      await api.deleteExamGroup(group.id);

      toast({
        title: 'Exam group deleted',
        description: `${group.name} was deleted successfully.`,
      });

      pushActivity(`Deleted exam group ${group.name}`);

      query.reload();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Could not delete exam group',
        description: error.message,
      });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Exam group',
      sortable: true,
      render: (row) => (
        <span className="font-medium text-slate-800">{row.name}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          className="rounded-lg border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          onClick={() => handleDelete(row)}
        >
          <Trash2 className="mr-1 h-4 w-4" />
          Delete
        </Button>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortable: true,
      render: (row) => row.department || '—',
    },
    {
      key: 'program',
      header: 'Program / Semester',
      render: (row) => (
        <span className="whitespace-nowrap">
          {[row.program, row.semester ? `Sem ${row.semester}` : '']
            .filter(Boolean)
            .join(' · ') || '—'}
        </span>
      ),
    },
    {
      key: 'section',
      header: 'Section',
      render: (row) => row.section || '—',
    },
    {
      key: 'batch',
      header: 'Batch',
      render: (row) => (
        <span className="whitespace-nowrap">{row.batch || '—'}</span>
      ),
    },
    {
      key: 'students',
      header: 'Candidates',
      align: 'right',
      sortable: true,
      render: (row) => (
        <span className="font-medium text-slate-800">
          {row.students || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exam groups"
        breadcrumbs={[
          { label: 'Administration' },
          { label: 'Exam groups' },
        ]}
        description="Organise candidates by department, program, semester, section and batch so an examination can be allocated group by group."
        actions={
          <>
            <Button
              variant="outline"
              className="rounded-xl border-slate-200"
              onClick={query.reload}
              disabled={query.loading}
            >
              <RefreshCw
                className={`h-4 w-4 ${query.loading ? 'animate-spin motion-reduce:animate-none' : ''
                  }`}
              />
              Refresh
            </Button>

            <Button
              className="rounded-xl"
              onClick={() => {
                setForm((prev) => ({
                  ...prev,
                  exam_id: prev.exam_id || defaultExamId,
                }));
                setOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              New exam group
            </Button>
          </>
        }
      />

      <Panel
        title="Groups"
        description={`${rows.length} group(s) returned by your backend.`}
        bodyClassName="p-0"
      >
        <DataTable
          columns={columns}
          rows={rows}
          loading={query.loading}
          getRowKey={(row) => row.id}
          searchFields={[
            (row) => row.name,
            (row) => row.department,
            (row) => row.batch,
          ]}
          searchPlaceholder="Search groups…"
          filters={[
            {
              key: 'department',
              label: 'Department',
              options: filterOptions('department'),
            },
            {
              key: 'program',
              label: 'Program',
              options: filterOptions('program'),
            },
            {
              key: 'semester',
              label: 'Semester',
              options: filterOptions('semester'),
            },
            {
              key: 'section',
              label: 'Section',
              options: filterOptions('section'),
            },
          ]}
          pageSize={10}
          emptyTitle="No exam groups yet"
          emptyDescription="Create a group such as CSE · Semester 5 · Section A to organise the candidates who sit together."
          emptyIcon={Layers}
        />
      </Panel>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl rounded-2xl border-slate-200">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              New exam group
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              Posted to{' '}
              <span className="font-mono text-[11px]">
                POST /exam-groups
              </span>{' '}
              on your backend.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="group-exam">Examination *</Label>

              <select
                id="group-exam"
                value={form.exam_id}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    exam_id: event.target.value,
                  }))
                }
                disabled={examsLoading || examOptions.length === 0}
                className="h-11 w-full rounded-md border border-slate-200 bg-background px-3 text-sm"
                aria-invalid={!!errors.exam_id}
              >
                <option value="">Select examination</option>
                {examOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              {errors.exam_id && (
                <p className="text-xs font-medium text-rose-600">
                  {errors.exam_id}
                </p>
              )}

              {!examsLoading && examOptions.length === 0 && (
                <p className="text-xs text-rose-600">
                  No examinations found. Create an examination first.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="group-department">Department *</Label>
                <Input
                  id="group-department"
                  value={form.department}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      department: event.target.value,
                    }))
                  }
                  placeholder="Computer Science"
                  aria-invalid={!!errors.department}
                  className="h-11 border-slate-200"
                />
                {errors.department && (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.department}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="group-program">Program</Label>
                <Input
                  id="group-program"
                  value={form.program}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      program: event.target.value,
                    }))
                  }
                  placeholder="B.Tech"
                  className="h-11 border-slate-200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="group-semester">Semester *</Label>
                <Input
                  id="group-semester"
                  value={form.semester}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      semester: event.target.value,
                    }))
                  }
                  placeholder="5"
                  inputMode="numeric"
                  aria-invalid={!!errors.semester}
                  className="h-11 border-slate-200"
                />
                {errors.semester && (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.semester}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="group-section">Section</Label>
                <Input
                  id="group-section"
                  value={form.section}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      section: event.target.value,
                    }))
                  }
                  placeholder="A"
                  className="h-11 border-slate-200"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="group-batch">Batch</Label>
                <Input
                  id="group-batch"
                  value={form.batch}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      batch: event.target.value,
                    }))
                  }
                  placeholder="2022-2026"
                  className="h-11 border-slate-200"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={saving}
              >
                Cancel
              </Button>

              <Button type="submit" disabled={saving || examsLoading || examOptions.length === 0}>
                {saving && (
                  <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
                )}
                Create group
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
