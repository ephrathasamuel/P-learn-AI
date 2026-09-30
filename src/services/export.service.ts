import { db } from '../database/db';

export interface ExportData {
  version: string;
  exportedAt: string;
  courses: unknown[];
  modules: unknown[];
  weeks: unknown[];
  studyDays: unknown[];
  tasks: unknown[];
  skills: unknown[];
  dayProgress: unknown[];
  notes: unknown[];
  settings: unknown[];
}

class ExportService {
  async exportAllData(): Promise<ExportData> {
    const [courses, modules, weeks, studyDays, tasks, skills, dayProgress, notes, settings] = await Promise.all([
      db.courses.toArray(),
      db.modules.toArray(),
      db.weeks.toArray(),
      db.studyDays.toArray(),
      db.tasks.toArray(),
      db.skills.toArray(),
      db.dayProgress.toArray(),
      db.notes.toArray(),
      db.settings.toArray(),
    ]);
    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      courses, modules, weeks, studyDays, tasks, skills, dayProgress, notes, settings,
    };
  }

  downloadExport(data: ExportData): void {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `p-learn-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async importData(jsonText: string): Promise<{ success: boolean; message: string }> {
    try {
      const data: ExportData = JSON.parse(jsonText);
      if (!data.version || !data.courses) {
        return { success: false, message: 'Invalid backup file format.' };
      }
      await db.transaction('rw', [
        db.courses, db.modules, db.weeks, db.studyDays,
        db.tasks, db.skills, db.dayProgress, db.notes, db.settings,
      ], async () => {
        await db.courses.clear(); await db.courses.bulkAdd(data.courses as never[]);
        await db.modules.clear(); await db.modules.bulkAdd(data.modules as never[]);
        await db.weeks.clear(); await db.weeks.bulkAdd(data.weeks as never[]);
        await db.studyDays.clear(); await db.studyDays.bulkAdd(data.studyDays as never[]);
        await db.tasks.clear(); await db.tasks.bulkAdd(data.tasks as never[]);
        await db.skills.clear(); await db.skills.bulkAdd(data.skills as never[]);
        await db.dayProgress.clear(); await db.dayProgress.bulkAdd(data.dayProgress as never[]);
        await db.notes.clear(); await db.notes.bulkAdd(data.notes as never[]);
        await db.settings.clear(); await db.settings.bulkAdd(data.settings as never[]);
      });
      return { success: true, message: `Data imported successfully from backup (${data.exportedAt}).` };
    } catch (err) {
      return { success: false, message: `Import failed: ${String(err)}` };
    }
  }
}

export const exportService = new ExportService();
