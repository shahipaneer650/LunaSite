import React, { useState, useRef, useEffect } from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { LUNAR_POI } from '../data/lunarPlaces';

export default function Header({ activePOI, onSelectPOI, onClearPOI }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const shellRef = useRef(null);

  const selectedPlace = LUNAR_POI.find((p) => p.id === activePOI) || null;

  const filteredPlaces = LUNAR_POI.filter((poi) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      poi.name.toLowerCase().includes(q) ||
      poi.subtitle.toLowerCase().includes(q) ||
      poi.summary.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    const handleOutside = (e) => {
      if (shellRef.current && !shellRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div className="earth-search-shell" ref={shellRef}>
      <div className="earth-search-bar">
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
            placeholder="Search craters or sites"
            aria-label="Search lunar landmarks"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
          />
        </div>

        {(query || selectedPlace) && (
          <button
            type="button"
            className="search-clear-btn"
            aria-label="Clear selection"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
              if (onClearPOI) onClearPOI();
            }}
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="places-dropdown surface-panel" role="listbox" aria-label="Lunar landmarks">
          <div className="places-section-label">Lunar landmarks</div>
          {filteredPlaces.length === 0 ? (
            <div className="place-empty">No matching craters or sites</div>
          ) : (
            filteredPlaces.map((poi) => (
              <button
                key={poi.id}
                type="button"
                role="option"
                aria-selected={activePOI === poi.id}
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
            ))
          )}
        </div>
      )}

      {!isOpen && selectedPlace && (
        <div className="active-place-card surface-panel">
          <div className="active-place-head">
            <span className="active-place-name">
              {selectedPlace.name} — {selectedPlace.subtitle}
            </span>
          </div>
          <p className="active-place-summary">{selectedPlace.summary}</p>
          <div className="active-place-coords">{selectedPlace.detail}</div>
        </div>
      )}
    </div>
  );
}
