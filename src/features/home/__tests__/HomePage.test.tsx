import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { HomePage } from '../HomePage';

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<h1>About page</h1>} />
        <Route path="/signup" element={<h1>Sign up page</h1>} />
        <Route path="/signin" element={<h1>Sign in page</h1>} />
      </Routes>
    </MemoryRouter>,
  );

describe('HomePage', () => {
  beforeEach(() => {
    resetDatabase();
    useAuthStore.setState({ user: null, session: null, status: 'signed_out', error: null });
  });

  it('leads with a single primary heading', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('states the mission in plain language', () => {
    renderHome();
    expect(screen.getByText(/funds heritage-driven companies/i)).toBeInTheDocument();
  });

  it('offers sign-up and sign-in calls to action for visitors', () => {
    renderHome();
    expect(screen.getByRole('link', { name: /create account/i })).toHaveAttribute('href', '/signup');
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/signin');
  });

  it('routes authenticated members to their dashboard instead', () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'usr_demo',
        email: 'demo@ggp.app',
        firstName: 'Amara',
        lastName: 'Nkosi',
        displayName: 'Amara Nkosi',
        avatarUrl: null,
        country: 'ZA',
        locale: 'en-ZA',
        preferredFiat: 'ZAR',
        kycStatus: 'verified',
        role: 'premium',
        createdAt: '2024-02-14T09:12:00Z',
      },
      session: {
        id: 'ses_test',
        userId: 'usr_demo',
        token: 'a.b.c',
        expiresAt: '2099-01-01T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
      },
    });
    renderHome();
    expect(screen.getByRole('link', { name: /open dashboard/i })).toHaveAttribute('href', '/dashboard');
  });

  it('navigates to the about page from the secondary CTA', async () => {
    const user = userEvent.setup();
    renderHome();
    await user.click(screen.getByRole('link', { name: /learn more/i }));
    expect(screen.getByRole('heading', { name: 'About page' })).toBeInTheDocument();
  });

  it('renders four feature highlights', () => {
    renderHome();
    const list = screen.getByRole('list', { name: /what members get/i });
    expect(list.querySelectorAll('li')).toHaveLength(4);
  });

  it('shows regional reach statistics from the service layer', async () => {
    renderHome();
    expect(await screen.findByText(/237,950/)).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderHome();
    expect(await axe(container)).toHaveNoViolations();
  });
});
