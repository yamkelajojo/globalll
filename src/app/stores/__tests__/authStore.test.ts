import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import { authService } from '@/features/auth/services/authService';
import { clearRegisteredCredentials } from '@/features/auth/services/credentialRegistry';
import { useAuthStore, waitForAuthHydration } from '../authStore';

const simulateReload = async (): Promise<void> => {
  const snapshot = localStorage.getItem('ggp.auth.v1');
  useAuthStore.setState({
    user: null,
    session: null,
    status: 'signed_out',
    error: null,
    pendingEmail: null,
  });
  if (snapshot !== null) {
    localStorage.setItem('ggp.auth.v1', snapshot);
  }
  await useAuthStore.persist.rehydrate();
  await waitForAuthHydration();
};

const resetAuth = (): void => {
  useAuthStore.setState({
    user: null,
    session: null,
    status: 'signed_out',
    error: null,
    pendingEmail: null,
  });
};

describe('authStore', () => {
  beforeEach(async () => {
    resetDatabase();
    clearRegisteredCredentials();
    localStorage.clear();
    resetAuth();
    await useAuthStore.persist.rehydrate();
  });

  it('signs in and exposes the authenticated user', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    const state = useAuthStore.getState();
    expect(state.status).toBe('authenticated');
    expect(state.user?.id).toBe('usr_demo');
    expect(state.session?.token).toBeTruthy();
  });

  it('surfaces an error and stays signed out for bad credentials', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'nope' });
    const state = useAuthStore.getState();
    expect(state.status).toBe('signed_out');
    expect(state.error).toBe('Email or password is incorrect.');
  });

  it('sets a loading status while the request is in flight', async () => {
    const promise = useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    expect(useAuthStore.getState().status).toBe('pending');
    await promise;
    expect(useAuthStore.getState().status).toBe('authenticated');
  });

  it('signs out and clears the persisted session', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    await useAuthStore.getState().signOut();
    const state = useAuthStore.getState();
    expect(state.status).toBe('signed_out');
    expect(state.user).toBeNull();
    expect(state.session).toBeNull();
    expect(getDb().sessions).toHaveLength(0);
  });

  it('persists only the session and user, never the seed', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    const raw = localStorage.getItem('ggp.auth.v1');
    expect(raw).toBeTruthy();
    expect(raw).not.toContain('cmp_solaris');
    expect(raw).not.toContain('exchangeRates');
    const parsed = JSON.parse(raw ?? '{}') as { state?: Record<string, unknown> };
    expect(Object.keys(parsed.state ?? {}).sort()).toEqual(['session', 'user']);
  });

  it('restores a persisted session on rehydrate', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    const snapshot = useAuthStore.getState().session;
    await simulateReload();
    const state = useAuthStore.getState();
    expect(state.session?.id).toBe(snapshot?.id);
    expect(state.status).toBe('authenticated');
    expect(state.user?.id).toBe('usr_demo');
  });

  it('rehydrates a signed-up member so their account survives a reload', async () => {
    await useAuthStore.getState().signUp({
      email: 'nia@ggp.app',
      password: 'strongpass1',
      firstName: 'Nia',
      lastName: 'Mensah',
      country: 'GH',
      preferredFiat: 'USD',
    });
    const created = useAuthStore.getState().user;
    expect(created).not.toBeNull();

    resetDatabase();
    clearRegisteredCredentials();
    await simulateReload();

    const restored = useAuthStore.getState().user;
    expect(restored?.email).toBe('nia@ggp.app');
    expect(getDb().users.some((user) => user.email === 'nia@ggp.app')).toBe(true);
  });

  it('drops an expired session during hydration', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    const session = useAuthStore.getState().session;
    if (session !== null) {
      const db = getDb();
      const stored = db.sessions.find((candidate) => candidate.id === session.id);
      if (stored !== undefined) {
        stored.expiresAt = '2020-01-01T00:00:00Z';
      }
    }
    await simulateReload();
    expect(useAuthStore.getState().status).toBe('signed_out');
  });

  it('exposes an awaited hydration helper', async () => {
    await expect(waitForAuthHydration()).resolves.toBeUndefined();
  });

  it('rejects duplicate signups with a readable error', async () => {
    await useAuthStore.getState().signUp({
      email: 'demo@ggp.app',
      password: 'demo1234',
      firstName: 'Amara',
      lastName: 'Nkosi',
      country: 'ZA',
      preferredFiat: 'ZAR',
    });
    expect(useAuthStore.getState().error).toMatch(/already/i);
  });

  it('verifies a login round trip through authService after signOut', async () => {
    await useAuthStore.getState().signIn({ email: 'demo@ggp.app', password: 'demo1234' });
    await useAuthStore.getState().signOut();
    const again = await authService.login('demo@ggp.app', 'demo1234');
    expect(again.user.id).toBe('usr_demo');
  });
});
