import { useCallback, useEffect, useState } from 'react';

// Ma'lumotni yuklaydi va har N soniyada yangilab turadi
export default function usePoll(loader, intervalMs = 15000, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    try {
      const d = await loader();
      setData(d);
      setError('');
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    setLoading(true);
    reload().catch(() => {});
    if (!intervalMs) return undefined;
    const t = setInterval(() => reload().catch(() => {}), intervalMs);
    return () => clearInterval(t);
  }, [reload, intervalMs]);

  return { data, error, loading, reload };
}
