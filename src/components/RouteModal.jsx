import React, { useEffect, useState } from 'react';
import { X, Route, Play, Pause, RotateCcw } from 'lucide-react';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';
import { ROVER_PROFILES, computeSurfaceRoute } from '../science/pathfinding';

export default function RouteModal({
  isOpen,
  onClose,
  activeRoute,
  onSetRoute,
  currentIndex,
  onChangeIndex,
  onFocusRoute,
}) {
  const [startId, setStartId] = useState('shackleton_ridge');
  const [goalId, setGoalId] = useState('shackleton');
  const [roverId, setRoverId] = useState('viper');
  const [maxSlope, setMaxSlope] = useState(15);
  const [avoidPsr, setAvoidPsr] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleCompute = () => {
    const s = LUNAR_LANDMARKS.find((l) => l.id === startId) || LUNAR_LANDMARKS[3];
    const g = LUNAR_LANDMARKS.find((l) => l.id === goalId) || LUNAR_LANDMARKS[7];
    const res = computeSurfaceRoute({
      startLat: s.lat,
      startLon: s.lon,
      goalLat: g.lat,
      goalLon: g.lon,
      roverProfileId: roverId,
      maxSlopeDeg: maxSlope,
      avoidPsr,
    });
    setIsPlaying(false);
    onChangeIndex(0);
    onSetRoute(res);
    if (onFocusRoute) onFocusRoute((s.lat + g.lat) / 2, (s.lon + g.lon) / 2);
  };

  useEffect(() => {
    if (!isPlaying || !activeRoute || !isOpen) return;
    const timer = setInterval(() => {
      onChangeIndex((prev) => {
        if (prev >= activeRoute.waypoints.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 140);
    return () => clearInterval(timer);
  }, [isPlaying, activeRoute, isOpen, onChangeIndex]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop modal-bottom-dock" role="dialog" aria-label="Surface Rover Route Planner">
      <div className="modal-shell modal-md surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <Route size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">A* Surface rover route planner</h2>
              <p className="drawer-sub">Terrain-aware traversability grid over LOLA slopes & PSR hazards</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close route planner">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          <div className="two-col-grid">
            <div className="sub-card">
              <div className="sub-card-label">Start location</div>
              <select className="select-input" value={startId} onChange={(e) => setStartId(e.target.value)}>
                {LUNAR_LANDMARKS.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
            <div className="sub-card">
              <div className="sub-card-label">Destination</div>
              <select className="select-input" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                {LUNAR_LANDMARKS.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="two-col-grid">
            <div className="sub-card">
              <div className="sub-card-label">Rover mobility profile</div>
              <select className="select-input" value={roverId} onChange={(e) => setRoverId(e.target.value)}>
                {ROVER_PROFILES.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} ({r.speedMs} m/s)</option>
                ))}
              </select>
            </div>
            <div className="sub-card">
              <div className="opacity-row" style={{ marginTop: 0 }}>
                <span>Max slope</span>
                <input
                  type="range"
                  min="8"
                  max="22"
                  value={maxSlope}
                  onChange={(e) => setMaxSlope(parseInt(e.target.value, 10))}
                />
                <span className="mono-num">{maxSlope}°</span>
              </div>
              <label className="layer-check-label" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={avoidPsr} onChange={(e) => setAvoidPsr(e.target.checked)} />
                <span>Avoid cryogenic PSR traps</span>
              </label>
            </div>
          </div>

          <button type="button" className="btn-primary full-width" onClick={handleCompute}>
            Compute A* terrain-aware path
          </button>

          {activeRoute && (
            <>
              <div className="four-stat-row">
                <div className="stat-cell">
                  <span className="stat-label">Distance</span>
                  <span className="stat-val mono-num">{activeRoute.totalDistanceKm} km</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Max slope</span>
                  <span className="stat-val mono-num">{activeRoute.maxSlopeEncounteredDeg}°</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Gain / Loss</span>
                  <span className="stat-val mono-num">+{activeRoute.elevationGainM}/-{activeRoute.elevationLossM} m</span>
                </div>
                <div className="stat-cell">
                  <span className="stat-label">Est. drive time</span>
                  <span className="stat-val mono-num">{activeRoute.estimatedHours} hrs</span>
                </div>
              </div>

              <div className="playback-row">
                <button type="button" className="btn-secondary" onClick={() => setIsPlaying(!isPlaying)}>
                  {isPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} />}
                  <span>{isPlaying ? 'Pause' : 'Simulate rover'}</span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setIsPlaying(false);
                    onChangeIndex(0);
                  }}
                >
                  <RotateCcw size={14} strokeWidth={1.5} />
                </button>
                <input
                  type="range"
                  min="0"
                  max={Math.max(0, activeRoute.waypoints.length - 1)}
                  value={currentIndex}
                  onChange={(e) => {
                    setIsPlaying(false);
                    onChangeIndex(parseInt(e.target.value, 10));
                  }}
                  style={{ flex: 1 }}
                />
              </div>
              <p className="drawer-sub">
                Macro-scale A* traversability estimate; micro-scale obstacles (&lt; 5 m) require rover stereovision.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
