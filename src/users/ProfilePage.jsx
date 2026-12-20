import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.js';
import { useUserApi } from './useUserApi.js';
import { formatMinPower } from './format.js';
import './profile.css';

const EMPTY_VEHICLE = { name: '', connectorType: '', minPowerKw: '' };

export function ProfilePage({
  connectors = [],
  paymentMethods = [],
  favourites,
  stationsById = {},
  onBack,
  onUseVehicle,
}) {
  const { user: authUser, changePassword, manageAccount, deleteAccount } = useAuth();
  const api = useUserApi();

  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState(false);
  const [vehicleForm, setVehicleForm] = useState(EMPTY_VEHICLE);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_VEHICLE);

  // Danger zone: which confirmation panel is open ('data' | 'account' | null)
  const [confirm, setConfirm] = useState(null);
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);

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
    setNotice('');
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
    const name = vehicleForm.name.trim();
    if (!name) {
      setError('Please give your vehicle a name.');
      return;
    }
    run(async () => {
      const vehicle = await api.addVehicle({
        name,
        connectorType: vehicleForm.connectorType,
        minPowerKw: Number(vehicleForm.minPowerKw) || 0,
      });
      setVehicles((prev) => [vehicle, ...prev]);
      setVehicleForm(EMPTY_VEHICLE);
    });
  };

  function startEditVehicle(v) {
    setError('');
    setEditingVehicleId(v.id);
    setEditForm({
      name: v.name ?? '',
      connectorType: v.connectorType ?? '',
      minPowerKw: String(v.minPowerKw ?? 0),
    });
  }

  function cancelEditVehicle() {
    setEditingVehicleId(null);
    setEditForm(EMPTY_VEHICLE);
  }

  const saveVehicle = (e, id) => {
    e.preventDefault();
    const name = editForm.name.trim();
    const minPowerKw = Number(editForm.minPowerKw);

    if (!name) {
      setError('Please give your vehicle a name.');
      return;
    }
    if (!editForm.connectorType) {
      setError('Please choose a connector type.');
      return;
    }
    if (!Number.isFinite(minPowerKw) || minPowerKw < 0 || minPowerKw > 1000) {
      setError('Minimum power must be between 0 and 1000 kW.');
      return;
    }

    const updates = {
        name,
        connectorType: editForm.connectorType,
        minPowerKw,
      };

    return run(async () => {
      const updated = await api.updateVehicle(id, updates);
      setVehicles((prev) =>
        prev.map((v) => (v.id === id ? (updated ? { ...v, ...updated } : { ...v, ...updates }) : v))
      );
      setEditingVehicleId(null);
      setEditForm(EMPTY_VEHICLE);
    });
  };

  const removeVehicle = (id) =>
    run(async () => {
      await api.deleteVehicle(id);
      setVehicles((prev) => prev.filter((v) => v.id !== id));
    });

  function openConfirm(kind) {
    setConfirm(kind);
    setConfirmText('');
    setError('');
    setNotice('');
  }

  // Deletes vehicles, favourites and the payment preference. The login stays.
  async function deleteMyData() {
    setBusy(true);
    await run(async () => {
      await api.deleteMyData();
      setVehicles([]);
      setProfile((p) => ({ ...p, preferredPayment: null }));
      favourites.reset();
      setConfirm(null);
      setNotice('Your saved data has been deleted.');
    });
    setBusy(false);
  }

  // Data first (while the token is still valid), then hand over to Keycloak,
  // which asks for a final confirmation and removes the login.
  async function deleteMyAccount() {
    setBusy(true);
    setError('');
    try {
      await api.deleteMyData();
      favourites.reset();
      deleteAccount(); // redirects to Keycloak
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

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
      {notice && <p className="status-banner" role="status" aria-live="polite">{notice}</p>}

      <section className="profile-section">
        <h2>Account</h2>
        <p className="muted">
          Signed in as <strong>{authUser?.username}</strong>
          {authUser?.email && <> · {authUser.email}</>}
        </p>
        <div className="profile-row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={changePassword}>
            Change password
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={manageAccount}>
            Change email / account settings
          </button>
        </div>
        <p className="muted">These open our login service, where you may be asked to sign in again.</p>
      </section>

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
                    {editingVehicleId === v.id ? (
                      <form className="vehicle-form" onSubmit={(e) => saveVehicle(e, v.id)}>
                        <label className="field">
                          Name
                          <input
                            required
                            maxLength={100}
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          />
                        </label>
                        <label className="field">
                          Connector
                          <select
                            required
                            value={editForm.connectorType}
                            onChange={(e) => setEditForm({ ...editForm, connectorType: e.target.value })}
                          >
                            <option value="">Choose…</option>
                            {editForm.connectorType && !connectors.includes(editForm.connectorType) && (
                              <option value={editForm.connectorType}>{editForm.connectorType}</option>
                            )}
                            {connectors.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          Minimum power
                          <span className="input-suffix">
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0"
                              max="1000"
                              step="any"
                              value={editForm.minPowerKw}
                              onChange={(e) => setEditForm({ ...editForm, minPowerKw: e.target.value })}
                            />
                            <span>kW</span>
                          </span>
                        </label>
                        <span className="profile-row">
                          <button type="submit" className="btn btn-primary btn-sm">
                            Save
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={cancelEditVehicle}
                          >
                            Cancel
                          </button>
                        </span>
                      </form>
                    ) : (
                      <>
                        <span className="vehicle-title">
                          <strong>{v.name || 'Unnamed vehicle'}</strong>
                          <span className="chip">{v.connectorType}</span>
                          <span className="chip">{formatMinPower(v.minPowerKw)}</span>
                        </span>
                        <span className="profile-row">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onUseVehicle(v, profile.preferredPayment)}
                          >
                            Search with this
                            {profile.preferredPayment ? ` + ${profile.preferredPayment}` : ''}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEditVehicle(v)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => removeVehicle(v.id)}
                          >
                            Delete
                          </button>
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <form className="vehicle-form" onSubmit={addVehicle}>
              <label className="field">
                Name
                <input
                  required
                  maxLength={100}
                  placeholder="Enter the name of your vehicle"
                  value={vehicleForm.name}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })}
                />
              </label>
              <label className="field">
                Connector
                <select
                  required
                  value={vehicleForm.connectorType}
                  onChange={(e) =>
                    setVehicleForm({ ...vehicleForm, connectorType: e.target.value })
                  }
                >
                  <option value="">Choose…</option>
                  {connectors.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                Minimum power
                <span className="input-suffix">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="1000"
                    step="any"
                    placeholder="0 = any"
                    value={vehicleForm.minPowerKw}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, minPowerKw: e.target.value })
                    }
                  />
                  <span>kW</span>
                </span>
              </label>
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
                {favourites.favourites.map((f) => {
                  const station = stationsById[f.chargerId];
                  const location = station
                    ? [station.street, station.city].filter(Boolean).join(', ')
                    : '';

                  return (
                    <li key={f.id}>
                      <div>
                        <strong>{station?.name || f.chargerId}</strong>
                        <div className="muted">
                          {location ? `${location} · ${f.chargerId}` : f.chargerId}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => favourites.toggle(f.chargerId)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <section className="profile-section danger-zone">
        <h2>Delete data and account</h2>

        <div className="danger-item">
          <div>
            <h3>Delete my data</h3>
            <p className="muted">
              Removes your saved vehicles, favourite chargers and payment preference. You keep
              your account and can keep using the app.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={busy}
            onClick={() => openConfirm('data')}
          >
            Delete my data…
          </button>
        </div>

        {confirm === 'data' && (
          <div className="danger-confirm">
            <p>
              Delete all your saved vehicles, favourites and your payment preference? This cannot
              be undone.
            </p>
            <div className="profile-row">
              <button type="button" className="btn-danger" disabled={busy} onClick={deleteMyData}>
                {busy ? 'Deleting…' : 'Yes, delete my data'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => setConfirm(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="danger-item">
          <div>
            <h3>Delete my account</h3>
            <p className="muted">
              Deletes your saved data and then your login. You will be asked to confirm once more
              on the login page.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={busy}
            onClick={() => openConfirm('account')}
          >
            Delete my account…
          </button>
        </div>

        {confirm === 'account' && (
          <div className="danger-confirm">
            <p>
              This permanently deletes your account and all your data. Type <strong>DELETE</strong>{' '}
              to continue.
            </p>
            <div className="profile-row">
              <input
                aria-label="Type DELETE to confirm"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
              />
              <button
                type="button"
                className="btn-danger"
                disabled={busy || confirmText !== 'DELETE'}
                onClick={deleteMyAccount}
              >
                {busy ? 'Deleting…' : 'Delete my account'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => setConfirm(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
