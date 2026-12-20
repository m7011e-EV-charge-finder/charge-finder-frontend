import { useMemo, useState } from 'react';
import './App.css';
import { useAuth } from './auth/AuthContext.js';
import { useChargers, useChargerFacets, useChargersByIds } from './chargers/useChargers.js';
import { useLiveAvailability } from './chargers/useLiveAvailability.js';
import { reverseGeocodeCity } from './chargers/geocode.js';
import { SearchControls } from './chargers/SearchControls.jsx';
import { ChargerCard } from './chargers/ChargerCard.jsx';
import { ChargerMap } from './chargers/ChargerMap.jsx';
import { ProfilePage } from './users/ProfilePage.jsx';
import { PreferencesBar } from './users/PreferencesBar.jsx';
import { useFavourites, getChargerId } from './users/useFavourites.js';

const PAGE_SIZE = 24;

export default function App() {
  const { initialized, authenticated, user, login, logout } = useAuth();

  const [view, setView] = useState('search'); // 'search' | 'favourites' | 'profile'
  const [city, setCity] = useState('');
  const [connector, setConnector] = useState('');
  const [minPower, setMinPower] = useState(0);
  const [offset, setOffset] = useState(0);

  const [minStalls, setMinStalls] = useState(0);
  const [minAvailable, setMinAvailable] = useState(0);
  const [open24h, setOpen24h] = useState(false);
  const [payment, setPayment] = useState('');
  const [companyOnly, setCompanyOnly] = useState(false);

  const { cities, connectors, paymentMethods } = useChargerFacets();
  const favourites = useFavourites();
  const showProfile = view === 'profile' && authenticated;
  const showFavourites = view === 'favourites' && authenticated;
  const isSearchView = !showProfile && !showFavourites;

  const favouriteIds = favourites.favourites.map((f) => f.chargerId);
  const { byId: stationsById, loading: loadingFavourites } = useChargersByIds(
    authenticated ? favouriteIds : []
  );

  const [selectedStation, setSelectedStation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const { chargers, total, loading, error } = useChargers({
    city,
    connector,
    minPower,
    minStalls,
    open24h,
    payment,
    companyOnly,
    limit: PAGE_SIZE,
    offset,
  });

  const liveIds = useMemo(() => {
    const ids = chargers.map((s) => s.id);
    if (authenticated) ids.push(...favouriteIds);
    return ids;
  }, [chargers, authenticated, favouriteIds]);

  const { availabilityById } = useLiveAvailability(liveIds);

  const visibleChargers =
    minAvailable > 0
      ? chargers.filter((s) => (availabilityById[s.id]?.available ?? 0) >= minAvailable)
      : chargers;

  function updateSearch(fn) {
    fn();
    setOffset(0);
    setSelectedStation(null);
  }

  function handleFindMe() {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setLocating(true);
    setGeoError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const detectedCity = await reverseGeocodeCity(
            pos.coords.latitude,
            pos.coords.longitude
          );
          if (detectedCity) {
            updateSearch(() => setCity(detectedCity));
          } else {
            setGeoError('Could not match your location to a city.');
          }
        } catch (err) {
          setGeoError(err.message || 'Location lookup failed.');
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setGeoError(err.message || 'Location permission denied.');
        setLocating(false);
      },
      { timeout: 10000 }
    );
  }

  // Apply a saved vehicle and/or preferred payment method as search filters.
  function applyPreferences(vehicle, preferredPayment) {
    updateSearch(() => {
      if (vehicle) {
        setConnector(vehicle.connectorType);
        setMinPower(vehicle.minPowerKw);
      }
      if (preferredPayment) setPayment(preferredPayment);
    });
    setView('search');
  }

  function handleToggleFavourite(station) {
    const chargerId = getChargerId(station);
    if (chargerId) favourites.toggle(chargerId);
  }

  function handleSelectOnMap(station) {
    setSelectedStation(station);
  }

  const hasPrev = offset > 0;
  const hasNext = offset + PAGE_SIZE < total;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <h1 className="app-title">Charge Finder</h1>
          <p className="app-subtitle">Browse EV charging stations — no account required</p>
        </div>

        <div className="auth-bar">
          {!initialized ? (
            <span className="muted">Checking session...</span>
          ) : authenticated ? (
            <>
              <button
                type="button"
                className={`btn ${showFavourites ? 'btn-active' : 'btn-secondary'}`}
                onClick={() => setView(showFavourites ? 'search' : 'favourites')}
              >
                Favourites{favouriteIds.length > 0 ? ` (${favouriteIds.length})` : ''}
              </button>
              <button
                type="button"
                className={`btn ${showProfile ? 'btn-active' : 'btn-secondary'}`}
                onClick={() => setView(showProfile ? 'search' : 'profile')}
              >
                {showProfile ? 'Search' : 'My profile'}
              </button>
              <span className="user-badge">{user?.username}</span>
              <button type="button" className="btn btn-secondary" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={login}>
              Sign in
            </button>
          )}
        </div>
      </header>

      {showProfile && (
        <main className="main-content">
          <ProfilePage
            connectors={connectors}
            paymentMethods={paymentMethods}
            favourites={favourites}
            stationsById={stationsById}
            onBack={() => setView('search')}
            onUseVehicle={applyPreferences}
          />
        </main>
      )}

      {showFavourites && (
        <main className="main-content">
          <div className="results-header">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setView('search')}>
              &larr; Back to search
            </button>
            <h2>My favourites</h2>
          </div>

          {favourites.error && <p className="status-banner error">{favourites.error}</p>}

          {loadingFavourites && favouriteIds.length > 0 ? (
            <p className="muted">Loading favourite stations...</p>
          ) : favouriteIds.length === 0 ? (
            <p className="empty-state">
              No favourites yet. Click the star on a charger in the search results.
            </p>
          ) : (
            <div className="cards-grid">
              {favouriteIds.map((id) => {
                const station = stationsById[id];
                if (!station) {
                  return (
                    <article key={id} className="charger-card">
                      <div className="card-header">
                        <div>
                          <h3>{id}</h3>
                          <p className="card-subtitle">Station details unavailable</p>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => favourites.toggle(id)}
                        >
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                }

                return (
                  <ChargerCard
                    key={station.id}
                    station={station}
                    availability={availabilityById[station.id]}
                    isSelected={selectedStation?.id === station.id}
                    onSelectOnMap={handleSelectOnMap}
                    isFavourite={favourites.ids.has(getChargerId(station))}
                    onToggleFavourite={
                      favourites.enabled && getChargerId(station) ? handleToggleFavourite : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* kept mounted (just hidden) so search state survives a visit to the profile */}
      <main className="main-content" style={!isSearchView ? { display: 'none' } : undefined}>
        {authenticated && isSearchView && <PreferencesBar onApply={applyPreferences} />}

        <SearchControls
          city={city}
          onCitySubmit={(val) => updateSearch(() => setCity(val))}
          cities={cities}
          connectors={connectors}
          paymentMethods={paymentMethods}
          connector={connector}
          onConnectorChange={(val) => updateSearch(() => setConnector(val))}
          minPower={minPower}
          onMinPowerChange={(val) => updateSearch(() => setMinPower(val))}
          minStalls={minStalls}
          onMinStallsChange={(val) => updateSearch(() => setMinStalls(val))}
          minAvailable={minAvailable}
          onMinAvailableChange={(val) => updateSearch(() => setMinAvailable(val))}
          open24h={open24h}
          onOpen24hChange={(val) => updateSearch(() => setOpen24h(val))}
          payment={payment}
          onPaymentChange={(val) => updateSearch(() => setPayment(val))}
          companyOnly={companyOnly}
          onCompanyOnlyChange={(val) => updateSearch(() => setCompanyOnly(val))}
          onClearFilters={() =>
            updateSearch(() => {
              setConnector('');
              setMinPower(0);
              setMinStalls(0);
              setMinAvailable(0);
              setOpen24h(false);
              setPayment('');
              setCompanyOnly(false);
            })
          }
          onFindMe={handleFindMe}
          locating={locating}
        />

        {geoError && <p className="status-banner error">{geoError}</p>}
        {favourites.error && <p className="status-banner error">{favourites.error}</p>}
        {error && <p className="status-banner error">{error}</p>}

        <section aria-live="polite">
          {!city.trim() ? (
            <p className="empty-state">
              Enter a city or click <strong>Find me</strong> to search for charging stations.
            </p>
          ) : (
          <>
              <div className="results-header">
                <h2>
                  {loading
                    ? 'Loading stations...'
                    : minAvailable > 0
                      ? `${visibleChargers.length} with ${minAvailable}+ available on this page (${total} total in ${city.trim()})`
                      : `${total} station${total === 1 ? '' : 's'} in ${city.trim()}`}
                </h2>
              </div>

              {!loading && visibleChargers.length === 0 ? (
                <div className="empty-state">
                  <p>
                    {minAvailable > 0
                      ? `No stations on this page have ${minAvailable}+ available right now (stations without recent live updates are treated as 0).`
                      : 'No charging stations matched your search. Try another city or reset filters.'}
                  </p>
                  {minAvailable > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => updateSearch(() => setMinAvailable(0))}
                    >
                      Clear Available Now filter
                    </button>
                  )}
                </div>
              ) : (
                <div className="cards-grid">
                  {visibleChargers.map((station) => (
                    <ChargerCard
                    key={station.id}
                    station={station}
                    availability={availabilityById[station.id]}
                    isSelected={selectedStation?.id === station.id}
                    onSelectOnMap={handleSelectOnMap}
                    isFavourite={favourites.ids.has(getChargerId(station))}
                    onToggleFavourite={
                      favourites.enabled && getChargerId(station) ? handleToggleFavourite : undefined
                    }
                    />
                  ))}
                </div>
              )}

              {(hasPrev || hasNext) && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={!hasPrev || loading}
                    onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
                  >
                    Previous
                  </button>
                  <span className="muted">
                    Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={!hasNext || loading}
                    onClick={() => setOffset((o) => o + PAGE_SIZE)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {selectedStation && (
        <div
          className="map-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Map for ${selectedStation.name}`}
          onClick={() => setSelectedStation(null)}
        >
          <div className="map-modal" onClick={(e) => e.stopPropagation()}>
            <div className="map-modal-header">
              <div>
                <h3>{selectedStation.name}</h3>
                <p className="card-subtitle">
                  {[selectedStation.street, selectedStation.zipcode, selectedStation.city]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <button
                type="button"
                className="map-close-btn"
                onClick={() => setSelectedStation(null)}
                aria-label="Close map"
              >
                &times;
              </button>
            </div>

            <ChargerMap chargers={[selectedStation]} selectedStation={selectedStation} />
          </div>
        </div>
      )}

    </div>
  );
}
