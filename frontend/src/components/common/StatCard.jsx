import React from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  brand: 'from-indigo-500 to-blue-600',
  sky: 'from-sky-500 to-blue-500',
  teal: 'from-teal-500 to-emerald-500',
  amber: 'from-amber-500 to-orange-500',
  rose: 'from-rose-500 to-pink-600',
  slate: 'from-slate-700 to-slate-900',
};

export default function StatCard({ label, value, icon: Icon, hint, tone = 'brand', loading = false, delay = 0, footer }) {
  return (
    <div
      className="group relative animate-fade-up overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 motion-reduce:animate-none motion-reduce:transition-none"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gradient-to-br from-indigo-100/70 to-teal-100/40 blur-2xl" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{label}</p>
          {loading ? (
            <span className="mt-2 block h-8 w-24 animate-pulse rounded-lg bg-slate-200 motion-reduce:animate-none" />
          ) : (
            <p className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{value}</p>
          )}
          {hint && !loading && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md shadow-slate-900/10', TONES[tone] || TONES.brand)}>
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
      {footer && <div className="relative mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">{footer}</div>}
    </div>
  );
}