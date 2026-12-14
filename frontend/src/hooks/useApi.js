import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';

/** GET helper with loading / error state and a reload function. */
export default function useApi(url, params, { immediate = true, initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(immediate && !!url);
  const [error, setError] = useState(null);
  const key = JSON.stringify(params || {});
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const reload = useCallback(async () => {
    if (!url) return null;
    setLoading(true);
    setError(null);
    try {
      const { data: d } = await api.get(url, { params: params || undefined });
      if (alive.current) setData(d);
      return d;
    } catch (e) {
      if (alive.current) setError(errorMessage(e));
      return null;
    } finally {
      if (alive.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, key]);

  useEffect(() => { if (immediate) reload(); }, [reload, immediate]);
  return { data, setData, loading, error, reload };
}
