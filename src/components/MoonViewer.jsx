import React, { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { LUNAR_LANDMARKS } from '../data/lunarPlaces';
import missions28 from '../data/missions28.json';
import { LunarOverlayProvider } from '../science/layerTiles';
import { computeEphemeris } from '../science/lunarPhysics';

Cesium.Ellipsoid.default = Cesium.Ellipsoid.MOON;

export default function MoonViewer({
  viewerRef,
  onStatusUpdate,
  onLoadingChange,
  lightingMode,
  autoRotate,
  utcIso,
  layers,
  activePOI,
  selectedCoords,
  savedSites,
  showMissions,
  rulerMode,
  rulerPoints,
  activeTrajectory,
  currentDescentIndex,
  descentCameraMode,
  activeRoute,
  currentRouteIndex,
  onSelectPOI,
  onPickSurface,
}) {
  const containerRef = useRef(null);
  const internalViewerRef = useRef(null);
  const overlayLayersRef = useRef(new Map());
  const wacLayersRef = useRef([]);
  const missionEntitiesRef = useRef([]);
  const savedEntitiesRef = useRef([]);
  const targetPinRef = useRef(null);
  const rulerEntitiesRef = useRef([]);
  const descentEntitiesRef = useRef([]);
  const routeEntitiesRef = useRef([]);
  const utcIsoRef = useRef(utcIso);
  utcIsoRef.current = utcIso;

  const callbacksRef = useRef({ onSelectPOI, onPickSurface, rulerMode });
  callbacksRef.current = { onSelectPOI, onPickSurface, rulerMode };

  // Initialize Cesium Lunar Viewer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isMounted = true;
    const moonEllipsoid = Cesium.Ellipsoid.MOON;

    const viewer = new Cesium.Viewer(container, {
      globe: new Cesium.Globe(moonEllipsoid),
      baseLayer: false,
      skyBox: false,
      skyAtmosphere: false,
      sun: false,
      moon: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      timeline: false,
      animation: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      vrButton: false,
      scene3DOnly: true,
      shouldAnimate: false,
    });

    internalViewerRef.current = viewer;
    if (viewerRef) viewerRef.current = viewer;

    const scene = viewer.scene;
    const globe = scene.globe;

    scene.backgroundColor = Cesium.Color.fromCssColorString('#09090b');
    scene.highDynamicRange = false;

    globe.enableLighting = true;
    globe.showGroundAtmosphere = false;
    globe.baseColor = Cesium.Color.fromBytes(18, 18, 20, 255);
    globe.depthTestAgainstTerrain = false;

    scene.light = new Cesium.DirectionalLight({
      direction: new Cesium.Cartesian3(-0.85, 0.35, -0.4),
    });

    const controller = scene.screenSpaceCameraController;
    controller.enableCollisionDetection = true;
    controller.minimumZoomDistance = 2000.0;
    controller.maximumZoomDistance = 12000000.0;
    controller.inertiaSpin = 0.88;
    controller.inertiaTranslate = 0.88;
    controller.inertiaZoom = 0.82;

    viewer.camera.percentageChanged = 0.01;
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(0.0, 0.0, 4800000.0, moonEllipsoid),
      orientation: {
        heading: 0.0,
        pitch: -Cesium.Math.PI_OVER_TWO,
        roll: 0.0,
      },
    });

    const lunarTilingScheme = new Cesium.GeographicTilingScheme({
      ellipsoid: moonEllipsoid,
      numberOfLevelZeroTilesX: 2,
      numberOfLevelZeroTilesY: 1,
    });

    viewer.imageryLayers.removeAll();
    wacLayersRef.current = [];

    async function loadBaseImagery() {
      try {
        const baseProvider = await Cesium.SingleTileImageryProvider.fromUrl(
          '/textures/lroc_wac_global.jpg',
          {
            rectangle: Cesium.Rectangle.fromDegrees(-180.0, -90.0, 180.0, 90.0),
            ellipsoid: moonEllipsoid,
            credit: 'NASA/GSFC/ASU LROC WAC Baseline',
          }
        );
        if (!isMounted || viewer.isDestroyed()) return;
        const baseLyr = viewer.imageryLayers.addImageryProvider(baseProvider, 0);
        wacLayersRef.current.push(baseLyr);

        const localPyramid = new Cesium.UrlTemplateImageryProvider({
          url: '/tiles/wac_base/{z}/{y}/{x}.jpg',
          tilingScheme: lunarTilingScheme,
          ellipsoid: moonEllipsoid,
          minimumLevel: 0,
          maximumLevel: 1,
          hasAlphaChannel: false,
        });
        const localPyrLyr = viewer.imageryLayers.addImageryProvider(localPyramid);
        wacLayersRef.current.push(localPyrLyr);

        const wacMultiRes = new Cesium.UrlTemplateImageryProvider({
          url: 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/{z}/{y}/{x}.jpg',
          tilingScheme: lunarTilingScheme,
          ellipsoid: moonEllipsoid,
          minimumLevel: 2,
          maximumLevel: 8,
          credit: 'NASA/GSFC/ASU/JPL LROC WAC 100m/px',
          hasAlphaChannel: false,
        });
        wacMultiRes.errorEvent.addEventListener(() => {});
        const trekLyr = viewer.imageryLayers.addImageryProvider(wacMultiRes);
        wacLayersRef.current.push(trekLyr);

        const [a11Provider, a17Provider] = await Promise.all([
          Cesium.SingleTileImageryProvider.fromUrl('/textures/apollo11_nac_hires.png', {
            rectangle: Cesium.Rectangle.fromDegrees(23.37, 0.57, 23.57, 0.77),
            ellipsoid: moonEllipsoid,
            credit: 'NASA LROC NAC Apollo 11',
          }),
          Cesium.SingleTileImageryProvider.fromUrl('/textures/apollo17_nac_hires.png', {
            rectangle: Cesium.Rectangle.fromDegrees(30.67, 20.09, 30.87, 20.29),
            ellipsoid: moonEllipsoid,
            credit: 'NASA LROC NAC Apollo 17',
          }),
        ]);

        if (!isMounted || viewer.isDestroyed()) return;
        const a11Lyr = viewer.imageryLayers.addImageryProvider(a11Provider);
        const a17Lyr = viewer.imageryLayers.addImageryProvider(a17Provider);
        wacLayersRef.current.push(a11Lyr, a17Lyr);
      } catch (err) {
        console.warn('Lunar imagery init:', err);
      }
    }

    loadBaseImagery();

    // Primary landmark pins on globe
    LUNAR_LANDMARKS.forEach((poi) => {
      viewer.entities.add({
        id: `poi:${poi.id}`,
        name: poi.name,
        position: Cesium.Cartesian3.fromDegrees(poi.lon, poi.lat, 0.0, moonEllipsoid),
        point: {
          pixelSize: poi.category === 'Artemis Candidate' ? 8 : 7,
          color:
            poi.category === 'Artemis Candidate'
              ? Cesium.Color.fromCssColorString('#4cc38a')
              : Cesium.Color.fromCssColorString('#e5a93c'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 2,
          disableDepthTestDistance: 1500000.0,
        },
        label: {
          text: poi.name,
          font: '500 12px "IBM Plex Sans", sans-serif',
          fillColor: Cesium.Color.fromCssColorString('#ededed'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          pixelOffset: new Cesium.Cartesian2(0, -10),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 9000000.0),
          disableDepthTestDistance: 1500000.0,
        },
      });
    });

    let cursorCoords = null;

    const emitTelemetry = () => {
      if (viewer.isDestroyed() || !onStatusUpdate) return;
      const camCarto = moonEllipsoid.cartesianToCartographic(viewer.camera.position);
      const camLat = Cesium.Math.toDegrees(camCarto.latitude);
      const camLon = Cesium.Math.toDegrees(camCarto.longitude);
      const altitudeKm = camCarto.height / 1000.0;

      let resolution = '1 km/px WAC';
      if (altitudeKm < 60) resolution = '0.5 m/px NAC';
      else if (altitudeKm < 450) resolution = '100 m/px WAC';
      else if (altitudeKm < 1600) resolution = '250 m/px WAC';

      onStatusUpdate({
        latitude: cursorCoords ? cursorCoords.lat : camLat,
        longitude: cursorCoords ? cursorCoords.lon : camLon,
        isPointer: Boolean(cursorCoords),
        altitudeKm,
        resolution,
      });
    };

    const handler = new Cesium.ScreenSpaceEventHandler(scene.canvas);

    handler.setInputAction((movement) => {
      const ray = viewer.camera.getPickRay(movement.endPosition);
      if (!ray) return;
      const cartesian = scene.globe.pick(ray, scene);
      if (cartesian) {
        const carto = moonEllipsoid.cartesianToCartographic(cartesian);
        cursorCoords = {
          lat: Cesium.Math.toDegrees(carto.latitude),
          lon: Cesium.Math.toDegrees(carto.longitude),
        };
      } else {
        cursorCoords = null;
      }
      emitTelemetry();
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

    handler.setInputAction((click) => {
      const picked = scene.pick(click.position);
      if (!callbacksRef.current.rulerMode && Cesium.defined(picked) && picked.id && typeof picked.id.id === 'string') {
        if (picked.id.id.startsWith('poi:')) {
          const poiId = picked.id.id.slice(4);
          if (callbacksRef.current.onSelectPOI) {
            callbacksRef.current.onSelectPOI(poiId);
            return;
          }
        }
      }

      const ray = viewer.camera.getPickRay(click.position);
      if (!ray) return;
      const cartesian = scene.globe.pick(ray, scene);
      if (cartesian) {
        const carto = moonEllipsoid.cartesianToCartographic(cartesian);
        const lat = Cesium.Math.toDegrees(carto.latitude);
        const lon = Cesium.Math.toDegrees(carto.longitude);
        if (callbacksRef.current.onPickSurface) {
          callbacksRef.current.onPickSurface({ lat, lon });
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    handler.setInputAction((movement) => {
      const ray = viewer.camera.getPickRay(movement.position);
      if (!ray) return;
      const cartesian = scene.globe.pick(ray, scene);
      if (cartesian) {
        const targetCarto = moonEllipsoid.cartesianToCartographic(cartesian);
        const currentCamCarto = moonEllipsoid.cartesianToCartographic(viewer.camera.position);
        const targetAlt = Math.max(currentCamCarto.height * 0.4, 8000.0);
        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromRadians(
            targetCarto.longitude,
            targetCarto.latitude,
            targetAlt,
            moonEllipsoid
          ),
          duration: 1.1,
        });
      }
    }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    const removeLoadingListener = globe.tileLoadProgressEvent.addEventListener((queuedCount) => {
      if (onLoadingChange) onLoadingChange(queuedCount > 0);
    });
    const removeCameraMoveListener = viewer.camera.changed.addEventListener(emitTelemetry);
    emitTelemetry();

    return () => {
      isMounted = false;
      handler.destroy();
      removeLoadingListener();
      removeCameraMoveListener();
      if (!viewer.isDestroyed()) viewer.destroy();
      internalViewerRef.current = null;
      overlayLayersRef.current.clear();
    };
  }, []);

  // Lighting mode & time-aware sun direction
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    const scene = viewer.scene;
    const globe = scene.globe;

    if (lightingMode === 'sun') {
      globe.enableLighting = true;
      const ephem = computeEphemeris(0, 0, utcIso);
      const sunCartesian = Cesium.Cartesian3.fromDegrees(
        ephem.subsolarLon,
        ephem.subsolarLat,
        10000000.0,
        Cesium.Ellipsoid.MOON
      );
      const dir = Cesium.Cartesian3.negate(
        Cesium.Cartesian3.normalize(sunCartesian, new Cesium.Cartesian3()),
        new Cesium.Cartesian3()
      );
      scene.light = new Cesium.DirectionalLight({ direction: dir });
      globe.baseColor = Cesium.Color.fromBytes(18, 18, 20, 255);
    } else if (lightingMode === 'topdown') {
      globe.enableLighting = true;
      scene.light = new Cesium.DirectionalLight({
        direction: new Cesium.Cartesian3(0.0, 0.0, -1.0),
      });
      globe.baseColor = Cesium.Color.fromBytes(22, 22, 24, 255);
    } else {
      globe.enableLighting = false;
      globe.baseColor = Cesium.Color.fromBytes(22, 22, 24, 255);
    }
  }, [lightingMode, utcIso]);

  // Auto-rotate globe toggle
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed() || !autoRotate) return;
    let rafId;
    let last = performance.now();
    const spin = (now) => {
      if (viewer.isDestroyed()) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      viewer.camera.rotateRight(dt * 0.06);
      rafId = requestAnimationFrame(spin);
    };
    rafId = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(rafId);
  }, [autoRotate]);

  // Sync scientific overlay layers & opacities
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed() || !layers) return;

    const wacLayer = layers.find((l) => l.id === 'lroc_wac');
    if (wacLayer) {
      wacLayersRef.current.forEach((lyr) => {
        lyr.show = wacLayer.enabled;
        lyr.alpha = wacLayer.opacity;
      });
    }

    layers
      .filter((l) => l.id !== 'lroc_wac')
      .forEach((layer) => {
        const existing = overlayLayersRef.current.get(layer.id);
        if (layer.enabled) {
          if (!existing) {
            const provider = new LunarOverlayProvider(layer.id, () => utcIsoRef.current);
            const imageryLayer = viewer.imageryLayers.addImageryProvider(provider);
            imageryLayer.alpha = layer.opacity;
            overlayLayersRef.current.set(layer.id, imageryLayer);
          } else {
            existing.alpha = layer.opacity;
            existing.show = true;
          }
        } else if (existing) {
          viewer.imageryLayers.remove(existing, true);
          overlayLayersRef.current.delete(layer.id);
        }
      });
  }, [layers]);

  // Refresh dynamic illumination overlay when UTC clock shifts
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed() || !layers) return;
    const illum = layers.find((l) => l.id === 'illumination');
    const existing = overlayLayersRef.current.get('illumination');
    if (illum?.enabled && existing) {
      viewer.imageryLayers.remove(existing, true);
      const provider = new LunarOverlayProvider('illumination', () => utcIsoRef.current);
      const refreshed = viewer.imageryLayers.addImageryProvider(provider);
      refreshed.alpha = illum.opacity;
      overlayLayersRef.current.set('illumination', refreshed);
    }
  }, [utcIso]);

  // Sync 28 Historical Missions markers on globe
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    missionEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    missionEntitiesRef.current = [];

    if (!showMissions) return;
    const moonEllipsoid = viewer.scene.globe.ellipsoid;

    missions28.forEach((m) => {
      const entity = viewer.entities.add({
        id: `mission:${m.id}`,
        name: m.name,
        position: Cesium.Cartesian3.fromDegrees(m.longitude_deg, m.latitude_deg, 50.0, moonEllipsoid),
        point: {
          pixelSize: 6,
          color: Cesium.Color.fromCssColorString('#60a5fa'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 1.5,
          disableDepthTestDistance: 1200000.0,
        },
        label: {
          text: m.name,
          font: '400 11px "IBM Plex Sans", sans-serif',
          fillColor: Cesium.Color.fromCssColorString('#bfdbfe'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.TOP,
          pixelOffset: new Cesium.Cartesian2(0, 8),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 5000000.0),
          disableDepthTestDistance: 1200000.0,
        },
      });
      missionEntitiesRef.current.push(entity);
    });
  }, [showMissions]);

  // Sync user saved candidate site markers
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;

    savedEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    savedEntitiesRef.current = [];

    const moonEllipsoid = viewer.scene.globe.ellipsoid;
    (savedSites || []).forEach((s) => {
      const entity = viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(s.lon, s.lat, 80.0, moonEllipsoid),
        point: {
          pixelSize: 8,
          color: Cesium.Color.fromCssColorString('#4cc38a'),
          outlineColor: Cesium.Color.fromCssColorString('#ededed'),
          outlineWidth: 2,
          disableDepthTestDistance: 1500000.0,
        },
        label: {
          text: s.name,
          font: '500 11px "IBM Plex Sans", sans-serif',
          fillColor: Cesium.Color.fromCssColorString('#a7f3d0'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          disableDepthTestDistance: 1500000.0,
        },
      });
      savedEntitiesRef.current.push(entity);
    });
  }, [savedSites]);

  // Active target inspection crosshair pin
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    if (targetPinRef.current) {
      viewer.entities.remove(targetPinRef.current);
      targetPinRef.current = null;
    }
    if (!selectedCoords) return;

    const moonEllipsoid = viewer.scene.globe.ellipsoid;
    targetPinRef.current = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(selectedCoords.lon, selectedCoords.lat, 100.0, moonEllipsoid),
      point: {
        pixelSize: 10,
        color: Cesium.Color.fromCssColorString('#ededed'),
        outlineColor: Cesium.Color.fromCssColorString('#e5a93c'),
        outlineWidth: 3,
        disableDepthTestDistance: 2000000.0,
      },
    });
  }, [selectedCoords]);

  // Distance Ruler geodesic line & endpoints
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    rulerEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    rulerEntitiesRef.current = [];
    if (!rulerPoints || rulerPoints.length === 0) return;

    const moonEllipsoid = viewer.scene.globe.ellipsoid;
    rulerPoints.forEach((pt, idx) => {
      const e = viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(pt.lon, pt.lat, 120.0, moonEllipsoid),
        point: {
          pixelSize: 9,
          color: Cesium.Color.fromCssColorString('#e5a93c'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 2,
          disableDepthTestDistance: 2000000.0,
        },
        label: {
          text: idx === 0 ? 'Point A' : 'Point B',
          font: '500 11px "IBM Plex Mono", monospace',
          fillColor: Cesium.Color.fromCssColorString('#e5a93c'),
          outlineColor: Cesium.Color.fromCssColorString('#09090b'),
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -14),
          disableDepthTestDistance: 2000000.0,
        },
      });
      rulerEntitiesRef.current.push(e);
    });

    if (rulerPoints.length === 2) {
      const [a, b] = rulerPoints;
      const lineEntity = viewer.entities.add({
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights(
            [a.lon, a.lat, 200.0, b.lon, b.lat, 200.0],
            moonEllipsoid
          ),
          width: 3,
          arcType: Cesium.ArcType.GEODESIC,
          material: Cesium.Color.fromCssColorString('#e5a93c'),
        },
      });
      rulerEntitiesRef.current.push(lineEntity);
    }
  }, [rulerPoints]);

  // Spacecraft Descent 3D Trajectory + Animated Marker + 4 Camera Modes
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    descentEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    descentEntitiesRef.current = [];
    if (!activeTrajectory || !activeTrajectory.points?.length) return;

    const moonEllipsoid = viewer.scene.globe.ellipsoid;
    const positions = activeTrajectory.points.map((p) =>
      Cesium.Cartesian3.fromDegrees(p.lon, p.lat, p.altitude_m + 50, moonEllipsoid)
    );

    const pathEntity = viewer.entities.add({
      polyline: {
        positions,
        width: 3,
        material: Cesium.Color.fromCssColorString('#38bdf8'),
      },
    });
    descentEntitiesRef.current.push(pathEntity);

    const cur = activeTrajectory.points[currentDescentIndex] || activeTrajectory.points[0];
    const craftPos = Cesium.Cartesian3.fromDegrees(cur.lon, cur.lat, cur.altitude_m + 50, moonEllipsoid);
    const craftEntity = viewer.entities.add({
      position: craftPos,
      cylinder: {
        length: 420.0,
        topRadius: 80.0,
        bottomRadius: 140.0,
        material: Cesium.Color.fromCssColorString('#e5a93c').withAlpha(0.9),
        outline: true,
        outlineColor: Cesium.Color.WHITE,
      },
      point: {
        pixelSize: 10,
        color: Cesium.Color.fromCssColorString('#e5a93c'),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: `${(cur.altitude_m / 1000).toFixed(1)} km · ${cur.velocity_m_s} m/s`,
        font: '500 11px "IBM Plex Mono", monospace',
        fillColor: Cesium.Color.fromCssColorString('#ededed'),
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString('rgba(20, 20, 21, 0.92)'),
        pixelOffset: new Cesium.Cartesian2(0, -22),
        disableDepthTestDistance: 2000000.0,
      },
    });
    descentEntitiesRef.current.push(craftEntity);

    if (descentCameraMode === 1) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(activeTrajectory.target_lon, activeTrajectory.target_lat, 1800000.0, moonEllipsoid),
        duration: 0.7,
      });
    } else if (descentCameraMode === 2) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(cur.lon, cur.lat, cur.altitude_m + 45000.0, moonEllipsoid),
        duration: 0.25,
      });
    } else if (descentCameraMode === 3) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(cur.lon, cur.lat, Math.max(2500.0, cur.altitude_m + 5000.0), moonEllipsoid),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-35), roll: 0 },
        duration: 0.25,
      });
    } else if (descentCameraMode === 4) {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(activeTrajectory.target_lon, activeTrajectory.target_lat, 20000.0, moonEllipsoid),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-65), roll: 0 },
        duration: 0.6,
      });
    }
  }, [activeTrajectory, currentDescentIndex, descentCameraMode]);

  // Surface Rover Route Polyline + Animated Rover Marker
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    routeEntitiesRef.current.forEach((e) => viewer.entities.remove(e));
    routeEntitiesRef.current = [];
    if (!activeRoute || !activeRoute.waypoints?.length) return;

    const moonEllipsoid = viewer.scene.globe.ellipsoid;
    const positions = activeRoute.waypoints.map((wp) =>
      Cesium.Cartesian3.fromDegrees(wp.lon, wp.lat, 80.0, moonEllipsoid)
    );

    const routeLine = viewer.entities.add({
      polyline: {
        positions,
        width: 3.5,
        arcType: Cesium.ArcType.GEODESIC,
        material: Cesium.Color.fromCssColorString('#4cc38a'),
      },
    });
    routeEntitiesRef.current.push(routeLine);

    const cur = activeRoute.waypoints[currentRouteIndex] || activeRoute.waypoints[0];
    const roverEntity = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(cur.lon, cur.lat, 120.0, moonEllipsoid),
      box: {
        dimensions: new Cesium.Cartesian3(80.0, 55.0, 35.0),
        material: Cesium.Color.fromCssColorString('#4cc38a'),
        outline: true,
        outlineColor: Cesium.Color.WHITE,
      },
      point: {
        pixelSize: 9,
        color: Cesium.Color.fromCssColorString('#4cc38a'),
        outlineColor: Cesium.Color.fromCssColorString('#09090b'),
        outlineWidth: 2,
      },
      label: {
        text: `Rover · ${(cur.distance_from_start_m / 1000).toFixed(2)} km · ${cur.slope_deg}°`,
        font: '500 11px "IBM Plex Mono", monospace',
        fillColor: Cesium.Color.fromCssColorString('#ededed'),
        showBackground: true,
        backgroundColor: Cesium.Color.fromCssColorString('rgba(20, 20, 21, 0.92)'),
        pixelOffset: new Cesium.Cartesian2(0, -20),
        disableDepthTestDistance: 2000000.0,
      },
    });
    routeEntitiesRef.current.push(roverEntity);
  }, [activeRoute, currentRouteIndex]);

  // Fly to selected POI
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed() || !activePOI) return;
    const poi = LUNAR_LANDMARKS.find((p) => p.id === activePOI);
    if (!poi) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(poi.lon, poi.lat, poi.alt, Cesium.Ellipsoid.MOON),
      orientation: { heading: 0, pitch: -Cesium.Math.toRadians(78), roll: 0 },
      duration: 1.5,
    });
  }, [activePOI]);

  return <div className="cesium-wrapper" ref={containerRef} />;
}
