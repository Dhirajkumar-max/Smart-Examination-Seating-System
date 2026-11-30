import { useCallback, useEffect, useRef, useState } from 'react';
import { useApiConfig } from '@/context/ApiProvider';

/**
 * Runs a backend call and keeps loading / error / demo-fallback state.
 *
 * When the backend is not reachable (or `demo` is provided and the call fails),
 * the optional `demo` factory supplies clearly-labelled demo data instead, and
 * `isDemo` stays true so the UI can badge it.
 */
export function useApiQuery(fetcher, deps = [], { demo, enabled = true, initial = null } = {}) {
  const { liveAvailable } = useApiConfig();
  const [state, setState] = useState({ data: initial, loading: enabled, error: null, isDemo: false });
  const [nonce, setNonce] = useState(0);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const demoRef = useRef(demo);
  demoRef.current = demo;

  const load = useCallback(async () => {
    const demoValue = typeof demoRef.current === 'function' ? demoRef.current() : null;

    if (!liveAvailable) {
      setState({ data: demoValue, loading: false, error: null, isDemo: demoValue !== null });
      return;
    }

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetcherRef.current();
      setState({ data, loading: false, error: null, isDemo: false });
    } catch (error) {
      setState({ data: demoValue, loading: false, error, isDemo: demoValue !== null });
    }
  }, [liveAvailable]);

  useEffect(() => {
    if (!enabled) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load, enabled, nonce, ...deps]);

  const reload = useCallback(() => {
    setNonce((value) => value + 1);
    load();
  }, [load]);

  return { ...state, reload };
}