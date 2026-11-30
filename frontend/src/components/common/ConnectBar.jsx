import React from 'react';
import { cn } from '@/lib/utils';
import { useApiConfig } from '@/context/ApiProvider';
import ConnectionDialog from '@/components/common/ConnectionDialog';

export default function ConnectBar({ className }) {
  const { status, demoMode, baseUrl } = useApiConfig();
  const [open, setOpen] = React.useState(false);

  const live = status === 'connected' && !demoMode;
  const label = status === 'checking' ? 'Checking backend' : live ? 'Backend connected' : demoMode ? 'Demo data' : 'Backend unreachable';
  const dot = live ? 'bg-teal-500' : status === 'checking' ? 'bg-amber-400' : 'bg-rose-500';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={baseUrl || 'No backend URL configured'}
        className={cn(
          'inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400',
          className,
        )}
      >
        <span className={cn('h-2 w-2 rounded-full', dot, status === 'checking' && 'animate-pulse motion-reduce:animate-none')} aria-hidden="true" />
        {label}
      </button>
      <ConnectionDialog open={open} onOpenChange={setOpen} />
    </>
  );
}