import React, { useState, useRef } from 'react';
import MoonViewer from './components/MoonViewer';
import Header from './components/Header';
import Controls from './components/Controls';
import Attribution from './components/Attribution';
import StatusOverlay from './components/StatusOverlay';

export default function App() {
  const viewerRef = useRef(null);
  const [telemetry, setTelemetry] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lightingMode, setLightingMode] = useState('sun'); // 'sun' | 'topdown' | 'ambient'
  const [activePOI, setActivePOI] = useState(null);

  return (
    <main className="lunasite-container">
      <MoonViewer
        viewerRef={viewerRef}
        onStatusUpdate={setTelemetry}
        onLoadingChange={setIsLoading}
        lightingMode={lightingMode}
        activePOI={activePOI}
        onSelectPOI={setActivePOI}
      />

      <Header
        activePOI={activePOI}
        onSelectPOI={setActivePOI}
        onClearPOI={() => setActivePOI(null)}
      />

      <Controls
        viewerRef={viewerRef}
        lightingMode={lightingMode}
        setLightingMode={setLightingMode}
        onResetView={() => setActivePOI(null)}
      />

      <StatusOverlay telemetry={telemetry} isLoading={isLoading} />

      <Attribution />
    </main>
  );
}
