import { useEffect, useState } from 'react';

export function useChargers({ city, connector, minPower, limit = 24, offset = 0 }) {
  const trimmedCity = city.trim();
  const hasCity = Boolean(trimmedCity);

  const params = new URLSearchParams();
  if (hasCity) params.set('city', trimmedCity);
  if (connector) params.set('connector', connector);
  if (minPower > 0) params.set('minPower', String(minPower));
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  const queryString = params.toString();

  const [state, setState] = useState({
    queryString: null,
    chargers: [],
    total: 0,
    error: null,
  });

  useEffect(() => {
    if (!hasCity) return;

    const controller = new AbortController();

    fetch(`/api/chargers?${queryString}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.error || `Request failed (${res.status})`);
        }
        return body;
      })
      .then((data) => {
        setState({
          queryString,
          chargers: Array.isArray(data.chargers) ? data.chargers : [],
          total: typeof data.total === 'number' ? data.total : 0,
          error: null,
        });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setState((prev) => ({
            ...prev,
            queryString,
            error: err.message || 'Failed to load charging stations.',
          }));
        }
      });

    return () => controller.abort();
  }, [hasCity, queryString]);

  const loading = hasCity && state.queryString !== queryString;

  return {
    chargers: hasCity ? state.chargers : [],
    total: hasCity ? state.total : 0,
    loading,
    error: !hasCity || loading ? null : state.error,
  };
}
