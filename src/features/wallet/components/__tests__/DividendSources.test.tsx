import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { dividendService } from '@/features/portfolio/services/dividendService';
import { DividendSources } from '../DividendSources';
import type { DividendSource } from '@/features/portfolio/services/dividendService';

const loadSources = async (): Promise<DividendSource[]> => {
  resetDatabase();
  return dividendService.getDividendSources('usr_demo');
};

describe('DividendSources', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('lists each company with its lifetime contribution', async () => {
    const sources = await loadSources();
    render(<DividendSources sources={sources} />);
    expect(screen.getByRole('heading', { name: /dividend sources/i })).toBeInTheDocument();
    expect(screen.getByText('Solaris Renewables')).toBeInTheDocument();
    expect(screen.getByText('89.00 GGP')).toBeInTheDocument();
  });

  it('orders sources by contribution descending', async () => {
    const sources = await loadSources();
    render(<DividendSources sources={sources} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0]?.textContent).toContain('Terra Harvest Co-op');
  });

  it('opens a detail sheet with the payout history', async () => {
    const user = userEvent.setup();
    const sources = await loadSources();
    render(<DividendSources sources={sources} />);
    await user.click(screen.getByRole('button', { name: /solaris renewables/i }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName(/solaris renewables/i);
    expect(screen.getByText('Yield')).toBeInTheDocument();
  });

  it('renders an empty state when there are no sources', () => {
    render(<DividendSources sources={[]} />);
    expect(screen.getByText(/no dividend sources yet/i)).toBeInTheDocument();
  });

  it('shows the payout frequency for each company', async () => {
    const sources = await loadSources();
    render(<DividendSources sources={sources} />);
    expect(screen.getAllByText(/quarterly|monthly|annually/i).length).toBeGreaterThan(0);
  });
});
