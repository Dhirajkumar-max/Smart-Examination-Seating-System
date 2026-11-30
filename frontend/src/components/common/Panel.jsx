import React from 'react';
import { cn } from '@/lib/utils';

export default function Panel({ title, description, actions, children, className, bodyClassName, headerClassName }) {
  return (
    <section className={cn('rounded-2xl border border-slate-200/80 bg-white shadow-sm', className)}>
      {(title || actions) && (
        <header className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4', headerClassName)}>
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}