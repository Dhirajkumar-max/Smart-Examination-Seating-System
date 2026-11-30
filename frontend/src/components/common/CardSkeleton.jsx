import React from 'react';
import { cn } from '@/lib/utils';

export default function CardSkeleton({ count = 4, height = 'h-28', className }) {
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2 xl:grid-cols-4', className)} aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className={cn('animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 motion-reduce:animate-none', height)}>
          <span className="block h-3 w-24 rounded bg-slate-200" />
          <span className="mt-4 block h-7 w-20 rounded bg-slate-100" />
          <span className="mt-3 block h-3 w-32 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}