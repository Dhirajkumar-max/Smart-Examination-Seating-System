import React, { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, FileText, Printer, RefreshCw, ShieldAlert } from 'lucide-react';
import { api, openPdf } from '@/api/endpoints';
import { asList, num, pick } from '@/api/normalize';
import { DEMO_ROOMS } from '@/api/demoData';
import { useApiConfig } from '@/context/ApiProvider';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useExams } from '@/hooks/useExams';
import { useToast } from '@/components/ui/use-toast';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import EmptyState from '@/components/common/EmptyState';
import ExamSelect from '@/components/admin/ExamSelect';
import { Button } from '@/components/ui/button';

export default function Reports() {
  const { toast } = useToast();
  const { demoMode, baseUrl } = useApiConfig();
  const { exams, options, defaultExamId, loading: examsLoading } = useExams();
  const [examId, setExamId] = useState('');
  const roomsQuery = useApiQuery(() => api.listRooms(), [], { demo: () => DEMO_ROOMS });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const requested = urlParams.get('exam');
    if (requested) setExamId(requested);
  }, []);

  useEffect(() => {
    if (!examId && defaultExamId) setExamId(defaultExamId);
  }, [defaultExamId, examId]);

  const selectedExam = exams.find((exam) => String(pick(exam, ['id', 'exam_id'], '')) === String(examId)) || null;

  const rooms = useMemo(
    () =>
      asList(roomsQuery.data).map((room, index) => {
        const id = String(pick(room, ['id', 'room_id'], `room-${index}`));
        const configured = num(pick(room, ['capacity', 'total_seats'], null), 0);
        const derived = num(room.rows, 0) * num(room.benches_per_row, 0) * num(room.seats_per_bench, 0);
        return {
          id,
          number: String(pick(room, ['room_number', 'room', 'room_name'], id)),
          building: pick(room, ['building', 'building_name', 'block'], ''),
          capacity: configured || derived,
        };
      }),
    [roomsQuery.data],
  );

  const openReport = (room, kind) => {
    if (!examId) return;
    const url = api.pdfUrl(examId, room.id, kind);
    const opened = openPdf(url);
    if (!opened) {
      toast({
        variant: 'destructive',
        title: 'Pop-up blocked',
        description: `Allow pop-ups for this site, or open this address manually: ${url}`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Reports' }]}
        description="Room-wise seating plans and attendance sheets, generated on demand by your backend and opened straight from the endpoint."
        actions={
          <Button variant="outline" className="rounded-xl border-slate-200" onClick={roomsQuery.reload} disabled={roomsQuery.loading}>
            <RefreshCw className={`h-4 w-4 ${roomsQuery.loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            Refresh
          </Button>
        }
      />

      <Panel title="Examination" description="Reports are always generated for one examination at a time.">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-center">
          <ExamSelect value={examId} onChange={setExamId} options={options} loading={examsLoading} id="reports-exam" />
          <div className="rounded-2xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
            {selectedExam
              ? `${pick(selectedExam, ['name', 'exam_name'], 'Selected examination')}${
                  pick(selectedExam, ['exam_date', 'date'], '') ? ` · ${pick(selectedExam, ['exam_date', 'date'], '')}` : ''
                }${pick(selectedExam, ['shift'], '') ? ` · ${pick(selectedExam, ['shift'], '')}` : ''}`
              : 'Select an examination to enable the report actions below.'}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-md shadow-indigo-500/25">
            <FileText className="h-5 w-5" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-slate-900">Seating plan PDF</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            One page per hall showing every bench and seat with the candidate placed on it — the sheet invigilators carry.
          </p>
          <p className="mt-3 font-mono text-[11px] text-slate-400">
            GET /exams/&lt;exam_id&gt;/rooms/&lt;room_id&gt;/pdf/seating-plan
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/25">
            <Printer className="h-5 w-5" />
          </span>
          <h3 className="mt-4 font-display text-base font-semibold text-slate-900">Attendance sheet PDF</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Signature sheet per hall listing the candidates expected in that room for the selected examination.
          </p>
          <p className="mt-3 font-mono text-[11px] text-slate-400">
            GET /exams/&lt;exam_id&gt;/rooms/&lt;room_id&gt;/pdf/attendance
          </p>
        </div>
      </div>

      {demoMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">PDF actions need a live backend</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800/90">
              These files are produced by your FastAPI service, so they stay disabled while this interface is showing demo data
              {baseUrl ? ` and ${baseUrl} is unreachable from here` : ' and no backend URL is configured'}. Connect your API and the buttons
              become active.
            </p>
          </div>
        </div>
      )}

      <Panel title="Room-wise reports" description={`${rooms.length} room(s) available for reporting.`} bodyClassName="p-0">
        {roomsQuery.loading ? (
          <div className="space-y-3 p-5" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No rooms to report on"
            description="Add rooms and run an allocation — reports are generated per room from the saved seating plan."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {rooms.map((room) => (
              <li key={room.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">{room.number}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {[room.building, `${room.capacity} seats`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-slate-200"
                    disabled={!examId || demoMode}
                    onClick={() => openReport(room, 'seating-plan')}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Seating plan
                  </Button>
                  <Button
                    size="sm"
                    className="bg-slate-900 text-white hover:bg-slate-800"
                    disabled={!examId || demoMode}
                    onClick={() => openReport(room, 'attendance')}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Attendance sheet
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <p className="text-xs leading-relaxed text-slate-500">
        Reports open in a new tab and are served directly by your backend — nothing is generated or cached in this interface.
      </p>
    </div>
  );
}