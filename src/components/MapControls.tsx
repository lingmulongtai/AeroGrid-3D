import { Maximize, Minimize, Minus, Moon, Plus, RotateCcw, Settings, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Translator } from '../i18n';

interface MapControlsProps {
  heading: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onResetNorth: () => void;
  lighting: boolean;
  onToggleLighting: () => void;
  onOpenSettings: () => void;
  t: Translator;
}

function useFullscreen() {
  const [active, setActive] = useState(() => Boolean(document.fullscreenElement));
  useEffect(() => {
    const update = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  return [active, toggle] as const;
}

export function MapControls({
  heading, onZoomIn, onZoomOut, onResetView, onResetNorth, lighting, onToggleLighting, onOpenSettings, t,
}: MapControlsProps) {
  const [fullscreen, toggleFullscreen] = useFullscreen();
  return (
    <nav className="map-controls" aria-label={t('controls.mapControls')}>
      <button type="button" className="compass-button" onClick={onResetNorth} aria-label={t('controls.resetNorth')} title={t('controls.resetNorth')}>
        <svg viewBox="0 0 36 36" style={{ transform: `rotate(${-heading}deg)` }} aria-hidden="true">
          <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.2" />
          <path d="M18 6 L22 18 L18 16 L14 18 Z" fill="#52b2ff" />
          <path d="M18 30 L14 18 L18 20 L22 18 Z" fill="currentColor" fillOpacity="0.45" />
        </svg>
      </button>
      <ControlButton onClick={onZoomOut} active={false} label={t('controls.zoomOut')}><Minus /></ControlButton>
      <ControlButton onClick={onZoomIn} active={false} label={t('controls.zoomIn')}><Plus /></ControlButton>
      <ControlButton onClick={onResetView} active={false} label={t('controls.resetView')}><RotateCcw /></ControlButton>
      <span className="controls-divider" aria-hidden="true" />
      <ControlButton onClick={onToggleLighting} active={lighting} label={lighting ? t('controls.flatLighting') : t('controls.realLighting')}>
        {lighting ? <Sun /> : <Moon />}
      </ControlButton>
      <ControlButton onClick={toggleFullscreen} active={fullscreen} label={fullscreen ? t('controls.exitFullscreen') : t('controls.fullscreen')}>
        {fullscreen ? <Minimize /> : <Maximize />}
      </ControlButton>
      <ControlButton onClick={onOpenSettings} active={false} label={t('controls.settings')}><Settings /></ControlButton>
    </nav>
  );
}

function ControlButton({ onClick, active, label, children }: {
  onClick: () => void;
  active: boolean;
  label: string;
  children: ReactNode;
}) {
  return <button type="button" onClick={onClick} aria-pressed={active} aria-label={label} title={label}>{children}</button>;
}
