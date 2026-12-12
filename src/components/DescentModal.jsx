import React, { useEffect, useState } from 'react';
import { X, Rocket, Play, Pause, RotateCcw } from 'lucide-react';
import { DESCENT_TRAJECTORIES } from '../data/trajectories';

export default function DescentModal({
  isOpen,
  onClose,
  activeTrajectory,
  onSelectTrajectory,
  currentIndex,
  onChangeIndex,
  cameraMode,
  onChangeCameraMode,
}) {
  const [isPlaying, setIsPlaying] = useState(false);

  const traj = activeTrajectory || DESCENT_TRAJECTORIES[0];
  const curPoint = traj.points[currentIndex] || traj.points[0];

  useEffect(() => {
    if (!isPlaying || !isOpen) return;
    const timer = setInterval(() => {
      onChangeIndex((prev) => {
        if (prev >= traj.points.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 180);
    return () => clearInterval(timer);
  }, [isPlaying, isOpen, traj.points.length, onChangeIndex]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop modal-bottom-dock" role="dialog" aria-label="Spacecraft Descent Planner">
      <div className="modal-shell modal-md surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <Rocket size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Spacecraft descent visualizer</h2>
              <p className="drawer-sub">{traj.classification}</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close descent planner">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          <div className="profile-pills-row">
            {DESCENT_TRAJECTORIES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`profile-pill ${traj.id === t.id ? 'active' : ''}`}
                onClick={() => {
                  setIsPlaying(false);
                  onChangeIndex(0);
                  onSelectTrajectory(t);
                }}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="four-stat-row">
            <div className="stat-cell">
              <span className="stat-label">Phase</span>
              <span className="stat-val" style={{ fontSize: 12 }}>{curPoint.stage}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Altitude</span>
              <span className="stat-val mono-num">{(curPoint.altitude_m / 1000).toFixed(2)} km</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Velocity</span>
              <span className="stat-val mono-num">{curPoint.velocity_m_s} m/s</span>
            </div>
            <div className="stat-cell">
              <span className="stat-label">Mission T+</span>
              <span className="stat-val mono-num">{curPoint.time_s} s</span>
            </div>
          </div>

          <div className="playback-row">
            <button type="button" className="btn-primary" onClick={() => setIsPlaying(!isPlaying)}>
              {isPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} />}
              <span>{isPlaying ? 'Pause' : 'Play descent'}</span>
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
              <span>Reset</span>
            </button>
            <input
              type="range"
              min="0"
              max={traj.points.length - 1}
              value={currentIndex}
              onChange={(e) => {
                setIsPlaying(false);
                onChangeIndex(parseInt(e.target.value, 10));
              }}
              style={{ flex: 1 }}
            />
          </div>

          <div>
            <div className="sub-card-label" style={{ marginBottom: 6 }}>Camera tracking mode</div>
            <div className="profile-pills-row">
              {[
                { id: 1, label: '1 · Mission overview' },
                { id: 2, label: '2 · Chase cam' },
                { id: 3, label: '3 · Final approach' },
                { id: 4, label: '4 · Landing site' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`profile-pill ${cameraMode === m.id ? 'active' : ''}`}
                  onClick={() => onChangeCameraMode(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {traj.is_illustrative && (
            <p className="drawer-sub">
              Notice: Illustrative conceptual profile only, not a flight-certified guidance trajectory.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
