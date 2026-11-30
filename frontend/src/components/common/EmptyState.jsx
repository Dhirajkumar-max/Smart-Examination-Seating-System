import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-4 px-6 py-14 text-center', className)}>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-teal-50 text-indigo-500 ring-1 ring-inset ring-indigo-100">
        <Icon className="h-6 w-6" />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-base font-semibold text-slate-800">{title}</p>
        {description && <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}