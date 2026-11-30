import React from 'react';
import { Progress } from '@/components/ui/progress';
import EmptyState from '@/components/common/EmptyState';
import { Armchair } from 'lucide-react';

export default function AllocationProgressList({ rows = [], loading = false }) {
  if (loading) {
    return (
      <div className="space-y-5" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="animate-pulse motion-reduce:animate-none">
            <span className="block h-3 w-40 rounded bg-slate-200" />
            <span className="mt-2.5 block h-2 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (!rows.length) {
    return (
      <EmptyState
        icon={Armchair}
        title="No rooms to allocate"
        description="Once rooms and benches exist, allocation progress for the selected examination appears here."
      />
    );
  }

  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.id}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-medium text-slate-700">
              {row.label}
              {row.building ? <span className="text-slate-400"> · {row.building}</span> : null}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {row.allocated} of {row.capacity} seats · {row.percent}%
            </span>
          </div>
          <Progress value={row.percent} className="mt-2 h-2 bg-slate-100" />
        </li>
      ))}
    </ul>
  );
}