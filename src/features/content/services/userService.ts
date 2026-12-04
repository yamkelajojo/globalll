import { getDb } from '@/db';
import type { FiatCode, User, UserId } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export interface ProfileUpdate {
  displayName: string;
  country: string;
  preferredFiat: FiatCode;
  locale: string;
}

export interface ListMembersOptions {
  excludeUserId?: UserId;
}

export const userService = {
  async getUserById(id: UserId): Promise<User | null> {
    await simulateLatency(60, 160);
    return getDb().users.find((user) => user.id === id) ?? null;
  },

  async getUserByEmail(email: string): Promise<User | null> {
    await simulateLatency(60, 160);
    const normalized = email.trim().toLowerCase();
    return getDb().users.find((user) => user.email.toLowerCase() === normalized) ?? null;
  },

  async listMembers(options: ListMembersOptions = {}): Promise<User[]> {
    await simulateLatency(80, 200);
    return getDb().users.filter((user) => user.id !== options.excludeUserId);
  },

  async updateProfile(userId: UserId, update: ProfileUpdate): Promise<User | null> {
    await simulateLatency();
    const user = getDb().users.find((candidate) => candidate.id === userId);
    if (user === undefined) {
      return null;
    }
    user.displayName = update.displayName.trim();
    user.country = update.country;
    user.preferredFiat = update.preferredFiat;
    user.locale = update.locale;
    return user;
  },
};
