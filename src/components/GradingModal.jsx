import React, { useState } from 'react';
import { X, ShieldCheck, Download, Copy, Check, SlidersHorizontal } from 'lucide-react';
import {
  MISSION_PROFILES,
  gradeSiteForMission,
  gradeAllProfiles,
  exportGradingMarkdown,
} from '../science/siteGrader';

export default function GradingModal({
  isOpen,
  onClose,
  initialLat,
  initialLon,
  selectedCoords,
  utcIso,
  onFlyToCoords,
}) {
  const [lat, setLat] = useState(initialLat ?? -69.3676);
  const [lon, setLon] = useState(initialLon ?? 32.3481);
  const [missionId, setMissionId] = useState('human_landing');
  const [useCustomWeights, setUseCustomWeights] = useState(false);
  const [weights, setWeights] = useState(MISSION_PROFILES[0].defaultWeights);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const activeWeights = useCustomWeights ? weights : null;
  const result = gradeSiteForMission(Number(lat) || 0, Number(lon) || 0, missionId, activeWeights, utcIso);
  const allProfiles = gradeAllProfiles(Number(lat) || 0, Number(lon) || 0, utcIso);

  const handleSelectProfile = (id) => {
    setMissionId(id);
    const p = MISSION_PROFILES.find((m) => m.id === id);
    if (p) setWeights(p.defaultWeights);
  };

  const handleCopyMd = () => {
    const md = exportGradingMarkdown(result);
    navigator.clipboard?.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMd = () => {
    const md = exportGradingMarkdown(result);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lunasite-dossier-${result.info.lat.toFixed(2)}_${result.info.lon.toFixed(2)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-label="Mission Suitability Grader">
      <div className="modal-shell modal-lg surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <ShieldCheck size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Mission suitability & safety screening</h2>
              <p className="drawer-sub">Multi-criteria decision analysis with zero-tolerance safety gates</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close grader">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          {/* Coordinates Bar */}
          <div className="grader-target-bar">
            <div className="coord-inputs-inline">
              <label>
                <span>Lat</span>
                <input
                  type="number"
                  step="0.01"
                  value={lat}
                  onChange={(e) => setLat(parseFloat(e.target.value))}
                  className="compact-input mono-num"
                />
              </label>
              <label>
                <span>Lon</span>
                <input
                  type="number"
                  step="0.01"
                  value={lon}
                  onChange={(e) => setLon(parseFloat(e.target.value))}
                  className="compact-input mono-num"
                />
              </label>
            </div>
            <div className="inline-btns">
              {selectedCoords && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setLat(Number(selectedCoords.lat.toFixed(4)));
                    setLon(Number(selectedCoords.lon.toFixed(4)));
                  }}
                >
                  Use explorer pin
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  onFlyToCoords(Number(lat), Number(lon), result.info.regionLabel);
                  onClose();
                }}
              >
                Fly to site
              </button>
            </div>
          </div>

          {/* 5 Mission Profile Pills */}
          <div className="profile-pills-row">
            {MISSION_PROFILES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`profile-pill ${missionId === p.id ? 'active' : ''}`}
                onClick={() => handleSelectProfile(p.id)}
              >
                {p.name}
              </button>
            ))}
            <button
              type="button"
              className={`profile-pill ${useCustomWeights ? 'active' : ''}`}
              onClick={() => setUseCustomWeights(!useCustomWeights)}
            >
              <SlidersHorizontal size={13} strokeWidth={1.5} />
              <span>Custom weights</span>
            </button>
          </div>

          {/* Optional Custom Weights */}
          {useCustomWeights && (
            <div className="sub-card weights-grid">
              {Object.entries(weights).map(([k, val]) => (
                <div key={k} className="weight-slider-item">
                  <div className="weight-label">
                    <span>{k}</span>
                    <span className="mono-num">{val}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={val}
                    onChange={(e) => setWeights({ ...weights, [k]: parseInt(e.target.value, 10) })}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Top Verdict Banner */}
          <div className="verdict-grid">
            <div className="sub-card score-card-compact">
              <span className="stat-label">Suitability score</span>
              <div className="big-score mono-num">
                {result.overallScore}
                <span className="score-denom">/100</span>
              </div>
              <span className={`grade-badge ${result.safetyStatus === 'FAIL' ? 'fail' : 'pass'}`}>
                Grade {result.grade}
              </span>
            </div>

            <div className="sub-card safety-card-compact">
              <div className="safety-head">
                <span className="stat-label">Mandatory flight safety screening</span>
                <span className={`safety-pill ${result.safetyStatus.toLowerCase()}`}>
                  {result.safetyStatus}
                </span>
              </div>
              <p className="drawer-sub" style={{ marginTop: 4 }}>{result.summary}</p>
              <div className="safety-list">
                {result.safetyChecks.map((c) => (
                  <div key={c.name} className="safety-row">
                    <span className="safety-name">{c.name}</span>
                    <span className="mono-num safety-obs">{c.observed}</span>
                    <span className={`safety-tag ${c.status.toLowerCase()}`}>{c.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* All-5 Profile Comparison & Parameter Breakdown */}
          <div className="two-col-grid">
            <div className="sub-card">
              <div className="sub-card-label">All 5 mission profiles comparison</div>
              <div className="bar-list">
                {allProfiles.map((p) => (
                  <div key={p.missionId} className="bar-row">
                    <div className="bar-row-head">
                      <span>{p.missionName}</span>
                      <span className="mono-num">
                        {p.overallScore} · <span className={p.safetyStatus === 'FAIL' ? 'text-danger' : 'text-pass'}>{p.safetyStatus}</span>
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className={`bar-fill ${p.safetyStatus === 'FAIL' ? 'danger' : ''}`}
                        style={{ width: `${Math.min(100, p.overallScore)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sub-card">
              <div className="sub-card-label">Criteria score breakdown</div>
              <div className="param-list">
                {result.parameters.map((param) => (
                  <div key={param.key} className="param-row">
                    <span className="param-name">{param.name}</span>
                    <span className="mono-num param-raw">{param.raw}</span>
                    <span className="mono-num param-weight">{param.weight}% wt</span>
                    <span className="mono-num param-score">{param.score}/100</span>
                  </div>
                ))}
              </div>

              {result.groundTruth && (
                <div className="ground-truth-note">
                  <strong>ChaSTE Ground Truth ({result.groundTruth.distanceKm} km):</strong> Observed{' '}
                  {result.groundTruth.observedSurfaceTempK} K vs model {result.groundTruth.predictedMaxTempK} K
                  (Δ {result.groundTruth.deltaK} K).
                </div>
              )}
            </div>
          </div>

          {/* Pros & Cons */}
          <div className="two-col-grid">
            <div className="sub-card">
              <div className="sub-card-label text-pass">Strengths & advantages</div>
              <ul className="findings-ul">
                {result.pros.length ? (
                  result.pros.map((item, idx) => <li key={idx}>{item}</li>)
                ) : (
                  <li>Standard lunar orbital geometry</li>
                )}
              </ul>
            </div>
            <div className="sub-card">
              <div className="sub-card-label text-danger">Hazards & operational risks</div>
              <ul className="findings-ul">
                {result.cons.length ? (
                  result.cons.map((item, idx) => <li key={idx}>{item}</li>)
                ) : (
                  <li>Sub-5 m boulder hazards require lander hazard-avoidance radar</li>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <span className="drawer-sub">Decision-support prototype evaluated against NASA PDS models (Not flight certified)</span>
          <div className="inline-btns">
            <button type="button" className="btn-secondary" onClick={handleCopyMd}>
              {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.5} />}
              <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
            </button>
            <button type="button" className="btn-primary" onClick={handleDownloadMd}>
              <Download size={14} strokeWidth={1.5} />
              <span>Export dossier (.md)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
