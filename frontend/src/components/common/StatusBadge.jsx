import React from 'react';
import { cn } from '@/lib/utils';

const TONE_MAP = {
  scheduled: 'indigo',
  upcoming: 'indigo',
  published: 'indigo',
  ongoing: 'sky',
  'in progress': 'sky',
  'in_progress': 'sky',
  active: 'teal',
  completed: 'teal',
  done: 'teal',
  allocated: 'teal',
  assigned: 'teal',
  available: 'teal',
  success: 'teal',
  pending: 'amber',
  unallocated: 'amber',
  draft: 'slate',
  inactive: 'slate',
  occupied: 'slate',
  cancelled: 'rose',
  canceled: 'rose',
  duplicate: 'rose',
  conflict: 'rose',
  failed: 'rose',
  error: 'rose',
};

const TONE_CLASSES = {
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  teal: 'bg-teal-50 text-teal-700 ring-teal-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function StatusBadge({ status, label, tone, className }) {
  const key = String(status ?? '').trim().toLowerCase();
  const resolved = tone || TONE_MAP[key] || 'slate';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset',
        TONE_CLASSES[resolved],
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {label || status || 'unknown'}
    </span>
  );
}