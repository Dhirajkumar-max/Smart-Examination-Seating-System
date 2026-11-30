import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Loader2, RefreshCw, Upload, Users } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, countValue, pick } from '@/api/normalize';
import { DEMO_STUDENTS } from '@/api/demoData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useAdminSession } from '@/context/AdminSession';
import { useToast } from '@/components/ui/use-toast';
import DataTable from '@/components/common/DataTable';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function Students() {
  const { toast } = useToast();
  const { pushActivity } = useAdminSession();
  const query = useApiQuery(() => api.listStudents(), [], { demo: () => DEMO_STUDENTS });

  const students = useMemo(() => asList(query.data), [query.data]);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState('');
  const [fileName, setFileName] = useState('');
  const fileRef = useRef(null);

  const rows = useMemo(
    () =>
      students.map((student, index) => ({
        id: String(pick(student, ['id', 'student_id'], `student-${index}`)),
        enrollment: pick(student, ['enrollment_number', 'enrollment_no', 'enrollment'], ''),
        roll: pick(student, ['roll_number', 'roll_no', 'roll'], ''),
        name: pick(student, ['name', 'full_name', 'student_name'], '—'),
        department: pick(student, ['department', 'dept'], ''),
        program: pick(student, ['program', 'course'], ''),
        semester: pick(student, ['semester', 'sem'], ''),
        section: pick(student, ['section', 'sec'], ''),
        batch: pick(student, ['batch', 'batch_year'], ''),
        group: pick(student, ['group_name', 'exam_group', 'group'], ''),
      })),
    [students],
  );

  const filterOptions = (field) => {
    const values = Array.from(new Set(rows.map((row) => String(row[field] ?? '')).filter(Boolean))).sort();
    return values.map((value) => ({ value, label: value }));
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    setFileName(file ? file.name : '');
    setImportError('');
    setImportResult(null);
  };

  const handleImport = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setImportError('Choose an Excel or CSV file first.');
      return;
    }
    setImporting(true);
    setImportError('');
    setImportResult(null);
    try {
      const result = await api.importStudents(file);
      setImportResult(result);
      pushActivity(`Imported students from ${file.name}`);
      toast({ title: 'Import completed', description: `${file.name} was sent to your backend's import endpoint.` });
      query.reload();
      if (fileRef.current) fileRef.current.value = '';
      setFileName('');
    } catch (error) {
      setImportError(error.message || 'The import could not be completed.');
      toast({ variant: 'destructive', title: 'Import failed', description: error.message });
    } finally {
      setImporting(false);
    }
  };

  const importSummary = useMemo(() => {
    if (!importResult) return '';
    if (typeof importResult === 'string') return importResult;
    const imported = countValue(importResult, ['imported', 'created', 'inserted', 'success_count', 'added'], null);
    const skipped = countValue(importResult, ['skipped', 'failed', 'error_count', 'duplicates'], null);
    const message = pick(importResult, ['message', 'detail', 'status'], '');
    if (imported === null && skipped === null && !message) return 'The backend accepted the file and returned a response.';
    return [
      imported !== null ? `${imported} record(s) imported` : null,
      skipped !== null ? `${skipped} skipped` : null,
      message || null,
    ]
      .filter(Boolean)
      .join(' · ');
  }, [importResult]);

  const columns = [
    {
      key: 'enrollment',
      header: 'Enrollment number',
      sortable: true,
      render: (row) => <span className="font-mono text-[13px] font-medium text-slate-800">{row.enrollment || '—'}</span>,
    },
    { key: 'roll', header: 'Roll number', sortable: true, render: (row) => <span className="font-mono text-[13px] text-slate-600">{row.roll || '—'}</span> },
    { key: 'name', header: 'Student', sortable: true, render: (row) => <span className="font-medium text-slate-800">{row.name}</span> },
    { key: 'department', header: 'Department', render: (row) => row.department || '—' },
    {
      key: 'program',
      header: 'Program / Semester',
      render: (row) => (
        <span className="whitespace-nowrap">
          {[row.program, row.semester ? `Sem ${row.semester}` : ''].filter(Boolean).join(' · ') || '—'}
        </span>
      ),
    },
    { key: 'section', header: 'Section', render: (row) => row.section || '—' },
    { key: 'batch', header: 'Batch', render: (row) => <span className="whitespace-nowrap">{row.batch || '—'}</span> },
    { key: 'group', header: 'Exam group', render: (row) => <span className="text-slate-600">{row.group || '—'}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Students' }]}
        description="Search the candidate list, filter by department or section, and import new records from an Excel or CSV sheet."
        actions={
          <Button variant="outline" className="rounded-xl border-slate-200" onClick={query.reload} disabled={query.loading}>
            <RefreshCw className={`h-4 w-4 ${query.loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            Refresh
          </Button>
        }
      />

      <Panel
        title="Import students"
        description="Send an Excel (.xlsx) or CSV export to your backend's import endpoint. The file is posted straight to your service — nothing is stored in this interface."
      >
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="space-y-2">
            <label htmlFor="student-import-file" className="block text-sm font-medium text-slate-700">
              Spreadsheet file
            </label>
            <label
              htmlFor="student-import-file"
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 focus-within:ring-2 focus-within:ring-indigo-400"
            >
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-indigo-500" />
              <span className="min-w-0 truncate text-sm text-slate-600">
                {fileName || 'Choose a .xlsx, .xls or .csv file'}
              </span>
              <input
                id="student-import-file"
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFile}
                className="sr-only"
              />
            </label>
            <p className="text-xs leading-relaxed text-slate-500">
              Expected columns match your backend's importer. Enrollment and roll numbers are always treated as text and never altered.
            </p>
          </div>
          <Button onClick={handleImport} disabled={importing} className="h-11 rounded-xl">
            {importing ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <Upload className="h-4 w-4" />}
            Import file
          </Button>
        </div>

        {importError && (
          <Alert variant="destructive" className="mt-4 rounded-xl border-rose-200 bg-rose-50">
            <AlertTitle>Import failed</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed">{importError}</AlertDescription>
          </Alert>
        )}

        {importResult && (
          <Alert className="mt-4 rounded-xl border-teal-200 bg-teal-50">
            <CheckCircle2 className="h-4 w-4 text-teal-600" />
            <AlertTitle className="text-teal-900">Import accepted by the backend</AlertTitle>
            <AlertDescription className="text-xs leading-relaxed text-teal-800">
              {importSummary}
              <details className="mt-2">
                <summary className="cursor-pointer font-medium">Raw response</summary>
                <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-white/70 p-2 text-[11px] text-slate-600">
                  {typeof importResult === 'string' ? importResult : JSON.stringify(importResult, null, 2)}
                </pre>
              </details>
            </AlertDescription>
          </Alert>
        )}
      </Panel>

      <Panel title="Candidate list" description={`${rows.length} record(s) returned by your backend.`} bodyClassName="p-0">
        <DataTable
          columns={columns}
          rows={rows}
          loading={query.loading}
          getRowKey={(row) => row.id}
          searchFields={[(row) => row.enrollment, (row) => row.roll, (row) => row.name]}
          searchPlaceholder="Search by name, enrollment or roll number…"
          filters={[
            { key: 'department', label: 'Department', options: filterOptions('department') },
            { key: 'program', label: 'Program', options: filterOptions('program') },
            { key: 'semester', label: 'Semester', options: filterOptions('semester') },
            { key: 'section', label: 'Section', options: filterOptions('section') },
            { key: 'batch', label: 'Batch', options: filterOptions('batch') },
          ]}
          pageSize={10}
          emptyTitle="No students on record"
          emptyDescription="Import a spreadsheet above, or add students directly in your examination service."
          emptyIcon={Users}
        />
      </Panel>
    </div>
  );
}