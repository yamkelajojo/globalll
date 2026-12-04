import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { useWalletStore } from '@/app/stores/walletStore';
import { WalletPage } from '../WalletPage';

const signedInUser = {
  id: 'usr_demo' as const,
  email: 'demo@ggp.app',
  firstName: 'Amara',
  lastName: 'Nkosi',
  displayName: 'Amara Nkosi',
  avatarUrl: null,
  country: 'ZA',
  locale: 'en-ZA',
  preferredFiat: 'ZAR' as const,
  kycStatus: 'verified' as const,
  role: 'premium' as const,
  createdAt: '2024-02-14T09:12:00Z',
};

const renderWallet = () =>
  render(
    <MemoryRouter>
      <WalletPage />
    </MemoryRouter>,
  );

describe('WalletPage', () => {
  beforeEach(async () => {
    resetDatabase();
    localStorage.clear();
    useAuthStore.setState({
      user: signedInUser,
      session: {
        id: 'ses_test',
        userId: 'usr_demo',
        token: 'a.b.c',
        expiresAt: '2099-01-01T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
      },
      status: 'authenticated',
      error: null,
    });
    useWalletStore.setState({
      wallet: null,
      cards: [],
      transactions: [],
      holdings: [],
      dividendSources: [],
      upcomingDividends: [],
      summary: null,
      status: 'idle',
      error: null,
      filter: 'all',
      page: 1,
      balanceVisible: true,
      activeCardId: null,
      lastAction: null,
    });
  });

  it('loads and shows the balance once data arrives', async () => {
    renderWallet();
    const region = await screen.findByRole('region', { name: /available balance/i });
    expect(region).toHaveTextContent('12,450.00 GGP');
  });

  it('renders the active card and can switch between cards', async () => {
    const user = userEvent.setup();
    renderWallet();
    expect(await screen.findByText('•••• •••• •••• 4242')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /GGP debit card ending 4242/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Credit ··8712/i }));
    expect(await screen.findByText('•••• •••• •••• 8712')).toBeInTheDocument();
    expect(screen.getByText('Frozen')).toBeInTheDocument();
  });

  it('hides the balance when the toggle is pressed', async () => {
    const user = userEvent.setup();
    renderWallet();
    const region = await screen.findByRole('region', { name: /available balance/i });
    expect(region).toHaveTextContent('12,450.00 GGP');
    await user.click(screen.getByRole('button', { name: /hide balance/i }));
    expect(screen.getByText('•••••• GGP')).toBeInTheDocument();
  });

  it('lists the newest transactions first', async () => {
    renderWallet();
    const rows = await screen.findAllByRole('row');
    expect(rows[1]?.textContent).toContain('Solaris Renewables quarterly dividend');
  });

  it('opens the send flow and completes a transfer end to end', async () => {
    const user = userEvent.setup();
    renderWallet();
    await screen.findByRole('region', { name: /available balance/i });

    await user.click(screen.getByRole('button', { name: 'Send' }));
    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveAccessibleName('Send GGP');

    await user.type(screen.getByLabelText(/recipient/i), 'lucas@ggp.app');
    await user.type(screen.getByLabelText(/amount/i), '50');
    await user.click(screen.getByRole('button', { name: /^send ggp$/i }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /available balance/i })).toHaveTextContent('12,400.00 GGP');
    });
    expect(await screen.findByText(/sent 50\.00 GGP to lucas ferreira/i)).toBeInTheDocument();
  });

  it('opens the receive sheet with the member handle', async () => {
    const user = userEvent.setup();
    renderWallet();
    await screen.findByRole('region', { name: /available balance/i });
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveAccessibleName(/receive ggp/i);
    expect(screen.getByText('demo@ggp.app')).toBeInTheDocument();
  });

  it('filters the activity list', async () => {
    const user = userEvent.setup();
    renderWallet();
    await screen.findByRole('region', { name: /available balance/i });
    await user.selectOptions(screen.getByLabelText(/filter transactions/i), 'withdrawal');
    await waitFor(() => {
      expect(useWalletStore.getState().filter).toBe('withdrawal');
    });
    const activity = screen.getByRole('table', { name: /wallet activity/i });
    expect(activity.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  it('shows dividend sources and the portfolio chart', async () => {
    renderWallet();
    expect(await screen.findByRole('heading', { name: /dividend sources/i })).toBeInTheDocument();
    expect(screen.getByRole('figure', { name: /portfolio growth/i })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: /portfolio data/i })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderWallet();
    await screen.findByRole('region', { name: /available balance/i });
    expect(await axe(container)).toHaveNoViolations();
  });
});
