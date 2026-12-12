import React, { useState } from 'react';
import { X, Ruler, MousePointerClick, Trash2 } from 'lucide-react';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';
import { computeTerrainProfile } from '../science/lunarPhysics';

export default function RulerModal({
  isOpen,
  onClose,
  rulerMode,
  onToggleRulerMode,
  rulerPoints,
  onSetRulerPoints,
}) {
  const [tab, setTab] = useState('distance');
  const [radiusKm, setRadiusKm] = useState(5.0);

  if (!isOpen) return null;

  const ptA = rulerPoints[0] || { lat: -89.44, lon: -137.31 };
  const ptB = rulerPoints[1] || { lat: -85.83, lon: 0.03 };
  const profileResult = computeTerrainProfile(ptA.lat, ptA.lon, ptB.lat, ptB.lon, 50);

  const elevations = profileResult.profile.map((p) => p.elevation_m);
  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);
  const elevSpan = Math.max(20, maxElev - minElev);

  const pathD = profileResult.profile
    .map((p, idx) => {
      const x = (idx / Math.max(1, profileResult.profile.length - 1)) * 460;
      const y = 105 - ((p.elevation_m - minElev) / elevSpan) * 90;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const fillD = `${pathD} L 460 112 L 0 112 Z`;

  const distKm = profileResult.totalDistanceM / 1000;
  const areaSqKm = Math.PI * radiusKm * radiusKm;

  return (
    <div className="modal-backdrop" role="dialog" aria-label="Surface Measurement and Profile Ruler">
      <div className="modal-shell modal-md surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <Ruler size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Surface distance & elevation profile</h2>
              <p className="drawer-sub">Geodesic measurement over spherical IAU_MOON_ME (R = 1,737.4 km)</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close ruler">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          <div className="segmented-tabs">
            <button
              type="button"
              className={`seg-tab ${tab === 'distance' ? 'active' : ''}`}
              onClick={() => setTab('distance')}
            >
              Distance & elevation profile
            </button>
            <button
              type="button"
              className={`seg-tab ${tab === 'area' ? 'active' : ''}`}
              onClick={() => setTab('area')}
            >
              Landing ellipse area
            </button>
          </div>

          {tab === 'distance' ? (
            <>
              <div className="ruler-toolbar">
                <button
                  type="button"
                  className={`btn-secondary ${rulerMode ? 'active' : ''}`}
                  onClick={onToggleRulerMode}
                >
                  <MousePointerClick size={14} strokeWidth={1.5} />
                  <span>{rulerMode ? 'Click Moon to place points (Active)' : 'Pick points directly on Moon'}</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onSetRulerPoints([])}
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                  <span>Clear pins</span>
                </button>
              </div>

              <div className="two-col-grid">
                <div className="sub-card">
                  <div className="sub-card-label">Point A (Origin)</div>
                  <select
                    className="select-input"
                    value=""
                    onChange={(e) => {
                      const lm = LUNAR_LANDMARKS.find((l) => l.id === e.target.value);
                      if (lm) onSetRulerPoints([{ lat: lm.lat, lon: lm.lon }, ptB]);
                    }}
                  >
                    <option value="">Select preset landmark…</option>
                    {LUNAR_LANDMARKS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  <div className="coord-pair mono-num">
                    {ptA.lat.toFixed(3)}°, {ptA.lon.toFixed(3)}°
                  </div>
                </div>

                <div className="sub-card">
                  <div className="sub-card-label">Point B (Destination)</div>
                  <select
                    className="select-input"
                    value=""
                    onChange={(e) => {
                      const lm = LUNAR_LANDMARKS.find((l) => l.id === e.target.value);
                      if (lm) onSetRulerPoints([ptA, { lat: lm.lat, lon: lm.lon }]);
                    }}
                  >
                    <option value="">Select preset landmark…</option>
                    {LUNAR_LANDMARKS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  <div className="coord-pair mono-num">
                    {ptB.lat.toFixed(3)}°, {ptB.lon.toFixed(3)}°
                  </div>
                </div>
              </div>

              <div className="four-stat-row">
                <div className="stat-cell">
                  <span className="stat-label">Surface distance</span>
                  <span className="stat-val mono-num">{distKm.toFixed(2)} km</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Max slope</span>
                  <span className={`stat-val mono-num ${profileResult.maxSlopeDeg > 14 ? 'text-danger' : 'text-pass'}`}>
                    {profileResult.maxSlopeDeg}°
                  </span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Elevation gain</span>
                  <span className="stat-val mono-num">+{profileResult.elevGainM} m</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Elevation loss</span>
                  <span className="stat-val mono-num">-{profileResult.elevLossM} m</span>
                </div>
              </div>

              <div className="chart-box">
                <div className="chart-header">
                  <span>Topographic cross-section (LOLA DEM)</span>
                  <span className="mono-num">
                    Min {minElev} m · Max {maxElev} m
                  </span>
                </div>
                <svg viewBox="0 0 460 116" className="profile-svg" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="lolaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e5a93c" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#e5a93c" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="28" x2="460" y2="28" stroke="rgba(237,237,237,0.08)" strokeDasharray="3 3" />
                  <line x1="0" y1="64" x2="460" y2="64" stroke="rgba(237,237,237,0.08)" strokeDasharray="3 3" />
                  <line x1="0" y1="100" x2="460" y2="100" stroke="rgba(237,237,237,0.08)" strokeDasharray="3 3" />
                  <path d={fillD} fill="url(#lolaFill)" />
                  <path d={pathD} fill="none" stroke="#e5a93c" strokeWidth="2" />
                </svg>
              </div>
            </>
          ) : (
            <div className="sub-card">
              <div className="area-row">
                <div>
                  <div className="sub-card-label">Circular exploration radius</div>
                  <p className="drawer-sub">Operational envelope around landing target</p>
                </div>
                <div className="stat-val mono-num">{areaSqKm.toFixed(1)} km²</div>
              </div>
              <div className="opacity-row" style={{ marginTop: 12 }}>
                <span>Radius</span>
                <input
                  type="range"
                  min="0.5"
                  max="50"
                  step="0.5"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(parseFloat(e.target.value))}
                />
                <span className="mono-num">{radiusKm.toFixed(1)} km</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
