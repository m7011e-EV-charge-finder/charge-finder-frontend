import { useEffect, useState } from 'react';

export function useChargerFacets() {
  const [facets, setFacets] = useState({
    cities: [],
    connectors: [],
    paymentMethods: [],
  });

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/chargers/facets', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setFacets({
          cities: Array.isArray(data.cities) ? data.cities : [],
          connectors: Array.isArray(data.connectors) ? data.connectors : [],
          paymentMethods: Array.isArray(data.paymentMethods) ? data.paymentMethods : [],
        });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Could not load charger facets:', err.message);
        }
      });

    return () => controller.abort();
  }, []);

  return facets;
}

export function useChargers({ city, connector, minPower, minStalls, open24h, payment, companyOnly, limit = 24, offset = 0 }) {
  const trimmedCity = city.trim();
  const hasCity = Boolean(trimmedCity);

  const params = new URLSearchParams();
  if (hasCity) params.set('city', trimmedCity);
  if (connector) params.set('connector', connector);
  if (minPower > 0) params.set('minPower', String(minPower));
  if (minStalls > 0) params.set('minStalls', String(minStalls));
  if (open24h) params.set('open24h', 'true');
  if (payment) params.set('payment', payment);
  if (companyOnly) params.set('companyOnly', 'true');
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

export function useChargersByIds(ids = []) {
  const normalizedIds = [...new Set(ids.filter(Boolean))].sort();
  const key = normalizedIds.join(',');
  const [state, setState] = useState({ key: '', byId: {}, loading: false });

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();

    fetch(`/api/chargers?ids=${encodeURIComponent(key)}`, { signal: controller.signal })
          .then((res) => {
            if (!res.ok) {
              throw new Error(`Request failed (${res.status})`);
            }
            return res.json();
          })
          .then((data) => {
            const list = Array.isArray(data?.chargers) ? data.chargers : [];
            const map = Object.fromEntries(list.map((station) => [station.id, station]));
            setState({ key, byId: map, loading: false });
          })
          .catch((err) => {
            if (err.name !== 'AbortError') {
              console.warn('Could not hydrate favourite chargers:', err.message);
              setState({ key, byId: {}, loading: false });
            }
          });

    return () => controller.abort();
  }, [key]);

  if (!key) return { byId: {}, loading: false };
  return {
    byId: state.key === key ? state.byId : {},
    loading: state.key !== key || state.loading,
  };
}
