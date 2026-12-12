import React, { useState } from 'react';
import { X, Bookmark, BookOpen, Trash2, Navigation, ShieldCheck } from 'lucide-react';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';
import { gradeSiteForMission } from '../science/siteGrader';

export function SavedSitesModal({
  isOpen,
  onClose,
  savedSites,
  onAddSite,
  onDeleteSite,
  onFlyToSite,
  onOpenGrader,
  utcIso,
}) {
  const [name, setName] = useState('');
  const [lat, setLat] = useState('-89.44');
  const [lon, setLon] = useState('-137.31');
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const allCompare = [
    ...LUNAR_LANDMARKS.filter((l) => l.category === 'Artemis Candidate' || l.id === 'shiv_shakti').map((l) => ({
      id: l.id,
      name: l.name,
      lat: l.lat,
      lon: l.lon,
      isPreset: true,
    })),
    ...savedSites.map((s) => ({ ...s, isPreset: false })),
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    const nLat = parseFloat(lat);
    const nLon = parseFloat(lon);
    if (Number.isNaN(nLat) || Number.isNaN(nLon)) return;
    onAddSite({
      id: `site_${Date.now()}`,
      name: name.trim() || `Target ${nLat.toFixed(2)}°, ${nLon.toFixed(2)}°`,
      lat: nLat,
      lon: nLon,
      notes: notes.trim() || 'User candidate site',
      createdAt: new Date().toISOString(),
    });
    setName('');
    setNotes('');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-label="Saved Candidate Sites and Comparison">
      <div className="modal-shell modal-lg surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <Bookmark size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Saved candidate sites & comparison matrix</h2>
              <p className="drawer-sub">Persisted locally in browser storage and evaluated for Artemis human landings</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close saved sites">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          <form className="sub-card" onSubmit={handleSubmit}>
            <div className="sub-card-label">Bookmark new candidate site</div>
            <div className="bookmark-form-grid">
              <input
                type="text"
                className="compact-input"
                placeholder="Site name (e.g. Shackleton Ridge)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                type="number"
                step="0.0001"
                className="compact-input mono-num"
                placeholder="Lat"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                required
              />
              <input
                type="number"
                step="0.0001"
                className="compact-input mono-num"
                placeholder="Lon"
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                required
              />
              <input
                type="text"
                className="compact-input"
                placeholder="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Save target
              </button>
            </div>
          </form>

          <table className="data-table">
            <thead>
              <tr>
                <th>Candidate Site</th>
                <th>Coordinates</th>
                <th>Slope</th>
                <th>DTE Link</th>
                <th>Human Score</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {allCompare.map((site) => {
                const ev = gradeSiteForMission(site.lat, site.lon, 'human_landing', null, utcIso);
                return (
                  <tr key={site.id}>
                    <td>
                      <strong>{site.name}</strong>
                      <div className="drawer-sub">{site.isPreset ? 'Benchmark site' : 'Saved target'}</div>
                    </td>
                    <td className="mono-num">
                      {site.lat.toFixed(2)}°, {site.lon.toFixed(2)}°
                    </td>
                    <td className="mono-num">{ev.info.slopeDeg}°</td>
                    <td className={ev.info.dteVisible ? 'text-pass' : 'text-danger'}>
                      {ev.info.dteVisible ? `+${ev.info.earthElevationDeg}°` : 'Occluded'}
                    </td>
                    <td className="mono-num">
                      {ev.overallScore} ({ev.safetyStatus})
                    </td>
                    <td>
                      <div className="inline-btns">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            onFlyToSite(site.lat, site.lon, site.name);
                            onClose();
                          }}
                          title="Fly to site"
                        >
                          <Navigation size={13} strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            onOpenGrader(site.lat, site.lon);
                          }}
                          title="Open full grading"
                        >
                          <ShieldCheck size={13} strokeWidth={1.5} />
                        </button>
                        {!site.isPreset && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => onDeleteSite(site.id)}
                            title="Remove saved target"
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function MethodologyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const sources = [
    { name: 'NASA LROC WAC / NAC', domain: 'Global 100 m/px & 0.5 m/px Imagery', url: 'https://lroc.sese.asu.edu/' },
    { name: 'NASA LOLA Altimetry', domain: 'Elevation, Slope Gradients & Horizon Masking', url: 'https://pds-geosciences.wustl.edu/missions/lro/lola.htm' },
    { name: 'NASA Diviner (DLRE)', domain: 'Bolometric Surface Temperature & Cold Traps', url: 'https://pds-geosciences.wustl.edu/missions/lro/diviner.htm' },
    { name: 'LEND / Mini-RF', domain: 'Epithermal Neutron Hydrogen Proxy (wt% WEH)', url: 'https://pds-geosciences.wustl.edu/missions/lro/lend.htm' },
    { name: 'JPL Horizons / DE421', domain: 'IAU_MOON_ME Ephemeris & Libration Vectors', url: 'https://ssd.jpl.nasa.gov/horizons/' },
    { name: 'ISRO Chandrayaan-3', domain: 'ChaSTE Surface Thermal Calibration Ground Truth', url: 'https://pradan.issdc.gov.in/ch3/' },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-label="Data Sources and Scientific Methodology">
      <div className="modal-shell modal-md surface-panel">
        <div className="drawer-header">
          <div className="polar-title-row">
            <BookOpen size={16} strokeWidth={1.5} />
            <div>
              <h2 className="drawer-title">Data sources & scientific methodology</h2>
              <p className="drawer-sub">Geodetic standard: IAU_MOON_ME spherical radius R = 1,737,400 m</p>
            </div>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close docs">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="modal-body">
          <div className="two-col-grid">
            {sources.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="sub-card doc-link-card">
                <strong>{s.name}</strong>
                <span className="drawer-sub">{s.domain}</span>
              </a>
            ))}
          </div>

          <div className="sub-card">
            <div className="sub-card-label">Scientific integrity & limitations</div>
            <ul className="findings-ul">
              <li>Decision-support prototype evaluated against NASA PDS models, not an official NASA flight certification.</li>
              <li>Hydrogen wt% WEH represents neutron suppression proxy observations, not confirmed harvestable ice reserves.</li>
              <li>Orbital slopes and A* rover routes cannot resolve rocks or micro-craters smaller than 5 meters.</li>
              <li>Descent trajectories distinguish Chandrayaan-3 telemetry references from conceptual Artemis previews.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
