export function ChargerCard({ station, availability, isSelected, onSelectOnMap, isFavourite, onToggleFavourite }) {
  const coords = station.location?.coordinates;
  const hasCoords =
    Array.isArray(coords) &&
    coords.length === 2 &&
    Number.isFinite(coords[0]) &&
    Number.isFinite(coords[1]);

  const addressLine = [station.street, station.zipcode, station.city]
    .filter(Boolean)
    .join(', ');

  const liveBadge = !availability
    ? { text: 'No live data', className: 'live-unknown' }
    : availability.available > 0
      ? { text: `${availability.available} available now`, className: 'live-available' }
      : { text: '0 available now', className: 'live-full' };

  return (
    <article className={`charger-card ${isSelected ? 'selected' : ''}`}>
      <div className="card-header">
        <div>
          <h3>{station.name}</h3>
          <p className="card-subtitle">{addressLine || 'Address unavailable'}</p>
        </div>
        <div className="profile-row">
          {station.maxPowerKw > 0 && (
            <span className="power-badge">{station.maxPowerKw} kW</span>
          )}
          {onToggleFavourite && (
            <button
              type="button"
              className={`fav-btn ${isFavourite ? 'active' : ''}`}
              onClick={() => onToggleFavourite(station)}
              aria-pressed={isFavourite}
              aria-label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
            >
              {isFavourite ? '\u2605' : '\u2606'}
            </button>
          )}
        </div>
      </div>

      <p className="card-meta">
        <span className={`live-badge ${liveBadge.className}`}>{liveBadge.text}</span>
        {' · '}
        Total points: <strong>{station.numberOfPoints || 'Unknown'}</strong>
        {station.open24h === true && ' · Open 24/7'}
        {station.open24h === false && ' · Limited hours'}
        {station.isCompanyOnly && ' · Company only'}
      </p>
      {(station.connectors?.length > 0 || station.paymentMethods?.length > 0) && (
        <div className="connector-tags">
          {station.connectors?.map((conn) => (
            <span key={`${station.id}-${conn}`} className="tag">
              {conn}
            </span>
          ))}
          {station.paymentMethods?.map((method) => (
            <span key={`${station.id}-pay-${method}`} className="tag tag-muted">
              {method}
            </span>
          ))}
        </div>
      )}

      {hasCoords && (
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSelectOnMap(station)}
          >
            Show on map
          </button>
        </div>
      )}
    </article>
  );
}
