import React, { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { LUNAR_POI } from '../data/lunarPlaces';

// Configure Cesium global reference ellipsoid to Moon's IAU radius (1,737,400 m)
Cesium.Ellipsoid.default = Cesium.Ellipsoid.MOON;

export default function MoonViewer({
  onStatusUpdate,
  onLoadingChange,
  lightingMode,
  activePOI,
  onSelectPOI,
  viewerRef,
}) {
  const containerRef = useRef(null);
  const internalViewerRef = useRef(null);
  const onSelectPOIRef = useRef(onSelectPOI);
  onSelectPOIRef.current = onSelectPOI;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isMounted = true;
    const moonEllipsoid = Cesium.Ellipsoid.MOON;

    const viewer = new Cesium.Viewer(container, {
      globe: new Cesium.Globe(moonEllipsoid),
      baseLayer: false, // Never load default Earth Bing/Ion imagery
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

    // Camera navigation feel & constraints (Google Earth style)
    const controller = scene.screenSpaceCameraController;
    controller.enableCollisionDetection = true;
    controller.minimumZoomDistance = 2000.0;
    controller.maximumZoomDistance = 12000000.0;
    controller.inertiaSpin = 0.88;
    controller.inertiaTranslate = 0.88;
    controller.inertiaZoom = 0.82;

    // Initial view: Near Side full globe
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

    // Load lunar imagery layers safely (Cesium 1.124 requires SingleTileImageryProvider.fromUrl)
    async function loadLunarLayers() {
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
        viewer.imageryLayers.addImageryProvider(baseProvider, 0);

        // Local level 0-1 tiles for crisp instant startup even offline
        const localPyramidProvider = new Cesium.UrlTemplateImageryProvider({
          url: '/tiles/wac_base/{z}/{y}/{x}.jpg',
          tilingScheme: lunarTilingScheme,
          ellipsoid: moonEllipsoid,
          minimumLevel: 0,
          maximumLevel: 1,
          hasAlphaChannel: false,
        });
        viewer.imageryLayers.addImageryProvider(localPyramidProvider);

        // NASA Moon Trek progressive 100 m/px LROC WAC mosaic (Levels 0-8)
        const wacMultiResProvider = new Cesium.UrlTemplateImageryProvider({
          url: 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/{z}/{y}/{x}.jpg',
          tilingScheme: lunarTilingScheme,
          ellipsoid: moonEllipsoid,
          minimumLevel: 2,
          maximumLevel: 8,
          credit: 'NASA/GSFC/ASU/JPL LROC WAC 100m/px',
          hasAlphaChannel: false,
        });
        wacMultiResProvider.errorEvent.addEventListener(() => {
          // Silently rely on local baseline if remote Moon Trek tiles are unreachable
        });
        viewer.imageryLayers.addImageryProvider(wacMultiResProvider);

        // Targeted 0.5 m/px LROC NAC overlays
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
        viewer.imageryLayers.addImageryProvider(a11Provider);
        viewer.imageryLayers.addImageryProvider(a17Provider);
      } catch (err) {
        console.warn('Lunar imagery initialization warning:', err);
      }
    }

    loadLunarLayers();

    // Add quiet on-globe landmark pins (like Google Earth place markers)
    LUNAR_POI.forEach((poi) => {
      viewer.entities.add({
        id: poi.id,
        name: poi.name,
        position: Cesium.Cartesian3.fromDegrees(poi.lon, poi.lat, 0.0, moonEllipsoid),
        point: {
          pixelSize: 7,
          color: Cesium.Color.fromCssColorString('#e5a93c'),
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
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 9500000.0),
          disableDepthTestDistance: 1500000.0,
        },
      });
    });

    // Interaction state tracking
    let cursorCoords = null;

    const emitTelemetry = () => {
      if (viewer.isDestroyed() || !onStatusUpdate) return;
      const camCarto = moonEllipsoid.cartesianToCartographic(viewer.camera.position);
      const camLat = Cesium.Math.toDegrees(camCarto.latitude);
      const camLon = Cesium.Math.toDegrees(camCarto.longitude);
      const altitudeKm = camCarto.height / 1000.0;
      const headingDeg = Cesium.Math.toDegrees(viewer.camera.heading);

      let resolution = '1 km/px WAC';
      if (altitudeKm < 60) {
        resolution = '0.5 m/px NAC';
      } else if (altitudeKm < 450) {
        resolution = '100 m/px WAC';
      } else if (altitudeKm < 1600) {
        resolution = '250 m/px WAC';
      }

      onStatusUpdate({
        latitude: cursorCoords ? cursorCoords.lat : camLat,
        longitude: cursorCoords ? cursorCoords.lon : camLon,
        isPointer: Boolean(cursorCoords),
        altitudeKm,
        headingDeg,
        resolution,
      });
    };

    const handler = new Cesium.ScreenSpaceEventHandler(scene.canvas);

    // Track pointer surface coordinates like Google Earth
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

    // Click landmark entity to select & fly to it
    handler.setInputAction((click) => {
      const picked = scene.pick(click.position);
      if (Cesium.defined(picked) && picked.id && picked.id.id) {
        const match = LUNAR_POI.find((p) => p.id === picked.id.id);
        if (match && onSelectPOIRef.current) {
          onSelectPOIRef.current(match.id);
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // Double-click smooth zoom toward cursor target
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
      if (onLoadingChange) {
        onLoadingChange(queuedCount > 0);
      }
    });

    const removeCameraMoveListener = viewer.camera.changed.addEventListener(emitTelemetry);
    emitTelemetry();

    return () => {
      isMounted = false;
      handler.destroy();
      removeLoadingListener();
      removeCameraMoveListener();
      if (!viewer.isDestroyed()) {
        viewer.destroy();
      }
      internalViewerRef.current = null;
    };
  }, []);

  // Update lighting mode
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed()) return;
    const scene = viewer.scene;
    const globe = scene.globe;

    if (lightingMode === 'sun') {
      globe.enableLighting = true;
      scene.light = new Cesium.DirectionalLight({
        direction: new Cesium.Cartesian3(-0.85, 0.35, -0.4),
      });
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
  }, [lightingMode]);

  // Handle landmark fly-to
  useEffect(() => {
    const viewer = internalViewerRef.current;
    if (!viewer || viewer.isDestroyed() || !activePOI) return;

    const poi = LUNAR_POI.find((p) => p.id === activePOI);
    if (!poi) return;

    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(
        poi.lon,
        poi.lat,
        poi.alt,
        Cesium.Ellipsoid.MOON
      ),
      orientation: {
        heading: 0.0,
        pitch: -Cesium.Math.toRadians(78.0),
        roll: 0.0,
      },
      duration: 1.6,
    });
  }, [activePOI]);

  return <div className="cesium-wrapper" ref={containerRef} />;
}
