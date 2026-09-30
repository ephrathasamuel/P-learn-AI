import { db } from '@/database/db';
import { generateId, now } from '@/utils/id';
import type { UserProfile } from '@/types';

export class UserService {
  async getProfile() { return db.users.toCollection().first(); }
  async hasProfile() { return (await db.users.count()) > 0; }
  async createProfile(data: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) {
    const profile: UserProfile = { ...data, id: generateId(), createdAt: now(), updatedAt: now() };
    await db.users.add(profile); return profile.id;
  }
  async updateProfile(id: string, changes: Partial<UserProfile>) {
    await db.users.update(id, { ...changes, updatedAt: now() });
  }
}
export const userService = new UserService();
