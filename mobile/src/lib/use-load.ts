import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

/**
 * Loads data for a screen and reloads when `deps` change. Pull-to-refresh keeps the old data on screen
 * while it reloads. A result that arrives after a newer request started is dropped.
 */
export function useLoad<T>(load: (() => Promise<T>) | null, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(load));
  const [refreshing, setRefreshing] = useState(false);
  const run = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const fetchNow = useCallback(async (mode: 'load' | 'refresh') => {
    const fn = loadRef.current;
    if (!fn) {
      setLoading(false);
      return;
    }
    const id = ++run.current;
    if (mode === 'refresh') setRefreshing(true);
    else setLoading(true);
    try {
      const result = await fn();
      if (id !== run.current) return;
      setData(result);
      setError('');
    } catch (failed) {
      if (id !== run.current) return;
      setError(failed instanceof Error ? failed.message : 'Something went wrong. Please try again.');
    } finally {
      if (id === run.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchNow('load');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const refresh = useCallback(() => fetchNow('refresh'), [fetchNow]);
  const retry = useCallback(() => fetchNow('load'), [fetchNow]);
  return { data, error, loading, refreshing, refresh, retry };
}
