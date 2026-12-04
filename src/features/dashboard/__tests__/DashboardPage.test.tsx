import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { useWalletStore } from '@/app/stores/walletStore';
import { DashboardPage } from '../DashboardPage';

const user = {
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

const renderDashboard = () =>
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/wallet" element={<h1>Wallet destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );

describe('DashboardPage', () => {
  beforeEach(() => {
    resetDatabase();
    localStorage.clear();
    useAuthStore.setState({
      user,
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

  it('greets the member by name and summarises the wallet', async () => {
    renderDashboard();
    expect(screen.getByRole('heading', { level: 1, name: /amara/i })).toBeInTheDocument();
    const summary = await screen.findByRole('region', { name: /wallet summary/i });
    expect(await screen.findByText('12,450.00 GGP')).toBeInTheDocument();
    expect(summary).toBeInTheDocument();
  });

  it('shows portfolio value and upcoming dividends', async () => {
    renderDashboard();
    expect(await screen.findByText('6,140.00 GGP')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /upcoming dividends/i })).toBeInTheDocument();
    expect(screen.getByText(/terra harvest co-op/i)).toBeInTheDocument();
  });

  it('lists recent activity with a link to the wallet', async () => {
    renderDashboard();
    const activity = await screen.findByRole('region', { name: /recent activity/i });
    await waitFor(() => {
      expect(activity.querySelectorAll('li')).toHaveLength(5);
    });
    expect(screen.getByRole('link', { name: /view all activity/i })).toHaveAttribute('href', '/wallet');
  });

  it('offers quick actions that navigate to the wallet', async () => {
    const userEventSetup = userEvent.setup();
    renderDashboard();
    await screen.findByRole('region', { name: /wallet summary/i });
    await userEventSetup.click(screen.getByRole('link', { name: /send ggp/i }));
    expect(screen.getByRole('heading', { name: 'Wallet destination' })).toBeInTheDocument();
  });

  it('shows the KYC status with a text label', async () => {
    renderDashboard();
    expect(await screen.findByText(/identity verified/i)).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderDashboard();
    await screen.findByRole('region', { name: /wallet summary/i });
    expect(await axe(container)).toHaveNoViolations();
  });
});
