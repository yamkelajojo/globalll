import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import { InvalidCredentialsError } from '@/lib/utils/errors';
import { authService } from '../authService';

describe('authService', () => {
  beforeEach(() => {
    resetDatabase();
  });

  it('signs in a seeded demo member and returns a session', async () => {
    const result = await authService.login('demo@ggp.app', 'demo1234');
    expect(result.user.id).toBe('usr_demo');
    expect(result.session.userId).toBe('usr_demo');
    expect(result.session.token.split('.')).toHaveLength(3);
    expect(getDb().sessions).toHaveLength(1);
  });

  it('is case-insensitive on email', async () => {
    const result = await authService.login('DEMO@GGP.APP', 'demo1234');
    expect(result.user.id).toBe('usr_demo');
  });

  it('throws InvalidCredentialsError for a wrong password', async () => {
    await expect(authService.login('demo@ggp.app', 'wrong123')).rejects.toBeInstanceOf(InvalidCredentialsError);
    expect(getDb().sessions).toHaveLength(0);
  });

  it('throws InvalidCredentialsError for an unknown email', async () => {
    await expect(authService.login('nobody@ggp.app', 'demo1234')).rejects.toBeInstanceOf(InvalidCredentialsError);
  });

  it('sets an expiry roughly one week in the future', async () => {
    const { session } = await authService.login('demo@ggp.app', 'demo1234');
    const expires = new Date(session.expiresAt).getTime();
    const created = new Date(session.createdAt).getTime();
    expect(expires - created).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('restores a session from a valid token and rejects an expired one', async () => {
    const { session } = await authService.login('demo@ggp.app', 'demo1234');
    const restored = await authService.restoreSession(session.token);
    expect(restored?.id).toBe(session.id);

    const db = getDb();
    const stored = db.sessions.find((candidate) => candidate.id === session.id);
    if (stored) {
      stored.expiresAt = '2020-01-01T00:00:00Z';
    }
    await expect(authService.restoreSession(session.token)).resolves.toBeNull();
  });

  it('returns null for a garbage token or an unknown session', async () => {
    await expect(authService.restoreSession('not-a-token')).resolves.toBeNull();
    await expect(authService.restoreSession('')).resolves.toBeNull();
  });

  it('logs out by removing the session', async () => {
    const { session } = await authService.login('demo@ggp.app', 'demo1234');
    await authService.logout(session.id);
    expect(getDb().sessions).toHaveLength(0);
    await expect(authService.restoreSession(session.token)).resolves.toBeNull();
  });

  it('creates a new user, wallet and session on signup without touching the seed', async () => {
    const result = await authService.signup({
      email: 'newmember@ggp.app',
      password: 'strongpass1',
      firstName: 'Nia',
      lastName: 'Mensah',
      country: 'GH',
      preferredFiat: 'USD',
    });

    expect(result.user.email).toBe('newmember@ggp.app');
    expect(result.user.kycStatus).toBe('unverified');
    expect(result.user.role).toBe('member');
    expect(result.user.displayName).toBe('Nia Mensah');
    expect(result.session.userId).toBe(result.user.id);

    const createdWallet = getDb().wallets.find((wallet) => wallet.userId === result.user.id);
    expect(createdWallet?.balanceGgpCents).toBe(0);
  });

  it('rejects a duplicate email on signup', async () => {
    await expect(
      authService.signup({
        email: 'demo@ggp.app',
        password: 'demo1234',
        firstName: 'Amara',
        lastName: 'Nkosi',
        country: 'ZA',
        preferredFiat: 'ZAR',
      }),
    ).rejects.toThrow(/already/i);
  });

  it('lets a brand-new member sign in with the password they signed up with', async () => {
    await authService.signup({
      email: 'newmember@ggp.app',
      password: 'strongpass1',
      firstName: 'Nia',
      lastName: 'Mensah',
      country: 'GH',
      preferredFiat: 'USD',
    });
    const login = await authService.login('newmember@ggp.app', 'strongpass1');
    expect(login.user.email).toBe('newmember@ggp.app');
    await expect(authService.login('newmember@ggp.app', 'wrongpass')).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );
  });
});
