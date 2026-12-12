import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Sun, Radio, ChevronUp, ChevronDown } from 'lucide-react';
import { computeEphemeris } from '../science/lunarPhysics';

export default function TimeSimulationBar({
  utcIso,
  onChangeUtcIso,
  targetCoords,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(3600);
  const [expanded, setExpanded] = useState(false);

  const lat = targetCoords?.lat ?? -69.3676;
  const lon = targetCoords?.lon ?? 32.3481;
  const ephem = computeEphemeris(lat, lon, utcIso);

  const curDate = new Date(utcIso);
  const datePart = curDate.toISOString().slice(0, 10);
  const hourMinuteDecimal = curDate.getUTCHours() + curDate.getUTCMinutes() / 60;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      onChangeUtcIso((prev) => {
        const nextMs = new Date(prev).getTime() + speed * 500;
        return new Date(nextMs).toISOString();
      });
    }, 500);
    return () => clearInterval(timer);
  }, [isPlaying, speed, onChangeUtcIso]);

  const handleDateChange = (newDateStr) => {
    if (!newDateStr) return;
    const timePart = curDate.toISOString().slice(11);
    onChangeUtcIso(`${newDateStr}T${timePart}`);
  };

  const handleSliderChange = (hoursVal) => {
    const hrs = Math.floor(hoursVal);
    const mins = Math.round((hoursVal - hrs) * 60) % 60;
    const d = new Date(utcIso);
    d.setUTCHours(hrs, mins, 0, 0);
    onChangeUtcIso(d.toISOString());
  };

  return (
    <div className="time-sim-bar surface-panel">
      <div className="time-sim-row">
        <div className="time-controls-group">
          <button
            type="button"
            className={`sim-play-btn ${isPlaying ? 'playing' : ''}`}
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? 'Pause lunar sunlight simulation' : 'Play lunar sunlight simulation'}
          >
            {isPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} />}
          </button>

          <button
            type="button"
            className="icon-close-btn"
            onClick={() => {
              setIsPlaying(false);
              onChangeUtcIso(new Date().toISOString());
            }}
            title="Reset to current UTC"
          >
            <RotateCcw size={14} strokeWidth={1.5} />
          </button>

          <div className="speed-pills">
            {[1, 60, 600, 3600].map((s) => (
              <button
                key={s}
                type="button"
                className={`speed-pill ${speed === s ? 'active' : ''}`}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        <div className="time-scrubber-group">
          <input
            type="date"
            className="date-input mono-num"
            value={datePart}
            onChange={(e) => handleDateChange(e.target.value)}
            aria-label="Simulation UTC date"
          />
          <input
            type="range"
            min="0"
            max="23.95"
            step="0.25"
            value={hourMinuteDecimal}
            onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
            className="hour-slider"
            aria-label="UTC hour scrubber"
          />
          <span className="utc-readout mono-num">
            {curDate.toISOString().slice(11, 16)} UTC
          </span>
        </div>

        <div className="time-ephem-summary">
          <span className="ephem-item mono-num">
            <Sun size={14} strokeWidth={1.5} />
            <span>
              {ephem.sunElevationDeg}° El · {ephem.solarPowerPct}%
            </span>
          </span>
          <span className="ephem-item mono-num">
            <Radio size={14} strokeWidth={1.5} />
            <span className={ephem.dteVisible ? 'text-pass' : 'text-danger'}>
              {ephem.dteVisible ? ephem.activeDsn : 'DTE Occluded'}
            </span>
          </span>
          <button
            type="button"
            className="icon-close-btn"
            onClick={() => setExpanded(!expanded)}
            title="Toggle ephemeris details"
          >
            {expanded ? <ChevronDown size={14} strokeWidth={1.5} /> : <ChevronUp size={14} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="time-sim-details mono-num">
          <span>Subsolar: {ephem.subsolarLat}°, {ephem.subsolarLon}°</span>
          <span>Sun Azimuth: {ephem.sunAzimuthDeg}°</span>
          <span>Earth El/Az: {ephem.earthElevationDeg}° / {ephem.earthAzimuthDeg}°</span>
          <span>S-Band FSPL: {ephem.fsplDb} dB (Margin {ephem.linkMarginDb > 0 ? `+${ephem.linkMarginDb}` : ephem.linkMarginDb} dB)</span>
        </div>
      )}
    </div>
  );
}
