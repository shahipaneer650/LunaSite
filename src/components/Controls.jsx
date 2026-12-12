import React, { useState } from 'react';
import {
  Plus,
  Minus,
  Compass,
  Sun,
  Maximize,
  Minimize,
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
  onResetView,
}) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleZoomIn = () => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    const carto = Cesium.Ellipsoid.MOON.cartesianToCartographic(viewer.camera.position);
    const newAlt = Math.max(carto.height * 0.55, 2000.0);

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        carto.longitude,
        carto.latitude,
        newAlt,
        Cesium.Ellipsoid.MOON
      ),
      duration: 0.6,
    });
  };

  const handleZoomOut = () => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    const carto = Cesium.Ellipsoid.MOON.cartesianToCartographic(viewer.camera.position);
    const newAlt = Math.min(carto.height * 1.8, 12000000.0);

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromRadians(
        carto.longitude,
        carto.latitude,
        newAlt,
        Cesium.Ellipsoid.MOON
      ),
      duration: 0.6,
    });
  };

  const handleResetNorth = () => {
    const viewer = viewerRef?.current;
    if (!viewer || viewer.isDestroyed()) return;
    if (onResetView) onResetView();
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(0.0, 0.0, 4800000.0, Cesium.Ellipsoid.MOON),
      orientation: {
        heading: 0.0,
        pitch: -Cesium.Math.PI_OVER_TWO,
        roll: 0.0,
      },
      duration: 1.4,
    });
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
      <div className="lighting-chip surface-panel" aria-live="polite">
        <span>Lighting:</span>
        <span className="lighting-chip-value">{LIGHTING_LABELS[lightingMode]}</span>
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
            title="Reset globe view"
            aria-label="Reset globe view"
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
