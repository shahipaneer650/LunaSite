import React, { useState, useRef, useEffect } from 'react';
import { Search, MapPin, Navigation, X } from 'lucide-react';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';
import missions28 from '../data/missions28.json';

function parseCoordinateInput(raw) {
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*[°,\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = parseFloat(m[1]);
  const lon = parseFloat(m[2]);
  if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 360) {
    return null;
  }
  return { lat, lon: lon > 180 ? lon - 360 : lon };
}

export default function Header({
  activePOI,
  onSelectPOI,
  onFlyToCoords,
  onClearSelection,
}) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const shellRef = useRef(null);

  const parsedCoord = parseCoordinateInput(query);
  const q = query.trim().toLowerCase();

  const matchingLandmarks = LUNAR_LANDMARKS.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
  );

  const matchingMissions = q
    ? missions28
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.site_name.toLowerCase().includes(q) ||
            m.agency.toLowerCase().includes(q)
        )
        .slice(0, 5)
    : [];

  useEffect(() => {
    const handleOutside = (e) => {
      if (shellRef.current && !shellRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (parsedCoord && onFlyToCoords) {
      onFlyToCoords(parsedCoord.lat, parsedCoord.lon, `${parsedCoord.lat.toFixed(2)}°, ${parsedCoord.lon.toFixed(2)}°`);
      setIsOpen(false);
      return;
    }
    if (matchingLandmarks.length > 0) {
      const top = matchingLandmarks[0];
      onSelectPOI(top.id);
      setQuery(top.name);
      setIsOpen(false);
    } else if (matchingMissions.length > 0 && onFlyToCoords) {
      const m = matchingMissions[0];
      onFlyToCoords(m.latitude_deg, m.longitude_deg, m.name);
      setQuery(m.name);
      setIsOpen(false);
    }
  };

  return (
    <div className="earth-search-shell" ref={shellRef}>
      <form className="earth-search-bar" onSubmit={handleSubmit}>
        <div className="brand-mark" title="LunaSite">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="9.5" cy="9.5" r="1.5" />
            <circle cx="15" cy="13.5" r="2" />
          </svg>
          <span className="brand-name">LunaSite</span>
        </div>

        <div className="search-input-wrap">
          <Search size={16} strokeWidth={1.5} aria-hidden="true" />
          <input
            type="text"
            className="search-input"
            placeholder="Search sites, missions, or lat, lon"
            aria-label="Search craters, missions, or coordinates"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
          />
        </div>

        {(query || activePOI) && (
          <button
            type="button"
            className="search-clear-btn"
            aria-label="Clear selection"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
              if (onClearSelection) onClearSelection();
            }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </form>

      {isOpen && (
        <div className="places-dropdown surface-panel" role="listbox" aria-label="Lunar search results">
          {parsedCoord && (
            <button
              type="button"
              className="place-row active"
              onClick={() => {
                onFlyToCoords(parsedCoord.lat, parsedCoord.lon, `${parsedCoord.lat.toFixed(2)}°, ${parsedCoord.lon.toFixed(2)}°`);
                setIsOpen(false);
              }}
            >
              <div className="place-row-main">
                <span className="place-icon-box">
                  <Navigation size={16} strokeWidth={1.5} />
                </span>
                <div className="place-text">
                  <span className="place-title">
                    Fly to {parsedCoord.lat.toFixed(4)}°, {parsedCoord.lon.toFixed(4)}°
                  </span>
                  <span className="place-sub">Direct coordinate jump & site inspection</span>
                </div>
              </div>
              <span className="place-meta">Enter</span>
            </button>
          )}

          {matchingLandmarks.length > 0 && (
            <>
              <div className="places-section-label">Landmarks & Artemis sites</div>
              {matchingLandmarks.slice(0, 7).map((poi) => (
                <button
                  key={poi.id}
                  type="button"
                  className={`place-row ${activePOI === poi.id ? 'active' : ''}`}
                  onClick={() => {
                    onSelectPOI(poi.id);
                    setQuery(poi.name);
                    setIsOpen(false);
                  }}
                >
                  <div className="place-row-main">
                    <span className="place-icon-box">
                      <MapPin size={16} strokeWidth={1.5} />
                    </span>
                    <div className="place-text">
                      <span className="place-title">{poi.name}</span>
                      <span className="place-sub">{poi.subtitle}</span>
                    </div>
                  </div>
                  <span className="place-meta">{poi.hasNAC ? '0.5 m' : '100 m'}</span>
                </button>
              ))}
            </>
          )}

          {matchingMissions.length > 0 && (
            <>
              <div className="places-section-label">Historical missions (28 catalog)</div>
              {matchingMissions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="place-row"
                  onClick={() => {
                    onFlyToCoords(m.latitude_deg, m.longitude_deg, m.name);
                    setQuery(m.name);
                    setIsOpen(false);
                  }}
                >
                  <div className="place-row-main">
                    <span className="place-icon-box">
                      <MapPin size={16} strokeWidth={1.5} />
                    </span>
                    <div className="place-text">
                      <span className="place-title">{m.name}</span>
                      <span className="place-sub">{m.agency} · {m.site_name}</span>
                    </div>
                  </div>
                  <span className="place-meta">{m.landing_date.slice(0, 4)}</span>
                </button>
              ))}
            </>
          )}

          {!parsedCoord && matchingLandmarks.length === 0 && matchingMissions.length === 0 && (
            <div className="place-empty">No matching craters, missions, or coordinates</div>
          )}
        </div>
      )}
    </div>
  );
}
