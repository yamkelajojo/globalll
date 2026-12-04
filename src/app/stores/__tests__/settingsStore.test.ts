import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import { useSettingsStore } from '../settingsStore';

const reset = (): void => {
  useSettingsStore.setState({
    profile: null,
    notifications: { dividends: true, transfers: true, productUpdates: false },
    security: { twoFactorEnabled: false, loginAlerts: true },
    status: 'idle',
    error: null,
    savedAt: null,
  });
};

describe('settingsStore', () => {
  beforeEach(async () => {
    resetDatabase();
    localStorage.clear();
    reset();
    await useSettingsStore.persist.rehydrate();
  });

  it('loads a profile snapshot for the signed-in member', async () => {
    await useSettingsStore.getState().load('usr_demo');
    const state = useSettingsStore.getState();
    expect(state.status).toBe('ready');
    expect(state.profile?.displayName).toBe('Amara Nkosi');
    expect(state.profile?.preferredFiat).toBe('ZAR');
  });

  it('saves a profile change to the database and store', async () => {
    await useSettingsStore.getState().load('usr_demo');
    const saved = await useSettingsStore.getState().saveProfile({
      displayName: 'Amara Z. Nkosi',
      country: 'ZA',
      preferredFiat: 'USD',
      locale: 'en-ZA',
    });
    expect(saved).toBe(true);
    expect(useSettingsStore.getState().profile?.preferredFiat).toBe('USD');
    expect(useSettingsStore.getState().savedAt).not.toBeNull();
    expect(getDb().users.find((user) => user.id === 'usr_demo')?.preferredFiat).toBe('USD');
  });

  it('reports a save failure for an empty display name', async () => {
    await useSettingsStore.getState().load('usr_demo');
    const saved = await useSettingsStore.getState().saveProfile({
      displayName: '   ',
      country: 'ZA',
      preferredFiat: 'ZAR',
      locale: 'en-ZA',
    });
    expect(saved).toBe(false);
    expect(useSettingsStore.getState().error).toMatch(/name/i);
  });

  it('toggles notification preferences', () => {
    useSettingsStore.getState().toggleNotification('productUpdates');
    expect(useSettingsStore.getState().notifications.productUpdates).toBe(true);
    useSettingsStore.getState().toggleNotification('productUpdates');
    expect(useSettingsStore.getState().notifications.productUpdates).toBe(false);
  });

  it('toggles security preferences', () => {
    useSettingsStore.getState().toggleSecurity('twoFactorEnabled');
    expect(useSettingsStore.getState().security.twoFactorEnabled).toBe(true);
  });

  it('persists preferences across a reload', async () => {
    useSettingsStore.getState().toggleNotification('dividends');
    const snapshot = localStorage.getItem('ggp.settings.v1');
    reset();
    if (snapshot !== null) {
      localStorage.setItem('ggp.settings.v1', snapshot);
    }
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().notifications.dividends).toBe(false);
  });

  it('does not persist raw seed collections', () => {
    useSettingsStore.getState().toggleNotification('dividends');
    const raw = localStorage.getItem('ggp.settings.v1');
    expect(raw).not.toContain('cmp_solaris');
    expect(raw).not.toContain('wlt_demo');
  });

  it('clears the error state', async () => {
    await useSettingsStore.getState().load('usr_demo');
    await useSettingsStore.getState().saveProfile({
      displayName: '',
      country: 'ZA',
      preferredFiat: 'ZAR',
      locale: 'en-ZA',
    });
    useSettingsStore.getState().clearError();
    expect(useSettingsStore.getState().error).toBeNull();
  });
});
