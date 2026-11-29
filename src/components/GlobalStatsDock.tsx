import type { Locale, Translator } from '../i18n';

interface GlobalStatsDockProps {
  satellites: number;
  airports: number;
  avgSpeedMs: number;
  cameraHeightMeters: number;
  locale: Locale;
  t: Translator;
}

function formatCameraAltitude(meters: number, locale: Locale): string {
  const number = new Intl.NumberFormat(locale === 'ja' ? 'ja-JP' : 'en-US');
  if (meters >= 10_000) return `${number.format(Math.round(meters / 1000))} km`;
  if (meters >= 1_000) return `${(meters / 1000).toFixed(1)} km`;
  return `${number.format(Math.max(0, Math.round(meters)))} m`;
}

/** Borderless 2x2 global telemetry statistics anchored at the bottom-right. */
export function GlobalStatsDock({
  satellites, airports, avgSpeedMs, cameraHeightMeters, locale, t,
}: GlobalStatsDockProps) {
  const number = new Intl.NumberFormat(locale === 'ja' ? 'ja-JP' : 'en-US');
  const speedKt = avgSpeedMs > 0 ? `${number.format(Math.round(avgSpeedMs * 1.94384))} kt` : '—';

  return (
    <section className="global-dock" aria-label={t('app.tagline')}>
      <div className="global-stat">
        <strong className="tabular-nums">{number.format(satellites)}</strong>
        <span>{t('controls.satellites')}</span>
      </div>
      <div className="global-stat">
        <strong className="tabular-nums">{number.format(airports)}</strong>
        <span>{t('controls.airports')}</span>
      </div>
      <div className="global-stat">
        <strong className="tabular-nums">{speedKt}</strong>
        <span>{t('telemetry.meanSpeed')}</span>
      </div>
      <div className="global-stat">
        <strong className="tabular-nums">{formatCameraAltitude(cameraHeightMeters, locale)}</strong>
        <span>{t('telemetry.cameraAlt')}</span>
      </div>
    </section>
  );
}
