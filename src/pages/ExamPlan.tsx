import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { progressRepository } from '@/repositories/progress.repository';
import { studyDayRepository } from '@/repositories/study-day.repository';
import { addDays, localDate } from '@/services/cards.service';
import { daysBetween, planLessons } from '@/services/plan.service';
import { useAppStore } from '@/stores/app.store';

const KEY = 'plearn-exam-date';
const label = (date: string) => { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };

const ExamPlan = () => {
  const activeCourseId = useAppStore(s => s.activeCourseId);
  const today = localDate();
  const [examDate, setExamDate] = useState(() => localStorage.getItem(KEY) ?? addDays(today, 14));
  const [lessons, setLessons] = useState<string[] | null>(null);

  useEffect(() => {
    if (!activeCourseId) { setLessons([]); return; }
    Promise.all([studyDayRepository.getByCourse(activeCourseId), progressRepository.getCompleted(activeCourseId)]).then(([days, done]) => {
      const finished = new Set(done.map(p => p.dayId));
      setLessons(days.filter(d => !finished.has(d.id)).sort((a, b) => a.dayNumber - b.dayNumber).map(d => d.title));
    });
  }, [activeCourseId]);

  if (lessons === null) return <p className="p-6 text-slate-400">Loading your plan...</p>;
  const left = examDate ? daysBetween(today, examDate) : 0;
  const plan = examDate ? planLessons(lessons, today, examDate) : [];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <h1 className="text-3xl font-bold text-white">Exam plan</h1>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-wrap items-end justify-between gap-5">
        <div><label htmlFor="exam-date" className="block text-sm font-medium text-slate-300 mb-2">Exam date</label>
          <input id="exam-date" type="date" min={addDays(today, 1)} value={examDate} onChange={e => { setExamDate(e.target.value); localStorage.setItem(KEY, e.target.value); }} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2.5 text-white" /></div>
        {left > 0 && <p className="text-slate-300"><strong className="block text-4xl text-blue-400">{left}</strong>{left === 1 ? 'day' : 'days'} left</p>}
        {left > 0 && <p className="text-slate-300"><strong className="block text-4xl text-blue-400">{lessons.length}</strong>{lessons.length === 1 ? 'lesson' : 'lessons'} left</p>}
      </div>
      {!activeCourseId && <p className="text-slate-300">Import a course first. <Link to="/curriculum" className="text-blue-400 underline">Go to Curriculum</Link></p>}
      {left < 1 && <p role="alert" className="text-red-400">Choose a date after today.</p>}
      {activeCourseId && lessons.length === 0 && <p className="text-slate-300">You have finished every lesson. Review your cards until the exam.</p>}
      {plan.map(p => (
        <div key={p.date} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex gap-5">
          <p className="w-24 shrink-0 font-semibold text-blue-400">{p.date === today ? 'Today' : label(p.date)}</p>
          <div>{p.titles.map(t => <p key={t} className="text-white">{t}</p>)}</div>
        </div>
      ))}
      {plan.length > 0 && <p className="text-slate-400">Use the days between lessons to review your cards.</p>}
    </div>
  );
};
export default ExamPlan;
