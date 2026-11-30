import React from 'react';
import { Activity } from 'lucide-react';
import EmptyState from '@/components/common/EmptyState';
import { formatDateTime } from '@/lib/format';

export default function ActivityFeed({ items = [] }) {
  if (!items.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No activity in this session yet"
        description="Allocations, imports and validations you run from this console are listed here as you work."
      />
    );
  }

  return (
    <ol className="relative space-y-4 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-slate-200">
      {items.map((item) => (
        <li key={item.id} className="relative flex gap-3.5 pl-0">
          <span className="mt-1.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 border-white bg-indigo-500 shadow-sm" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm font-medium text-slate-700">{item.label}</span>
            <span className="mt-0.5 block text-xs text-slate-400">{formatDateTime(item.at)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}