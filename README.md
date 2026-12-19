# Charge Finder — Frontend (`charge-finder-frontend`)

React 19 + Vite 8 single-page application for searching, filtering, and viewing Swedish EV charging stations on an interactive Leaflet map. Served in production by Nginx behind Traefik Ingress.

## Key Features

- **Account-Free Browsing:** Search by city (with autocomplete powered by `/api/chargers/facets`) and filter by connector type, minimum power (kW), minimum stalls, payment method, 24/7 availability, and company-only access.
- **Interactive Map:** Renders station markers using Leaflet and OpenStreetMap tiles.
- **Optional Authentication:** Integrates `keycloak-js` (OIDC Authorization Code Flow with PKCE `S256` and silent `check-sso`) for sign-in/sign-out without blocking public charger search.
- **User Profile & Preferences:** When signed in, users can manage their preferred payment method, save/edit EV vehicles, bookmark favourite stations, and permanently delete their saved data or Keycloak account via `user-service` (`/api/users`).

## Security — XSS Prevention

- **React JSX Auto-Escaping:** All station metadata (names, street addresses, cities, connector tags, payment methods) and error messages are rendered through standard JSX text interpolation in `App.jsx`, `ChargerCard.jsx`, and `SearchControls.jsx`. `dangerouslySetInnerHTML` is never used.
- **Safe Imperative DOM Construction:** In `src/chargers/ChargerMap.jsx`, Leaflet marker popups are built by `buildPopupContent()` using `document.createElement()` and `.textContent` instead of interpolating station fields into raw HTML strings, eliminating DOM-based XSS vectors from external NOBIL data.

## Privacy & Geolocation Flow

- **Explicit Consent:** Clicking **Find me** invokes `navigator.geolocation.getCurrentPosition()` in `src/App.jsx`, triggering the browser's native location permission prompt. Location is never requested on page load.
- **Client-Side Reverse Geocoding (Data Minimization):** Coordinates stay in the browser—`reverseGeocodeCity()` (`src/chargers/geocode.js`) queries OpenStreetMap's Nominatim API directly from the client to resolve a city name, and only that city string is sent to `/api/chargers?city=...`. Raw GPS coordinates are never transmitted to or stored by the Charge Finder backend.

## Local Development

```bash
npm ci
npm run dev      # Starts Vite dev server (proxies /api/chargers -> http://localhost:3000)
npm run lint     # Runs Oxlint
npm run build    # Production build to dist/
```
