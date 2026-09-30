import { db } from '@/database/db';
import type { VideoResource, ID } from '@/types';

export class VideoRepository {
  async getByDay(dayId: ID) { return db.videoResources.where('dayId').equals(dayId).toArray(); }
  
  async getCached(dayId: ID, maxAgeHours = 24) {
    const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
    return db.videoResources
      .where('dayId')
      .equals(dayId)
      .filter(v => v.cachedAt > cutoff)
      .toArray();
  }
  
  async create(entity: VideoResource) { 
    await db.videoResources.add(entity); 
    return entity.id; 
  }
  
  async deleteByDay(dayId: ID) { 
    await db.videoResources.where('dayId').equals(dayId).delete(); 
  }
  
  async clearOldCache(maxAgeHours = 24 * 7) {
    const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
    await db.videoResources.filter(v => v.cachedAt < cutoff).delete();
  }
}
export const videoRepository = new VideoRepository();
