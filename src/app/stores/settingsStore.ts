import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { UserId } from '@/db/schema';
import { userService, type ProfileUpdate } from '@/features/content/services/userService';

export interface ProfileSnapshot {
  displayName: string;
  email: string;
  country: string;
  locale: string;
  preferredFiat: ProfileUpdate['preferredFiat'];
  kycStatus: 'unverified' | 'pending' | 'verified';
  role: 'member' | 'premium';
}

export interface NotificationPreferences {
  dividends: boolean;
  transfers: boolean;
  productUpdates: boolean;
}

export interface SecurityPreferences {
  twoFactorEnabled: boolean;
  loginAlerts: boolean;
}

type SettingsStatus = 'idle' | 'pending' | 'ready' | 'saving';

interface SettingsState {
  profile: ProfileSnapshot | null;
  notifications: NotificationPreferences;
  security: SecurityPreferences;
  status: SettingsStatus;
  error: string | null;
  savedAt: string | null;
  load: (userId: UserId) => Promise<void>;
  saveProfile: (update: ProfileUpdate) => Promise<boolean>;
  toggleNotification: (key: keyof NotificationPreferences) => void;
  toggleSecurity: (key: keyof SecurityPreferences) => void;
  clearError: () => void;
}

const STORAGE_KEY = 'ggp.settings.v1';

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      profile: null,
      notifications: { dividends: true, transfers: true, productUpdates: false },
      security: { twoFactorEnabled: false, loginAlerts: true },
      status: 'idle',
      error: null,
      savedAt: null,

      async load(userId) {
        set({ status: 'pending', error: null });
        const user = await userService.getUserById(userId);
        if (user === null) {
          set({ status: 'idle', error: 'We could not load your profile.' });
          return;
        }
        set({
          profile: {
            displayName: user.displayName,
            email: user.email,
            country: user.country,
            locale: user.locale,
            preferredFiat: user.preferredFiat,
            kycStatus: user.kycStatus,
            role: user.role,
          },
          status: 'ready',
        });
      },

      async saveProfile(update) {
        if (update.displayName.trim().length < 2) {
          set({ error: 'Enter your name so members can recognise you.' });
          return false;
        }
        const profile = get().profile;
        if (profile === null) {
          set({ error: 'Sign in to update your profile.' });
          return false;
        }
        set({ status: 'saving', error: null });
        const user = await userService.getUserById(profile.email === '' ? 'usr_demo' : await resolveUserId(profile.email));
        if (user === null) {
          set({ status: 'ready', error: 'We could not save those changes.' });
          return false;
        }
        const updated = await userService.updateProfile(user.id, update);
        if (updated === null) {
          set({ status: 'ready', error: 'We could not save those changes.' });
          return false;
        }
        set({
          profile: { ...update, email: updated.email, kycStatus: updated.kycStatus, role: updated.role },
          status: 'ready',
          savedAt: new Date().toISOString(),
        });
        return true;
      },

      toggleNotification(key) {
        set({ notifications: { ...get().notifications, [key]: !get().notifications[key] } });
      },

      toggleSecurity(key) {
        set({ security: { ...get().security, [key]: !get().security[key] } });
      },

      clearError() {
        set({ error: null });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        notifications: state.notifications,
        security: state.security,
        profile: state.profile,
      }),
    },
  ),
);

async function resolveUserId(email: string): Promise<UserId> {
  const user = await userService.getUserByEmail(email);
  return user?.id ?? ('usr_demo' as UserId);
}
