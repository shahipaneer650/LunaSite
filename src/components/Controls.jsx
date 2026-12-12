import React, { useState } from 'react';
import {
  Plus,
  Minus,
  Compass,
  Sun,
  Maximize,
  Minimize,
  RotateCw,
} from 'lucide-react';
import * as Cesium from 'cesium';

const LIGHTING_LABELS = {
  sun: 'Terminator sun',
  topdown: 'Overhead sun',
  ambient: 'Flat albedo',
};

export default function Controls({
  viewerRef,
  lightingMode,
  setLightingMode,
  autoRotate,
  onToggleAutoRotate,
  onResetView,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const flyToLocation = (lon, lat, alt, pitchDeg = -90) => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, alt, Cesium.Ellipsoid.MOON),
      orientation: {
        heading: 0.0,
        pitch: Cesium.Math.toRadians(pitchDeg),
        roll: 0.0,
      },
      duration: 1.4,
    });
  };

  const handleZoomIn = () => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    const carto = Cesium.Ellipsoid.MOON.cartesianToCartographic(viewer.camera.position);
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        carto.longitude,
        carto.latitude,
        Math.max(carto.height * 0.55, 2000.0),
        Cesium.Ellipsoid.MOON
      ),
      duration: 0.55,
    });
  };

  const handleZoomOut = () => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    const carto = Cesium.Ellipsoid.MOON.cartesianToCartographic(viewer.camera.position);
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        carto.longitude,
        carto.latitude,
        Math.min(carto.height * 1.8, 12000000.0),
        Cesium.Ellipsoid.MOON
      ),
      duration: 0.55,
    });
  };

  const handleResetNorth = () => {
    if (onResetView) onResetView();
    flyToLocation(0.0, 0.0, 4800000.0, -90);
  };

  const handleToggleLighting = () => {
    setLightingMode((prev) => {
      if (prev === 'sun') return 'topdown';
      if (prev === 'topdown') return 'ambient';
      return 'sun';
    });
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  };

  return (
    <>
      <div className="top-right-pills">
        <button
          type="button"
          className="surface-pill-btn"
          onClick={() => flyToLocation(0.0, 89.85, 260000.0, -88)}
          title="Fly to Lunar North Pole"
        >
          North Pole
        </button>
        <button
          type="button"
          className="surface-pill-btn"
          onClick={() => flyToLocation(0.0, -89.85, 220000.0, -88)}
          title="Fly to Lunar South Pole"
        >
          South Pole
        </button>
        <div className="lighting-chip surface-panel" aria-live="polite">
          <span>Lighting:</span>
          <span className="lighting-chip-value">{LIGHTING_LABELS[lightingMode]}</span>
        </div>
      </div>

      <div className="earth-controls">
        <div className="control-group surface-panel">
          <button
            type="button"
            className="control-btn"
            onClick={handleZoomIn}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus size={16} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            className="control-btn"
            onClick={handleZoomOut}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus size={16} strokeWidth={1.5} />
          </button>

          <div className="control-divider" />

          <button
            type="button"
            className="control-btn"
            onClick={handleResetNorth}
            title="Reset global Moon view"
            aria-label="Reset global Moon view"
          >
            <Compass size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="control-group surface-panel">
          <button
            type="button"
            className={`control-btn ${lightingMode !== 'sun' ? 'active' : ''}`}
            onClick={handleToggleLighting}
            title={`Lighting: ${LIGHTING_LABELS[lightingMode]}`}
            aria-label="Cycle lighting angle"
          >
            <Sun size={16} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            className={`control-btn ${autoRotate ? 'active' : ''}`}
            onClick={onToggleAutoRotate}
            title={autoRotate ? 'Stop globe rotation' : 'Auto-rotate globe'}
            aria-label="Toggle auto-rotate"
          >
            <RotateCw size={16} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            className="control-btn"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize size={16} strokeWidth={1.5} />
            ) : (
              <Maximize size={16} strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
