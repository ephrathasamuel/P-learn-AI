import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { todayService, TodayData } from '@/services/today.service';
import { useAppStore } from '@/stores/app.store';

export function Today() {
  const navigate = useNavigate();
  const activeCourseId = useAppStore((state) => state.activeCourseId);
  const [data, setData] = useState<TodayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeToLog, setTimeToLog] = useState<string>('');
  const [isLogging, setIsLogging] = useState(false);

  const loadData = async () => {
    if (!activeCourseId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const todayData = await todayService.getTodayData(activeCourseId);
      setData(todayData);
    } catch (error) {
      console.error('Failed to load today data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeCourseId]);

  const handleToggleTask = async (taskId: string, isCompleted: boolean) => {
    if (!data?.day || !activeCourseId) return;
    
    // Optimistic update
    setData(prev => {
      if (!prev) return prev;
      const updatedTasks = prev.tasks.map(t => 
        t.id === taskId 
          ? { ...t, status: isCompleted ? 'not_started' as const : 'completed' as const } 
          : t
      );
      const completedCount = updatedTasks.filter(t => t.status === 'completed').length;
      return {
        ...prev,
        tasks: updatedTasks,
        progress: prev.progress ? {
          ...prev.progress,
          completedTaskCount: completedCount,
          completionPercentage: updatedTasks.length > 0 ? (completedCount / updatedTasks.length) * 100 : 0
        } : prev.progress
      };
    });

    try {
      if (isCompleted) {
        await todayService.markTaskIncomplete(taskId, data.day.id, activeCourseId);
      } else {
        await todayService.markTaskComplete(taskId, data.day.id, activeCourseId);
        // Stay on the finished day so its quiz can be taken.
        const isLastTask = data.tasks.every(t => t.id === taskId || t.status === 'completed');
        if (isLastTask) return;
      }
      await loadData();
    } catch (e) {
      console.error(e);
      await loadData(); // revert on failure
    }
  };

  const handleLogTime = async (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = parseInt(timeToLog, 10);
    if (isNaN(minutes) || minutes <= 0 || minutes > 480) return;
    
    if (!data?.day || !activeCourseId) return;

    try {
      await todayService.logStudyTime(data.day.id, activeCourseId, minutes);
      setTimeToLog('');
      setIsLogging(false);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSkipDay = async () => {
    // A finished day is already saved, so only the next day needs loading.
    if (data?.tasks.length && data.tasks.every(t => t.status === 'completed')) {
      await loadData();
      return;
    }
    if (!activeCourseId) return;
    try {
      await todayService.skipToNextDay(activeCourseId);
      await loadData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (!activeCourseId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <h2 className="text-2xl font-bold mb-4">Welcome to P-learn</h2>
        <p className="text-slate-400 mb-8 max-w-md">You haven't selected an active course yet. Import a curriculum to get started with your daily study plan.</p>
        <Link to="/curriculum" className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
          Go to Curriculum
        </Link>
      </div>
    );
  }

  if (!data?.day) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <h2 className="text-3xl font-bold mb-4">You've completed all days! 🎉</h2>
        <p className="text-slate-400 mb-8">Congratulations on finishing your course!</p>
        <Link to="/progress" className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
          View Progress
        </Link>
      </div>
    );
  }

  const { day, tasks, progress, course, dayNumber, currentStreak } = data;
  const progressPercent = progress?.completionPercentage || 0;
  const completedTaskCount = progress?.completedTaskCount || 0;

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <header className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
        <h1 className="text-2xl font-bold text-white mb-2">Today — Day {dayNumber}: {day.topic}</h1>
        <p className="text-slate-400">
          Course: {course?.title || 'Unknown Course'}
        </p>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        <div className="flex-1 flex flex-col gap-4">
          <h2 className="text-xl font-semibold text-slate-200">Tasks</h2>
          <div className="rounded-lg bg-slate-800 shadow-sm border border-slate-700 overflow-hidden flex-1 overflow-y-auto">
            <ul className="divide-y divide-slate-700">
              {tasks.map(task => {
                const isCompleted = task.status === 'completed';
                return (
                  <li 
                    key={task.id} 
                    className="flex items-start gap-4 p-4 hover:bg-slate-750 transition-colors cursor-pointer group"
                    onClick={() => handleToggleTask(task.id, isCompleted)}
                  >
                    <div className="mt-1 flex-shrink-0">
                      <div className={`h-6 w-6 rounded-md border flex items-center justify-center transition-colors ${
                        isCompleted ? 'bg-green-500 border-green-500 text-white' : 'border-slate-500 text-transparent group-hover:border-slate-400'
                      }`}>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-base font-medium ${isCompleted ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-1 text-sm text-slate-400">{task.description}</p>
                      )}
                    </div>
                  </li>
                );
              })}
              {tasks.length === 0 && (
                <li className="p-8 text-center text-slate-500">No tasks for today.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="w-full lg:w-80 flex flex-col gap-6">
          <div className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700">
            <h2 className="text-lg font-semibold text-slate-200 mb-4">Progress</h2>
            
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">{completedTaskCount}/{tasks.length} tasks complete</span>
                <span className="text-slate-200 font-medium">{Math.round(progressPercent)}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                <div 
                  className="h-full bg-blue-500 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-lg">⏱️</div>
                <div>
                  <div className="text-sm text-slate-400">Time Logged</div>
                  <div className="font-medium text-slate-200">{progress?.timeSpentMinutes || 0} min</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-lg">🔥</div>
                <div>
                  <div className="text-sm text-slate-400">Current Streak</div>
                  <div className="font-medium text-slate-200">{currentStreak} days</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-lg">📅</div>
                <div>
                  <div className="text-sm text-slate-400">Course Progress</div>
                  <div className="font-medium text-slate-200">Day {dayNumber} of {data.totalDays}</div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-700">
              {isLogging ? (
                <form onSubmit={handleLogTime} className="flex gap-2">
                  <input
                    type="number"
                    min="1"
                    max="480"
                    value={timeToLog}
                    onChange={(e) => setTimeToLog(e.target.value)}
                    placeholder="Min"
                    className="w-20 rounded-md bg-slate-900 border border-slate-600 px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="flex-1 rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsLogging(false)}
                    className="rounded-md bg-slate-700 px-3 py-2 text-sm font-medium text-white hover:bg-slate-600"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setIsLogging(true)}
                  className="w-full rounded-md bg-slate-700 px-4 py-2 font-medium text-white hover:bg-slate-600 transition-colors"
                >
                  + Log Study Time
                </button>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-700">
              <button 
                disabled={completedTaskCount < tasks.length}
                onClick={() => navigate(`/quiz/${day.id}`)}
                className={`w-full rounded-md px-4 py-2 font-medium transition-colors mb-4 ${
                  completedTaskCount === tasks.length 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                {completedTaskCount === tasks.length ? "Take Today's Quiz" : "Complete all tasks first"}
              </button>
              
              <div className="text-center">
                <button 
                  onClick={handleSkipDay}
                  className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                >
                  {tasks.length > 0 && completedTaskCount === tasks.length ? 'Go to Next Day' : 'Skip to Next Day'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Today;
