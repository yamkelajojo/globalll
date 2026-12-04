import { getDb } from '@/db';
import type { MediaCategory, MediaContent } from '@/db/schema';
import { simulateLatency } from '@/lib/utils/sleep';

export const mediaService = {
  async listMedia(category?: MediaCategory): Promise<MediaContent[]> {
    await simulateLatency(80, 200);
    return getDb().media.filter((item) => category === undefined || item.category === category);
  },

  async getMedia(id: MediaContent['id']): Promise<MediaContent | null> {
    await simulateLatency(40, 120);
    return getDb().media.find((item) => item.id === id) ?? null;
  },
};
