import React from 'react';

export default function StatusOverlay({ telemetry, isLoading }) {
  if (!telemetry) return null;

  const { latitude, longitude, altitudeKm, resolution } = telemetry;

  const latStr = `${Math.abs(latitude).toFixed(2)}°${latitude >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(longitude).toFixed(2)}°${longitude >= 0 ? 'E' : 'W'}`;
  const altStr =
    altitudeKm >= 1000
      ? `${(altitudeKm / 1000).toFixed(2)}k km`
      : `${Math.round(altitudeKm)} km`;

  return (
    <div className="status-hud surface-panel">
      <div className="hud-item">
        <span className="hud-value">
          {latStr}, {lonStr}
        </span>
      </div>

      <span className="hud-sep" />

      <div className="hud-item">
        <span className="hud-label">Alt</span>
        <span className="hud-value">{altStr}</span>
      </div>

      <span className="hud-sep" />

      <div className="hud-item">
        <span className="hud-value">{isLoading ? 'Loading' : resolution}</span>
      </div>
    </div>
  );
}
