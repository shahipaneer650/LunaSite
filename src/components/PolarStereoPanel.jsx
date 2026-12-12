import React, { useState } from 'react';
import { X, Crosshair } from 'lucide-react';
import { LUNAR_LANDMARKS, SOUTH_POLE_FEATURES } from '../data/lunarPlaces';
import { computeEphemeris } from '../science/lunarPhysics';

export default function PolarStereoPanel({
  isOpen,
  onClose,
  selectedCoords,
  utcIso,
  onPickPolarCoord,
}) {
  const [hoverInfo, setHoverInfo] = useState(null);
  if (!isOpen) return null;

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 148;
  const maxColat = 10; // 80°S to 90°S

  const project = (lat, lon) => {
    const colat = Math.max(0, 90 + lat); // lat is negative in south pole
    const r = (colat / maxColat) * maxR;
    const rad = (lon * Math.PI) / 180;
    return {
      x: cx + r * Math.sin(rad),
      y: cy - r * Math.cos(rad),
      r,
    };
  };

  const handleSvgClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * size;
    const py = ((e.clientY - rect.top) / rect.height) * size;
    const dx = px - cx;
    const dy = cy - py;
    const r = Math.hypot(dx, dy);
    const colat = (r / maxR) * maxColat;
    if (colat > 10.5) return;
    const lat = -(90 - Math.min(10, colat));
    let lon = (Math.atan2(dx, dy) * 180) / Math.PI;
    onPickPolarCoord({ lat, lon }, `South Pole (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`);
  };

  const handleSvgMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * size;
    const py = ((e.clientY - rect.top) / rect.height) * size;
    const dx = px - cx;
    const dy = cy - py;
    const r = Math.hypot(dx, dy);
    const colat = (r / maxR) * maxColat;
    if (colat > 10.5) {
      setHoverInfo(null);
      return;
    }
    const lat = -(90 - Math.min(10, colat));
    const lon = (Math.atan2(dx, dy) * 180) / Math.PI;
    setHoverInfo({ lat, lon });
  };

  const ephem = computeEphemeris(-89.5, 0, utcIso);
  const sunRad = (ephem.sunAzimuthDeg * Math.PI) / 180;
  const earthRad = (ephem.earthAzimuthDeg * Math.PI) / 180;

  return (
    <aside className="polar-panel surface-panel" aria-label="South Pole Stereographic Projection">
      <div className="drawer-header">
        <div className="polar-title-row">
          <Crosshair size={16} strokeWidth={1.5} />
          <div>
            <h2 className="drawer-title">South Pole stereographic grid</h2>
            <p className="drawer-sub">80°S to 90°S azimuthal projection (zero polar distortion)</p>
          </div>
        </div>
        <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close polar grid">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="polar-svg-wrap">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="polar-svg"
          onClick={handleSvgClick}
          onMouseMove={handleSvgMove}
          onMouseLeave={() => setHoverInfo(null)}
        >
          {/* Parallels: 88, 86, 84, 82, 80°S */}
          {[2, 4, 6, 8, 10].map((colat) => (
            <g key={colat}>
              <circle
                cx={cx}
                cy={cy}
                r={(colat / maxColat) * maxR}
                fill="none"
                stroke="rgba(237,237,237,0.12)"
                strokeDasharray={colat === 10 ? undefined : '2 3'}
              />
              <text
                x={cx + 4}
                y={cy - (colat / maxColat) * maxR + 10}
                fill="#85858b"
                fontSize="9"
                fontFamily="IBM Plex Mono, monospace"
              >
                -{90 - colat}°
              </text>
            </g>
          ))}

          {/* Meridian spokes */}
          {[0, 45, 90, 135, 180, -135, -90, -45].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={cx}
                y1={cy}
                x2={cx + maxR * Math.sin(rad)}
                y2={cy - maxR * Math.cos(rad)}
                stroke="rgba(237,237,237,0.08)"
              />
            );
          })}

          {/* Major craters & PSRs */}
          {SOUTH_POLE_FEATURES.map((f) => {
            const p = project(f.lat, f.lon);
            const rPx = Math.max(4, (f.radiusKm / 303) * maxR);
            return (
              <g key={f.name}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={rPx}
                  fill={f.isPSR ? 'rgba(124, 58, 237, 0.25)' : 'rgba(229, 169, 60, 0.16)'}
                  stroke={f.isPSR ? 'rgba(167, 139, 250, 0.55)' : 'rgba(229, 169, 60, 0.6)'}
                  strokeWidth="1"
                />
                <text
                  x={p.x}
                  y={p.y - rPx - 3}
                  textAnchor="middle"
                  fill="#a1a1a6"
                  fontSize="9"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  {f.name}
                </text>
              </g>
            );
          })}

          {/* Artemis / South Pole Landmarks */}
          {LUNAR_LANDMARKS.filter((l) => l.lat <= -80).map((l) => {
            const p = project(l.lat, l.lon);
            return (
              <circle
                key={l.id}
                cx={p.x}
                cy={p.y}
                r="4"
                fill="#4cc38a"
                stroke="#09090b"
                strokeWidth="1.5"
              />
            );
          })}

          {/* Selected Coordinate Crosshair */}
          {selectedCoords && selectedCoords.lat <= -80 && (() => {
            const p = project(selectedCoords.lat, selectedCoords.lon);
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="6" fill="none" stroke="#ededed" strokeWidth="1.5" />
                <circle cx={p.x} cy={p.y} r="2.5" fill="#e5a93c" />
              </g>
            );
          })()}

          {/* Dynamic Sun & Earth Azimuth Arrows */}
          <line
            x1={cx}
            y1={cy}
            x2={cx + 38 * Math.sin(sunRad)}
            y2={cy - 38 * Math.cos(sunRad)}
            stroke="#e5a93c"
            strokeWidth="1.8"
          />
          <text
            x={cx + 46 * Math.sin(sunRad)}
            y={cy - 46 * Math.cos(sunRad)}
            textAnchor="middle"
            fill="#e5a93c"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            Sun
          </text>

          <line
            x1={cx}
            y1={cy}
            x2={cx + 32 * Math.sin(earthRad)}
            y2={cy - 32 * Math.cos(earthRad)}
            stroke="#4cc38a"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <text
            x={cx + 42 * Math.sin(earthRad)}
            y={cy - 42 * Math.cos(earthRad)}
            textAnchor="middle"
            fill="#4cc38a"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            Earth
          </text>
        </svg>
      </div>

      <div className="polar-footer mono-num">
        <span>
          {hoverInfo
            ? `${Math.abs(hoverInfo.lat).toFixed(2)}°S, ${hoverInfo.lon.toFixed(2)}°E`
            : 'Click grid to inspect & fly globe'}
        </span>
        <span>Purple = PSR cold trap</span>
      </div>
    </aside>
  );
}
