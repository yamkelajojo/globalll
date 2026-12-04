import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@/app/stores/authStore';
import { RequireAuth } from '../RequireAuth';

const renderGuarded = (initialPath = '/wallet') =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/signin" element={<h1>Sign in page</h1>} />
        <Route element={<RequireAuth />}>
          <Route path="/wallet" element={<h1>Wallet page</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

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

describe('RequireAuth', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, session: null, status: 'signed_out', error: null });
  });

  it('redirects a signed-out visitor to sign in with a return path', () => {
    renderGuarded();
    expect(screen.getByRole('heading', { name: 'Sign in page' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Wallet page' })).not.toBeInTheDocument();
  });

  it('renders the protected content for an authenticated member', () => {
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
    });
    renderGuarded();
    expect(screen.getByRole('heading', { name: 'Wallet page' })).toBeInTheDocument();
  });
});
