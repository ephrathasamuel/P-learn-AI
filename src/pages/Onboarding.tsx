import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '@/services/user.service';
import type { AIPreferences } from '@/types';
import { BrainCircuit } from 'lucide-react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

export const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleComplete = async () => {
    setSaving(true);
    const aiPreferences: AIPreferences = { provider: 'ollama', model: 'qwen2.5-coder', teachingStyle: 'socratic', autoSuggestResources: true };
    await userService.createProfile({ name: name.trim() || 'Student', learningGoals: [], careerGoals: [], experienceLevel: 'beginner', preferredStudyMinutes: 60, preferredDifficulty: 'medium', preferredTechnologies: [], aiPreferences });
    navigate('/curriculum');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 max-w-md w-full">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-blue-600/20 rounded-lg"><BrainCircuit className="text-blue-400" size={28} /></div>
          <div><h1 className="text-2xl font-bold text-white">P-Learn AI</h1><p className="text-slate-400 text-sm">Your personal learning OS</p></div>
        </div>

        {step === 1 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">Welcome! Let's get started.</h2>
            <p className="text-slate-400 text-sm mb-6">First, what should I call you?</p>
            <label className="block text-sm font-medium text-slate-300 mb-2">Your name</label>
            <input type="text" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 mb-6 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alex" autoFocus />
            <button className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors" onClick={() => setStep(2)}>Continue →</button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">AI Setup</h2>
            <p className="text-slate-400 text-sm mb-4">P-Learn AI works best with a local Ollama model. You can set this up later in Settings.</p>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 mb-6 text-sm font-mono">
              <p className="text-slate-500 mb-1"># Install Ollama then run:</p>
              <p className="text-green-400">ollama run qwen2.5-coder</p>
            </div>
            <div className="flex gap-3">
              <button className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors" onClick={() => setStep(1)}>← Back</button>
              <button className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors" onClick={() => setStep(3)}>Skip for now</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-1">You're ready, {name || 'Student'}!</h2>
            <p className="text-slate-400 text-sm mb-6">Next, import your curriculum to create your personalized study plan.</p>
            <button className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2" onClick={handleComplete} disabled={saving}>
              {saving ? <LoadingSpinner size="sm" /> : null}
              {saving ? 'Setting up...' : 'Import my curriculum →'}
            </button>
          </div>
        )}

        <div className="flex gap-2 justify-center mt-6">
          {[1,2,3].map(s => <div key={s} className={`w-2 h-2 rounded-full transition-colors ${s === step ? 'bg-blue-500' : 'bg-slate-700'}`} />)}
        </div>
      </div>
    </div>
  );
};
export default Onboarding;
