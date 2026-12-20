import { useEffect, useRef, useState } from 'react';

const POWER_LEVELS = [
  { label: 'Any kW', value: 0 },
  { label: '22+ kW', value: 22 },
  { label: '50+ kW', value: 50 },
  { label: '150+ kW', value: 150 },
];

const STALL_LEVELS = [
  { label: 'Any', value: 0 },
  { label: '2+', value: 2 },
  { label: '4+', value: 4 },
  { label: '8+', value: 8 },
];

const AVAILABLE_LEVELS = [
  { label: 'Any', value: 0 },
  { label: '1+', value: 1 },
  { label: '2+', value: 2 },
  { label: '4+', value: 4 },
];

export function SearchControls({
  city,
  onCitySubmit,
  cities = [],
  connectors = [],
  paymentMethods = [],
  connector,
  onConnectorChange,
  minPower,
  onMinPowerChange,
  minStalls,
  onMinStallsChange,
  minAvailable,
  onMinAvailableChange,
  open24h,
  onOpen24hChange,
  payment,
  onPaymentChange,
  companyOnly,
  onCompanyOnlyChange,
  onClearFilters,
  onFindMe,
  locating,
}) {
  const [draftQuery, setDraftQuery] = useState('');
  const [isEditingQuery, setIsEditingQuery] = useState(false);
  const [openSuggestions, setOpenSuggestions] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const blurTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
    };
  }, []);

  const query = isEditingQuery ? draftQuery : city;

  const normalizedQuery = query.trim().toLowerCase();
  const suggestions = normalizedQuery
    ? cities
        .filter((c) => c.toLowerCase().includes(normalizedQuery))
        .sort((a, b) => {
          const aStarts = a.toLowerCase().startsWith(normalizedQuery) ? 0 : 1;
          const bStarts = b.toLowerCase().startsWith(normalizedQuery) ? 0 : 1;
          return aStarts - bStarts || a.localeCompare(b, 'sv');
        })
        .slice(0, 8)
    : [];

  const activeFilterCount =
    (connector ? 1 : 0) +
    (minPower > 0 ? 1 : 0) +
    (minStalls > 0 ? 1 : 0) +
    (minAvailable > 0 ? 1 : 0) +
    (open24h ? 1 : 0) +
    (payment ? 1 : 0) +
    (companyOnly ? 1 : 0);

  function submitCity(nextCity) {
    setDraftQuery(nextCity);
    setIsEditingQuery(false);
    setOpenSuggestions(false);
    onCitySubmit(nextCity);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      submitCity('');
      return;
    }
    const exactMatch = cities.find((c) => c.toLowerCase() === trimmed.toLowerCase());
    const resolvedCity = exactMatch || suggestions[0] || trimmed;
    submitCity(resolvedCity);
  }

  return (
    <section className="controls-panel" aria-label="Search and filter chargers">
      <form className="search-row" onSubmit={handleSubmit}>
        <div className="autocomplete-box">
          <input
            type="text"
            className="city-input"
            placeholder="Search city..."
            value={query}
            onChange={(e) => {
              setDraftQuery(e.target.value);
              setIsEditingQuery(true);
              setOpenSuggestions(true);
            }}
            onFocus={() => {
              if (!isEditingQuery) {
                setDraftQuery(city);
                setIsEditingQuery(true);
              }
              setOpenSuggestions(true);
            }}
            onBlur={() => {
              blurTimeoutRef.current = setTimeout(() => setOpenSuggestions(false), 150);
            }}
            aria-label="Search by city"
            aria-autocomplete="list"
          />

          {openSuggestions && suggestions.length > 0 && (
            <ul className="suggestions-list" role="listbox">
              {suggestions.map((item) => (
                <li key={item}>
                  <button
                    type="button"
                    className="suggestion-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (blurTimeoutRef.current) clearTimeout(blurTimeoutRef.current);
                      submitCity(item);
                    }}
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setIsEditingQuery(false);
            onFindMe();
          }}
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
              <button
                type="button"
                className={`pill ${connector === '' ? 'active' : ''}`}
                onClick={() => onConnectorChange('')}
              >
                All
              </button>
              {connectors.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`pill ${connector === value ? 'active' : ''}`}
                  onClick={() => onConnectorChange(value)}
                >
                  {value}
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

          <div className="filter-group">
            <span className="filter-label">Stalls</span>
            <div className="pill-group" role="group" aria-label="Minimum stalls">
              {STALL_LEVELS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`pill ${minStalls === opt.value ? 'active' : ''}`}
                  onClick={() => onMinStallsChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethods.length > 0 && (
            <div className="filter-group">
              <span className="filter-label">Payment</span>
              <div className="pill-group" role="group" aria-label="Payment method">
                <button
                  type="button"
                  className={`pill ${payment === '' ? 'active' : ''}`}
                  onClick={() => onPaymentChange('')}
                >
                  Any
                </button>
                {paymentMethods.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`pill ${payment === value ? 'active' : ''}`}
                    onClick={() => onPaymentChange(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="filter-group">
            <span className="filter-label">Availability &amp; Access</span>
            <div className="pill-group" role="group" aria-label="Availability and access">
              <button
                type="button"
                className={`pill ${open24h ? 'active' : ''}`}
                onClick={() => onOpen24hChange(!open24h)}
              >
                Open 24/7
              </button>
              <button
                type="button"
                className={`pill ${companyOnly ? 'active' : ''}`}
                onClick={() => onCompanyOnlyChange(!companyOnly)}
              >
                Company chargers only
              </button>
            </div>
          </div>

          <div className="filter-group">
            <span className="filter-label">Available Now</span>
            <div className="pill-group" role="group" aria-label="Minimum available stalls">
              {AVAILABLE_LEVELS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`pill ${minAvailable === opt.value ? 'active' : ''}`}
                  onClick={() => onMinAvailableChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={activeFilterCount === 0}
              onClick={onClearFilters}
            >
              Clear filters
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
