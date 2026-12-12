# LunaSite — High-Fidelity Interactive 3D Lunar Globe

LunaSite is a realistic, fully interactive 3D Moon globe built with **React**, **Vite**, and **CesiumJS**, delivering an exploratory experience similar to Google Earth, dedicated entirely to the Moon.

---

## 1. How the Application Works

LunaSite renders the Moon as a true celestial body using CesiumJS configured specifically for lunar planetary coordinates:
- **Planetary Ellipsoid:** Moon IAU reference sphere ($R = 1,737,400\text{ m}$ / $1,737.4\text{ km}$).
- **Tiling Scheme:** Custom `GeographicTilingScheme` with 2:1 aspect ratio at Level 0 (two $256 \times 256$ tiles covering $[-180^\circ, 0^\circ]$ and $[0^\circ, +180^\circ]$ from $-90^\circ$ to $+90^\circ$ latitude).
- **Deep-Space Atmosphere-Free Rendering:** Airless rendering with deep-space background (`#010204`), subtle stars, and zero planetary atmosphere haze.
- **Physical Sunlight & Shading:** Directional sunlight creating a realistic terminator line across crater rims and maria, with charcoal night-side albedo for silhouette visibility against empty space.
- **Progressive Multi-Resolution Pyramid:** Seamless streaming from lightweight global baseline tiles to 100m/pixel WAC tiles (Levels 0–8), and targeted 0.5m/pixel LROC NAC regional mosaics.

---

## 2. Installation & Prerequisites

### Prerequisites
- Node.js $\ge 18$ (Node 20+ recommended)
- npm or pnpm

### Installation
```bash
git clone <repository_url>
cd LunaSite
npm install
```

---

## 3. Running the Application

### Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Preview
```bash
npm run build
npm run preview
```

---

## 4. NASA Imagery Products Used

1. **LROC WAC Global Morphology Mosaic (Version 02, 303 ppd):**
   - **Instrument:** Lunar Reconnaissance Orbiter Camera (LROC) Wide Angle Camera (WAC).
   - **Resolution:** 303 pixels per degree (~100 meters/pixel at equator).
   - **Projection:** Equirectangular (Plate Carrée, IAU2000 Selenographic).
   - **Source:** NASA Moon Trek / ASU LROC PDS archive.
   - **Layer ID:** `LRO_WAC_Mosaic_Global_303ppd_v02` / `luna_wac_global`.

2. **LROC NAC Regional Landing Site Mosaics (0.5 meter/pixel):**
   - **Instrument:** LROC Narrow Angle Camera (NAC).
   - **Resolution:** 0.5 meters/pixel panchromatic imagery.
   - **Coverage Areas:**
     - Apollo 11 Tranquility Base ($0.674^\circ\text{N}, 23.473^\circ\text{E}$)
     - Apollo 17 Taurus-Littrow Valley ($20.191^\circ\text{N}, 30.772^\circ\text{E}$)
   - **Layer IDs:** `luna_apollo_11_high_resolution_nac_mosaic`, `luna_apollo_17_high_resolution_nac_mosaic`.

3. **LROC WAC Baseline Global Texture:**
   - Bundled 2048x1024 authentic LROC WAC equirectangular global texture for instantaneous 0-latency startup and offline resilience.

---

## 5. Provenance & Service Endpoints

- **NASA Solar System Treks (Moon Trek WMTS):**
  - Base: `https://trek.nasa.gov/tiles/Moon/EQ/`
  - URL Template: `https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/{z}/{y}/{x}.jpg`
- **ASU LROC Lunaserv OGC WMS:**
  - Base: `https://webmap.lroc.asu.edu/?BODY=Moon`
  - Capabilities: `https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&REQUEST=GetCapabilities`
- **NASA PDS Geosciences Node / LROC Archive:**
  - `https://data.lroc.im-ldi.com/lroc/view_rdr/WAC_GLOBAL/`

---

## 6. How Imagery Tiles are Structured

The application implements a 4-tier progressive hierarchy:
- **Level 0 (Full Moon):** Matrix $2 \times 1$ tiles ($256 \times 256$ px each).
- **Level 1 (Hemispheres):** Matrix $4 \times 2$ tiles ($256 \times 256$ px each).
- **Levels 2 through 8 (Regional Basins):** Quadtree subdivision up to $512 \times 256$ tiles (~100m/pixel detail across the entire 38 million $\text{km}^2$ lunar surface).
- **Regional NAC Overlays:** Targeted bounding-box single-tile providers registered to exact Selenographic coordinates with automatic alpha blending.

---

## 7. Coordinate System & Reference Shape

- **Reference Ellipsoid:** IAU Moon reference sphere ($R_x = 1737400.0\text{ m}$, $R_y = 1737400.0\text{ m}$, $R_z = 1737400.0\text{ m}$).
- **CRS:** Selenographic Mean Earth / Polar Axis (ME) system (`urn:ogc:def:crs:EPSG::104903` / `IAU2000:19900`).
- **Latitude Range:** $[-90.0^\circ, +90.0^\circ]$.
- **Longitude Range:** $[-180.0^\circ, +180.0^\circ]$ (Centered at $0^\circ$, near Sinus Medii facing Earth).

---

## 8. Supported Zoom Levels & Altitudes

| Level | Camera Altitude | Resolution | Active Layer |
| :--- | :--- | :--- | :--- |
| **L1** | $> 1,500\text{ km}$ | Global (~1 km/px) | LROC WAC Baseline & Level 0–2 Tiles |
| **L2** | $350\text{ km} - 1,500\text{ km}$ | High Regional (~200 m/px) | LROC WAC Pyramid Levels 3–5 |
| **L3** | $60\text{ km} - 350\text{ km}$ | Basin Scale (~100 m/px) | LROC WAC Mosaic Levels 6–8 |
| **L4** | $< 60\text{ km}$ | Sub-meter (~0.5 m/px) | Targeted LROC NAC Regional Mosaics |

---

## 9. Imagery Coverage Limitations

- **Meter-Scale NAC Coverage:** Metre-scale ($0.5\text{ m/px}$) imagery is only provided over scientifically targeted regions (e.g. Apollo landing sites, key craters). In areas where NAC is not available, the global WAC $100\text{ m/px}$ mosaic remains the authentic highest available resolution. No artificial or fake procedural details are manufactured.
- **Polar Regions:** The equirectangular projection compresses towards the poles ($\pm 90^\circ$). Moon Trek's polar stereographic mosaics cover the extreme polar zones ($>85^\circ$ latitude).

---

## 10. Current Status & Future Roadmap (Phase 5)

- **Textured Lunar Globe:** 100% complete with verified NASA LROC WAC and NAC products.
- **Progressive Streaming:** 100% complete with OGC WMTS quadtree.
- **Interactive Controls:** 100% complete (mouse drag rotation, wheel zoom, double-click target fly-to, touch pinch/pan, camera reset, lighting toggle, fullscreen).
- **Physical LOLA Terrain (Phase 5):** The current build renders the accurate 1737.4 km lunar ellipsoid with authentic photographic morphology and simulated directional shadow relief. Progressive streaming of 3D quantized-mesh heightfields from LOLA DEM products can be layered via Cesium's terrain provider.

---

## Citations & Acknowledgments

- **NASA / Goddard Space Flight Center (GSFC)**
- **Arizona State University (ASU) — Lunar Reconnaissance Orbiter Camera (LROC) Science Operations Center**
- **Jet Propulsion Laboratory (JPL) — NASA Solar System Treks**
- Robinson, M. S., et al. (2010). *Lunar Reconnaissance Orbiter Camera (LROC) Instrument Overview*. Space Science Reviews, 150(1-4), 81-124.
