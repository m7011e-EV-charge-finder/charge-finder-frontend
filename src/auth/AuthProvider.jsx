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

  // Keycloak "application-initiated actions": Keycloak shows the relevant screen
  // (re-authenticating the user first) and sends them back to the app afterwards.
  const changePassword = useCallback(() => {
    keycloak.login({ action: 'UPDATE_PASSWORD', redirectUri: globalThis.location.origin });
  }, []);

  // Keycloak's account console, where the user can edit email and personal info.
  const manageAccount = useCallback(() => {
    keycloak.accountManagement();
  }, []);

  // Needs the "Delete Account" required action enabled in the realm and the
  // account/delete-account role on the user (see setup notes).
  const deleteAccount = useCallback(() => {
    keycloak.login({ action: 'delete_account', redirectUri: globalThis.location.origin });
  }, []);

  const getToken = useCallback(async () => {
    if (!keycloak.authenticated) return null;
    try{
      await keycloak.updateToken(30);
      return keycloak.token;
    } catch {
      setAuthenticated(false);
      setUser(null);
      throw new Error("Session expired. Please sign in again.")
    }
  }, []);

  const value = useMemo(
    () => ({
      initialized,
      authenticated,
      user,
      login,
      logout,
      getToken,
      changePassword,
      manageAccount,
      deleteAccount,
    }),
    [
      initialized,
      authenticated,
      user,
      login,
      logout,
      getToken,
      changePassword,
      manageAccount,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
