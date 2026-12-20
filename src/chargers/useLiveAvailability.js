import { useEffect, useState } from 'react';

const NOBIL_ID = /^[A-Z]{3}_\d+$/;

export function useLiveAvailability(stationIds = []) {
  const normalizedIds = [
    ...new Set(
      stationIds
        .map((id) => (typeof id === 'string' ? id.trim().toUpperCase() : ''))
        .filter((id) => NOBIL_ID.test(id))
    ),
  ]
    .sort()
    .slice(0, 100);

  const key = normalizedIds.join(',');
  const [availabilityById, setAvailabilityById] = useState({});
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!key) return;

    const controller = new AbortController();

    fetch(`/api/live/availability?ids=${encodeURIComponent(key)}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.availability) return;
        setAvailabilityById((prev) => ({ ...prev, ...data.availability }));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn('Could not load live availability snapshot:', err.message);
        }
      });

    const es = new EventSource(`/api/live/stream?ids=${encodeURIComponent(key)}`);

    es.addEventListener('connected', (event) => {
      try {
        const payload = JSON.parse(event.data);
        setConnected(Boolean(payload.upstreamConnected));
      } catch {
        setConnected(true);
      }
    });

    es.addEventListener('availability', (event) => {
      try {
        const summary = JSON.parse(event.data);
        if (summary?.nobilId) {
          setAvailabilityById((prev) => ({
            ...prev,
            [summary.nobilId]: summary,
          }));
        }
      } catch {
        // ignore malformed SSE frame
      }
    });

    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      controller.abort();
      es.close();
      setConnected(false);
    };
  }, [key]);

  return { availabilityById, connected };
}
