import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/api/endpoints';
import { getBaseUrl, getForceLive, saveBaseUrl, saveForceLive } from '@/api/config';

const ApiContext = createContext(null);

/** unconfigured | checking | connected | unreachable */
export function ApiProvider({ children }) {
  const [baseUrl, setBaseUrl] = useState(() => getBaseUrl());
  const [status, setStatus] = useState(() => (getBaseUrl() ? 'checking' : 'unconfigured'));
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [forceLive, setForceLive] = useState(() => getForceLive());
  const [demoOverride, setDemoOverride] = useState(false);

  const check = useCallback(async () => {
    const url = getBaseUrl();
    setBaseUrl(url);
    setError(null);
    if (!url) {
      setStatus('unconfigured');
      setHealth(null);
      return false;
    }
    setStatus('checking');
    try {
      const data = await api.health();
      setHealth(data);
      setStatus('connected');
      return true;
    } catch (err) {
      setHealth(null);
      setError(err);
      setStatus('unreachable');
      return false;
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  const save = useCallback(
    async (url) => {
      const clean = saveBaseUrl(url);
      setBaseUrl(clean);
      setDemoOverride(false);
      await check();
      return clean;
    },
    [check],
  );

  const toggleForceLive = useCallback((on) => {
    saveForceLive(on);
    setForceLive(on);
    setDemoOverride(false);
  }, []);

  const liveAvailable = !!baseUrl && (status === 'connected' || forceLive);
  const demoMode = demoOverride || !liveAvailable;

  const value = useMemo(
    () => ({
      baseUrl,
      status,
      health,
      error,
      liveAvailable,
      demoMode,
      forceLive,
      demoOverride,
      setDemoOverride,
      toggleForceLive,
      save,
      check,
    }),
    [baseUrl, status, health, error, liveAvailable, demoMode, forceLive, demoOverride, toggleForceLive, save, check],
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApiConfig() {
  const context = useContext(ApiContext);
  if (!context) throw new Error('useApiConfig must be used inside ApiProvider');
  return context;
}