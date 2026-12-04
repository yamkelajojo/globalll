import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { useSettingsStore } from '@/app/stores/settingsStore';
import { useWalletStore } from '@/app/stores/walletStore';
import { SettingsPage } from '../SettingsPage';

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

const renderSettings = () =>
  render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/" element={<h1>Home destination</h1>} />
        <Route path="/signin" element={<h1>Sign in destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );

describe('SettingsPage', () => {
  beforeEach(() => {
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
    useSettingsStore.setState({
      profile: null,
      notifications: { dividends: true, transfers: true, productUpdates: false },
      security: { twoFactorEnabled: false, loginAlerts: true },
      status: 'idle',
      error: null,
      savedAt: null,
    });
    useWalletStore.setState({ wallet: null, transactions: [] });
  });

  it('renders profile, security and notification sections', async () => {
    renderSettings();
    expect(screen.getByRole('heading', { level: 1, name: /settings/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /profile/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /security/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /notifications/i })).toBeInTheDocument();
  });

  it('prefills the profile form from the signed-in member', async () => {
    renderSettings();
    const nameField = await screen.findByLabelText(/display name/i);
    await waitFor(() => {
      expect(nameField).toHaveValue('Amara Nkosi');
    });
  });

  it('saves a profile change and confirms it', async () => {
    const user = userEvent.setup();
    renderSettings();
    const nameField = await screen.findByLabelText(/display name/i);
    await waitFor(() => {
      expect(nameField).toHaveValue('Amara Nkosi');
    });
    await user.clear(nameField);
    await user.type(nameField, 'Amara Z. Nkosi');
    await user.selectOptions(screen.getByLabelText(/preferred currency/i), 'USD');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/profile updated/i)).toBeInTheDocument();
    expect(getDb().users.find((candidate) => candidate.id === 'usr_demo')?.displayName).toBe('Amara Z. Nkosi');
  });

  it('validates an empty display name', async () => {
    const user = userEvent.setup();
    renderSettings();
    const nameField = await screen.findByLabelText(/display name/i);
    await waitFor(() => {
      expect(nameField).toHaveValue('Amara Nkosi');
    });
    await user.clear(nameField);
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/enter your name/i)).toBeInTheDocument();
  });

  it('toggles notification preferences with switch semantics', async () => {
    const user = userEvent.setup();
    renderSettings();
    const toggle = await screen.findByRole('switch', { name: /dividend alerts/i });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await user.click(toggle);
    expect(useSettingsStore.getState().notifications.dividends).toBe(false);
  });

  it('toggles security settings', async () => {
    const user = userEvent.setup();
    renderSettings();
    const toggle = await screen.findByRole('switch', { name: /two-factor authentication/i });
    await user.click(toggle);
    expect(useSettingsStore.getState().security.twoFactorEnabled).toBe(true);
  });

  it('signs out from the page', async () => {
    const user = userEvent.setup();
    renderSettings();
    await user.click(await screen.findByRole('button', { name: /sign out/i }));
    await waitFor(() => {
      expect(useAuthStore.getState().status).toBe('signed_out');
    });
    expect(await screen.findByRole('heading', { name: 'Home destination' })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderSettings();
    await screen.findByLabelText(/display name/i);
    expect(await axe(container)).toHaveNoViolations();
  });
});
