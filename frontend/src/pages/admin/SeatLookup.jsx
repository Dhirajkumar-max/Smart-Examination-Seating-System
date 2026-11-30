import React from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Panel from '@/components/common/Panel';
import SeatFinder from '@/components/public/SeatFinder';
import { Button } from '@/components/ui/button';

export default function SeatLookup() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student seat lookup"
        breadcrumbs={[{ label: 'Administration' }, { label: 'Student seat lookup' }]}
        description="Test the public seat finder exactly as a student uses it — same endpoint, same validation, same seating chart."
        actions={
          <Button asChild variant="outline" className="rounded-xl border-slate-200">
            <Link to="/" target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" />
              Open public page
            </Link>
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
        <p className="text-xs leading-relaxed text-indigo-900">
          This is the same component students see on the homepage. A lookup here calls{' '}
          <span className="font-mono text-[11px]">GET /exams/&#123;exam_id&#125;/student-seat</span> with the enrollment number you type,
          and the chart marks occupied seats by status only — no student details are ever exposed publicly.
        </p>
      </div>

      <Panel bodyClassName="p-0" className="overflow-hidden">
        <SeatFinder className="border-0 bg-white" />
      </Panel>
    </div>
  );
}