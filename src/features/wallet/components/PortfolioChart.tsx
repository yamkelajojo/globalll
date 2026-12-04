import { useId, useMemo } from 'react';
import type { PortfolioPoint, PortfolioRangeDays } from '@/features/portfolio/services/holdingService';
import { formatDayMonth, formatFullDate } from '@/lib/utils/dates';
import { formatGGP } from '@/lib/utils/money';

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 220;
const PADDING_X = 8;
const PADDING_Y = 16;

const RANGE_LABELS: Readonly<Record<PortfolioRangeDays, string>> = {
  30: '30 days',
  90: '90 days',
  365: '12 months',
};

export const buildLinePath = (values: number[], width: number, height: number): string => {
  if (values.length === 0) {
    return '';
  }
  const first = values[0] ?? 0;
  const min = Math.min(...values);
  const max = Math.max(...values, first);
  const span = max - min === 0 ? 1 : max - min;
  const innerWidth = width - PADDING_X * 2;
  const innerHeight = height - PADDING_Y * 2;

  return values
    .map((value, index) => {
      const x = PADDING_X + (values.length === 1 ? innerWidth / 2 : (index / (values.length - 1)) * innerWidth);
      const y = PADDING_Y + innerHeight - ((value - min) / span) * innerHeight;
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
};

export interface PortfolioChartProps {
  points: PortfolioPoint[];
  rangeDays: PortfolioRangeDays;
  onRangeChange: (range: PortfolioRangeDays) => void;
}

export const PortfolioChart = ({ points, rangeDays, onRangeChange }: PortfolioChartProps) => {
  const gradientId = useId().replace(/:/g, '');
  const summaryId = useId();

  const values = useMemo(() => points.map((point) => point.value), [points]);
  const linePath = useMemo(
    () => buildLinePath(values, VIEW_WIDTH, VIEW_HEIGHT),
    [values],
  );
  const areaPath = useMemo(() => {
    if (linePath === '') {
      return '';
    }
    return `${linePath} L${VIEW_WIDTH - PADDING_X} ${VIEW_HEIGHT - PADDING_Y} L${PADDING_X} ${
      VIEW_HEIGHT - PADDING_Y
    } Z`;
  }, [linePath]);

  const latest = points.at(-1)?.value ?? 0;
  const earliest = points[0]?.value ?? 0;
  const changePercent = earliest === 0 ? 0 : ((latest - earliest) / earliest) * 100;

  return (
    <figure
      aria-labelledby={`${summaryId}-title`}
      className="surface-card flex flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={`${summaryId}-title`} className="text-lg font-semibold">
            Portfolio growth
          </h2>
          <p id={summaryId} className="text-sm text-[var(--color-text-secondary)]">
            {points.length === 0 ? (
              'No portfolio data yet.'
            ) : (
              <>
                <span className="font-numeric font-medium text-[var(--color-text-primary)]">
                  {formatGGP(latest)}
                </span>{' '}
                over the last {RANGE_LABELS[rangeDays]}{' '}
                <span className={changePercent >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-error)]'}>
                  ({changePercent >= 0 ? '+' : '−'}
                  {Math.abs(changePercent).toFixed(1)}%)
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={`${summaryId}-range`} className="text-xs text-[var(--color-text-secondary)]">
            Chart range
          </label>
          <select
            id={`${summaryId}-range`}
            value={rangeDays}
            onChange={(event) => {
              onRangeChange(Number(event.target.value) as PortfolioRangeDays);
            }}
            className="h-9 rounded-[var(--r-pill)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
          >
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={365}>12 months</option>
          </select>
        </div>
      </div>

      {points.length === 0 ? (
        <p className="rounded-[var(--r-control)] bg-[var(--color-surface-sunken)] p-6 text-center text-sm text-[var(--color-text-secondary)]">
          Portfolio data appears once you hold units in a GGP company.
        </p>
      ) : (
        <>
          <div className="w-full overflow-hidden rounded-[var(--r-control)] bg-[var(--color-surface-sunken)]">
            <svg
              role="img"
              aria-label={`Portfolio value from ${formatFullDate(points[0]?.date ?? '')} to ${formatFullDate(
                points.at(-1)?.date ?? '',
              )}`}
              aria-describedby={summaryId}
              viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
              className="h-44 w-full sm:h-52"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill={`url(#${gradientId})`} />
              <path
                d={linePath}
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>

          <details className="rounded-[var(--r-control)] border border-[var(--color-hairline)]">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)]">
              View chart data as a table
            </summary>
            <div className="max-h-64 overflow-y-auto">
              <table aria-label="Portfolio data" className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">Portfolio value by date</caption>
                <thead>
                  <tr className="text-xs tracking-[0.08em] text-[var(--color-text-tertiary)] uppercase">
                    <th scope="col" className="px-4 py-2 font-medium">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-2 text-right font-medium">
                      Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point) => (
                    <tr key={point.date} className="border-t border-[var(--color-hairline)]">
                      <th scope="row" className="px-4 py-2 font-normal text-[var(--color-text-secondary)]">
                        {formatDayMonth(point.date)}
                      </th>
                      <td className="font-numeric px-4 py-2 text-right">{formatGGP(point.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  );
};
