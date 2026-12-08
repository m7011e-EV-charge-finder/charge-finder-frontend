import Keycloak from 'keycloak-js';

export const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL || 'https://group-12-m7011e-ltu.se/auth',
  realm: import.meta.env.VITE_KEYCLOAK_REALM || 'charge-finder',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'charge-finder-frontend',
});

let initPromise = null;

export function initKeycloak() {
  if (!initPromise) {
    initPromise = keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      silentCheckSsoRedirectUri: `${globalThis.location.origin}/silent-check-sso.html`,
    });
  }
  return initPromise;
}
