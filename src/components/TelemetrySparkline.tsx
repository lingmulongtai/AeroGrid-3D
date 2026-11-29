import { useId, useMemo } from 'react';
import type { FlightRecord } from '../../shared/contracts';
import type { Locale, Translator } from '../i18n';

interface TelemetrySparklineProps {
  flights: FlightRecord[];
  avgAltitude: number;
  avgSpeed: number;
  locale: Locale;
  t: Translator;
}

const WIDTH = 276;
const HEIGHT = 48;
const PAD_TOP = 6;
const PAD_BOTTOM = 6;
const BINS = 12;
const MAX_ALT_M = 13_500;

function smoothPath(points: Array<[number, number]>): string {
  if (points.length < 2) return '';
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Smooth sapphire-wake altitude distribution sparkline inspired by optical telemetry curves. */
export function TelemetrySparkline({ flights, avgAltitude, avgSpeed, locale, t }: TelemetrySparklineProps) {
  const uid = useId().replace(/:/g, '');
  const number = useMemo(() => new Intl.NumberFormat(locale === 'ja' ? 'ja-JP' : 'en-US'), [locale]);

  const { fullPath, activePath, wakePath, cursor, hasData } = useMemo(() => {
    const counts = new Float64Array(BINS);
    let airborne = 0;
    for (const flight of flights) {
      if (flight.onGround || flight.altitude <= 0) continue;
      airborne++;
      const normalized = Math.max(0, Math.min(0.9999, flight.altitude / MAX_ALT_M));
      counts[Math.floor(normalized * BINS)]++;
    }
    const maxCount = Math.max(1, ...counts);
    const usableH = HEIGHT - PAD_TOP - PAD_BOTTOM;
    const points: Array<[number, number]> = Array.from({ length: BINS }, (_, index) => {
      const x = (index / (BINS - 1)) * WIDTH;
      const ratio = airborne > 0 ? Math.pow(counts[index] / maxCount, 0.78) : 0;
      const y = HEIGHT - PAD_BOTTOM - ratio * usableH;
      return [x, y];
    });

    const avgRatio = Math.max(0, Math.min(1, avgAltitude / MAX_ALT_M));
    const cursorFloat = avgRatio * (BINS - 1);
    const idx = Math.min(BINS - 2, Math.floor(cursorFloat));
    const frac = cursorFloat - idx;
    const cx = points[idx][0] + (points[idx + 1][0] - points[idx][0]) * frac;
    const cy = points[idx][1] + (points[idx + 1][1] - points[idx][1]) * frac;

    const activePts = [...points.slice(0, idx + 1), [cx, cy] as [number, number]];
    const wakeStart = Math.max(0, idx - 2);
    const wakePts = [...points.slice(wakeStart, idx + 1), [cx, cy] as [number, number]];

    return {
      fullPath: smoothPath(points),
      activePath: airborne > 0 ? smoothPath(activePts) : '',
      wakePath: airborne > 0 ? smoothPath(wakePts) : '',
      cursor: { x: cx, y: cy },
      hasData: airborne > 0,
    };
  }, [flights, avgAltitude]);

  const avgFl = Math.round(avgAltitude / 30.48 / 100);
  const avgKt = Math.round(avgSpeed * 1.94384);

  return (
    <div className="telemetry-spark" aria-label={t('telemetry.altitudeProfile')}>
      <div className="spark-head">
        <span className="spark-label">{t('telemetry.altitudeProfile')}</span>
        <span className="spark-readout tabular-nums">
          {hasData ? (
            <>
              <span className="spark-primary">FL{String(avgFl).padStart(3, '0')}</span>
              <span className="spark-secondary"> · {number.format(avgKt)} kt</span>
            </>
          ) : (
            <span className="spark-secondary">—</span>
          )}
        </span>
      </div>

      <svg
        className="spark-svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width={WIDTH}
        height={HEIGHT}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`wake-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3c93ff" stopOpacity="0" />
            <stop offset="65%" stopColor="#52b2ff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#eef7ff" stopOpacity="1" />
          </linearGradient>
          <filter id={`glow-${uid}`} x="-20%" y="-60%" width="140%" height="220%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <line className="spark-grid" x1="0" y1={HEIGHT - PAD_BOTTOM} x2={WIDTH} y2={HEIGHT - PAD_BOTTOM} />
        <line className="spark-grid" x1="0" y1={HEIGHT * 0.5} x2={WIDTH} y2={HEIGHT * 0.5} />

        <path className="spark-base" d={fullPath} />
        {hasData && (
          <>
            <path className="spark-active" d={activePath} />
            <path className="spark-wake-glow" d={wakePath} stroke={`url(#wake-${uid})`} filter={`url(#glow-${uid})`} />
            <path className="spark-wake" d={wakePath} stroke={`url(#wake-${uid})`} />
            <circle cx={cursor.x} cy={cursor.y} r="6" fill="rgba(82, 178, 255, 0.28)" />
            <circle cx={cursor.x} cy={cursor.y} r="2.6" fill="#ffffff" />
          </>
        )}
      </svg>

      <div className="spark-axis tabular-nums">
        <span>0 ft</span>
        <span className="spark-axis-ref">{hasData ? t('telemetry.avgAlt', { value: String(avgFl).padStart(3, '0') }) : '—'}</span>
        <span>40k+ ft</span>
      </div>
    </div>
  );
}
