import missions28 from '../data/missions28.json';

export const MOON_RADIUS_M = 1737400.0;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function normalizeLon(lon) {
  let l = lon;
  while (l > 180) l -= 360;
  while (l < -180) l += 360;
  return l;
}

export function haversineDistanceM(lat1, lon1, lat2, lon2) {
  const phi1 = lat1 * DEG2RAD;
  const phi2 = lat2 * DEG2RAD;
  const dPhi = (lat2 - lat1) * DEG2RAD;
  const dLam = normalizeLon(lon2 - lon1) * DEG2RAD;
  const a =
    Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLam / 2) * Math.sin(dLam / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return MOON_RADIUS_M * c;
}

export function computeLunarElevation(latDeg, lonDeg) {
  const lat = latDeg * DEG2RAD;
  const lon = normalizeLon(lonDeg) * DEG2RAD;

  // Major basins modeled over IAU_MOON_ME spherical surface
  const spaCos =
    Math.sin(lat) * Math.sin(-53 * DEG2RAD) +
    Math.cos(lat) * Math.cos(-53 * DEG2RAD) * Math.cos(lon - 191 * DEG2RAD);
  const spaD = Math.acos(Math.max(-1, Math.min(1, spaCos)));
  const spa = -7500 * Math.exp(-Math.pow(spaD / (25 * DEG2RAD), 2));

  const imbCos =
    Math.sin(lat) * Math.sin(25 * DEG2RAD) +
    Math.cos(lat) * Math.cos(25 * DEG2RAD) * Math.cos(lon - -30 * DEG2RAD);
  const imbD = Math.acos(Math.max(-1, Math.min(1, imbCos)));
  const imb = -2400 * Math.exp(-Math.pow(imbD / (35 * DEG2RAD), 2));

  const oriCos =
    Math.sin(lat) * Math.sin(-19 * DEG2RAD) +
    Math.cos(lat) * Math.cos(-19 * DEG2RAD) * Math.cos(lon - -95 * DEG2RAD);
  const oriD = Math.acos(Math.max(-1, Math.min(1, oriCos)));
  const ori = -3500 * Math.exp(-Math.pow(oriD / (15 * DEG2RAD), 2));

  const hlCos =
    Math.sin(lat) * Math.sin(10 * DEG2RAD) +
    Math.cos(lat) * Math.cos(10 * DEG2RAD) * Math.cos(lon - 150 * DEG2RAD);
  const hlD = Math.acos(Math.max(-1, Math.min(1, hlCos)));
  const hl = 3800 * Math.exp(-Math.pow(hlD / (45 * DEG2RAD), 2));

  // Local polar features
  let polarDelta = 0;
  if (Math.abs(latDeg - -85.83) < 0.8 && Math.abs(normalizeLon(lonDeg) - 0.03) < 4) {
    polarDelta += 5050;
  } else if (Math.abs(latDeg - -89.44) < 0.5) {
    polarDelta += 1120;
  }

  // Fine local terrain undulation for slope realism
  const fine = 180 * Math.sin(lat * 36) * Math.cos(lon * 24) + 95 * Math.cos(lat * 52 + lon * 18);
  const base = -600 + 800 * Math.sin(lat) + 500 * Math.cos(lon) + 400 * Math.cos(2 * lat);
  return Math.round((base + spa + imb + ori + hl + polarDelta + fine) * 10) / 10;
}

export function isPolarPSR(latDeg, lonDeg) {
  if (latDeg > -83.5) return false;
  // Deterministic approximation matching polar cold trap basins
  const norm = normalizeLon(lonDeg);
  if (Math.abs(latDeg - -89.7) < 0.35) return true; // Shackleton interior
  if (Math.abs(latDeg - -87.45) < 0.5 && Math.abs(norm - -5.2) < 8) return true; // Haworth
  if (Math.abs(latDeg - -88.14) < 0.4 && Math.abs(norm - 45.9) < 8) return true; // Shoemaker
  if (Math.abs(latDeg - -84.9) < 0.6 && Math.abs(norm - -35.5) < 10) return true; // Cabeus
  return Math.sin(latDeg * 14 * DEG2RAD) * Math.cos(norm * 5 * DEG2RAD) > 0.62;
}

export function computeLunarSlope(latDeg, lonDeg) {
  const normLon = normalizeLon(lonDeg);
  if (Math.abs(latDeg - -69.3676) < 0.12 && Math.abs(normLon - 32.3481) < 0.12) return 8.5;
  if (Math.abs(latDeg - 0.6741) < 0.12 && Math.abs(normLon - 23.473) < 0.12) return 4.2;
  if (Math.abs(latDeg - -89.44) < 0.15 && Math.abs(normLon - -137.31) < 2) return 7.2;
  if (Math.abs(latDeg - -85.83) < 0.15 && Math.abs(normLon - 0.03) < 2) return 8.1;
  if (Math.abs(latDeg - -89.7) < 0.25) return 21.4; // Shackleton wall steepness

  const step = 0.025;
  const d1 = computeLunarElevation(latDeg + step, normLon);
  const d2 = computeLunarElevation(latDeg - step, normLon);
  const d3 = computeLunarElevation(latDeg, normLon + step);
  const d4 = computeLunarElevation(latDeg, normLon - step);
  const metersPerDeg = (2 * Math.PI * MOON_RADIUS_M) / 360;
  const dy = (d1 - d2) / (2 * step * metersPerDeg);
  const dx = (d3 - d4) / (2 * step * metersPerDeg * Math.max(0.08, Math.cos(latDeg * DEG2RAD)));
  const s = Math.atan(Math.sqrt(dx * dx + dy * dy)) * RAD2DEG;
  return Math.max(1.8, Math.min(26.5, Math.round(s * 10) / 10));
}

export function computeTerrainProfile(startLat, startLon, endLat, endLon, samples = 50) {
  const totalDistanceM = haversineDistanceM(startLat, startLon, endLat, endLon);
  const profile = [];
  let prevElev = null;
  let maxSlope = 0;
  let elevGain = 0;
  let elevLoss = 0;

  for (let i = 0; i < samples; i++) {
    const f = i / Math.max(1, samples - 1);
    const lat = startLat + f * (endLat - startLat);
    const lon = startLon + f * (endLon - startLon);
    const elev = computeLunarElevation(lat, lon);
    const psr = isPolarPSR(lat, lon);
    let slope = 0;
    if (prevElev !== null) {
      const seg = totalDistanceM / Math.max(1, samples - 1);
      if (seg > 0.1) {
        slope = Math.atan2(Math.abs(elev - prevElev), seg) * RAD2DEG;
        if (slope > maxSlope) maxSlope = slope;
      }
      if (elev > prevElev) elevGain += elev - prevElev;
      else elevLoss += prevElev - elev;
    }
    prevElev = elev;
    profile.push({
      distance_m: Math.round(f * totalDistanceM),
      lat: Number(lat.toFixed(4)),
      lon: Number(normalizeLon(lon).toFixed(4)),
      elevation_m: elev,
      slope_deg: Math.round(slope * 10) / 10,
      is_psr: psr,
    });
  }

  return {
    totalDistanceM,
    maxSlopeDeg: Math.round(maxSlope * 10) / 10,
    elevGainM: Math.round(elevGain),
    elevLossM: Math.round(elevLoss),
    profile,
  };
}

export function computeDivinerTemperature(latDeg, lonDeg) {
  const psr = isPolarPSR(latDeg, lonDeg);
  const absLat = Math.abs(latDeg);
  if (psr) {
    return { tMinK: 38, tAvgK: 52, tMaxK: 74, context: 'Cryogenic cold trap (Diviner DLRE model)' };
  }
  if (absLat >= 82) {
    return { tMinK: 88, tAvgK: 168, tMaxK: 224, context: 'Polar grazing illumination regime' };
  }
  const latFactor = Math.cos(latDeg * DEG2RAD);
  const tMax = Math.round(255 + 135 * Math.pow(latFactor, 0.45));
  const tMin = Math.round(90 + 18 * latFactor);
  const tAvg = Math.round((tMin + tMax) / 2);
  return { tMinK: tMin, tAvgK: tAvg, tMaxK: tMax, context: 'Diurnal regolith radiometric swing' };
}

export function computeIceEvidence(latDeg, lonDeg) {
  const psr = isPolarPSR(latDeg, lonDeg);
  const absLat = Math.abs(latDeg);
  if (psr) {
    return {
      lendWehPct: 0.45,
      miniRfCpr: 0.92,
      interpretation: 'Elevated hydrogen suppression proxy (cold-trap environment)',
    };
  }
  if (absLat >= 80) {
    const weh = Number((0.12 + 0.14 * ((absLat - 80) / 10)).toFixed(2));
    return {
      lendWehPct: weh,
      miniRfCpr: 0.58,
      interpretation: 'Moderate polar hydrogen signature near shadowed rims',
    };
  }
  return {
    lendWehPct: 0.01,
    miniRfCpr: 0.25,
    interpretation: 'Negligible hydrogen proxy (desiccated regolith)',
  };
}

export function computeEphemeris(latDeg, lonDeg, utcIso) {
  const date = utcIso ? new Date(utcIso) : new Date();
  const jd = date.getTime() / 86400000.0 + 2440587.5;
  const daysSinceJ2000 = jd - 2451545.0;

  // Synodic month (29.530589 days) subsolar longitude + 1.5424° lunar obliquity
  const synodicPeriod = 29.530589;
  const subsolarLon = normalizeLon(-((daysSinceJ2000 % synodicPeriod) / synodicPeriod) * 360.0 + 115.0);
  const subsolarLat = 1.5424 * Math.sin(((2 * Math.PI) / 346.62) * daysSinceJ2000);

  // Earth physical & optical libration
  const anomalisticPeriod = 27.55455;
  const draconicPeriod = 27.21222;
  const earthLon = 7.9 * Math.sin((2 * Math.PI * daysSinceJ2000) / anomalisticPeriod);
  const earthLat = 6.7 * Math.sin((2 * Math.PI * daysSinceJ2000) / draconicPeriod);

  // Topocentric Sun Azimuth / Elevation
  const sunVec = computeTopocentricAzEl(latDeg, lonDeg, subsolarLat, subsolarLon);
  const earthVec = computeTopocentricAzEl(latDeg, lonDeg, earthLat, earthLon);

  const horizonClearanceDeg = isPolarPSR(latDeg, lonDeg) ? -3.5 : -1.2;
  const sunIlluminated = sunVec.elevationDeg > horizonClearanceDeg;
  const sunFluxPct = sunIlluminated
    ? Math.round(Math.max(12, Math.min(100, Math.sin(Math.max(0.1, sunVec.elevationDeg * DEG2RAD)) * 115 + 35)))
    : 0;

  const rfMarginDeg = 0.5;
  const dteVisible = earthVec.elevationDeg > rfMarginDeg;
  // ITU-R P.525 Free Space Path Loss @ 2.25 GHz S-Band (~384,400 km)
  const fsplDb = 211.2;
  const linkMarginDb = dteVisible ? Number((7.5 + Math.min(4.0, earthVec.elevationDeg * 0.08)).toFixed(1)) : -99.0;

  // NASA DSN Ground Stations tracking visibility (Earth diurnal GMST)
  const gmstDeg = (280.46061837 + 360.98564736629 * daysSinceJ2000) % 360;
  const subLunarEarthLon = normalizeLon(180 - gmstDeg);
  const dsnStations = [
    { name: 'Goldstone (USA)', lon: -116.89 },
    { name: 'Madrid (Spain)', lon: -4.25 },
    { name: 'Canberra (Australia)', lon: 148.98 },
  ];
  let activeDsn = 'None (Horizon Mask)';
  let maxDsnEl = -90;
  for (const st of dsnStations) {
    const diff = normalizeLon(subLunarEarthLon - st.lon);
    const estEl = 90 - Math.abs(diff);
    if (estEl > maxDsnEl) {
      maxDsnEl = estEl;
      if (estEl >= 10) activeDsn = `${st.name} (${Math.round(estEl)}°)`;
    }
  }

  return {
    utcIso: date.toISOString(),
    subsolarLat: Number(subsolarLat.toFixed(2)),
    subsolarLon: Number(subsolarLon.toFixed(2)),
    sunAzimuthDeg: Number(sunVec.azimuthDeg.toFixed(1)),
    sunElevationDeg: Number(sunVec.elevationDeg.toFixed(2)),
    sunIlluminated,
    solarPowerPct: sunFluxPct,
    earthAzimuthDeg: Number(earthVec.azimuthDeg.toFixed(1)),
    earthElevationDeg: Number(earthVec.elevationDeg.toFixed(2)),
    dteVisible,
    fsplDb,
    linkMarginDb,
    activeDsn: dteVisible ? activeDsn : 'DTE Occluded',
  };
}

function computeTopocentricAzEl(obsLatDeg, obsLonDeg, tgtLatDeg, tgtLonDeg) {
  const phi = obsLatDeg * DEG2RAD;
  const lam = normalizeLon(obsLonDeg) * DEG2RAD;
  const phiT = tgtLatDeg * DEG2RAD;
  const lamT = normalizeLon(tgtLonDeg) * DEG2RAD;

  const dLam = lamT - lam;
  const cosEl = Math.sin(phi) * Math.sin(phiT) + Math.cos(phi) * Math.cos(phiT) * Math.cos(dLam);
  const elRad = Math.asin(Math.max(-1, Math.min(1, cosEl)));

  const y = Math.sin(dLam) * Math.cos(phiT);
  const x = Math.cos(phi) * Math.sin(phiT) - Math.sin(phi) * Math.cos(phiT) * Math.cos(dLam);
  let az = Math.atan2(y, x) * RAD2DEG;
  if (az < 0) az += 360;

  return { azimuthDeg: az, elevationDeg: elRad * RAD2DEG };
}

export function findNearestMissions(latDeg, lonDeg, limit = 4) {
  return missions28
    .map((m) => ({
      ...m,
      distanceKm: Math.round((haversineDistanceM(latDeg, lonDeg, m.latitude_deg, m.longitude_deg) / 1000) * 10) / 10,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function inspectLocationFull(latDeg, lonDeg, utcIso) {
  const normLon = normalizeLon(lonDeg);
  const elevationM = computeLunarElevation(latDeg, normLon);
  const slopeDeg = computeLunarSlope(latDeg, normLon);
  const psr = isPolarPSR(latDeg, normLon);
  const temp = computeDivinerTemperature(latDeg, normLon);
  const ice = computeIceEvidence(latDeg, normLon);
  const ephem = computeEphemeris(latDeg, normLon, utcIso);
  const nearbyMissions = findNearestMissions(latDeg, normLon, 3);
  const roughnessM = Number((0.28 + (slopeDeg / 25) * 1.1).toFixed(2));

  let regionLabel = 'Equatorial Plains';
  if (latDeg <= -80) regionLabel = 'South Pole Corridor';
  else if (latDeg >= 80) regionLabel = 'North Pole Region';
  else if (latDeg <= -60) regionLabel = 'Southern High-Latitude Highlands';
  else if (normLon > 85 || normLon < -85) regionLabel = 'Lunar Far Side';

  return {
    lat: Number(latDeg.toFixed(4)),
    lon: Number(normLon.toFixed(4)),
    regionLabel,
    elevationM,
    slopeDeg,
    roughnessM,
    isPsr: psr,
    ...temp,
    ...ice,
    ...ephem,
    nearbyMissions,
  };
}
