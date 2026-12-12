import React, { useState } from 'react';
import { X, ShieldCheck, Bookmark, Ruler } from 'lucide-react';
import { inspectLocationFull } from '../science/lunarPhysics';

export default function LocationInspector({
  selectedCoords,
  selectedLabel,
  utcIso,
  onClose,
  onOpenGrader,
  onSaveSite,
  onStartMeasureFrom,
}) {
  const [bookmarkName, setBookmarkName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!selectedCoords) return null;

  const data = inspectLocationFull(selectedCoords.lat, selectedCoords.lon, utcIso);
  const nearest = data.nearbyMissions[0];

  const handleSave = () => {
    const label = bookmarkName.trim() || selectedLabel || `Site ${data.lat.toFixed(2)}°, ${data.lon.toFixed(2)}°`;
    onSaveSite({
      id: `site_${Date.now()}`,
      name: label,
      lat: data.lat,
      lon: data.lon,
      notes: `${data.regionLabel} · Elev ${data.elevationM} m · Slope ${data.slopeDeg}°`,
      createdAt: new Date().toISOString(),
    });
    setBookmarkName('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <aside className="inspector-card surface-panel" aria-label="Inspected lunar location">
      <div className="drawer-header">
        <div>
          <h2 className="drawer-title">{selectedLabel || data.regionLabel}</h2>
          <p className="drawer-sub mono-num">
            {Math.abs(data.lat).toFixed(4)}°{data.lat >= 0 ? 'N' : 'S'},{' '}
            {Math.abs(data.lon).toFixed(4)}°{data.lon >= 0 ? 'E' : 'W'} · IAU_MOON_ME
          </p>
        </div>
        <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close inspector">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="inspector-grid">
        <div className="stat-cell">
          <span className="stat-label">LOLA elevation</span>
          <span className="stat-val mono-num">{data.elevationM} m</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Local slope</span>
          <span className={`stat-val mono-num ${data.slopeDeg > 12 ? 'text-danger' : data.slopeDeg > 9 ? 'text-accent' : 'text-pass'}`}>
            {data.slopeDeg}°
          </span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">Diviner temp</span>
          <span className="stat-val mono-num">{data.tMinK}–{data.tMaxK} K</span>
        </div>
        <div className="stat-cell">
          <span className="stat-label">LEND hydrogen</span>
          <span className="stat-val mono-num">{data.lendWehPct} wt%</span>
        </div>
      </div>

      <div className="inspector-meta-list">
        <div className="meta-line">
          <span className="meta-key">Sun vector</span>
          <span className="meta-val mono-num">
            El {data.sunElevationDeg}° · Az {data.sunAzimuthDeg}° ({data.sunIlluminated ? `${data.solarPowerPct}% flux` : 'Shadowed'})
          </span>
        </div>
        <div className="meta-line">
          <span className="meta-key">Earth DTE link</span>
          <span className={`meta-val mono-num ${data.dteVisible ? 'text-pass' : 'text-danger'}`}>
            {data.dteVisible ? `+${data.earthElevationDeg}° · ${data.activeDsn}` : 'Occluded (Relay required)'}
          </span>
        </div>
        {nearest && (
          <div className="meta-line">
            <span className="meta-key">Nearest landing</span>
            <span className="meta-val mono-num">
              {nearest.name} ({nearest.distanceKm} km)
            </span>
          </div>
        )}
      </div>

      <div className="inspector-bookmark-row">
        <input
          type="text"
          className="compact-input"
          placeholder="Candidate site label"
          value={bookmarkName}
          onChange={(e) => setBookmarkName(e.target.value)}
        />
        <button type="button" className="btn-secondary" onClick={handleSave} title="Bookmark target">
          <Bookmark size={14} strokeWidth={1.5} />
          <span>{savedNotice ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <div className="inspector-actions">
        <button
          type="button"
          className="btn-primary"
          onClick={() => onOpenGrader(data.lat, data.lon)}
        >
          <ShieldCheck size={15} strokeWidth={1.5} />
          <span>Run mission grading</span>
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => onStartMeasureFrom({ lat: data.lat, lon: data.lon })}
        >
          <Ruler size={15} strokeWidth={1.5} />
          <span>Measure</span>
        </button>
      </div>
    </aside>
  );
}
