import { ArrowDown, ArrowUp, Crosshair, Minus, Navigation, X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { FlightRecord } from '../../shared/contracts';
import type { Locale, Translator } from '../i18n';
import { formatAltitude, formatHeading } from '../utils/flightUtils';

interface FlightInfoPanelProps {
  flight: FlightRecord;
  route?: { from: string; to: string } | null;
  tracked: boolean;
  locale: Locale;
  onClose: () => void;
  onToggleTrack: () => void;
  t: Translator;
}

export function FlightInfoPanel({ flight, route, tracked, locale, onClose, onToggleTrack, t }: FlightInfoPanelProps) {
  const verticalRateFpm = Math.round(flight.verticalRate * 196.85);
  const VerticalIcon = verticalRateFpm > 100 ? ArrowUp : verticalRateFpm < -100 ? ArrowDown : Minus;
  const number = new Intl.NumberFormat(locale === 'ja' ? 'ja-JP' : 'en-US');
  const speedKt = number.format(Math.round(flight.velocity * 1.94384));
  const altitudeFt = number.format(Math.round(flight.altitude * 3.28084));

  return (
    <aside className="flight-panel" aria-label={flight.callsign}>
      <div className="flight-panel-heading">
        <div>
          <h2>{flight.callsign}</h2>
          <p>{route ? `${route.from} → ${route.to} · ` : ''}{flight.registration ?? flight.id.toUpperCase()}</p>
        </div>
        <span className="callout-code-tile">{flight.aircraftType ?? t('flight.unknown')}</span>
        <button type="button" onClick={onClose} aria-label={t('controls.close')}><X /></button>
      </div>

      <div className="callout-readout tabular-nums">
        <span className="callout-primary">
          <strong>{formatAltitude(flight.altitude)}</strong>
          <span className="callout-unit">{altitudeFt} ft</span>
        </span>
        <span className="callout-secondary">{speedKt} kt</span>
      </div>

      <dl className="flight-metrics">
        <Metric label={t('flight.altitude')} value={formatAltitude(flight.altitude)} detail={`${altitudeFt} ft`} />
        <Metric label={t('flight.speed')} value={`${speedKt} kt`} detail={`${number.format(Math.round(flight.velocity * 3.6))} km/h`} />
        <Metric label={t('flight.heading')} value={formatHeading(flight.heading)} icon={<Navigation style={{ transform: `rotate(${flight.heading}deg)` }} />} />
        <Metric label={t('flight.verticalRate')} value={`${verticalRateFpm > 0 ? '+' : ''}${number.format(verticalRateFpm)} ft/min`} icon={<VerticalIcon />} />
        <Metric label={t('flight.lastSeen')} value={t('flight.secondsAgo', { value: flight.lastSeenSeconds.toFixed(1) })} />
        <Metric label={t('flight.registration')} value={flight.registration ?? t('flight.unknown')} />
      </dl>

      <div className="flight-panel-actions">
        <button type="button" className="track-button" aria-pressed={tracked} onClick={onToggleTrack}><Crosshair />{tracked ? t('flight.stopTracking') : t('flight.track')}</button>
        <button type="button" onClick={onClose}>{t('flight.dismiss')}</button>
      </div>
    </aside>
  );
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail?: string; icon?: ReactNode }) {
  return (
    <div><dt>{label}</dt><dd>{icon}{value}</dd>{detail && <small>{detail}</small>}</div>
  );
}
