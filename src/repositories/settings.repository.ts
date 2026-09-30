import { db } from '@/database/db';
import type { AppSettings } from '@/types';
const SETTINGS_ID = 'app-settings';
export class SettingsRepository {
  async get() { return db.settings.get(SETTINGS_ID); }
  async save(settings: AppSettings) { await db.settings.put({ ...settings, id: SETTINGS_ID }); }
  async update(changes: Partial<AppSettings>) { await db.settings.update(SETTINGS_ID, { ...changes, updatedAt: new Date().toISOString() }); }
}
export const settingsRepository = new SettingsRepository();
