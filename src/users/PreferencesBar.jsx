import { useEffect, useState } from 'react';
import { useUserApi } from './useUserApi.js';
import './profile.css';

// One-click search from the search page: picks a saved vehicle and combines it
// with the user's preferred payment method. Rendered only while signed in and
// on the search view, so it refetches after edits on the profile page.
export function PreferencesBar({ onApply }) {
  const api = useUserApi();
  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleId, setVehicleId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.getMe(), api.listVehicles()])
      .then(([me, list]) => {
        if (!active) return;
        setProfile(me);
        setVehicles(list);
        setVehicleId(list[0]?.id ?? '');
      })
      .catch((err) => console.warn('Could not load preferences:', err.message));
    return () => {
      active = false;
    };
  }, [api]);

  if (!profile) return null;

  const payment = profile.preferredPayment;
  if (vehicles.length === 0 && !payment) {
    return (
      <p className="muted">
        Save a vehicle and a preferred payment method under <strong>My profile</strong> to search
        with one click.
      </p>
    );
  }

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? null;

  return (
    <section className="profile-section">
      <div className="profile-row">
        <strong>My preferences</strong>
        {vehicles.length > 0 && (
          <select
            value={vehicleId}
            aria-label="Vehicle"
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="">No vehicle</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name || 'Unnamed vehicle'} ({v.connectorType}
                {v.minPowerKw > 0 ? `, ${v.minPowerKw}+ kW` : ''})
              </option>
            ))}
          </select>
        )}
        <span className="muted">Payment: {payment || 'no preference'}</span>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!vehicle && !payment}
          onClick={() => onApply(vehicle, payment)}
        >
          Search with my preferences
        </button>
      </div>
    </section>
  );
}
