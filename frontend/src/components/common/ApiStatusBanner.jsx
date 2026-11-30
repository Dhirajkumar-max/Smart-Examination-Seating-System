import React, { useState } from 'react';
import { AlertTriangle, Plug, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApiConfig } from '@/context/ApiProvider';
import ConnectionDialog from '@/components/common/ConnectionDialog';

export default function ApiStatusBanner() {
  const { status, demoMode, baseUrl, error, check } = useApiConfig();
  const [open, setOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);

  if (!demoMode) return null;

  const message =
    status === 'unconfigured'
      ? 'No backend URL is configured yet, so this screen shows clearly labelled demo data. Add your FastAPI base URL to see live records.'
      : `The backend at ${baseUrl} could not be reached from this environment${error?.message ? ` (${error.message})` : ''}. Live requests stay off until it responds, and this screen shows clearly labelled demo data.`;

  const retry = async () => {
    setRetrying(true);
    await check();
    setRetrying(false);
  };

  return (
    <>
      <div className="animate-fade-in rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-amber-50/70 p-4 motion-reduce:animate-none">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div className="space-y-0.5">
              <p className="font-display text-sm font-semibold text-amber-900">Demo data — not live backend records</p>
              <p className="text-xs leading-relaxed text-amber-800/90">{message}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" onClick={retry} disabled={retrying} className="border-amber-200 bg-white/70 text-amber-900 hover:bg-white">
              <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              Retry
            </Button>
            <Button size="sm" onClick={() => setOpen(true)} className="bg-slate-900 text-white hover:bg-slate-800">
              <Plug className="h-3.5 w-3.5" />
              Connection settings
            </Button>
          </div>
        </div>
      </div>
      <ConnectionDialog open={open} onOpenChange={setOpen} />
    </>
  );
}