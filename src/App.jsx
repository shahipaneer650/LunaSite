import React, { useState, useRef, useEffect } from 'react';
import * as Cesium from 'cesium';
import MoonViewer from './components/MoonViewer';
import Header from './components/Header';
import Controls from './components/Controls';
import ToolDock from './components/ToolDock';
import LayersPanel from './components/LayersPanel';
import LocationInspector from './components/LocationInspector';
import TimeSimulationBar from './components/TimeSimulationBar';
import PolarStereoPanel from './components/PolarStereoPanel';
import RulerModal from './components/RulerModal';
import GradingModal from './components/GradingModal';
import MissionsCatalogModal from './components/MissionsCatalogModal';
import DescentModal from './components/DescentModal';
import RouteModal from './components/RouteModal';
import { SavedSitesModal, MethodologyModal } from './components/SavedAndDocsModal';
import Attribution from './components/Attribution';
import StatusOverlay from './components/StatusOverlay';
import { SCIENTIFIC_LAYERS } from './science/layerTiles';
import { LUNAR_LANDMARKS } from './data/lunarPlaces';
import { DESCENT_TRAJECTORIES } from './data/trajectories';

const SAVED_STORAGE_KEY = 'lunasite_saved_sites_v2';

export default function App() {
  const viewerRef = useRef(null);
  const [telemetry, setTelemetry] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Globe view & lighting state
  const [lightingMode, setLightingMode] = useState('sun');
  const [autoRotate, setAutoRotate] = useState(false);
  const [utcIso, setUtcIso] = useState('2026-11-15T00:00:00Z');
  const [layers, setLayers] = useState(SCIENTIFIC_LAYERS);

  // Selection & pins
  const [activePOI, setActivePOI] = useState(null);
  const [selectedCoords, setSelectedCoords] = useState(null);
  const [selectedLabel, setSelectedLabel] = useState(null);
  const [showMissions, setShowMissions] = useState(true);
  const [savedSites, setSavedSites] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Active drawer / modal state ('layers' | 'polar' | 'ruler' | 'grading' | 'missions' | 'descent' | 'route' | 'saved' | 'docs' | null)
  const [activePanel, setActivePanel] = useState(null);

  // Ruler state
  const [rulerMode, setRulerMode] = useState(false);
  const [rulerPoints, setRulerPoints] = useState([]);

  // Descent Planner state
  const [activeTrajectory, setActiveTrajectory] = useState(DESCENT_TRAJECTORIES[0]);
  const [currentDescentIndex, setCurrentDescentIndex] = useState(0);
  const [descentCameraMode, setDescentCameraMode] = useState(1);

  // Rover Route Planner state
  const [activeRoute, setActiveRoute] = useState(null);
  const [currentRouteIndex, setCurrentRouteIndex] = useState(0);

  // Grader prefill
  const [graderCoords, setGraderCoords] = useState({ lat: -69.3676, lon: 32.3481 });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedSites));
    } catch {
      // ignore storage quota errors
    }
  }, [savedSites]);

  const flyToCoordinates = (lat, lon, label = null, alt = null) => {
    setSelectedCoords({ lat, lon });
    setSelectedLabel(label);
    setActivePOI(null);
    const viewer = viewerRef.current;
    if (viewer && !viewer.isDestroyed()) {
      const targetAlt = alt ?? (Math.abs(lat) > 80 ? 110000 : 280000);
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lon, lat, targetAlt, Cesium.Ellipsoid.MOON),
        orientation: { heading: 0, pitch: -Cesium.Math.toRadians(78), roll: 0 },
        duration: 1.4,
      });
    }
  };

  const handleSelectPOI = (poiId) => {
    const poi = LUNAR_LANDMARKS.find((p) => p.id === poiId);
    setActivePOI(poiId);
    if (poi) {
      setSelectedCoords({ lat: poi.lat, lon: poi.lon });
      setSelectedLabel(`${poi.name} — ${poi.subtitle}`);
    }
  };

  const handlePickSurface = ({ lat, lon }) => {
    if (rulerMode) {
      setRulerPoints((prev) => {
        if (prev.length >= 2) return [{ lat, lon }];
        return [...prev, { lat, lon }];
      });
      if (rulerPoints.length === 1) {
        setActivePanel('ruler');
      }
      return;
    }
    setActivePOI(null);
    setSelectedCoords({ lat, lon });
    setSelectedLabel(null);
  };

  const handleToggleLayer = (layerId) => {
    setLayers((prev) => prev.map((l) => (l.id === layerId ? { ...l, enabled: !l.enabled } : l)));
  };

  const handleChangeOpacity = (layerId, opacity) => {
    setLayers((prev) => prev.map((l) => (l.id === layerId ? { ...l, opacity } : l)));
  };

  const handleActivateSuitability = () => {
    setLayers((prev) =>
      prev.map((l) => (l.id === 'suitability' ? { ...l, enabled: !l.enabled } : l))
    );
  };

  const handleTogglePanel = (panelId) => {
    if (panelId === 'ruler') {
      setActivePanel((prev) => (prev === 'ruler' ? null : 'ruler'));
      return;
    }
    if (panelId !== 'ruler') setRulerMode(false);
    setActivePanel((prev) => (prev === panelId ? null : panelId));
  };

  const handleSaveSite = (siteObj) => {
    setSavedSites((prev) => [siteObj, ...prev]);
  };

  const handleDeleteSite = (siteId) => {
    setSavedSites((prev) => prev.filter((s) => s.id !== siteId));
  };

  return (
    <main className="lunasite-container">
      <MoonViewer
        viewerRef={viewerRef}
        onStatusUpdate={setTelemetry}
        onLoadingChange={setIsLoading}
        lightingMode={lightingMode}
        autoRotate={autoRotate}
        utcIso={utcIso}
        layers={layers}
        activePOI={activePOI}
        selectedCoords={selectedCoords}
        savedSites={savedSites}
        showMissions={showMissions}
        rulerMode={rulerMode}
        rulerPoints={rulerPoints}
        activeTrajectory={activePanel === 'descent' ? activeTrajectory : null}
        currentDescentIndex={currentDescentIndex}
        descentCameraMode={descentCameraMode}
        activeRoute={activeRoute}
        currentRouteIndex={currentRouteIndex}
        onSelectPOI={handleSelectPOI}
        onPickSurface={handlePickSurface}
      />

      <Header
        activePOI={activePOI}
        onSelectPOI={handleSelectPOI}
        onFlyToCoords={(lat, lon, label) => flyToCoordinates(lat, lon, label)}
        onClearSelection={() => {
          setActivePOI(null);
          setSelectedCoords(null);
          setSelectedLabel(null);
        }}
      />

      <ToolDock
        activePanel={activePanel}
        onTogglePanel={handleTogglePanel}
        showMissions={showMissions}
        onToggleMissions={() => setShowMissions((v) => !v)}
        rulerMode={rulerMode}
      />

      <LayersPanel
        isOpen={activePanel === 'layers'}
        onClose={() => setActivePanel(null)}
        layers={layers}
        onToggleLayer={handleToggleLayer}
        onChangeOpacity={handleChangeOpacity}
        onActivateSuitability={handleActivateSuitability}
      />

      <PolarStereoPanel
        isOpen={activePanel === 'polar'}
        onClose={() => setActivePanel(null)}
        selectedCoords={selectedCoords}
        utcIso={utcIso}
        onPickPolarCoord={(coords, label) => flyToCoordinates(coords.lat, coords.lon, label, 85000)}
      />

      <LocationInspector
        selectedCoords={selectedCoords}
        selectedLabel={selectedLabel}
        utcIso={utcIso}
        onClose={() => {
          setSelectedCoords(null);
          setSelectedLabel(null);
        }}
        onOpenGrader={(lat, lon) => {
          setGraderCoords({ lat, lon });
          setActivePanel('grading');
        }}
        onSaveSite={handleSaveSite}
        onStartMeasureFrom={(pt) => {
          setRulerPoints([pt]);
          setRulerMode(true);
          setActivePanel('ruler');
        }}
      />

      <Controls
        viewerRef={viewerRef}
        lightingMode={lightingMode}
        setLightingMode={setLightingMode}
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((v) => !v)}
        onResetView={() => {
          setActivePOI(null);
          setSelectedCoords(null);
          setSelectedLabel(null);
        }}
      />

      <TimeSimulationBar
        utcIso={utcIso}
        onChangeUtcIso={setUtcIso}
        targetCoords={selectedCoords}
      />

      <StatusOverlay telemetry={telemetry} isLoading={isLoading} />
      <Attribution />

      {/* Tool Modals */}
      <RulerModal
        isOpen={activePanel === 'ruler'}
        onClose={() => {
          setRulerMode(false);
          setActivePanel(null);
        }}
        rulerMode={rulerMode}
        onToggleRulerMode={() => setRulerMode((v) => !v)}
        rulerPoints={rulerPoints}
        onSetRulerPoints={setRulerPoints}
      />

      <GradingModal
        isOpen={activePanel === 'grading'}
        onClose={() => setActivePanel(null)}
        initialLat={selectedCoords?.lat ?? graderCoords.lat}
        initialLon={selectedCoords?.lon ?? graderCoords.lon}
        selectedCoords={selectedCoords}
        utcIso={utcIso}
        onFlyToCoords={(lat, lon, label) => flyToCoordinates(lat, lon, label)}
      />

      <MissionsCatalogModal
        isOpen={activePanel === 'missions'}
        onClose={() => setActivePanel(null)}
        onFlyToMission={(m) => flyToCoordinates(m.latitude_deg, m.longitude_deg, m.name, 95000)}
      />

      <DescentModal
        isOpen={activePanel === 'descent'}
        onClose={() => setActivePanel(null)}
        activeTrajectory={activeTrajectory}
        onSelectTrajectory={setActiveTrajectory}
        currentIndex={currentDescentIndex}
        onChangeIndex={setCurrentDescentIndex}
        cameraMode={descentCameraMode}
        onChangeCameraMode={setDescentCameraMode}
      />

      <RouteModal
        isOpen={activePanel === 'route'}
        onClose={() => setActivePanel(null)}
        activeRoute={activeRoute}
        onSetRoute={setActiveRoute}
        currentIndex={currentRouteIndex}
        onChangeIndex={setCurrentRouteIndex}
        onFocusRoute={(lat, lon) => flyToCoordinates(lat, lon, 'Rover Traversal Route', 90000)}
      />

      <SavedSitesModal
        isOpen={activePanel === 'saved'}
        onClose={() => setActivePanel(null)}
        savedSites={savedSites}
        onAddSite={handleSaveSite}
        onDeleteSite={handleDeleteSite}
        onFlyToSite={(lat, lon, label) => flyToCoordinates(lat, lon, label)}
        onOpenGrader={(lat, lon) => {
          setGraderCoords({ lat, lon });
          setActivePanel('grading');
        }}
        utcIso={utcIso}
      />

      <MethodologyModal
        isOpen={activePanel === 'docs'}
        onClose={() => setActivePanel(null)}
      />
    </main>
  );
}
