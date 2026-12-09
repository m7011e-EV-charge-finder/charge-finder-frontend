import { useState } from 'react';

const CONNECTORS = ['', 'CCS', 'Type 2', 'CHAdeMO', 'Tesla', 'Schuko'];
const POWER_LEVELS = [
  { label: 'Any kW', value: 0 },
  { label: '22+ kW', value: 22 },
  { label: '50+ kW', value: 50 },
  { label: '150+ kW', value: 150 },
];

export function SearchControls({
  city,
  onCitySubmit,
  connector,
  onConnectorChange,
  minPower,
  onMinPowerChange,
  onClearFilters,
  onFindMe,
  locating,
  //showMap,
  //onToggleMap
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount = (connector ? 1 : 0) + (minPower > 0 ? 1 : 0);

  function handleSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onCitySubmit(String(formData.get('city') ?? ''));
  }

  return (
    <section className="controls-panel" aria-label="Search and filter chargers">
      <form className="search-row" onSubmit={handleSubmit}>
        <input
        key={city}
        name="city"
        type="text"
        className="city-input"
        placeholder="Search by city (e.g. Luleå, Stockholm)..."
        defaultValue={city}
        aria-label="Search by city"
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onFindMe}
          disabled={locating}
        >
          {locating ? 'Locating...' : 'Find me'}
        </button>
        <button
          type="button"
          className={`btn ${filtersOpen || activeFilterCount > 0 ? 'btn-active' : 'btn-secondary'}`}
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
        >
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
        </button>
      </form>

      {filtersOpen && (
        <div className="filter-drawer">
          <div className="filter-group">
            <span className="filter-label">Connector</span>
            <div className="pill-group" role="group" aria-label="Connector type">
              {CONNECTORS.map((value) => (
                <button
                  key={value || 'all'}
                  type="button"
                  className={`pill ${connector === value ? 'active' : ''}`}
                  onClick={() => onConnectorChange(value)}
                >
                  {value || 'All'}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">Min Power</span>
            <div className="pill-group" role="group" aria-label="Minimum power">
              {POWER_LEVELS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`pill ${minPower === opt.value ? 'active' : ''}`}
                  onClick={() => onMinPowerChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {activeFilterCount > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearFilters}>
              Reset filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
