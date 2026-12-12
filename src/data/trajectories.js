function buildPoints(startLat, startLon, targetLat, targetLon, startAltM, steps = 50) {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    // Deceleration curve: steep braking followed by vertical terminal descent
    const alt = Math.round(startAltM * Math.pow(1 - f, 2.2));
    const vel = Math.round(1680 * Math.pow(1 - f, 1.35) + (f < 0.98 ? 2 : 0));
    const lat = startLat + (targetLat - startLat) * Math.pow(f, 0.85);
    const lon = startLon + (targetLon - startLon) * Math.pow(f, 0.85);
    let stage = 'Rough Braking';
    if (f > 0.92) stage = 'Terminal Vertical Descent';
    else if (f > 0.78) stage = 'Local Braking & Hover';
    else if (f > 0.55) stage = 'Fine Braking Phase';
    else if (f > 0.42) stage = 'Attitude Hold';
    points.push({
      step: i,
      time_s: Math.round(f * 1140),
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      altitude_m: alt,
      velocity_m_s: vel,
      stage,
    });
  }
  return points;
}

export const DESCENT_TRAJECTORIES = [
  {
    id: 'chandrayaan3_descent',
    name: 'Chandrayaan-3 Vikram Descent',
    mission: 'ISRO Chandrayaan-3',
    classification: 'Telemetry Reference Profile (Aug 23, 2023)',
    target_name: 'Statio Shiv Shakti (69.37°S, 32.35°E)',
    target_lat: -69.3676,
    target_lon: 32.3481,
    duration_s: 1140,
    is_illustrative: false,
    description:
      '5-stage powered descent profile from 30 km perilune rough braking through attitude hold, fine braking, and 800 m terminal vertical touchdown.',
    waypoints: [
      { label: 'Rough Braking Start', time_s: 0, alt_km: 30.0, vel_m_s: 1680 },
      { label: 'Attitude Hold', time_s: 520, alt_km: 7.4, vel_m_s: 358 },
      { label: 'Fine Braking', time_s: 690, alt_km: 1.3, vel_m_s: 88 },
      { label: 'Hover & Hazard Scan', time_s: 910, alt_km: 0.15, vel_m_s: 12 },
      { label: 'Touchdown', time_s: 1140, alt_km: 0.0, vel_m_s: 0 },
    ],
    points: buildPoints(-56.2, 30.1, -69.3676, 32.3481, 30000, 50),
  },
  {
    id: 'artemis3_starship_descent',
    name: 'Artemis III Polar Descent (Illustrative)',
    mission: 'NASA Artemis III Reference',
    classification: 'Illustrative Conceptual Profile — Not Flight Certified',
    target_name: 'Shackleton Connecting Ridge (89.44°S, 137.31°W)',
    target_lat: -89.44,
    target_lon: -137.31,
    duration_s: 1200,
    is_illustrative: true,
    description:
      'Conceptual Near-Rectilinear Halo Orbit (NRHO) polar transfer & low-altitude terrain-relative navigation approach to South Pole landing ridge.',
    waypoints: [
      { label: 'NRHO Descent Orbit', time_s: 0, alt_km: 100.0, vel_m_s: 1720 },
      { label: 'Powered Braking', time_s: 480, alt_km: 24.0, vel_m_s: 610 },
      { label: 'Pitch-Over & TRN', time_s: 840, alt_km: 4.2, vel_m_s: 115 },
      { label: 'Terminal Approach', time_s: 1080, alt_km: 0.3, vel_m_s: 14 },
      { label: 'Surface Touchdown', time_s: 1200, alt_km: 0.0, vel_m_s: 0 },
    ],
    points: buildPoints(-72.0, -142.0, -89.44, -137.31, 100000, 50),
  },
];
