import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext.js';
import { useUserApi } from './useUserApi.js';

// Favourites are stored in the user service as NOBIL international IDs
// (e.g. "SWE_00001"). This is the one place that maps a charger station
// from /api/chargers to that ID. If your charger documents expose the
// NOBIL ID under another field name, change it here.
const NOBIL_ID = /^[A-Z]{3}_\d+$/;

export function getChargerId(station) {
  const id = station?.id;
  return typeof id === 'string' && NOBIL_ID.test(id) ? id : null;
}

export function useFavourites() {
  const { authenticated } = useAuth();
  const api = useUserApi();
  const [favourites, setFavourites] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    api
      .listFavourites()
      .then((list) => active && setFavourites(list))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [authenticated, api]);

  const ids = useMemo(
    () => new Set(authenticated ? favourites.map((f) => f.chargerId) : []),
    [authenticated, favourites]
  );

  const toggle = useCallback(
    async (chargerId) => {
      setError(null);
      try {
        if (ids.has(chargerId)) {
          await api.removeFavourite(chargerId);
          setFavourites((prev) => prev.filter((f) => f.chargerId !== chargerId));
        } else {
          const fav = await api.addFavourite(chargerId);
          setFavourites((prev) => [fav, ...prev.filter((f) => f.chargerId !== chargerId)]);
        }
      } catch (err) {
        setError(err.message);
      }
    },
    [api, ids]
  );

  const reset = useCallback(() => setFavourites([]), []);

  return { favourites, ids, toggle, reset, error, enabled: authenticated };
}
