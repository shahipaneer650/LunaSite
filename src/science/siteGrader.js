import { inspectLocationFull } from './lunarPhysics';

export const MISSION_PROFILES = [
  {
    id: 'human_landing',
    name: 'Human Landing (Artemis)',
    summary: 'Strict slope gate (<= 10° nominal, > 12° abort), unbroken DTE comms, and high solar illumination.',
    defaultWeights: { slope: 30, dte: 25, sunlight: 25, thermal: 12, volatiles: 8 },
  },
  {
    id: 'rover_exploration',
    name: 'Rover Exploration',
    summary: 'Traversable terrain <= 15°, moderate thermal swing, and access to diverse geological contacts.',
    defaultWeights: { slope: 35, dte: 20, sunlight: 20, thermal: 15, volatiles: 10 },
  },
  {
    id: 'resource_exploration',
    name: 'Resource & ISRU',
    summary: 'Prioritizes elevated LEND hydrogen / volatile cold traps with nearby sunlit power ridges.',
    defaultWeights: { slope: 18, dte: 12, sunlight: 20, thermal: 15, volatiles: 35 },
  },
  {
    id: 'solar_power_and_comm',
    name: 'Solar & Comm Node',
    summary: 'Maximizes Earth line-of-sight clearance margin and high-elevation polar solar power continuity.',
    defaultWeights: { slope: 15, dte: 35, sunlight: 35, thermal: 10, volatiles: 5 },
  },
  {
    id: 'scientific_research',
    name: 'Scientific Research',
    summary: 'Balanced science access to ancient basins, highland crust, or cold-trap volatiles.',
    defaultWeights: { slope: 20, dte: 18, sunlight: 22, thermal: 15, volatiles: 25 },
  },
];

function scoreToGrade(score) {
  if (score >= 82) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

export function gradeSiteForMission(lat, lon, missionId, customWeights = null, utcIso = null) {
  const info = inspectLocationFull(lat, lon, utcIso);
  const profile = MISSION_PROFILES.find((m) => m.id === missionId) || MISSION_PROFILES[0];
  const rawW = customWeights || profile.defaultWeights;
  const totalW =
    (rawW.slope || 0) + (rawW.dte || 0) + (rawW.sunlight || 0) + (rawW.thermal || 0) + (rawW.volatiles || 0) || 100;

  const wSlope = ((rawW.slope || 0) / totalW) * 100;
  const wDte = ((rawW.dte || 0) / totalW) * 100;
  const wSun = ((rawW.sunlight || 0) / totalW) * 100;
  const wTherm = ((rawW.thermal || 0) / totalW) * 100;
  const wVol = ((rawW.volatiles || 0) / totalW) * 100;

  // Individual 0..100 criterion scores
  const slopeScore = Math.max(5, Math.min(100, Math.round(105 - info.slopeDeg * 4.8)));
  const dteScore = info.dteVisible ? Math.min(100, Math.round(70 + Math.max(0, info.earthElevationDeg) * 0.6)) : 0;
  const sunScore = info.isPsr ? 5 : Math.abs(lat) > 82 ? 88 : Math.max(35, info.solarPowerPct || 62);
  const thermalSpread = info.tMaxK - info.tMinK;
  const thermalScore = info.isPsr ? 28 : Math.max(30, Math.min(95, Math.round(115 - thermalSpread * 0.28)));
  const volatileScore = info.isPsr
    ? 92
    : Math.abs(lat) >= 82
      ? 68
      : Math.round(Math.min(100, info.lendWehPct * 180));

  const overallScore =
    Math.round(
      ((slopeScore * wSlope +
        dteScore * wDte +
        sunScore * wSun +
        thermalScore * wTherm +
        volatileScore * wVol) /
        100) *
        10
    ) / 10;

  // Hard Mandatory Flight Safety Screening Gates (zero-tolerance override)
  const safetyChecks = [];
  let safetyStatus = 'PASS';

  if (missionId === 'human_landing') {
    const slopePass = info.slopeDeg <= 10.0;
    const slopeMarginal = info.slopeDeg > 10.0 && info.slopeDeg <= 12.0;
    safetyChecks.push({
      name: 'Lander Touchdown Slope Gate',
      criterion: 'Slope <= 10.0° nominal (> 12.0° NO-GO)',
      observed: `${info.slopeDeg}° (LOLA)`,
      status: slopePass ? 'PASS' : slopeMarginal ? 'MARGINAL' : 'FAIL',
      message: slopePass
        ? `Measured slope (${info.slopeDeg}°) satisfies crewed lander stability envelope.`
        : slopeMarginal
          ? `Slope (${info.slopeDeg}°) is near crewed stability ceiling; pinpoint hazard avoidance required.`
          : `NO-GO: Slope (${info.slopeDeg}°) exceeds 12.0° crewed tip-over limit.`,
    });
    if (!slopePass && !slopeMarginal) safetyStatus = 'FAIL';
    else if (slopeMarginal && safetyStatus === 'PASS') safetyStatus = 'MARGINAL';
  } else if (missionId === 'rover_exploration') {
    const roverPass = info.slopeDeg <= 15.0;
    safetyChecks.push({
      name: 'Rover Traversability Limit',
      criterion: 'Slope <= 15.0° (max mobility threshold)',
      observed: `${info.slopeDeg}°`,
      status: roverPass ? 'PASS' : 'FAIL',
      message: roverPass
        ? `Slope (${info.slopeDeg}°) within rover climbing capability.`
        : `NO-GO: Slope (${info.slopeDeg}°) exceeds 15.0° slip/rollover limit.`,
    });
    if (!roverPass) safetyStatus = 'FAIL';
  } else {
    const genPass = info.slopeDeg <= 14.0;
    safetyChecks.push({
      name: 'Lander Gear Slope Envelope',
      criterion: 'Landing Slope <= 14.0°',
      observed: `${info.slopeDeg}°`,
      status: genPass ? 'PASS' : 'FAIL',
      message: genPass
        ? `Surface gradient (${info.slopeDeg}°) within robotic landing envelope.`
        : `Slope (${info.slopeDeg}°) exceeds safe touchdown threshold.`,
    });
    if (!genPass) safetyStatus = 'FAIL';
  }

  // Earth Comms Gate
  const dteRequired = missionId === 'human_landing' || missionId === 'solar_power_and_comm';
  safetyChecks.push({
    name: 'Direct-to-Earth (DTE) Line-of-Sight',
    criterion: '+0.5° terrain RF clearance margin',
    observed: info.dteVisible ? `+${info.earthElevationDeg}° (${info.activeDsn})` : 'Occluded',
    status: info.dteVisible ? 'PASS' : dteRequired ? 'FAIL' : 'MARGINAL',
    message: info.dteVisible
      ? `DTE telemetry link active (FSPL ${info.fsplDb} dB, margin +${info.linkMarginDb} dB).`
      : dteRequired
        ? 'NO-GO: Direct Earth comms blocked; lunar relay constellation mandatory.'
        : 'Far-side or crater-occluded comms; orbital relay required.',
  });
  if (!info.dteVisible && dteRequired) safetyStatus = 'FAIL';
  else if (!info.dteVisible && safetyStatus === 'PASS') safetyStatus = 'MARGINAL';

  // Volatile threshold gate for ISRU
  if (missionId === 'resource_exploration') {
    const hasVol = info.lendWehPct >= 0.1;
    safetyChecks.push({
      name: 'Volatile Cold-Trap Proxy',
      criterion: 'LEND hydrogen >= 0.10 wt% WEH',
      observed: `${info.lendWehPct} wt% WEH`,
      status: hasVol ? 'PASS' : 'FAIL',
      message: hasVol
        ? `Polar hydrogen suppression proxy (${info.lendWehPct} wt% WEH) warrants prospecting.`
        : 'Insufficient hydrogen proxy for ISRU volatile extraction.',
    });
    if (!hasVol) safetyStatus = 'FAIL';
  }

  const grade = safetyStatus === 'FAIL' && overallScore > 55 ? 'C (NO-GO)' : scoreToGrade(overallScore);

  const pros = [];
  const cons = [];
  if (info.slopeDeg <= 9) pros.push(`Gentle terrain gradient (${info.slopeDeg}°) supports touchdown stability.`);
  if (info.dteVisible) pros.push(`Direct-to-Earth visibility (+${info.earthElevationDeg}° El) via ${info.activeDsn}.`);
  if (info.sunIlluminated) pros.push(`Active solar illumination (${info.sunElevationDeg}° El, ${info.solarPowerPct}% array flux).`);
  if (info.lendWehPct >= 0.12) pros.push(`Elevated polar hydrogen proxy (${info.lendWehPct} wt% WEH) near cold traps.`);

  if (info.slopeDeg > 12) cons.push(`Steep gradient (${info.slopeDeg}°) creates lander tip-over hazard.`);
  if (!info.dteVisible) cons.push('Earth radio line-of-sight occluded; requires orbital communications relay.');
  if (info.isPsr) cons.push('Inside cryogenic PSR (< 75 K); zero direct solar charging available.');
  if (thermalSpread > 220) cons.push(`Large diurnal thermal swing (${thermalSpread} K) stresses battery survival.`);

  // Ground truth calibration near Chandrayaan-3
  const nearestCh3 = info.nearbyMissions.find((m) => m.id === 'chandrayaan-3');
  const groundTruth = nearestCh3
    ? {
        mission: 'Chandrayaan-3 (ChaSTE Probe)',
        distanceKm: nearestCh3.distanceKm,
        observedSurfaceTempK: 333.1,
        predictedMaxTempK: info.tMaxK,
        deltaK: Number(Math.abs(333.1 - info.tMaxK).toFixed(1)),
      }
    : null;

  return {
    missionId,
    missionName: profile.name,
    info,
    overallScore,
    grade,
    safetyStatus,
    safetyChecks,
    weights: { slope: wSlope, dte: wDte, sunlight: wSun, thermal: wTherm, volatiles: wVol },
    parameters: [
      { key: 'slope', name: 'Terrain Slope', raw: `${info.slopeDeg}°`, score: slopeScore, weight: Math.round(wSlope) },
      { key: 'dte', name: 'Earth DTE Link', raw: info.dteVisible ? `+${info.earthElevationDeg}°` : 'Occluded', score: dteScore, weight: Math.round(wDte) },
      { key: 'sunlight', name: 'Solar Illumination', raw: `${info.solarPowerPct}%`, score: sunScore, weight: Math.round(wSun) },
      { key: 'thermal', name: 'Thermal Stability', raw: `${info.tMinK}–${info.tMaxK} K`, score: thermalScore, weight: Math.round(wTherm) },
      { key: 'volatiles', name: 'Volatiles Proxy', raw: `${info.lendWehPct} wt%`, score: volatileScore, weight: Math.round(wVol) },
    ],
    pros,
    cons,
    groundTruth,
    summary:
      safetyStatus === 'FAIL'
        ? `Scored ${overallScore}/100, but flagged NO-GO due to mandatory flight safety constraint failure.`
        : `Evaluated ${overallScore}/100 (Grade ${grade}) for ${profile.name} using LOLA, Diviner, and LEND observations.`,
  };
}

export function gradeAllProfiles(lat, lon, utcIso = null) {
  return MISSION_PROFILES.map((p) => gradeSiteForMission(lat, lon, p.id, null, utcIso));
}

export function exportGradingMarkdown(result) {
  const { info } = result;
  return [
    `# LunaSite Candidate Site Dossier`,
    ``,
    `- **Location:** ${info.regionLabel} (\`${info.lat}°, ${info.lon}°\`)`,
    `- **Mission Profile:** ${result.missionName}`,
    `- **Reference Frame:** IAU_MOON_ME (Spherical R = 1,737.4 km)`,
    `- **Assessment Score:** **${result.overallScore} / 100** (Grade ${result.grade})`,
    `- **Safety Screening:** **${result.safetyStatus}**`,
    ``,
    `## Key Measurements`,
    `- **LOLA Elevation:** ${info.elevationM} m`,
    `- **Local Slope:** ${info.slopeDeg}°`,
    `- **Diviner Brightness Temp Range:** ${info.tMinK} K – ${info.tMaxK} K (${info.context})`,
    `- **LEND Hydrogen Proxy:** ${info.lendWehPct} wt% WEH (${info.interpretation})`,
    `- **Sun Vector:** El ${info.sunElevationDeg}°, Az ${info.sunAzimuthDeg}° (${info.sunIlluminated ? 'Illuminated' : 'Shadowed'})`,
    `- **Earth DTE Line-of-Sight:** ${info.dteVisible ? `Visible (+${info.earthElevationDeg}°, ${info.activeDsn})` : 'Occluded'}`,
    ``,
    `## Mandatory Safety Screening`,
    ...result.safetyChecks.map((c) => `- **${c.name}** [${c.status}]: ${c.observed} — ${c.message}`),
    ``,
    `## Advantages`,
    ...(result.pros.length ? result.pros.map((p) => `- ${p}`) : ['- None highlighted']),
    ``,
    `## Hazards & Limitations`,
    ...(result.cons.length ? result.cons.map((c) => `- ${c}`) : ['- Standard orbital uncertainty (< 5 m boulders unresolved)']),
    ``,
    `> *Decision-support prototype evaluated against NASA PDS observations. Not an official NASA flight certification.*`,
  ].join('\n');
}
