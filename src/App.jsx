export default function App() {
  return (
    <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>Charge Finder</h1>
      <p>Browse EV chargers without signing in.</p>
      <button type="button" onClick={() => (globalThis.location.href = '/auth')}>
        Sign in
      </button>
    </main>
  );
}
