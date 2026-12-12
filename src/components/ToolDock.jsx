import React from 'react';
import {
  Layers,
  Crosshair,
  Ruler,
  ShieldCheck,
  Rocket,
  Route,
  Bookmark,
  History,
  BookOpen,
  MapPin,
} from 'lucide-react';

export default function ToolDock({
  activePanel,
  onTogglePanel,
  showMissions,
  onToggleMissions,
  rulerMode,
}) {
  const items = [
    { id: 'layers', label: 'Map layers', icon: Layers },
    { id: 'polar', label: '2D South Pole', icon: Crosshair },
    { id: 'ruler', label: 'Measure', icon: Ruler, highlight: rulerMode },
    { id: 'grading', label: 'Site grader', icon: ShieldCheck },
    { id: 'missions', label: '28 Missions', icon: History },
    { id: 'descent', label: 'Descent path', icon: Rocket },
    { id: 'route', label: 'Rover route', icon: Route },
    { id: 'saved', label: 'Saved sites', icon: Bookmark },
    { id: 'docs', label: 'Data & math', icon: BookOpen },
  ];

  return (
    <nav className="tool-dock surface-panel" aria-label="Lunar exploration tools">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activePanel === item.id || item.highlight;
        return (
          <button
            key={item.id}
            type="button"
            className={`tool-dock-btn ${isActive ? 'active' : ''}`}
            onClick={() => onTogglePanel(item.id)}
            title={item.label}
          >
            <span className="tool-dock-icon">
              <Icon size={16} strokeWidth={1.5} />
            </span>
            <span className="tool-dock-label">{item.label}</span>
          </button>
        );
      })}

      <div className="tool-dock-sep" />

      <button
        type="button"
        className={`tool-dock-btn ${showMissions ? 'active' : ''}`}
        onClick={onToggleMissions}
        title="Show/hide 28 historical landing pins on globe"
      >
        <span className="tool-dock-icon">
          <MapPin size={16} strokeWidth={1.5} />
        </span>
        <span className="tool-dock-label">Mission pins</span>
      </button>
    </nav>
  );
}
