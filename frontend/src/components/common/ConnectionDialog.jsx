import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { api } from '@/api/endpoints';
import { CONTRACT } from '@/api/config';
import { useApiConfig } from '@/context/ApiProvider';

export default function ConnectionDialog({ open, onOpenChange }) {
  const { baseUrl, status, error, health, demoOverride, forceLive, toggleForceLive, setDemoOverride, save, check } = useApiConfig();
  const [draft, setDraft] = useState(baseUrl || '');
  const [busy, setBusy] = useState(false);
  const [dbResult, setDbResult] = useState(null);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    if (open) {
      setDraft(baseUrl || '');
      setDbResult(null);
      setDbError(null);
    }
  }, [open, baseUrl]);

  const saveAndTest = async () => {
    setBusy(true);
    await save(draft.trim());
    setBusy(false);
  };

  const testDatabase = async () => {
    setBusy(true);
    setDbResult(null);
    setDbError(null);
    try {
      const result = await api.testDb();
      setDbResult(typeof result === 'string' ? result : JSON.stringify(result));
    } catch (err) {
      setDbError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const connected = status === 'connected';
  const note =
    status === 'unconfigured'
      ? 'No base URL saved or provided through VITE_API_BASE_URL.'
      : connected
        ? 'The health endpoint responded. Live requests are enabled.'
        : error?.message || 'The backend did not respond.';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-2xl border-slate-200">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Backend connection</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-slate-500">
            This interface talks to your FastAPI service. The URL is kept in this browser only — never stored on a server and never
            committed to code.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="api-base-url">API base URL</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="api-base-url"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="http://localhost:8000"
                className="h-10 border-slate-200"
              />
              <Button onClick={saveAndTest} disabled={busy} className="shrink-0">
                {busy ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <RefreshCw className="h-4 w-4" />}
                Save &amp; test
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Defaults to the <span className="font-mono text-[11px]">VITE_API_BASE_URL</span> environment variable. A backend running on
              your own machine is only reachable from a hosted preview if it is publicly exposed.
            </p>
          </div>

          <div className={`rounded-xl border p-3.5 ${connected ? 'border-teal-200 bg-teal-50/60' : 'border-rose-200 bg-rose-50/50'}`}>
            <div className="flex items-start gap-2.5">
              {connected ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-teal-600" /> : <XCircle className="mt-0.5 h-4 w-4 text-rose-600" />}
              <div className="space-y-1">
                <p className={`text-sm font-semibold ${connected ? 'text-teal-900' : 'text-rose-900'}`}>
                  {connected ? 'Backend reachable' : 'Backend not reachable'}
                </p>
                <p className={`text-xs leading-relaxed ${connected ? 'text-teal-800/90' : 'text-rose-800/90'}`}>{note}</p>
                {connected && health !== null && health !== undefined && (
                  <pre className="mt-1 max-h-24 overflow-auto rounded-lg bg-white/70 p-2 text-[11px] leading-relaxed text-slate-600">
                    {typeof health === 'string' ? health : JSON.stringify(health, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={testDatabase} disabled={busy} className="border-slate-200">
              <Database className="h-3.5 w-3.5" />
              Test database endpoint
            </Button>
            <Button variant="ghost" size="sm" onClick={check} disabled={busy}>
              Re-run health check
            </Button>
          </div>
          {dbResult && <pre className="max-h-32 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">GET /test-db → {dbResult}</pre>}
          {dbError && <p className="text-xs font-medium text-rose-600">GET /test-db → {dbError}</p>}

          <Separator />

          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-800">Send live requests even if the health check fails</p>
                <p className="text-xs text-slate-500">Useful when <span className="font-mono text-[11px]">GET /</span> is blocked but your other routes work.</p>
              </div>
              <Switch checked={forceLive} onCheckedChange={toggleForceLive} aria-label="Send live requests" />
            </div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-800">Always use demo data</p>
                <p className="text-xs text-slate-500">Keeps the preview labelled as demo even when the backend is reachable.</p>
              </div>
              <Switch checked={demoOverride} onCheckedChange={setDemoOverride} aria-label="Always use demo data" />
            </div>
          </div>

          <Separator />

          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Contract assumptions</p>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-600">
              <li>
                Student lookup query parameter: <span className="font-mono text-[11px]">{CONTRACT.enrollmentParam}</span>
              </li>
              <li>
                Student import field name: <span className="font-mono text-[11px]">{CONTRACT.importFileField}</span>
              </li>
              <li>
                Authentication route:{' '}
                <span className="font-mono text-[11px]">{CONTRACT.authLoginPath || 'not configured — login reports integration pending'}</span>
              </li>
            </ul>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              These are the only assumptions the frontend makes about your backend, and they live in one file.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}