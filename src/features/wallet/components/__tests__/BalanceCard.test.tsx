import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BalanceCard } from '../BalanceCard';

describe('BalanceCard', () => {
  it('shows the balance in GGP with tabular figures', () => {
    render(<BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" pendingGgpCents={1_100} />);
    expect(screen.getByText('12,450.00 GGP')).toBeInTheDocument();
  });

  it('shows the secondary fiat equivalent', () => {
    render(<BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" />);
    expect(screen.getByText(/R 12,450\.00/)).toBeInTheDocument();
  });

  it('hides the amount and replaces it with a masked value when toggled off', () => {
    render(
      <BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" visible={false} onToggleVisibility={vi.fn()} />,
    );
    expect(screen.queryByText('12,450.00 GGP')).not.toBeInTheDocument();
    expect(screen.getByText('•••••• GGP')).toBeInTheDocument();
  });

  it('exposes a labelled toggle that reflects the current state', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(
      <BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" visible onToggleVisibility={onToggle} />,
    );
    const toggle = screen.getByRole('button', { name: /hide balance/i });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(toggle);
    expect(onToggle).toHaveBeenCalled();
  });

  it('shows pending dividends when present', () => {
    render(<BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" pendingGgpCents={290_000} />);
    expect(screen.getByText('2,900.00 GGP')).toBeInTheDocument();
  });

  it('omits the pending block when nothing is pending', () => {
    render(<BalanceCard balanceGgpCents={1_245_000} fiatLabel="R 12,450.00" pendingGgpCents={0} />);
    expect(screen.queryByText(/pending/i)).not.toBeInTheDocument();
  });
});
