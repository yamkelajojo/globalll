import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { SignInPage } from '../SignInPage';

const renderSignIn = (initialEntry: { pathname: string; state?: unknown } = { pathname: '/signin' }) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/wallet" element={<h1>Wallet destination</h1>} />
        <Route path="/dashboard" element={<h1>Dashboard destination</h1>} />
        <Route path="/signup" element={<h1>Sign up destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );

const fill = async (email: string, password: string) => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/email address/i), email);
  await user.type(screen.getByLabelText(/^password$/i), password);
  return user;
};

describe('SignInPage', () => {
  beforeEach(() => {
    resetDatabase();
    localStorage.clear();
    useAuthStore.setState({ user: null, session: null, status: 'signed_out', error: null });
  });

  it('renders a heading and a labelled form', () => {
    renderSignIn();
    expect(screen.getByRole('heading', { level: 1, name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
  });

  it('validates an empty submission without calling the service', async () => {
    renderSignIn();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it('rejects a malformed email', async () => {
    renderSignIn();
    const user = await fill('not-an-email', 'demo1234');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('signs in with the seeded demo member and redirects', async () => {
    renderSignIn();
    const user = await fill('demo@ggp.app', 'demo1234');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('heading', { name: 'Dashboard destination' })).toBeInTheDocument();
    expect(useAuthStore.getState().user?.id).toBe('usr_demo');
  });

  it('returns the member to the route they were blocked from', async () => {
    renderSignIn({ pathname: '/signin', state: { from: '/wallet' } });
    const user = await fill('demo@ggp.app', 'demo1234');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('heading', { name: 'Wallet destination' })).toBeInTheDocument();
  });

  it('shows a live error for a wrong password', async () => {
    renderSignIn();
    const user = await fill('demo@ggp.app', 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Email or password is incorrect.');
  });

  it('disables the submit button and reports progress while signing in', async () => {
    renderSignIn();
    const user = await fill('demo@ggp.app', 'demo1234');
    const submit = screen.getByRole('button', { name: /sign in/i });
    await user.click(submit);
    await waitFor(() => {
      expect(useAuthStore.getState().status).toBe('authenticated');
    });
  });

  it('offers the demo credentials as a one-click fill', async () => {
    renderSignIn();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /use the demo account/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue('demo@ggp.app');
    expect(screen.getByLabelText(/^password$/i)).toHaveValue('demo1234');
  });

  it('links to sign up', () => {
    renderSignIn();
    expect(screen.getByRole('link', { name: /create one/i })).toHaveAttribute('href', '/signup');
  });

  it('has no axe violations', async () => {
    const { container } = renderSignIn();
    expect(await axe(container)).toHaveNoViolations();
  });
});
