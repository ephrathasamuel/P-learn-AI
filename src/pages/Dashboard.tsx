import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CalendarDays, Cpu, Zap, TrendingUp, MessageSquare } from 'lucide-react';
import { courseService } from '@/services/course.service';
import { useAppStore } from '@/stores/app.store';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import type { Course } from '@/types';

const TIPS = [
  'Consistency beats intensity. 30 focused minutes daily beats 4-hour weekend marathons.',
  'After studying, explain the concept as if teaching someone else. It reveals gaps instantly.',
  'Build something small with every new concept. Code you write sticks far better than code you read.',
  'The best developers Google constantly. Knowing what to search is the real skill.',
  'Every senior developer was once confused by the exact thing you\'re stuck on right now.',
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { isAIAvailable } = useAppStore();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const tip = TIPS[new Date().getDate() % TIPS.length];

  useEffect(() => {
    courseService.getActiveCourse().then(c => { setCourse(c ?? null); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><LoadingSpinner /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {!course ? (
        <div className="border-2 border-dashed border-slate-700 rounded-xl p-12 text-center">
          <BookOpen size={48} className="text-slate-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-slate-300 mb-2">No curriculum yet</h2>
          <p className="text-slate-500 mb-6">Import your curriculum to start your personalized learning journey.</p>
          <button onClick={() => navigate('/curriculum')} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">Import Curriculum →</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-white mb-1">{course.title}</h2>
            <p className="text-slate-500 text-sm mb-4">{course.provider}</p>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center"><p className="text-2xl font-bold text-blue-400">{course.totalModules}</p><p className="text-xs text-slate-500">Modules</p></div>
              <div className="text-center"><p className="text-2xl font-bold text-blue-400">{course.totalWeeks}</p><p className="text-xs text-slate-500">Weeks</p></div>
              <div className="text-center"><p className="text-2xl font-bold text-blue-400">{course.totalDays}</p><p className="text-xs text-slate-500">Days</p></div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => navigate('/today')} className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"><CalendarDays size={16} />Today's Plan</button>
              <button onClick={() => navigate('/curriculum')} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"><BookOpen size={16} />Curriculum</button>
              <button onClick={() => navigate('/tutor')} className="flex-1 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 rounded-lg text-sm font-medium flex items-center justify-center gap-2"><MessageSquare size={16} />AI Tutor</button>
            </div>
          </div>
          <div className="space-y-4">
            <div className={`p-4 border rounded-xl ${isAIAvailable ? 'bg-blue-500/5 border-blue-500/20' : 'bg-slate-900 border-slate-800'}`}>
              <div className="flex items-center gap-2 mb-1">
                <Cpu size={16} className={isAIAvailable ? 'text-blue-400' : 'text-slate-500'} />
                <span className="text-sm font-medium text-white">AI Tutor</span>
              </div>
              <p className="text-xs text-slate-500">{isAIAvailable ? 'Ollama is running. Your AI tutor is ready.' : 'Start Ollama to enable your AI tutor.'}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2"><Zap size={16} className="text-amber-400" /><span className="text-sm font-medium text-white">Tip of the day</span></div>
              <p className="text-xs text-slate-400 leading-relaxed">{tip}</p>
            </div>
            <button onClick={() => navigate('/jobs')} className="w-full p-4 bg-slate-900 border border-slate-800 rounded-xl text-left hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2 mb-1"><TrendingUp size={16} className="text-green-400" /><span className="text-sm font-medium text-white">Job Market</span></div>
              <p className="text-xs text-slate-500">See which skills employers are hiring for</p>
            </button>
          </div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <p className="text-slate-500 text-xs italic">💡 {tip}</p>
      </div>
    </div>
  );
};
export default Dashboard;
