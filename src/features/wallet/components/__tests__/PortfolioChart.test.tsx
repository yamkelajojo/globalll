import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PortfolioPoint } from '@/features/portfolio/services/holdingService';
import { PortfolioChart, buildLinePath } from '../PortfolioChart';

const series: PortfolioPoint[] = [
  { date: '2026-09-01T00:00:00Z', value: 480_000 },
  { date: '2026-10-01T00:00:00Z', value: 540_000 },
  { date: '2026-11-01T00:00:00Z', value: 590_000 },
  { date: '2026-12-01T00:00:00Z', value: 614_000 },
];

describe('buildLinePath', () => {
  it('produces a path with a point per value', () => {
    const path = buildLinePath([0, 50, 100], 100, 100);
    expect(path.startsWith('M')).toBe(true);
    expect(path.split('L')).toHaveLength(3);
  });

  it('returns an empty string for an empty series', () => {
    expect(buildLinePath([], 100, 100)).toBe('');
  });

  it('handles a flat series without dividing by zero', () => {
    const path = buildLinePath([10, 10, 10], 100, 50);
    expect(path).not.toContain('NaN');
  });
});

describe('PortfolioChart', () => {
  it('renders a labelled figure with an accessible summary', () => {
    render(<PortfolioChart points={series} rangeDays={90} onRangeChange={vi.fn()} />);
    expect(screen.getByRole('figure', { name: /portfolio growth/i })).toBeInTheDocument();
    expect(screen.getAllByText(/6,140\.00 GGP/).length).toBeGreaterThan(0);
  });

  it('exposes the chart as an image with a descriptive label for screen readers', () => {
    render(<PortfolioChart points={series} rangeDays={90} onRangeChange={vi.fn()} />);
    const graphic = screen.getByRole('img', { name: /portfolio value from/i });
    expect(graphic).toHaveAttribute('aria-describedby');
  });

  it('provides a data table fallback with the same values', () => {
    render(<PortfolioChart points={series} rangeDays={90} onRangeChange={vi.fn()} />);
    const table = screen.getByRole('table', { name: /portfolio data/i });
    expect(table).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(series.length + 1);
  });

  it('switches range through a labelled control', async () => {
    const user = userEvent.setup();
    const onRangeChange = vi.fn();
    render(<PortfolioChart points={series} rangeDays={90} onRangeChange={onRangeChange} />);
    await user.selectOptions(screen.getByLabelText(/chart range/i), '365');
    expect(onRangeChange).toHaveBeenCalledWith(365);
  });

  it('changes the summary when the range changes', () => {
    const { rerender } = render(<PortfolioChart points={series} rangeDays={90} onRangeChange={vi.fn()} />);
    expect(screen.getByText(/over the last 90 days/i)).toBeInTheDocument();
    rerender(<PortfolioChart points={series} rangeDays={365} onRangeChange={vi.fn()} />);
    expect(screen.getByText(/over the last 12 months/i)).toBeInTheDocument();
  });

  it('shows a friendly state for an empty series', () => {
    render(<PortfolioChart points={[]} rangeDays={90} onRangeChange={vi.fn()} />);
    expect(screen.getByText(/no portfolio data yet/i)).toBeInTheDocument();
  });

  it('computes the percentage change label', () => {
    render(<PortfolioChart points={series} rangeDays={90} onRangeChange={vi.fn()} />);
    expect(screen.getByText(/\+27\.9%/)).toBeInTheDocument();
  });
});
