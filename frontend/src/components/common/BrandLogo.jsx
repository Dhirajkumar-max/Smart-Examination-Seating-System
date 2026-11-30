import React from 'react';
import { cn } from '@/lib/utils';

const SIZES = { sm: 'h-9 w-9', md: 'h-10 w-10', lg: 'h-12 w-12' };
const TEXT_SIZES = { sm: 'text-sm', md: 'text-base', lg: 'text-lg' };

export default function BrandLogo({ variant = 'dark', size = 'md', showText = true, subtitle = true, className }) {
  const onDark = variant === 'light';
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-teal-500 text-white shadow-lg shadow-indigo-500/25',
          SIZES[size],
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[54%] w-[54%]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <rect x="3" y="3.5" width="5" height="5" rx="1.4" />
          <rect x="9.5" y="3.5" width="5" height="5" rx="1.4" />
          <rect x="16" y="3.5" width="5" height="5" rx="1.4" />
          <rect x="3" y="10" width="5" height="5" rx="1.4" />
          <rect x="9.5" y="10" width="5" height="5" rx="1.4" fill="currentColor" stroke="none" />
          <rect x="16" y="10" width="5" height="5" rx="1.4" />
          <path d="M6 18.5h12" />
        </svg>
      </span>
      {showText && (
        <span className="leading-tight">
          <span className={cn('block font-display font-bold tracking-tight', TEXT_SIZES[size], onDark ? 'text-white' : 'text-slate-900')}>
            ExamSeat
          </span>
          {subtitle && (
            <span className={cn('block text-[10px] font-semibold uppercase tracking-[0.2em]', onDark ? 'text-white/55' : 'text-slate-400')}>
              Examination Seating
            </span>
          )}
        </span>
      )}
    </span>
  );
}