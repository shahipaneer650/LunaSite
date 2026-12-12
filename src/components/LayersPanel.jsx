import React, { useState } from 'react';
import { X, SlidersHorizontal } from 'lucide-react';

export default function LayersPanel({
  isOpen,
  onClose,
  layers,
  onToggleLayer,
  onChangeOpacity,
  onActivateSuitability,
}) {
  const [group, setGroup] = useState('surface');
  if (!isOpen) return null;

  const visibleLayers = layers.filter((l) => l.group === group);
  const suitabilityActive = layers.find((l) => l.id === 'suitability')?.enabled;

  return (
    <aside className="floating-drawer surface-panel" aria-label="Lunar map layers">
      <div className="drawer-header">
        <div>
          <h2 className="drawer-title">Lunar map layers</h2>
          <p className="drawer-sub">NASA LROC, LOLA, Diviner, LEND & Horizons</p>
        </div>
        <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close layers">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Composite Suitability Quick Action */}
      <div className="suitability-callout">
        <div className="callout-head">
          <span className="callout-title">Landing suitability composite</span>
          <span className="callout-meta">MCDA</span>
        </div>
        <p className="callout-desc">
          Combines LOLA slope (&lt;= 10°), Diviner thermal window, solar flux, and Earth line-of-sight.
        </p>
        <button
          type="button"
          className={`btn-secondary full-width ${suitabilityActive ? 'active' : ''}`}
          onClick={onActivateSuitability}
        >
          {suitabilityActive ? 'Hide suitability overlay' : 'Show suitability heatmap'}
        </button>
      </div>

      {/* Category Switch */}
      <div className="segmented-tabs">
        <button
          type="button"
          className={`seg-tab ${group === 'surface' ? 'active' : ''}`}
          onClick={() => setGroup('surface')}
        >
          Surface & terrain
        </button>
        <button
          type="button"
          className={`seg-tab ${group === 'environment' ? 'active' : ''}`}
          onClick={() => setGroup('environment')}
        >
          Environment & comms
        </button>
      </div>

      {/* Layer Rows */}
      <div className="drawer-scroll">
        {visibleLayers.map((layer) => (
          <div key={layer.id} className={`layer-card ${layer.enabled ? 'enabled' : ''}`}>
            <div className="layer-row-top">
              <label className="layer-check-label">
                <input
                  type="checkbox"
                  checked={layer.enabled}
                  onChange={() => onToggleLayer(layer.id)}
                />
                <span className="layer-name">{layer.name}</span>
              </label>
              <span className="layer-source">{layer.source}</span>
            </div>

            <p className="layer-desc">{layer.description}</p>

            {layer.enabled && (
              <div className="layer-controls">
                <div className="legend-strip">
                  <div
                    className="legend-bar"
                    style={{
                      background: `linear-gradient(90deg, ${layer.colors.join(', ')})`,
                    }}
                  />
                  <div className="legend-labels">
                    {layer.legend.map((lbl, idx) => (
                      <span key={idx}>{lbl}</span>
                    ))}
                  </div>
                </div>

                <div className="opacity-row">
                  <SlidersHorizontal size={14} strokeWidth={1.5} />
                  <span>Opacity</span>
                  <input
                    type="range"
                    min="0.15"
                    max="1.0"
                    step="0.05"
                    value={layer.opacity}
                    onChange={(e) => onChangeOpacity(layer.id, parseFloat(e.target.value))}
                  />
                  <span className="mono-num">{Math.round(layer.opacity * 100)}%</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
