import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { IsoDate, Session, User } from '@/db/schema';
import { authService, hydrateAccounts, type SignupInput } from '@/features/auth/services/authService';
import { listRegisteredCredentials } from '@/features/auth/services/credentialRegistry';
import { isGgpError } from '@/lib/utils/errors';

export type AuthStatus = 'idle' | 'pending' | 'authenticated' | 'signed_out';

export interface SignInInput {
  email: string;
  password: string;
}

interface PersistedAuthState {
  user: User | null;
  session: Session | null;
}

interface AuthState extends PersistedAuthState {
  status: AuthStatus;
  error: string | null;
  pendingEmail: string | null;
  signIn: (input: SignInInput) => Promise<boolean>;
  signUp: (input: SignupInput) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
  touchSession: () => void;
}

const STORAGE_KEY = 'ggp.auth.v1';

const isSessionExpired = (session: Session): boolean =>
  new Date(session.expiresAt as IsoDate).getTime() <= Date.now();

let hydrationRestore: Promise<void> = Promise.resolve();

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      status: 'idle',
      error: null,
      pendingEmail: null,

      async signIn({ email, password }) {
        set({ status: 'pending', error: null, pendingEmail: email });
        try {
          const { user, session } = await authService.login(email, password);
          set({ user, session, status: 'authenticated', error: null, pendingEmail: null });
          return true;
        } catch (error) {
          set({
            status: 'signed_out',
            error: isGgpError(error) ? error.message : 'Something went wrong. Try again.',
            pendingEmail: null,
          });
          return false;
        }
      },

      async signUp(input) {
        set({ status: 'pending', error: null, pendingEmail: input.email });
        try {
          const { user, session } = await authService.signup(input);
          set({ user, session, status: 'authenticated', error: null, pendingEmail: null });
          return true;
        } catch (error) {
          set({
            status: 'signed_out',
            error: error instanceof Error ? error.message : 'Something went wrong. Try again.',
            pendingEmail: null,
          });
          return false;
        }
      },

      async signOut() {
        const current = get().session;
        if (current !== null) {
          await authService.logout(current.id);
        }
        set({ user: null, session: null, status: 'signed_out', error: null, pendingEmail: null });
      },

      clearError() {
        set({ error: null });
      },

      touchSession() {
        const { session } = get();
        if (session !== null && isSessionExpired(session)) {
          set({ user: null, session: null, status: 'signed_out' });
        }
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): PersistedAuthState => ({ user: state.user, session: state.session }),
      merge: (persisted, current) => {
        const restored = (persisted ?? {}) as Partial<PersistedAuthState>;
        if (
          restored.session === null ||
          restored.session === undefined ||
          restored.user === null ||
          restored.user === undefined ||
          isSessionExpired(restored.session)
        ) {
          return { ...current, status: 'signed_out' as AuthStatus };
        }
        return {
          ...current,
          user: restored.user,
          session: restored.session,
          status: 'authenticated' as AuthStatus,
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state?.session == null || state.user == null) {
          return;
        }
        if (isSessionExpired(state.session)) {
          useAuthStore.setState({ user: null, session: null, status: 'signed_out' });
          return;
        }
        hydrateAccounts({
          users: [state.user],
          wallets: [],
          credentials: listRegisteredCredentials(),
        });
        hydrationRestore = authService.restoreSession(state.session.token).then((session) => {
          if (session === null) {
            useAuthStore.setState({ user: null, session: null, status: 'signed_out' });
            return;
          }
          useAuthStore.setState({ session, status: 'authenticated' });
        });
      },
    },
  ),
);

export const waitForAuthHydration = async (): Promise<void> => {
  if (!useAuthStore.persist.hasHydrated()) {
    await new Promise<void>((resolve) => {
      const unsubscribe = useAuthStore.persist.onFinishHydration(() => {
        unsubscribe();
        resolve();
      });
    });
  }
  await hydrationRestore;
};

export const selectIsAuthenticated = (state: AuthState): boolean =>
  state.status === 'authenticated' && state.session !== null;
