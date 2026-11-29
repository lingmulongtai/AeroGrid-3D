import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { FlightRecord } from '../../shared/contracts';
import { translate } from '../i18n';
import { TelemetrySparkline } from './TelemetrySparkline';

afterEach(cleanup);

function makeFlight(id: string, altitude: number, velocity: number): FlightRecord {
  return {
    id,
    callsign: id.toUpperCase(),
    country: 'JP',
    longitude: 139.76,
    latitude: 35.68,
    altitude,
    velocity,
    heading: 90,
    verticalRate: 0,
    onGround: false,
    category: 'large',
    lastSeenSeconds: 0,
    positionHistory: [],
  };
}

describe('TelemetrySparkline', () => {
  it('formats mean cruise altitude as flight level rather than dividing by 100 twice', () => {
    const flights = [makeFlight('jal1', 10_000, 230), makeFlight('ana2', 10_600, 240)];
    render(
      <TelemetrySparkline
        flights={flights}
        avgAltitude={10_300}
        avgSpeed={235}
        locale="en"
        t={(key, values) => translate('en', key, values)}
      />,
    );
    expect(screen.getByText('FL338')).toBeInTheDocument();
    expect(screen.getByText('FL338 avg')).toBeInTheDocument();
    expect(screen.getByText(/457 kt/)).toBeInTheDocument();
  });

  it('renders an empty baseline cleanly when no airborne flights exist', () => {
    render(
      <TelemetrySparkline
        flights={[]}
        avgAltitude={0}
        avgSpeed={0}
        locale="ja"
        t={(key, values) => translate('ja', key, values)}
      />,
    );
    expect(screen.getByText('高度分布')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
  });
});
