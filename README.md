# Charge Finder — Frontend (`charge-finder-frontend`)

React 19 + Vite 8 single-page application for searching, filtering, and viewing Swedish EV charging stations on an interactive Leaflet map with live availability updates. Served in production by Nginx behind Traefik Ingress.

## Key Features

- **Account-Free Browsing:** Search by city (with autocomplete powered by `/api/chargers/facets`) and filter by connector type, minimum power (kW), minimum stalls, minimum available stalls (**Available Now**), payment method, 24/7 availability, and company-only access.
- **Live Availability (Snapshots + SSE):** Hydrates up to 100 normalized `NOBIL` IDs (`^[A-Z]{3}_\d+$`) via `/api/live/availability?ids=...` and subscribes to real-time deltas via `/api/live/stream?ids=...` (`EventSource`). Stations without cached events render **No live data** separately from **0 available now**, with a clear/reset recovery action when filtering by **Available Now**.
- **Interactive Map:** Renders station markers using Leaflet and OpenStreetMap tiles.
- **Optional Authentication:** Integrates `keycloak-js` (OIDC Authorization Code Flow with PKCE `S256` and silent `check-sso`) for sign-in/sign-out without blocking public charger search.
- **User Profile & Preferences:** Signed-in users can manage preferred payment methods, save/edit EV vehicles, bookmark favourite stations, and delete saved data or their Keycloak account via `user-service` (`/api/users`).

## Security — XSS Prevention

- **React JSX Auto-Escaping:** Station metadata and status messages use JSX text interpolation (`dangerouslySetInnerHTML` is never used), and `status` / `aria-live` regions surface profile notices and search updates.
- **Safe Imperative DOM Construction:** `buildPopupContent()` in `src/chargers/ChargerMap.jsx` builds Leaflet popups with `document.createElement()` and `.textContent`.

## Privacy & Geolocation Flow

- **Explicit Consent:** **Find me** calls `navigator.geolocation.getCurrentPosition()` only on user click.
- **Client-Side Reverse Geocoding:** `reverseGeocodeCity()` (`src/chargers/geocode.js`) queries Nominatim directly in the browser and sends only the resolved city name to `/api/chargers?city=...`.

## Local Development

```bash
npm ci
npm run dev      # Vite dev server (proxies /api/chargers -> :3000, /api/users -> :3001, /api/live -> :3002)
npm run lint     # Runs Oxlint
npm run build    # Production build to dist/
```
