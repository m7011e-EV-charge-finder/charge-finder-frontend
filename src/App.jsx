import { useAuth } from './auth/AuthContext.js';

export default function App() {
  const { initialized, authenticated, user, login, logout } = useAuth();

  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>Charge Finder</h1>
      <p>Browse EV chargers without signing in.</p>

      {!initialized ? (
        <p>Checking session...</p>
      ) : authenticated ? (
        <div>
          <p>Signed in as <strong>{user?.username}</strong></p>
          <button type="button" onClick={logout}>
            Sign out
          </button>
        </div>
      ) : (
        <button type="button" onClick={login}>
          Sign in
        </button>
      )}
    </main>
  );
}
