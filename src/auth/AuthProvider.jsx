import { useEffect, useState, useCallback, useMemo } from 'react';
import { AuthContext } from './AuthContext.js';
import { keycloak, initKeycloak } from './keycloak.js';

export function AuthProvider({ children }) {
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    initKeycloak()
      .then((auth) => {
        if (!active) return;
        setAuthenticated(Boolean(auth));
        if (auth && keycloak.tokenParsed) {
          setUser({
            id: keycloak.tokenParsed.sub,
            username: keycloak.tokenParsed.preferred_username,
            email: keycloak.tokenParsed.email,
            roles: keycloak.tokenParsed.realm_access?.roles ?? [],
          });
        }
      })
      .catch((err) => {
        console.error('Keycloak init failed:', err);
      })
      .finally(() => {
        if (active) setInitialized(true);
      });

    keycloak.onAuthLogout = () => {
      setAuthenticated(false);
      setUser(null);
    };

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(() => {
    keycloak.login({ redirectUri: globalThis.location.origin });
  }, []);

  const logout = useCallback(() => {
    keycloak.logout({ redirectUri: globalThis.location.origin });
  }, []);

  const getToken = useCallback(async () => {
    if (!keycloak.authenticated) return null;
    await keycloak.updateToken(30);
    return keycloak.token;
  }, []);

  const value = useMemo(
    () => ({ initialized, authenticated, user, login, logout, getToken }),
    [initialized, authenticated, user, login, logout, getToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
