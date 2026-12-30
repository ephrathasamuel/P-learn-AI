import { useEffect, useState } from 'react';
import { userService } from '@/services/user.service';
import { settingsRepository } from '@/repositories/settings.repository';
import { aiService } from '@/ai/ai-service';
import type { UserProfile, AppSettings } from '@/types';
import { Eye, EyeOff, Save, Check, Download, Upload } from 'lucide-react';
import { exportService } from '@/services/export.service';

const Settings = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [aiStatus, setAiStatus] = useState<'checking' | 'ready' | 'offline' | 'none'>('none');
  const [saved, setSaved] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [importMessage, setImportMessage] = useState('');

  useEffect(() => {
    const loadData = async () => {
      const p = await userService.getProfile();
      if (p) setProfile(p);
      const s = await settingsRepository.get();
      if (s) {
        setSettings(s);
      } else {
        const defaults: AppSettings = {
          id: 'app-settings', theme: 'light', activeCourseId: null, youtubeApiKey: null,
          ollamaBaseUrl: 'http://localhost:11434', ollamaModel: 'qwen2.5-coder',
          notificationsEnabled: false, dailyReminderTime: null, updatedAt: new Date().toISOString(),
        };
        await settingsRepository.save(defaults);
        setSettings(defaults);
      }
    };
    loadData();
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (!profile) return;
    const { name, value } = e.target;
    setProfile({
      ...profile,
      [name]: name === 'preferredStudyMinutes' ? parseInt(value) || 0 : value
    });
  };

  const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!settings) return;
    setSettings({
      ...settings,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = async () => {
    if (profile) {
      await userService.updateProfile(profile.id, {
        name: profile.name,
        experienceLevel: profile.experienceLevel,
        preferredStudyMinutes: profile.preferredStudyMinutes
      });
    }
    if (settings) {
      await settingsRepository.update({
        ollamaBaseUrl: settings.ollamaBaseUrl,
        ollamaModel: settings.ollamaModel,
        youtubeApiKey: settings.youtubeApiKey
      });
      aiService.configure(settings.ollamaBaseUrl, settings.ollamaModel);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleExport = async () => {
    setIsExporting(true);
    const data = await exportService.exportAllData();
    exportService.downloadExport(data);
    setIsExporting(false);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = await exportService.importData(text);
    setImportMessage(result.message);
    if (result.success) setTimeout(() => window.location.reload(), 1500);
  };

  const testConnection = async () => {
    if (!settings) return;
    setAiStatus('checking');
    aiService.configure(settings.ollamaBaseUrl, settings.ollamaModel);
    const ok = await aiService.checkAvailability();
    setAiStatus(ok ? 'ready' : 'offline');
  };

  if (!profile || !settings) {
    return <div className="p-6 text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="p-6 max-w-3xl mx-auto pb-20">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Settings</h1>
          <p className="text-slate-400 text-sm">Manage your profile, AI, and integrations.</p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          {saved ? <Check size={18} /> : <Save size={18} />}
          <span>{saved ? 'Saved' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="space-y-6">
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Profile</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Display Name</label>
              <input
                type="text"
                name="name"
                value={profile.name}
                onChange={handleProfileChange}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Experience Level</label>
                <select
                  name="experienceLevel"
                  value={profile.experienceLevel}
                  onChange={handleProfileChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Daily Study Goal (min)</label>
                <input
                  type="number"
                  name="preferredStudyMinutes"
                  value={profile.preferredStudyMinutes}
                  onChange={handleProfileChange}
                  min="15" max="240"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-white">AI Configuration</h2>
            {aiStatus !== 'none' && (
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${aiStatus === 'ready' ? 'bg-green-500/10 text-green-400' : aiStatus === 'offline' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'}`}>
                {aiStatus === 'ready' ? 'AI Ready' : aiStatus === 'offline' ? 'AI Offline' : 'Checking...'}
              </span>
            )}
          </div>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Ollama Base URL</label>
              <input
                type="text"
                name="ollamaBaseUrl"
                value={settings.ollamaBaseUrl}
                onChange={handleSettingsChange}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Ollama Model</label>
              <input
                type="text"
                name="ollamaModel"
                value={settings.ollamaModel}
                onChange={handleSettingsChange}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <button
              onClick={testConnection}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors text-sm"
            >
              Test Connection
            </button>
          </div>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">YouTube API Key</h2>
          <div className="space-y-4">
            <p className="text-sm text-slate-400">
              Get a free API key at console.developers.google.com → Create Project → Enable YouTube Data API v3 → Credentials → API Key
            </p>
            <div className="relative">
              <input
                type={showApiKey ? "text" : "password"}
                name="youtubeApiKey"
                value={settings.youtubeApiKey || ''}
                onChange={handleSettingsChange}
                placeholder="AIzaSy..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-4 py-2 pr-10 text-white focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-300"
              >
                {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button
              onClick={() => {
                setSettings({ ...settings, youtubeApiKey: '' });
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors text-sm"
            >
              Clear Key
            </button>
          </div>
        </section>

        <section className="rounded-xl bg-slate-900 border border-slate-800 p-6">
          <h2 className="text-lg font-semibold text-white mb-1">Data Management</h2>
          <p className="text-sm text-slate-500 mb-6">Export your study data as a backup or import a previous backup.</p>
          
          <div className="mb-6">
            <h3 className="text-sm font-medium text-slate-300 mb-2">Export Data</h3>
            <p className="text-xs text-slate-500 mb-3">Download all your courses, progress, notes, and skills as a JSON backup file.</p>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
            >
              <Download size={16} />
              {isExporting ? 'Exporting...' : 'Download Backup'}
            </button>
          </div>
          
          <div>
            <h3 className="text-sm font-medium text-slate-300 mb-2">Import Data</h3>
            <p className="text-xs text-slate-500 mb-3">Restore from a backup file. This will overwrite all current data.</p>
            <label className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg text-sm font-medium cursor-pointer transition-colors w-fit">
              <Upload size={16} />
              Choose Backup File
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>
            {importMessage && (
              <p className={`mt-3 text-sm ${importMessage.startsWith('Data imported') ? 'text-green-400' : 'text-red-400'}`}>
                {importMessage}
              </p>
            )}
          </div>
        </section>

        <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">About</h2>
          <div className="space-y-2 text-sm text-slate-400">
            <p><strong className="text-slate-300">App version:</strong> 0.1.0</p>
            <p><strong className="text-slate-300">Tech stack:</strong> React 18, TypeScript, Dexie/IndexedDB, Vite, Tailwind CSS, Ollama</p>
            <div className="pt-4 flex gap-4">
              <a href="#" className="text-blue-400 hover:text-blue-300 transition-colors">GitHub Repository</a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Settings;
