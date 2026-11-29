import {
  Camera, ChevronDown, ChevronUp, CloudRain, Languages, MapPin, Plane, RefreshCw, Route, Satellite, Ship, Tags,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import type { AppMode, FlightRecord } from '../../shared/contracts';
import type { FlightStats } from '../hooks/useFlightData';
import type { Locale, Translator } from '../i18n';
import type { LayerKey, LayerVisibility } from '../types/layers';
import { readStored, writeStored } from '../utils/storage';
import type { ColorMode, MapStyle } from './Map';
import { TelemetrySparkline } from './TelemetrySparkline';

interface SidebarProps {
  mode: AppMode;
  locale: Locale;
  layers: LayerVisibility;
  counts: { aircraft: number; satellites: number; airports: number };
  flights: FlightRecord[];
  flightStats: FlightStats;
  coverageNm: number;
  colorMode: ColorMode;
  mapStyle: MapStyle;
  weatherOpacity: number;
  onToggleLayer: (key: LayerKey) => void;
  onModeChange: (mode: AppMode) => void;
  onLocaleChange: (locale: Locale) => void;
  onColorModeChange: (mode: ColorMode) => void;
  onMapStyleChange: (style: MapStyle) => void;
  onWeatherOpacityChange: (opacity: number) => void;
  onLoadArea: () => void;
  defaultCollapsed: boolean;
  t: Translator;
  sourceDetails: Record<'satellites' | 'weather' | 'ships' | 'cameras', string>;
  sourceNotes: string[];
}

const STORAGE_KEY = 'aerogrid.sidebar.collapsed';

// Band edges of the aircraft colour scales in src/utils/flightUtils.ts
// (3/6/9/12 km and 50/150/250 m/s), shown in aviation units.
const LEGEND_TICKS: Partial<Record<ColorMode, string[]>> = {
  altitude: ['0', '10k', '20k', '30k', '40k+ ft'],
  speed: ['0', '100', '290', '485+ kt'],
};

export function Sidebar({
  mode, locale, layers, counts, flights, flightStats, coverageNm, colorMode, mapStyle, weatherOpacity,
  onToggleLayer, onModeChange, onLocaleChange, onColorModeChange, onMapStyleChange,
  onWeatherOpacityChange, onLoadArea, defaultCollapsed, t, sourceDetails, sourceNotes,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    const stored = readStored(STORAGE_KEY);
    return stored === null ? defaultCollapsed : stored === 'true';
  });
  useEffect(() => {
    writeStored(STORAGE_KEY, String(collapsed));
  }, [collapsed]);
  const number = new Intl.NumberFormat(locale === 'ja' ? 'ja-JP' : 'en-US');

  const activeLayerKeys: LayerKey[] = mode === 'live-beta'
    ? ['flights', 'satellites', 'weather', 'ships', 'cameras', 'airports', 'flightTrails', 'satelliteTrails', 'labels']
    : ['flights', 'satellites', 'weather', 'airports', 'flightTrails', 'satelliteTrails', 'labels'];
  const activeCount = activeLayerKeys.filter((key) => layers[key]).length;

  const avgFl = Math.round(flightStats.avgAltitude / 30.48 / 100);
  const avgKt = Math.round(flightStats.avgSpeed * 1.94384);
  const heroMeta = flightStats.airborne > 0
    ? `${t('telemetry.avgAlt', { value: String(avgFl).padStart(3, '0') })} · ${t('telemetry.avgSpeed', { value: number.format(avgKt) })} · ${mode === 'demo' ? t('status.simulated') : t('status.coverage', { value: coverageNm })}`
    : `${t('telemetry.noAirborne')} · ${mode === 'demo' ? t('status.simulated') : t('status.coverage', { value: coverageNm })}`;

  return (
    <aside className="atlas-sidebar" data-collapsed={collapsed} aria-label={t('controls.layers')}>
      <div className="sidebar-header">
        <div className="brand-mark" aria-label={t('app.name')}>
          <span className="brand-glyph" aria-hidden="true"><Plane /></span>
          <span className="brand-lines">
            <span>AeroGrid</span>
            <span>{locale === 'ja' ? '3D 空域' : 'Airspace'}</span>
            <span>{locale === 'ja' ? 'アトラス' : 'Atlas 3D'}</span>
          </span>
        </div>
        <button
          type="button"
          className="sidebar-toggle"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('controls.expandPanel') : t('controls.collapsePanel')}
          title={collapsed ? t('controls.expandPanel') : t('controls.collapsePanel')}
        >
          {collapsed ? <ChevronDown /> : <ChevronUp />}
        </button>
      </div>

      <div className="telemetry-hero">
        <div className="telemetry-figure-row">
          <span className="telemetry-figure tabular-nums">{number.format(counts.aircraft)}</span>
          <span className="telemetry-unit">{t('telemetry.airborne')}</span>
        </div>
        <p className="telemetry-meta tabular-nums">{heroMeta}</p>
        <TelemetrySparkline
          flights={flights}
          avgAltitude={flightStats.avgAltitude}
          avgSpeed={flightStats.avgSpeed}
          locale={locale}
          t={t}
        />
      </div>

      <div className="sidebar-body" aria-hidden={collapsed}>
        <div className="sidebar-scroll">
          <section className="branch-section">
            <div className="branch-header">
              <h2>{t('controls.layers')}</h2>
              <span className="ui-badge-tile tabular-nums">{t('telemetry.active', { value: activeCount })}</span>
            </div>
            <div className="layer-list branched-list">
              <LayerToggle icon={<Plane />} label={t('controls.flights')} detail={number.format(counts.aircraft)} active={layers.flights} onClick={() => onToggleLayer('flights')} tone="sapphire" />
              <LayerToggle icon={<Satellite />} label={t('controls.satellites')} detail={`${number.format(counts.satellites)} · ${sourceDetails.satellites}`} active={layers.satellites} onClick={() => onToggleLayer('satellites')} tone="ice" />
              <LayerToggle icon={<CloudRain />} label={t('controls.weather')} detail={sourceDetails.weather} active={layers.weather} onClick={() => onToggleLayer('weather')} tone="sapphire" />
              {mode === 'live-beta' && <>
                <LayerToggle icon={<Ship />} label={t('data.ships')} detail={sourceDetails.ships} active={layers.ships} onClick={() => onToggleLayer('ships')} tone="ice" />
                <LayerToggle icon={<Camera />} label={t('data.cameras')} detail={sourceDetails.cameras} active={layers.cameras} onClick={() => onToggleLayer('cameras')} tone="neutral" />
              </>}
              <LayerToggle icon={<MapPin />} label={t('controls.airports')} detail={number.format(counts.airports)} active={layers.airports} onClick={() => onToggleLayer('airports')} tone="emerald" />
              <LayerToggle icon={<Route />} label={t('controls.trails')} active={layers.flightTrails} onClick={() => onToggleLayer('flightTrails')} tone="amber" />
              <LayerToggle icon={<Route />} label={t('settings.trails')} active={layers.satelliteTrails} onClick={() => onToggleLayer('satelliteTrails')} tone="ice" />
              <LayerToggle icon={<Tags />} label={t('controls.labels')} active={layers.labels} onClick={() => onToggleLayer('labels')} tone="neutral" />
            </div>
          </section>

          <PanelGroup label={t('controls.map')}>
            <Segmented
              options={[['dark', t('controls.dark')], ['satellite', t('controls.satellite')], ['night', t('controls.night')]]}
              value={mapStyle}
              onChange={(value) => onMapStyleChange(value as MapStyle)}
            />
          </PanelGroup>

          <PanelGroup label={t('controls.color')}>
            <Segmented
              options={[['altitude', t('controls.altitude')], ['speed', t('controls.speed')], ['category', t('controls.category')]]}
              value={colorMode}
              onChange={(value) => onColorModeChange(value as ColorMode)}
            />
            <div className={`color-legend color-legend-${colorMode}`} aria-hidden="true" />
            {LEGEND_TICKS[colorMode] && (
              <div className="color-legend-ticks tabular-nums" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${LEGEND_TICKS[colorMode]!.length}, 1fr)` }}>
                {LEGEND_TICKS[colorMode]!.map((tick) => <span key={tick}>{tick}</span>)}
              </div>
            )}
          </PanelGroup>

          <PanelGroup label={t('controls.opacity')}>
            <input
              className="opacity-slider"
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={weatherOpacity}
              style={{ '--fill': `${((weatherOpacity - 0.2) / 0.8) * 100}%` } as CSSProperties}
              onChange={(event) => onWeatherOpacityChange(Number(event.target.value))}
              aria-label={t('controls.opacity')}
            />
          </PanelGroup>

          <PanelGroup label={t('controls.mode')}>
            <Segmented options={[['demo', t('mode.demo')], ['live-beta', t('mode.live')]]} value={mode} onChange={(value) => onModeChange(value as AppMode)} />
            {mode === 'live-beta' && (
              <button type="button" className="load-area-button" onClick={onLoadArea}>
                <RefreshCw /> {t('controls.refresh')}
              </button>
            )}
          </PanelGroup>

          <PanelGroup label={t('controls.language')} icon={<Languages />}>
            <Segmented options={[['en', 'English'], ['ja', '日本語']]} value={locale} onChange={(value) => onLocaleChange(value as Locale)} />
          </PanelGroup>

          {mode === 'live-beta' && <details className="source-details"><summary>{t('data.sourceDetails')}</summary>{sourceNotes.map((note, i) => <p key={i}>{note}</p>)}</details>}
          <p className="sidebar-note">{mode === 'demo' ? t('controls.spaceBody') : t('data.liveBody')}</p>
        </div>
      </div>
    </aside>
  );
}

function PanelGroup({ label, icon, children }: { label: string; icon?: ReactNode; children: ReactNode }) {
  return <section className="panel-group"><h2>{icon}{label}</h2>{children}</section>;
}

function LayerToggle({ icon, label, detail, active, onClick, tone }: {
  icon: ReactNode;
  label: string;
  detail?: string;
  active: boolean;
  onClick: () => void;
  tone: 'sapphire' | 'ice' | 'emerald' | 'amber' | 'neutral';
}) {
  return (
    <button type="button" className="layer-toggle" data-tone={tone} aria-pressed={active} onClick={onClick}>
      <span className="branch-elbow" aria-hidden="true" />
      <span className="layer-icon" aria-hidden="true">{icon}</span>
      <span className="layer-text">
        <strong>{label}</strong>
        {detail && <small className="tabular-nums">{detail}</small>}
      </span>
      <span className="branch-indicator" aria-hidden="true" />
    </button>
  );
}

function Segmented({ options, value, onChange }: {
  options: Array<[string, string]>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="segmented-control">
      {options.map(([optionValue, label]) => (
        <button key={optionValue} type="button" aria-pressed={value === optionValue} onClick={() => onChange(optionValue)}>{label}</button>
      ))}
    </div>
  );
}
