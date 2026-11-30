import React from 'react';

export default function TableSkeleton({ columns = 5, rows = 6 }) {
  return (
    <div className="divide-y divide-slate-100" aria-hidden="true">
      <div className="flex items-center gap-4 bg-slate-50/80 px-4 py-3.5">
        {Array.from({ length: columns }).map((_, index) => (
          <span key={index} className="h-3 flex-1 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="flex items-center gap-4 px-4 py-4">
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <span
              key={columnIndex}
              className={`h-3.5 flex-1 animate-pulse rounded bg-slate-100 motion-reduce:animate-none ${columnIndex === 0 ? 'max-w-[150px]' : ''}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}