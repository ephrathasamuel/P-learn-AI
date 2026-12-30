import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/app.store';
import { studyDayRepository } from '@/repositories/study-day.repository';
import { progressRepository } from '@/repositories/progress.repository';
import { courseRepository } from '@/repositories/course.repository';
import type { StudyDay, DayProgress, Course } from '@/types';
import { todayService } from '@/services/today.service';

export function Calendar() {
  const activeCourseId = useAppStore((state) => state.activeCourseId);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState<Course | null>(null);
  const [days, setDays] = useState<StudyDay[]>([]);
  const [progress, setProgress] = useState<Record<string, DayProgress>>({});
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [selectedDay, setSelectedDay] = useState<StudyDay | null>(null);
  const [todayDayId, setTodayDayId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeCourseId) {
      setLoading(false);
      return;
    }

    const loadData = async () => {
      setLoading(true);
      try {
        const c = await courseRepository.getById(activeCourseId);
        if (c) setCourse(c);

        const allDays = await studyDayRepository.getByCourse(activeCourseId);
        setDays(allDays);

        const allProgress = await progressRepository.getByCourse(activeCourseId);
        const progressMap = allProgress.reduce((acc, p) => {
          acc[p.dayId] = p;
          return acc;
        }, {} as Record<string, DayProgress>);
        setProgress(progressMap);

        const todayData = await todayService.getTodayData(activeCourseId);
        if (todayData.day) {
          setTodayDayId(todayData.day.id);
        }

      } catch (err) {
        console.error('Failed to load calendar data', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [activeCourseId]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (!activeCourseId || !course) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <h2 className="text-2xl font-bold mb-4">No Active Course</h2>
        <p className="text-slate-400 mb-8 max-w-md">Import a curriculum or select an active course to see your calendar.</p>
        <button onClick={() => navigate('/curriculum')} className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
          Go to Curriculum
        </button>
      </div>
    );
  }

  // Generate calendar grid
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  // Starting day of the week (0 = Sunday, 1 = Monday, etc.)
  // We want Monday = 0, Sunday = 6 for our grid
  const startDayOffset = (firstDay.getDay() + 6) % 7; 
  
  const daysInMonth = lastDay.getDate();
  const totalCells = Math.ceil((daysInMonth + startDayOffset) / 7) * 7;
  
  // Create a mapping from virtual date string (YYYY-MM-DD) to StudyDay
  // Day 1 = course.importedAt (or today if none)
  const courseStartDate = new Date(course.importedAt || new Date().toISOString());
  courseStartDate.setHours(0, 0, 0, 0);

  const virtualDateMap = new Map<string, StudyDay>();
  days.forEach((day) => {
    const d = new Date(courseStartDate);
    d.setDate(d.getDate() + (day.dayNumber - 1));
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    virtualDateMap.set(dateStr, day);
  });

  const cells = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNumber = i - startDayOffset + 1;
    const isCurrentMonth = dayNumber > 0 && dayNumber <= daysInMonth;
    
    let cellDateStr = '';
    let studyDayForCell: StudyDay | undefined;
    
    if (isCurrentMonth) {
      cellDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
      studyDayForCell = virtualDateMap.get(cellDateStr);
    }
    
    cells.push({
      date: isCurrentMonth ? dayNumber : null,
      studyDay: studyDayForCell,
      isCurrentMonth
    });
  }

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="flex flex-col h-full gap-6 p-6">
      <header className="rounded-lg bg-slate-800 p-6 shadow-sm border border-slate-700 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Study Calendar</h1>
          <p className="text-slate-400">Course: {course.title}</p>
        </div>
        <div className="flex items-center gap-4 bg-slate-900 rounded-lg p-2 border border-slate-700">
          <button onClick={handlePrevMonth} className="p-2 hover:bg-slate-800 rounded-md text-slate-300">
            &larr;
          </button>
          <span className="font-semibold text-white min-w-[120px] text-center">
            {monthNames[month]} {year}
          </span>
          <button onClick={handleNextMonth} className="p-2 hover:bg-slate-800 rounded-md text-slate-300">
            &rarr;
          </button>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        <div className="flex-1 bg-slate-800 rounded-lg p-6 border border-slate-700 shadow-sm flex flex-col">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <div key={day} className="text-center font-medium text-slate-400 text-sm py-2">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 flex-1">
            {cells.map((cell, i) => {
              const day = cell.studyDay;
              const p = day ? progress[day.id] : null;
              
              let bgColor = 'bg-slate-900';
              let borderColor = 'border-slate-800';
              let textColor = 'text-slate-500';
              
              if (day) {
                if (p?.isCompleted) {
                  bgColor = 'bg-green-900/30';
                  borderColor = 'border-green-800';
                  textColor = 'text-green-400';
                } else if (day.id === todayDayId) {
                  bgColor = 'bg-blue-900/30';
                  borderColor = 'border-blue-500';
                  textColor = 'text-blue-400';
                } else {
                  bgColor = 'bg-slate-700/50';
                  borderColor = 'border-slate-600';
                  textColor = 'text-slate-300';
                }
              }

              return (
                <div 
                  key={i} 
                  onClick={() => day && setSelectedDay(day)}
                  className={`min-h-[80px] p-2 border rounded-md relative ${cell.isCurrentMonth ? bgColor : 'bg-slate-900/50 border-transparent'} ${borderColor} ${day ? 'cursor-pointer hover:brightness-125 transition-all' : ''} ${day && selectedDay?.id === day.id ? 'ring-2 ring-blue-500' : ''}`}
                >
                  {cell.date && (
                    <span className={`text-xs font-medium absolute top-2 right-2 ${textColor}`}>
                      {cell.date}
                    </span>
                  )}
                  {day && (
                    <div className="mt-4 flex flex-col gap-1">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded-sm inline-block w-fit ${p?.isCompleted ? 'bg-green-800/50' : (day.id === todayDayId ? 'bg-blue-800/50' : 'bg-slate-600')}`}>
                        Day {day.dayNumber}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate w-full block" title={day.topic}>
                        {day.topic}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {selectedDay && (
          <div className="w-full lg:w-80 bg-slate-800 rounded-lg p-6 border border-slate-700 shadow-sm flex flex-col gap-6 h-fit">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Day {selectedDay.dayNumber}</h2>
              <p className="text-lg text-slate-300 mb-4">{selectedDay.topic}</p>
              
              {selectedDay.description && (
                <p className="text-sm text-slate-400 mb-4 line-clamp-3">{selectedDay.description}</p>
              )}

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Status</span>
                  <span className="font-medium text-white">
                    {progress[selectedDay.id]?.isCompleted ? 'Completed' : (selectedDay.id === todayDayId ? 'Today' : 'Upcoming')}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Tasks</span>
                  <span className="font-medium text-white">
                    {progress[selectedDay.id]?.completedTaskCount || 0} / {progress[selectedDay.id]?.totalTaskCount || 0}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Time Spent</span>
                  <span className="font-medium text-white">
                    {progress[selectedDay.id]?.timeSpentMinutes || 0} min
                  </span>
                </div>
                {progress[selectedDay.id]?.quizScore !== null && progress[selectedDay.id]?.quizScore !== undefined && (
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Quiz Score</span>
                    <span className="font-medium text-white">
                      {progress[selectedDay.id].quizScore}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            {selectedDay.id === todayDayId ? (
              <button 
                onClick={() => navigate('/today')}
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium transition-colors"
              >
                Go to Today
              </button>
            ) : progress[selectedDay.id]?.isCompleted ? (
              <div className="text-center p-3 bg-green-900/30 border border-green-800 rounded-md text-green-400 text-sm">
                This day is completed
              </div>
            ) : (
              <div className="text-center p-3 bg-slate-700/50 rounded-md text-slate-400 text-sm">
                Complete previous days to unlock
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Calendar;
