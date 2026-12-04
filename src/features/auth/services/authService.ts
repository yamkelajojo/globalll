import { getDb, upsertUser, upsertWallet } from '@/db';
import type { FiatCode, IsoDate, Session, SessionId, User, UserId, Wallet } from '@/db/schema';
import { demoCredentials } from '@/db/seeds/credentials';
import { InvalidCredentialsError } from '@/lib/utils/errors';
import { createId } from '@/lib/utils/ids';
import { simulateLatency } from '@/lib/utils/sleep';
import { hydrateCredentials, getRegisteredPassword, registerCredential } from './credentialRegistry';

export interface AuthResult {
  user: User;
  session: Session;
}

export interface SignupInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  country: string;
  preferredFiat: FiatCode;
}

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const encodeToken = (userId: UserId, expiresAt: IsoDate, issuer: 'seed' | 'signup'): string => {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({ sub: userId, iss: issuer, exp: Math.floor(new Date(expiresAt).getTime() / 1000) }),
  );
  return `${header}.${payload}.ggp${issuer === 'signup' ? 's' : 'd'}sig`;
};

const decodeToken = (token: string): { sub: UserId; iss: 'seed' | 'signup'; exp: number } | null => {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  try {
    const payload = JSON.parse(atob(parts[1] ?? '')) as { sub?: string; iss?: string; exp?: number };
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') {
      return null;
    }
    return {
      sub: payload.sub as UserId,
      iss: payload.iss === 'signup' ? 'signup' : 'seed',
      exp: payload.exp,
    };
  } catch {
    return null;
  }
};

const createSession = (userId: UserId, issuer: 'seed' | 'signup'): Session => {
  const now = Date.now();
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(now + SESSION_TTL_MS).toISOString();
  const session: Session = {
    id: createId('ses', 16) as SessionId,
    userId,
    token: encodeToken(userId, expiresAt, issuer),
    expiresAt,
    createdAt,
  };
  getDb().sessions.push(session);
  return session;
};

const passwordFor = (email: string): string | undefined =>
  demoCredentials[email] ?? getRegisteredPassword(email);

export const authService = {
  async login(email: string, password: string): Promise<AuthResult> {
    await simulateLatency();
    const normalized = normalizeEmail(email);
    const expected = passwordFor(normalized);
    const user = getDb().users.find((candidate) => candidate.email.toLowerCase() === normalized);

    if (expected === undefined || user === undefined || expected !== password) {
      throw new InvalidCredentialsError();
    }

    return {
      user,
      session: createSession(user.id, getRegisteredPassword(normalized) === undefined ? 'seed' : 'signup'),
    };
  },

  async signup(input: SignupInput): Promise<AuthResult> {
    await simulateLatency();
    const normalized = normalizeEmail(input.email);
    const db = getDb();

    if (db.users.some((candidate) => candidate.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }

    const now = new Date().toISOString();
    const user: User = {
      id: createId('usr', 14) as UserId,
      email: normalized,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      displayName: `${input.firstName.trim()} ${input.lastName.trim()}`,
      avatarUrl: null,
      country: input.country,
      locale: `en-${input.country}`,
      preferredFiat: input.preferredFiat,
      kycStatus: 'unverified',
      role: 'member',
      createdAt: now,
    };

    upsertUser(user);
    const wallet = {
      id: createId('wlt', 14) as `wlt_${string}`,
      userId: user.id,
      balanceGgpCents: 0,
      pendingGgpCents: 0,
      totalEarnedGgpCents: 0,
      openingBalanceGgpCents: 0,
      createdAt: now,
      updatedAt: now,
    };
    upsertWallet(wallet);
    registerCredential(normalized, input.password);

    return { user, session: createSession(user.id, 'signup') };
  },

  async logout(sessionId: SessionId): Promise<void> {
    await simulateLatency(60, 140);
    const db = getDb();
    const index = db.sessions.findIndex((session) => session.id === sessionId);
    if (index >= 0) {
      db.sessions.splice(index, 1);
    }
  },

  async restoreSession(token: string): Promise<Session | null> {
    await simulateLatency(40, 120);
    if (token.length === 0) {
      return null;
    }
    const payload = decodeToken(token);
    if (payload === null || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    const db = getDb();
    const session = db.sessions.find((candidate) => candidate.token === token);
    if (session !== undefined) {
      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        return null;
      }
      return session;
    }

    if (payload.iss !== 'signup') {
      return null;
    }

    const user = db.users.find((candidate) => candidate.id === payload.sub);
    if (user === undefined) {
      return null;
    }

    const rebuilt: Session = {
      id: createId('ses', 16) as SessionId,
      userId: user.id,
      token,
      expiresAt: new Date(payload.exp * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.sessions.push(rebuilt);
    return rebuilt;
  },

  async getSessionById(sessionId: SessionId): Promise<Session | null> {
    await simulateLatency(20, 60);
    return getDb().sessions.find((session) => session.id === sessionId) ?? null;
  },
};

export interface HydrateAccountsInput {
  users: readonly User[];
  wallets: readonly Wallet[];
  credentials: Record<string, string>;
}

export const hydrateAccounts = ({ users: storedUsers, wallets: storedWallets, credentials }: HydrateAccountsInput): void => {
  for (const user of storedUsers) {
    upsertUser(user);
  }
  for (const wallet of storedWallets) {
    upsertWallet(wallet);
  }
  hydrateCredentials(credentials);
};
