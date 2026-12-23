import { useState, useEffect, useCallback, useRef } from 'react';
import apiClient from '../services/api/client';

export const useCareerData = () => {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const pending = useRef(null);

  const refetch = useCallback(async () => {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    try {
      const res = await apiClient.get('/career/state', {
        params: { recommendations: false }, signal: request.signal, timeout: 15000
      });
      if (request.signal.aborted) return;
      setState(res.data.data);
      setError(null);
      return res.data.data;
    } catch (err) {
      if (!request.signal.aborted) setError(err.response?.data?.message || 'Could not refresh your dashboard.');
    } finally {
      if (pending.current === request) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refetch();
    return () => pending.current?.abort();
  }, [refetch]);

  return { state, score: state?.careerScore, gaps: state?.gaps, loading, error, refetch };
};
