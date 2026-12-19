// Thin client for the user microservice (/api/users/*).
// In the cluster the ingress routes /api/users -> user-service, and in dev
// vite.config.js proxies it, so we always use same-origin relative URLs.

export function createUserApi(getToken) {
  async function request(path, options = {}) {
    const token = await getToken();
    if (!token) throw new Error('You need to sign in first.');

    const res = await fetch(`/api/users${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (res.status === 204) return null;

    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.error || `Request failed (${res.status})`);
    }
    return body;
  }

  const json = (method, data) => ({ method, body: JSON.stringify(data) });

  return {
    getMe: () => request('/me').then((d) => d.user),
    // Deletes profile, payment preference, vehicles and favourites (not the Keycloak login).
    deleteMyData: () => request('/me', { method: 'DELETE' }),
    setPreferredPayment: (preferredPayment) =>
      request('/me', json('PATCH', { preferredPayment })).then((d) => d.user),

    listVehicles: () => request('/me/vehicles').then((d) => d.vehicles),
    addVehicle: (vehicle) =>
      request('/me/vehicles', json('POST', vehicle)).then((d) => d.vehicle),
    updateVehicle: (id, updates) =>
      request(`/me/vehicles/${encodeURIComponent(id)}`, json('PATCH', updates)).then((d) => d.vehicle),
    deleteVehicle: (id) => request(`/me/vehicles/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    listFavourites: () => request('/me/favourites').then((d) => d.favourites),
    addFavourite: (chargerId) =>
      request('/me/favourites', json('POST', { chargerId })).then((d) => d.favourite),
    removeFavourite: (chargerId) =>
      request(`/me/favourites/${encodeURIComponent(chargerId)}`, { method: 'DELETE' }),
  };
}
