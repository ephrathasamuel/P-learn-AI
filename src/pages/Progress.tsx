import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/stores/app.store';
import { courseService } from '@/services/course.service';
import { progressRepository } from '@/repositories/progress.repository';
import { todayService } from '@/services/today.service';
import type { Course, CourseModule, StudyDay, DayProgress } from '@/types';

interface ProgressData {
  course: Course;
  modules: CourseModule[];
  days: StudyDay[];
  progresses: DayProgress[];
  streak: number;
}

export function Progress() {
  const activeCourseId = useAppStore(s => s.activeCourseId);
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!activeCourseId) {
        setLoading(false);
        return;
      }
      try {
        const hierarchy = await courseService.getCourseWithHierarchy(activeCourseId);
        if (hierarchy) {
          const progresses = await progressRepository.getByCourse(activeCourseId);
          const streakObj = await todayService.getStreak('default-user');
          setData({
            course: hierarchy.course,
            modules: hierarchy.modules,
            days: hierarchy.days,
            progresses,
            streak: streakObj?.currentStreak || 0
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [activeCourseId]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (!activeCourseId || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <h2 className="text-2xl font-bold mb-4">No Active Course</h2>
        <p className="text-slate-400 mb-8 max-w-md">You need to import a curriculum or set an active course to see your progress.</p>
        <Link to="/curriculum" className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
          Go to Curriculum
        </Link>
      </div>
    );
  }

  const { course, modules, days, progresses, streak } = data;
  
  const completedDays = progresses.filter(p => p.isCompleted).length;
  const totalDays = course.totalDays || days.length;
  const overallPercent = totalDays > 0 ? (completedDays / totalDays) * 100 : 0;
  const totalMinutes = progresses.reduce((acc, p) => acc + (p.timeSpentMinutes || 0), 0);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  // Recent activity: last 7 completed days
  const recentDays = progresses
    .filter(p => p.isCompleted && p.completedAt)
    .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime())
    .slice(0, 7)
    .map(p => {
      const day = days.find(d => d.id === p.dayId);
      return {
        id: p.id,
        date: p.completedAt!,
        title: day ? `Day ${day.dayNumber}: ${day.topic}` : 'Unknown Day'
      };
    });

  return (
    <div className="flex h-full flex-col gap-6 p-6 overflow-y-auto">
      <header className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
        <h1 className="text-2xl font-bold text-white mb-2">Progress Overview</h1>
        <p className="text-slate-400">{course.title}</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Overall Completion</div>
          <div className="text-3xl font-bold text-white">{Math.round(overallPercent)}%</div>
          <div className="mt-4 h-2 w-full rounded-full bg-slate-700 overflow-hidden">
            <div className="h-full bg-blue-500" style={{ width: `${overallPercent}%` }} />
          </div>
        </div>
        
        <div className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Days Completed</div>
          <div className="text-3xl font-bold text-white">{completedDays} / {totalDays}</div>
        </div>
        
        <div className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Total Study Time</div>
          <div className="text-3xl font-bold text-white">{hours}h {minutes}m</div>
        </div>
        
        <div className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <div className="text-sm text-slate-400 mb-1">Current Streak</div>
          <div className="text-3xl font-bold text-white">{streak} days</div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-6">Module Breakdown</h2>
          <div className="space-y-6">
            {modules.sort((a, b) => a.order - b.order).map(mod => {
              const modDays = days.filter(d => d.moduleId === mod.id);
              const modTotalDays = modDays.length;
              if (modTotalDays === 0) return null;
              
              const modCompletedDays = progresses.filter(p => p.isCompleted && modDays.some(d => d.id === p.dayId)).length;
              const modPercent = (modCompletedDays / modTotalDays) * 100;
              
              return (
                <div key={mod.id}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-200">{mod.title}</span>
                    <span className="text-slate-400">{Math.round(modPercent)}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                    <div className="h-full bg-indigo-500" style={{ width: `${modPercent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="w-full lg:w-96 rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
          <h2 className="text-xl font-semibold text-white mb-6">Recent Activity</h2>
          {recentDays.length === 0 ? (
            <p className="text-slate-400 text-center py-4">No activity yet. Start studying!</p>
          ) : (
            <ul className="space-y-4">
              {recentDays.map((activity, idx) => (
                <li key={activity.id} className="relative flex gap-4 pb-4">
                  {idx !== recentDays.length - 1 && (
                    <div className="absolute left-2.5 top-8 bottom-0 w-px bg-slate-700"></div>
                  )}
                  <div className="relative z-10 w-5 h-5 rounded-full bg-green-500 flex-shrink-0 mt-1 border-4 border-slate-800"></div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{activity.title}</p>
                    <p className="text-xs text-slate-400">{new Date(activity.date).toLocaleDateString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default Progress;
