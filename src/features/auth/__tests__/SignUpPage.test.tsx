import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { axe } from 'vitest-axe';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '@/db';
import { useAuthStore } from '@/app/stores/authStore';
import { clearRegisteredCredentials } from '../services/credentialRegistry';
import { SignUpPage } from '../SignUpPage';

const renderSignUp = () =>
  render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/dashboard" element={<h1>Dashboard destination</h1>} />
        <Route path="/signin" element={<h1>Sign in destination</h1>} />
      </Routes>
    </MemoryRouter>,
  );

const completeForm = async (overrides: Partial<Record<string, string>> = {}) => {
  const user = userEvent.setup();
  const values = {
    firstName: 'Nia',
    lastName: 'Mensah',
    email: 'nia@ggp.app',
    password: 'strongpass1',
    confirmPassword: 'strongpass1',
    ...overrides,
  };
  await user.type(screen.getByLabelText(/first name/i), values.firstName);
  await user.type(screen.getByLabelText(/last name/i), values.lastName);
  await user.type(screen.getByLabelText(/email address/i), values.email);
  await user.type(screen.getByLabelText(/^password$/i), values.password);
  await user.type(screen.getByLabelText(/confirm password/i), values.confirmPassword);
  await user.selectOptions(screen.getByLabelText(/country/i), 'GH');
  await user.click(screen.getByLabelText(/member agreement/i));
  return user;
};

describe('SignUpPage', () => {
  beforeEach(() => {
    resetDatabase();
    localStorage.clear();
    clearRegisteredCredentials();
    useAuthStore.setState({ user: null, session: null, status: 'signed_out', error: null });
  });

  it('renders every required field with a label', () => {
    renderSignUp();
    expect(screen.getByRole('heading', { level: 1, name: /open your ggp account/i })).toBeInTheDocument();
    for (const label of [/first name/i, /last name/i, /email address/i, /^password$/i, /confirm password/i, /country/i, /preferred currency/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it('blocks submission when the terms are not accepted', async () => {
    renderSignUp();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/first name/i), 'Nia');
    await user.type(screen.getByLabelText(/last name/i), 'Mensah');
    await user.type(screen.getByLabelText(/email address/i), 'nia@ggp.app');
    await user.type(screen.getByLabelText(/^password$/i), 'strongpass1');
    await user.type(screen.getByLabelText(/confirm password/i), 'strongpass1');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Accept the member agreement to continue.')).toBeInTheDocument();
    expect(useAuthStore.getState().session).toBeNull();
  });

  it('rejects a short password', async () => {
    renderSignUp();
    const user = await completeForm({ password: 'short', confirmPassword: 'short' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Password must be at least 8 characters.')).toBeInTheDocument();
  });

  it('rejects mismatched passwords', async () => {
    renderSignUp();
    const user = await completeForm({ confirmPassword: 'different1' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Passwords do not match.')).toBeInTheDocument();
  });

  it('creates the account and lands on the dashboard', async () => {
    renderSignUp();
    const user = await completeForm();
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('heading', { name: 'Dashboard destination' })).toBeInTheDocument();
    expect(useAuthStore.getState().user?.email).toBe('nia@ggp.app');
  });

  it('shows an error for an existing email', async () => {
    renderSignUp();
    const user = await completeForm({ email: 'demo@ggp.app' });
    await user.click(screen.getByRole('button', { name: /create account/i }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/already/i);
  });

  it('links to sign in', () => {
    renderSignUp();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/signin');
  });

  it('has no axe violations', async () => {
    const { container } = renderSignUp();
    expect(await axe(container)).toHaveNoViolations();
  });
});
