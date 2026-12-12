import * as Cesium from 'cesium';
import {
  computeDivinerTemperature,
  computeEphemeris,
  computeIceEvidence,
  computeLunarElevation,
  computeLunarSlope,
  isPolarPSR,
} from './lunarPhysics';
import { gradeSiteForMission } from './siteGrader';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';

export const SCIENTIFIC_LAYERS = [
  {
    id: 'lroc_wac',
    name: 'Global Imagery (LROC WAC)',
    group: 'surface',
    enabled: true,
    opacity: 1.0,
    source: 'NASA LROC',
    units: '100 m/px albedo',
    description: 'Pan-lunar monochrome morphology mosaic with 0.5 m/px NAC insets.',
    legend: ['Dark basaltic maria', 'Medium highlands', 'Bright ray ejecta'],
    colors: ['#26262a', '#6b6b70', '#d4d4d8'],
  },
  {
    id: 'elevation',
    name: 'Elevation / Topography',
    group: 'surface',
    enabled: false,
    opacity: 0.65,
    source: 'NASA LOLA',
    units: 'meters (R=1737.4 km)',
    description: 'Hypsometric relief from South Pole-Aitken floor (-8 km) to highland peaks (+6 km).',
    legend: ['-8,000 m Basin', '0 m Mean Datum', '+6,000 m Highlands'],
    colors: ['#3b82f6', '#a1a1aa', '#f59e0b'],
  },
  {
    id: 'slope',
    name: 'Slope Gradient Heatmap',
    group: 'surface',
    enabled: false,
    opacity: 0.7,
    source: 'LOLA Derived',
    units: 'degrees',
    description: 'Surface gradient identifying flat touchdown corridors (<= 8°) vs steep walls (> 14°).',
    legend: ['<= 6° Safe', '6–12° Caution', '> 14° Tip-Over'],
    colors: ['#22c55e', '#eab308', '#ef4444'],
  },
  {
    id: 'roughness',
    name: 'Surface Roughness',
    group: 'surface',
    enabled: false,
    opacity: 0.65,
    source: 'LOLA Hurst',
    units: 'meters RMS',
    description: 'Blockiness & sub-pixel surface roughness across crater rims and mare plains.',
    legend: ['0.3 m Smooth', '0.8 m Moderate', '> 1.3 m Rough'],
    colors: ['#38bdf8', '#f59e0b', '#dc2626'],
  },
  {
    id: 'craters',
    name: 'Craters & Hazard Zones',
    group: 'surface',
    enabled: false,
    opacity: 0.75,
    source: 'IAU / LROC',
    units: 'rim contours',
    description: 'Highlights major named impact basins and steep rim hazard envelopes.',
    legend: ['Rim boundary', 'Ejecta blanket', 'High-slope wall'],
    colors: ['#a855f7', '#6366f1', '#ec4899'],
  },
  {
    id: 'ridges',
    name: 'Ridges & Polar Massifs',
    group: 'surface',
    enabled: false,
    opacity: 0.7,
    source: 'LOLA Structural',
    units: 'structural high',
    description: 'Elevated polar ridges and solar-tower massifs favorable for power continuity.',
    legend: ['Low plain', 'Highland ridge', 'Massif crest'],
    colors: ['#64748b', '#eab308', '#fef08a'],
  },
  {
    id: 'thermal',
    name: 'Surface Temperature',
    group: 'environment',
    enabled: false,
    opacity: 0.65,
    source: 'NASA Diviner',
    units: 'Kelvin',
    description: 'Bolometric brightness temperature from cryogenic polar traps (~40 K) to noon (~390 K).',
    legend: ['< 90 K Cryogenic', '180–250 K Polar', '> 340 K Subsolar'],
    colors: ['#38bdf8', '#a855f7', '#f97316'],
  },
  {
    id: 'water_ice',
    name: 'Water-Ice Potential',
    group: 'environment',
    enabled: false,
    opacity: 0.75,
    source: 'LEND / Mini-RF',
    units: 'wt% WEH',
    description: 'Epithermal neutron hydrogen suppression proxy in polar cold traps (> 80° lat).',
    legend: ['0.01% Dry', '0.15% Moderate', '> 0.40% Cold Trap'],
    colors: ['#1e293b', '#06b6d4', '#67e8f9'],
  },
  {
    id: 'psr',
    name: 'Permanently Shadowed Regions',
    group: 'environment',
    enabled: false,
    opacity: 0.85,
    source: 'LRO PSR',
    units: 'boolean mask',
    description: 'Polar crater interiors permanently shielded from direct solar flux.',
    legend: ['Illuminated rim', 'Marginal shadow', 'PSR Cold Trap'],
    colors: ['#334155', '#4c1d95', '#7c3aed'],
  },
  {
    id: 'illumination',
    name: 'Live Sunlight Illumination',
    group: 'environment',
    enabled: false,
    opacity: 0.7,
    source: 'Ephemeris',
    units: '% array flux',
    description: 'Time-dependent solar incidence driven by the UTC Simulation Clock.',
    legend: ['Night / Shadow', 'Grazing Terminator', 'Direct Solar'],
    colors: ['#09090b', '#ca8a04', '#fde047'],
  },
  {
    id: 'earth_visibility',
    name: 'Earth Visibility / DTE',
    group: 'environment',
    enabled: false,
    opacity: 0.65,
    source: 'JPL Horizons',
    units: 'LOS degrees',
    description: 'Direct-to-Earth radio visibility accounting for lunar libration vs far-side occlusion.',
    legend: ['Occluded (Relay)', 'Grazing (< 8°)', 'Clear DTE Link'],
    colors: ['#ef4444', '#eab308', '#22c55e'],
  },
  {
    id: 'suitability',
    name: 'Landing Suitability Composite',
    group: 'environment',
    enabled: false,
    opacity: 0.75,
    source: 'MCDA Synthesis',
    units: '0–100 index',
    description: 'Composite of LOLA slope <= 10°, DTE line-of-sight, solar flux, and thermal envelope.',
    legend: ['0–49 Hazard', '50–74 Marginal', '75–100 Optimal'],
    colors: ['#ef4444', '#f59e0b', '#22c55e'],
  },
];

// Client-side Cesium ImageryProvider rendering deterministic geospatial tiles onto canvas
export class LunarOverlayProvider {
  constructor(layerId, utcIsoProvider) {
    this.layerId = layerId;
    this.utcIsoProvider = utcIsoProvider;
    this.tileWidth = 64;
    this.tileHeight = 64;
    this.tilingScheme = new Cesium.GeographicTilingScheme({
      ellipsoid: Cesium.Ellipsoid.MOON,
      numberOfLevelZeroTilesX: 2,
      numberOfLevelZeroTilesY: 1,
    });
    this.rectangle = this.tilingScheme.rectangle;
    this.minimumLevel = 0;
    this.maximumLevel = 4;
    this.hasAlphaChannel = true;
    this.errorEvent = new Cesium.Event();
    this.ready = true;
    this.credit = new Cesium.Credit(`LunaSite ${layerId}`);
    this.tileDiscardPolicy = undefined;
  }

  getTileCredits() {
    return [];
  }

  pickFeatures() {
    return undefined;
  }

  requestImage(x, y, level) {
    const canvas = document.createElement('canvas');
    canvas.width = this.tileWidth;
    canvas.height = this.tileHeight;
    const ctx = canvas.getContext('2d');
    const rect = this.tilingScheme.tileXYToRectangle(x, y, level);
    const img = ctx.createImageData(this.tileWidth, this.tileHeight);
    const data = img.data;
    const utcIso = this.utcIsoProvider ? this.utcIsoProvider() : null;

    // Sample every 2px block for snappy 60fps overlay rendering
    const step = 2;
    for (let py = 0; py < this.tileHeight; py += step) {
      const latRad = Cesium.Math.lerp(rect.north, rect.south, (py + 0.5) / this.tileHeight);
      const lat = Cesium.Math.toDegrees(latRad);
      for (let px = 0; px < this.tileWidth; px += step) {
        const lonRad = Cesium.Math.lerp(rect.west, rect.east, (px + 0.5) / this.tileWidth);
        const lon = Cesium.Math.toDegrees(lonRad);
        const [r, g, b, a] = this.evaluatePixel(lat, lon, utcIso);

        for (let dy = 0; dy < step; dy++) {
          for (let dx = 0; dx < step; dx++) {
            const idx = ((py + dy) * this.tileWidth + (px + dx)) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = a;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return Promise.resolve(canvas);
  }

  evaluatePixel(lat, lon, utcIso) {
    switch (this.layerId) {
      case 'elevation': {
        const elev = computeLunarElevation(lat, lon);
        const t = Math.max(0, Math.min(1, (elev + 7500) / 13500));
        if (t < 0.5) {
          const k = t * 2;
          return [Math.round(40 + 110 * k), Math.round(90 + 80 * k), Math.round(230 - 60 * k), 170];
        }
        const k = (t - 0.5) * 2;
        return [Math.round(150 + 95 * k), Math.round(170 - 15 * k), Math.round(170 - 125 * k), 170];
      }
      case 'slope': {
        const slope = computeLunarSlope(lat, lon);
        if (slope <= 7) return [34, 197, 94, 145];
        if (slope <= 12.5) return [234, 179, 8, 165];
        return [239, 68, 68, 190];
      }
      case 'roughness': {
        const slope = computeLunarSlope(lat, lon);
        const t = Math.max(0, Math.min(1, slope / 20));
        return [Math.round(56 + 185 * t), Math.round(189 - 110 * t), Math.round(248 - 200 * t), 155];
      }
      case 'craters': {
        for (const lm of LUNAR_LANDMARKS) {
          const d = Math.hypot(lat - lm.lat, (lon - lm.lon) * Math.cos((lat * Math.PI) / 180));
          if (d < 4.5 && d > 2.2) return [168, 85, 247, 195];
        }
        const s = computeLunarSlope(lat, lon);
        return s > 13 ? [236, 72, 153, 140] : [0, 0, 0, 0];
      }
      case 'ridges': {
        const e = computeLunarElevation(lat, lon);
        if (e > 2200 || (Math.abs(lat) > 83 && !isPolarPSR(lat, lon))) return [234, 179, 8, 170];
        return [0, 0, 0, 0];
      }
      case 'thermal': {
        const { tAvgK } = computeDivinerTemperature(lat, lon);
        const t = Math.max(0, Math.min(1, (tAvgK - 50) / 210));
        if (t < 0.4) return [56, 189, 248, 175];
        if (t < 0.7) return [168, 85, 247, 160];
        return [249, 115, 22, 175];
      }
      case 'water_ice': {
        const { lendWehPct } = computeIceEvidence(lat, lon);
        if (lendWehPct >= 0.3) return [103, 232, 249, 210];
        if (lendWehPct >= 0.1) return [6, 182, 212, 155];
        return [15, 23, 42, 65];
      }
      case 'psr': {
        if (isPolarPSR(lat, lon)) return [124, 58, 237, 220];
        if (Math.abs(lat) > 80) return [30, 27, 75, 110];
        return [0, 0, 0, 0];
      }
      case 'illumination': {
        const ep = computeEphemeris(lat, lon, utcIso);
        if (!ep.sunIlluminated) return [9, 9, 11, 200];
        const intensity = Math.min(1, ep.solarPowerPct / 100);
        return [253, Math.round(210 + 30 * intensity), Math.round(71 + 40 * intensity), Math.round(80 + 115 * intensity)];
      }
      case 'earth_visibility': {
        const ep = computeEphemeris(lat, lon, utcIso);
        if (!ep.dteVisible) return [239, 68, 68, 150];
        if (ep.earthElevationDeg < 10) return [234, 179, 8, 150];
        return [34, 197, 94, 130];
      }
      case 'suitability': {
        const res = gradeSiteForMission(lat, lon, 'human_landing', null, utcIso);
        if (res.safetyStatus === 'FAIL') return [239, 68, 68, 160];
        if (res.overallScore >= 72) return [34, 197, 94, 170];
        return [245, 158, 11, 150];
      }
      default:
        return [0, 0, 0, 0];
    }
  }
}
