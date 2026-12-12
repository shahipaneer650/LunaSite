import { computeLunarElevation, computeLunarSlope, haversineDistanceM, isPolarPSR, normalizeLon } from './lunarPhysics';

export const ROVER_PROFILES = [
  { id: 'viper', name: 'VIPER Prospector', speedMs: 0.2, defaultMaxSlope: 15, desc: 'Solar volatile rover (0.20 m/s nominal)' },
  { id: 'pressurized', name: 'Pressurized Crew Rover', speedMs: 0.45, defaultMaxSlope: 18, desc: 'Crewed LTV class (0.45 m/s)' },
  { id: 'micro', name: 'Pragyan / Micro Scout', speedMs: 0.1, defaultMaxSlope: 12, desc: 'Lightweight scout (0.10 m/s)' },
];

export function computeSurfaceRoute({
  startLat,
  startLon,
  goalLat,
  goalLon,
  roverProfileId = 'viper',
  maxSlopeDeg = 15,
  avoidPsr = true,
}) {
  const profile = ROVER_PROFILES.find((r) => r.id === roverProfileId) || ROVER_PROFILES[0];
  const gridN = 28;
  const minLat = Math.min(startLat, goalLat) - 0.15;
  const maxLat = Math.max(startLat, goalLat) + 0.15;
  const minLon = Math.min(startLon, goalLon) - 0.25;
  const maxLon = Math.max(startLon, goalLon) + 0.25;

  const toGrid = (lat, lon) => [
    Math.max(0, Math.min(gridN - 1, Math.round(((lat - minLat) / Math.max(0.01, maxLat - minLat)) * (gridN - 1)))),
    Math.max(0, Math.min(gridN - 1, Math.round(((lon - minLon) / Math.max(0.01, maxLon - minLon)) * (gridN - 1)))),
  ];

  const toCoords = (r, c) => [
    minLat + (r / (gridN - 1)) * (maxLat - minLat),
    minLon + (c / (gridN - 1)) * (maxLon - minLon),
  ];

  const [sr, sc] = toGrid(startLat, startLon);
  const [gr, gc] = toGrid(goalLat, goalLon);

  // Build cost grid
  const cellCost = Array.from({ length: gridN }, (_, r) =>
    Array.from({ length: gridN }, (_, c) => {
      const [lat, lon] = toCoords(r, c);
      const slope = computeLunarSlope(lat, lon);
      const psr = isPolarPSR(lat, lon);
      let penalty = 1 + (slope / maxSlopeDeg) * 2.5;
      if (slope > maxSlopeDeg) penalty += 18; // heavy hazard penalty instead of impossible deadlock
      if (avoidPsr && psr) penalty += 14;
      return { lat, lon, slope, psr, elev: computeLunarElevation(lat, lon), penalty };
    })
  );

  // A* Pathfinding
  const key = (r, c) => `${r},${c}`;
  const open = new Set([key(sr, sc)]);
  const cameFrom = new Map();
  const gScore = new Map([[key(sr, sc), 0]]);
  const fScore = new Map([[key(sr, sc), Math.hypot(gr - sr, gc - sc)]]);

  const dirs = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1],
  ];

  let reached = false;
  while (open.size > 0) {
    let bestKey = null;
    let bestF = Infinity;
    for (const k of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestKey = k;
      }
    }
    if (!bestKey) break;
    const [cr, cc] = bestKey.split(',').map(Number);
    if (cr === gr && cc === gc) {
      reached = true;
      break;
    }
    open.delete(bestKey);

    for (const [dr, dc] of dirs) {
      const nr = cr + dr;
      const nc = cc + dc;
      if (nr < 0 || nr >= gridN || nc < 0 || nc >= gridN) continue;
      const stepDist = Math.hypot(dr, dc);
      const nCell = cellCost[nr][nc];
      const tentativeG = (gScore.get(bestKey) ?? Infinity) + stepDist * nCell.penalty;
      const nk = key(nr, nc);
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, bestKey);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + Math.hypot(gr - nr, gc - nc));
        open.add(nk);
      }
    }
  }

  // Reconstruct path
  const rawCells = [];
  let cur = reached ? key(gr, gc) : key(sr, sc);
  while (cur) {
    const [r, c] = cur.split(',').map(Number);
    rawCells.unshift(cellCost[r][c]);
    cur = cameFrom.get(cur);
  }
  // Ensure exact start & end coordinates anchor route
  if (rawCells.length > 0) {
    rawCells[0] = { ...rawCells[0], lat: startLat, lon: startLon, elev: computeLunarElevation(startLat, startLon) };
    rawCells[rawCells.length - 1] = {
      ...rawCells[rawCells.length - 1],
      lat: goalLat,
      lon: goalLon,
      elev: computeLunarElevation(goalLat, goalLon),
    };
  }

  let totalDistM = 0;
  let elevGain = 0;
  let elevLoss = 0;
  let maxSlope = 0;
  let hazardSegments = 0;
  const waypoints = rawCells.map((cell, idx) => {
    if (idx > 0) {
      const prev = rawCells[idx - 1];
      totalDistM += haversineDistanceM(prev.lat, prev.lon, cell.lat, cell.lon);
      const de = cell.elev - prev.elev;
      if (de > 0) elevGain += de;
      else elevLoss += Math.abs(de);
    }
    if (cell.slope > maxSlope) maxSlope = cell.slope;
    if (cell.slope > maxSlopeDeg || (avoidPsr && cell.psr)) hazardSegments++;

    return {
      index: idx,
      lat: Number(cell.lat.toFixed(4)),
      lon: Number(normalizeLon(cell.lon).toFixed(4)),
      elevation_m: cell.elev,
      slope_deg: cell.slope,
      is_psr: cell.psr,
      distance_from_start_m: Math.round(totalDistM),
    };
  });

  const estHours = totalDistM / Math.max(0.05, profile.speedMs) / 3600;

  return {
    roverProfile: profile,
    maxSlopeDeg,
    avoidPsr,
    totalDistanceKm: Number((totalDistM / 1000).toFixed(2)),
    elevationGainM: Math.round(elevGain),
    elevationLossM: Math.round(elevLoss),
    maxSlopeEncounteredDeg: Number(maxSlope.toFixed(1)),
    hazardSegments,
    estimatedHours: Number(estHours.toFixed(1)),
    waypoints,
  };
}
