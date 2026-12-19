import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.js';
import { useUserApi } from './useUserApi.js';
import './profile.css';

export function ProfilePage({
  connectors = [],
  paymentMethods = [],
  favourites,
  onBack,
  onUseVehicle,
}) {
  const { user: authUser } = useAuth();
  const api = useUserApi();

  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [vehicleForm, setVehicleForm] = useState({
    name: '',
    connectorType: '',
    minPowerKw: 0,
  });

  useEffect(() => {
    let active = true;
    Promise.all([api.getMe(), api.listVehicles()])
      .then(([me, list]) => {
        if (!active) return;
        setProfile(me);
        setVehicles(list);
      })
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [api]);

  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  const savePayment = (value) =>
    run(async () => {
      setProfile(await api.setPreferredPayment(value || null));
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    });

  const addVehicle = (e) => {
    e.preventDefault();
    run(async () => {
      const vehicle = await api.addVehicle({
        name: vehicleForm.name.trim() || null,
        connectorType: vehicleForm.connectorType,
        minPowerKw: Number(vehicleForm.minPowerKw) || 0,
      });
      setVehicles((prev) => [vehicle, ...prev]);
      setVehicleForm({ name: '', connectorType: '', minPowerKw: 0 });
    });
  };

  const removeVehicle = (id) =>
    run(async () => {
      await api.deleteVehicle(id);
      setVehicles((prev) => prev.filter((v) => v.id !== id));
    });

  if (!profile && !error) return <p className="muted">Loading profile...</p>;

  return (
    <>
      <div className="results-header">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          &larr; Back to search
        </button>
        <h2>My profile{authUser?.username ? ` – ${authUser.username}` : ''}</h2>
      </div>

      {error && <p className="status-banner error">{error}</p>}

      {profile && (
        <>
          <section className="profile-section">
            <h2>Preferred payment method</h2>
            <div className="profile-row">
              <select
                value={profile.preferredPayment ?? ''}
                onChange={(e) => savePayment(e.target.value)}
              >
                <option value="">No preference</option>
                {/* keep a saved value selectable even if it is not in the facet list */}
                {profile.preferredPayment &&
                  !paymentMethods.includes(profile.preferredPayment) && (
                    <option value={profile.preferredPayment}>{profile.preferredPayment}</option>
                  )}
                {paymentMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              {saved && <span className="muted">Saved</span>}
            </div>
          </section>

          <section className="profile-section">
            <h2>My vehicles</h2>
            {vehicles.length === 0 ? (
              <p className="muted">No vehicles saved yet.</p>
            ) : (
              <ul className="profile-list">
                {vehicles.map((v) => (
                  <li key={v.id}>
                    <span>
                      <strong>{v.name || 'Unnamed vehicle'}</strong> · {v.connectorType}
                      {v.minPowerKw > 0 && ` · ${v.minPowerKw}+ kW`}
                    </span>
                    <span className="profile-row">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onUseVehicle(v, profile.preferredPayment)}
                      >
                        Search with this{profile.preferredPayment ? ` + ${profile.preferredPayment}` : ''}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => removeVehicle(v.id)}
                      >
                        Delete
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <form className="profile-row" onSubmit={addVehicle}>
              <input
                placeholder="Name (optional)"
                maxLength={100}
                value={vehicleForm.name}
                onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })}
              />
              <select
                required
                value={vehicleForm.connectorType}
                onChange={(e) => setVehicleForm({ ...vehicleForm, connectorType: e.target.value })}
              >
                <option value="">Connector…</option>
                {connectors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="0"
                max="1000"
                aria-label="Minimum power (kW)"
                placeholder="Min kW"
                value={vehicleForm.minPowerKw}
                onChange={(e) => setVehicleForm({ ...vehicleForm, minPowerKw: e.target.value })}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Add vehicle
              </button>
            </form>
          </section>

          <section className="profile-section">
            <h2>Favourite chargers</h2>
            {favourites.favourites.length === 0 ? (
              <p className="muted">
                No favourites yet. Click the star on a charger in the search results.
              </p>
            ) : (
              <ul className="profile-list">
                {favourites.favourites.map((f) => (
                  <li key={f.id}>
                    <span>{f.chargerId}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => favourites.toggle(f.chargerId)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </>
  );
}
