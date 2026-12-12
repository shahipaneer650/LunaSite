import React, { useState, useEffect, useRef } from 'react';
import { X, History, Search, ArrowLeftRight, Navigation } from 'lucide-react';
import missions28 from '../data/missions28.json';
import { haversineDistanceM } from '../science/lunarPhysics';

export default function MissionsCatalogModal({
  isOpen,
  onClose,
  onFlyToMission,
}) {
  const [query, setQuery] = useState('');
  const [agency, setAgency] = useState('all');
  const [era, setEra] = useState('all');
  const [selectedMission, setSelectedMission] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [missionAId, setMissionAId] = useState('chandrayaan-3');
  const [missionBId, setMissionBId] = useState('apollo-11');
  const canvasRef = useRef(null);

  const filtered = missions28.filter((m) => {
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.site_name.toLowerCase().includes(q) ||
      m.agency.toLowerCase().includes(q) ||
      m.scientific_observations.toLowerCase().includes(q);
    const matchAgency =
      agency === 'all' ||
      m.agency.toLowerCase().includes(agency.toLowerCase()) ||
      m.country.toLowerCase().includes(agency.toLowerCase());
    const matchEra = era === 'all' || m.era.toLowerCase().includes(era.toLowerCase());
    return matchQuery && matchAgency && matchEra;
  });

  // Draw 2D global landing distribution strip
  useEffect(() => {
    if (!isOpen || compareMode || selectedMission) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0f0f10';
    ctx.fillRect(0, 0, w, h);

    // Lat/Lon gridlines
    ctx.strokeStyle = 'rgba(237, 237, 237, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Plot missions
    filtered.forEach((m) => {
      const x = ((m.longitude_deg + 180) / 360) * w;
      const y = ((90 - m.latitude_deg) / 180) * h;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle =
        m.mission_type.includes('Crewed')
          ? '#e5a93c'
          : m.region.includes('South Pole')
            ? '#4cc38a'
            : '#60a5fa';
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  }, [isOpen, filtered, compareMode, selectedMission]);

  if (!isOpen) return null;

  const mA = missions28.find((m) => m.id === missionAId) || missions28[0];
  const mB = missions28.find((m) => m.id === missionBId) || missions28[1];
  const sepKm = (haversineDistanceM(mA.latitude_deg, mA.longitude_deg, mB.latitude_deg, mB.longitude_deg) / 1000).toFixed(1);

  return (
    <div className="modal-backdrop" role="dialog" aria-label="28 Historical Lunar Missions">
      <div className="modal-shell modal-lg surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <History size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Historical lunar missions ({missions28.length})</h2>
              <p className="drawer-sub">Verified NASA, ISRO, USSR, CNSA, JAXA & CLPS surface landings (1966–present)</p>
            </div>
          </div>
          <div className="inline-btns">
            <button
              type="button"
              className={`btn-secondary ${compareMode ? 'active' : ''}`}
              onClick={() => {
                setCompareMode(!compareMode);
                setSelectedMission(null);
              }}
            >
              <ArrowLeftRight size={14} strokeWidth={1.5} />
              <span>{compareMode ? 'Back to catalog' : 'Compare missions'}</span>
            </button>
            <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close catalog">
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {compareMode ? (
            <div className="compare-section">
              <div className="two-col-grid">
                <div className="sub-card">
                  <div className="sub-card-label">Mission A</div>
                  <select className="select-input" value={missionAId} onChange={(e) => setMissionAId(e.target.value)}>
                    {missions28.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.agency})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sub-card">
                  <div className="sub-card-label">Mission B</div>
                  <select className="select-input" value={missionBId} onChange={(e) => setMissionBId(e.target.value)}>
                    {missions28.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.agency})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sub-card mono-num" style={{ textAlign: 'center' }}>
                Spherical surface separation: <strong>{sepKm} km</strong>
              </div>

              <table className="data-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>{mA.name}</th>
                    <th>{mB.name}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Agency & Date</td>
                    <td>{mA.agency} · {mA.landing_date}</td>
                    <td>{mB.agency} · {mB.landing_date}</td>
                  </tr>
                  <tr>
                    <td>Landing Site</td>
                    <td>{mA.site_name}</td>
                    <td>{mB.site_name}</td>
                  </tr>
                  <tr>
                    <td>Coordinates</td>
                    <td className="mono-num">{mA.latitude_deg.toFixed(3)}°, {mA.longitude_deg.toFixed(3)}°</td>
                    <td className="mono-num">{mB.latitude_deg.toFixed(3)}°, {mB.longitude_deg.toFixed(3)}°</td>
                  </tr>
                  <tr>
                    <td>Mission Type</td>
                    <td>{mA.mission_type}</td>
                    <td>{mB.mission_type}</td>
                  </tr>
                  <tr>
                    <td>Samples / Traverse</td>
                    <td className="mono-num">{mA.samples_returned_kg} kg · {mA.distance_traversed_km} km</td>
                    <td className="mono-num">{mB.samples_returned_kg} kg · {mB.distance_traversed_km} km</td>
                  </tr>
                  <tr>
                    <td>Hardware</td>
                    <td>{mA.lander_rover_info}</td>
                    <td>{mB.lander_rover_info}</td>
                  </tr>
                </tbody>
              </table>

              <div className="inline-btns">
                <button type="button" className="btn-secondary" onClick={() => { onFlyToMission(mA); onClose(); }}>
                  <Navigation size={14} strokeWidth={1.5} />
                  <span>Fly to {mA.name}</span>
                </button>
                <button type="button" className="btn-secondary" onClick={() => { onFlyToMission(mB); onClose(); }}>
                  <Navigation size={14} strokeWidth={1.5} />
                  <span>Fly to {mB.name}</span>
                </button>
              </div>
            </div>
          ) : selectedMission ? (
            <div className="dossier-view">
              <button type="button" className="btn-secondary" onClick={() => setSelectedMission(null)}>
                Back to all {missions28.length} missions
              </button>

              <div className="sub-card">
                <div className="dossier-head">
                  <div>
                    <h3 className="drawer-title">{selectedMission.name}</h3>
                    <p className="drawer-sub">{selectedMission.agency} · {selectedMission.site_name}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onFlyToMission(selectedMission);
                      onClose();
                    }}
                  >
                    <Navigation size={14} strokeWidth={1.5} />
                    <span>Fly to site in 3D</span>
                  </button>
                </div>

                <div className="four-stat-row" style={{ marginTop: 12 }}>
                  <div className="stat-cell">
                    <span className="stat-label">Landing date</span>
                    <span className="stat-val mono-num">{selectedMission.landing_date}</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-label">Coordinates</span>
                    <span className="stat-val mono-num">
                      {selectedMission.latitude_deg.toFixed(2)}°, {selectedMission.longitude_deg.toFixed(2)}°
                    </span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-label">Samples returned</span>
                    <span className="stat-val mono-num">{selectedMission.samples_returned_kg} kg</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-label">Rover traverse</span>
                    <span className="stat-val mono-num">{selectedMission.distance_traversed_km} km</span>
                  </div>
                </div>
              </div>

              <div className="sub-card">
                <div className="sub-card-label">Hardware & scientific discoveries</div>
                <p className="drawer-sub">{selectedMission.lander_rover_info}</p>
                <p style={{ marginTop: 8, fontSize: 13 }}>{selectedMission.scientific_observations}</p>
              </div>

              <div className="sub-card">
                <div className="sub-card-label">Instrument payload</div>
                <ul className="findings-ul">
                  {selectedMission.scientific_instruments.map((inst) => (
                    <li key={inst.name}>
                      <strong>{inst.name}:</strong> {inst.role}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <>
              <div className="catalog-filter-bar">
                <div className="search-box-inline">
                  <Search size={15} strokeWidth={1.5} />
                  <input
                    type="text"
                    placeholder="Search missions, instruments, or sites"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <select className="select-input" value={agency} onChange={(e) => setAgency(e.target.value)}>
                  <option value="all">All agencies</option>
                  <option value="NASA">NASA</option>
                  <option value="ISRO">ISRO</option>
                  <option value="USSR">USSR / Lavochkin</option>
                  <option value="CNSA">CNSA</option>
                  <option value="JAXA">JAXA</option>
                </select>
                <select className="select-input" value={era} onChange={(e) => setEra(e.target.value)}>
                  <option value="all">All eras</option>
                  <option value="Space Race">Space Race (1966–1976)</option>
                  <option value="Renaissance">Lunar Renaissance (2013–2024)</option>
                  <option value="Commercial">Commercial / Artemis</option>
                </select>
              </div>

              <div className="dist-canvas-wrap">
                <canvas ref={canvasRef} width={720} height={120} className="dist-canvas" />
                <div className="dist-legend">
                  <span>Amber: Crewed Apollo</span>
                  <span>Green: South Pole</span>
                  <span>Blue: Robotic Landers</span>
                  <span className="mono-num">Showing {filtered.length} / {missions28.length}</span>
                </div>
              </div>

              <div className="missions-list-grid">
                {filtered.map((m) => (
                  <div key={m.id} className="mission-card-compact">
                    <div className="mc-head">
                      <strong>{m.name}</strong>
                      <span className="layer-source">{m.agency}</span>
                    </div>
                    <p className="drawer-sub">{m.site_name} · {m.landing_date}</p>
                    <div className="mc-actions">
                      <button type="button" className="btn-secondary" onClick={() => setSelectedMission(m)}>
                        Dossier
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() => {
                          onFlyToMission(m);
                          onClose();
                        }}
                      >
                        Fly to site
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
