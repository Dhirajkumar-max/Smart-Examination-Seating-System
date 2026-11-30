import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Info, RefreshCw, ShieldCheck, UserX } from 'lucide-react';
import { api } from '@/api/endpoints';
import { asList, asRecord, countValue, pick } from '@/api/normalize';
import { demoValidation } from '@/api/demoData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import ExamSelect from '@/components/admin/ExamSelect';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function EntryList({ items, emptyTitle, emptyDescription, emptyIcon, accent }) {
  if (!items.length) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
  }
  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li key={index} className={`rounded-2xl border p-4 ${accent}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800">
              {pick(item, ['student_name', 'name', 'full_name'], 'Unnamed candidate')}
            </span>
            <span className="font-mono text-xs text-slate-600">{pick(item, ['enrollment_number', 'enrollment_no', 'enrollment'], '')}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {pick(item, ['message', 'reason', 'detail', 'conflict'], 'Reported by your backend without a description.')}
          </p>
          {asList(pick(item, ['rooms', 'seats'], [])).length > 0 && (
            <p className="mt-2 font-mono text-[11px] text-slate-500">
              {asList(pick(item, ['rooms', 'seats'], []))
                .map((entry) => (typeof entry === 'string' ? entry : JSON.stringify(entry)))
                .join('  ·  ')}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Validation() {
  const { exams, options, defaultExamId, loading: examsLoading } = useExams();
  const [examId, setExamId] = useState('');

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const requested = urlParams.get('exam');
    if (requested) setExamId(requested);
  }, []);

  useEffect(() => {
    if (!examId && defaultExamId) setExamId(defaultExamId);
  }, [defaultExamId, examId]);

  const query = useApiQuery(() => api.validateAllocation(examId), [examId], {
    demo: () => demoValidation(examId),
    enabled: !!examId,
  });

  const report = useMemo(() => asRecord(query.data) || {}, [query.data]);
  const duplicates = useMemo(() => asList(pick(report, ['duplicates', 'duplicate_students', 'duplicate_entries'], [])), [report]);
  const conflicts = useMemo(() => asList(pick(report, ['conflicts', 'conflicting_students', 'conflict_entries'], [])), [report]);
  const unallocated = useMemo(() => asList(pick(report, ['unallocated_students', 'unallocated_list'], [])), [report]);

  const allocated = countValue(report, ['allocated', 'allocated_count', 'allocated_seats'], 0);
  const unallocatedCount = countValue(report, ['unallocated', 'unallocated_count'], unallocated.length);
  const duplicateCount = countValue(report, ['duplicate_count', 'duplicate_total'], duplicates.length);
  const conflictCount = countValue(report, ['conflict_count', 'conflict_total'], conflicts.length);
  const hasIssues = duplicateCount > 0 || conflictCount > 0;

  const selectedExam = exams.find((exam) => String(pick(exam, ['id', 'exam_id'], '')) === String(examId)) || null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Validation"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Validation' }]}
        description="Allocated, unallocated, duplicate and conflicting seats reported by your backend's validation endpoint."
        actions={
          <Button variant="outline" className="rounded-xl border-slate-200" onClick={query.reload} disabled={query.loading}>
            <RefreshCw className={`h-4 w-4 ${query.loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            Re-run validation
          </Button>
        }
      />

      <Panel title="Examination" description="Validation always runs against one examination and its current allocations.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-center">
          <ExamSelect value={examId} onChange={setExamId} options={options} loading={examsLoading} id="validation-exam" />
          <div
            className={`rounded-2xl p-4 ${hasIssues ? 'bg-amber-50' : 'bg-teal-50/70'}`}
          >
            <p className={`flex items-start gap-2 text-xs leading-relaxed ${hasIssues ? 'text-amber-800' : 'text-teal-800'}`}>
              {hasIssues ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              {query.loading
                ? 'Running validation…'
                : hasIssues
                  ? `${duplicateCount} duplicate and ${conflictCount} conflict issue(s) need attention before the plan is published.`
                  : selectedExam
                    ? `No duplicates or conflicts reported for ${pick(selectedExam, ['name', 'exam_name'], 'this examination')}.`
                    : 'Select an examination to validate its plan.'}
            </p>
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Allocated" value={allocated} icon={CheckCircle2} tone="teal" loading={query.loading} hint="Seats assigned to candidates" />
        <StatCard label="Unallocated" value={unallocatedCount} icon={UserX} tone="amber" loading={query.loading} hint="Candidates without a seat" />
        <StatCard label="Duplicates" value={duplicateCount} icon={Copy} tone="rose" loading={query.loading} hint="Same candidate placed twice" />
        <StatCard label="Conflicts" value={conflictCount} icon={AlertTriangle} tone="slate" loading={query.loading} hint="Same seat or clashing shift" />
      </div>

      <Panel title="Validation report" description="Grouped by issue type, exactly as your backend reports it." bodyClassName="p-5">
        <Tabs defaultValue="summary">
          <TabsList className="mb-5 grid w-full grid-cols-2 sm:w-auto sm:grid-cols-4">
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="duplicates">Duplicates ({duplicateCount})</TabsTrigger>
            <TabsTrigger value="conflicts">Conflicts ({conflictCount})</TabsTrigger>
            <TabsTrigger value="raw">Raw response</TabsTrigger>
          </TabsList>

          <TabsContent value="summary">
            {query.loading ? (
              <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, index) => (
                  <span key={index} className="block h-20 animate-pulse rounded-2xl bg-slate-100 motion-reduce:animate-none" />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(report).slice(0, 12).map(([key, value]) => (
                    <div key={key} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">{key.replace(/_/g, ' ')}</p>
                      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                        {Array.isArray(value)
                          ? `${value.length} entr${value.length === 1 ? 'y' : 'ies'}`
                          : typeof value === 'object' && value !== null
                            ? 'object'
                            : String(value)}
                      </p>
                    </div>
                  ))}
                </div>
                {!Object.keys(report).length && (
                  <EmptyState
                    icon={Info}
                    title="Nothing to summarise"
                    description="Your validation endpoint returned an empty body. Check that the examination has allocations, or that the route responds with a JSON summary."
                  />
                )}
                {unallocated.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-display text-sm font-semibold text-slate-900">Unallocated candidates</h3>
                    <EntryList
                      items={unallocated}
                      accent="border-slate-200 bg-white"
                      emptyIcon={UserX}
                      emptyTitle="No unallocated candidates"
                      emptyDescription="Everyone on this examination has a seat."
                    />
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="duplicates">
            <EntryList
              items={duplicates}
              accent="border-rose-200 bg-rose-50/60"
              emptyIcon={Copy}
              emptyTitle="No duplicates found"
              emptyDescription="No candidate appears more than once for this examination."
            />
            {!duplicates.length && duplicateCount > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Your backend reported {duplicateCount} duplicate(s) but did not include the entries in this response.
              </p>
            )}
          </TabsContent>

          <TabsContent value="conflicts">
            <EntryList
              items={conflicts}
              accent="border-amber-200 bg-amber-50/60"
              emptyIcon={AlertTriangle}
              emptyTitle="No conflicts found"
              emptyDescription="No seat or shift clashes were reported for this examination."
            />
            {!conflicts.length && conflictCount > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Your backend reported {conflictCount} conflict(s) but did not include the entries in this response.
              </p>
            )}
          </TabsContent>

          <TabsContent value="raw">
            <pre className="max-h-[420px] overflow-auto rounded-2xl bg-slate-900 p-4 text-[11px] leading-relaxed text-slate-100">
              {query.data ? JSON.stringify(query.data, null, 2) : 'No response body.'}
            </pre>
          </TabsContent>
        </Tabs>

        {query.error && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-800">{query.error.message}</p>
        )}
      </Panel>
    </div>
  );
}