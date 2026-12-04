import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { AppShell } from '../AppShell';
import { BrandMark } from '../BrandMark';

const renderShell = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<h1>Home content</h1>} />
          <Route path="wallet" element={<h1>Wallet content</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const renderBrand = () =>
  render(
    <MemoryRouter>
      <BrandMark />
    </MemoryRouter>,
  );

describe('BrandMark', () => {
  it('renders the organisation name as readable text', () => {
    renderBrand();
    expect(screen.getByText('Global Group Of The People')).toBeInTheDocument();
  });

  it('hides the decorative glyph from assistive technology', () => {
    const { container } = renderBrand();
    const glyph = container.querySelector('[aria-hidden="true"]');
    expect(glyph).toBeInTheDocument();
  });
});

describe('AppShell', () => {
  beforeEach(() => {
    resetDatabase();
    useAuthStore.setState({ user: null, session: null, status: 'signed_out', error: null });
  });

  it('renders a skip link that targets main content', () => {
    renderShell();
    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('exposes primary navigation with a landmark', () => {
    renderShell();
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Home' }).length).toBeGreaterThan(0);
  });

  it('shows public links when signed out', () => {
    renderShell();
    expect(screen.getAllByRole('link', { name: /Sign in/i }).length).toBeGreaterThan(0);
  });

  it('shows member links and initials when signed in', () => {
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
      error: null,
    });
    renderShell();
    expect(screen.getAllByRole('link', { name: 'Wallet' }).length).toBeGreaterThan(0);
    expect(screen.getByText('AN')).toBeInTheDocument();
  });

  it('marks the active route with aria-current and leaves siblings inactive', () => {
    useAuthStore.setState({ status: 'signed_out', user: null, session: null, error: null });
    renderShell();
    const homeLinks = screen.getAllByRole('link', { name: 'Home' });
    expect(homeLinks.every((link) => link.getAttribute('aria-current') === 'page')).toBe(true);
    const aboutLinks = screen.getAllByRole('link', { name: 'About' });
    expect(aboutLinks.every((link) => link.getAttribute('aria-current') === null)).toBe(true);
  });

  it('has no axe violations', async () => {
    const { container } = renderShell();
    expect(await axe(container)).toHaveNoViolations();
  });
});
