import { useState } from 'react';
import { dailyLessonService, type DayResult } from '@/services/daily-lesson.service';
import { useDailyStore } from '@/stores/daily.store';

const DAYS = 30;

// Invented students for the demo. x = right, o = wrong, . = no answer.
const SAMPLE_CLASS: { name: string; days: string }[] = [
  { name: 'Hana', days: 'xxoxxxxxxxxx.xxxxxoxxxxxxxxxxx' },
  { name: 'Dawit', days: 'xxoxoxxx.xxxoxxxxxxoxx.xxxxxxx' },
  { name: 'Meron', days: 'xxxxxxxxxxoxxxxxxxxxxxxxxoxxxx' },
  { name: 'Yonas', days: '..x.o...x..o....x...o..x...x..' },
  { name: 'Sara', days: 'oxoox.oxoooxoxo.oxooxoxoxoxoxo' },
  { name: 'Abel', days: 'x.xxoxxxoxxx.xxoxxxxoxxx.xxxox' },
];

const RESULT: Record<string, DayResult> = { x: 'right', o: 'wrong', '.': null };
const LABEL = { right: 'right', wrong: 'wrong', none: 'no answer' };

const summarise = (name: string, results: DayResult[]) => {
  const answered = results.filter(r => r !== null).length;
  const right = results.filter(r => r === 'right').length;
  return { name, results, answered, right, percent: answered ? Math.round((right / answered) * 100) : null };
};

const ClassProgress = () => {
  const daily = useDailyStore(s => s.daily);
  const [day, setDay] = useState(12);

  const students = SAMPLE_CLASS.map(s =>
    summarise(s.name, Array.from({ length: DAYS }, (_, i) => (i < day ? RESULT[s.days[i]] : null))));
  const you = summarise('You', dailyLessonService.results(daily, DAYS));

  const answered = students.reduce((n, s) => n + s.answered, 0);
  const right = students.reduce((n, s) => n + s.right, 0);
  const stats = [
    { value: `${students.filter(s => s.results[day - 1] !== null).length} of ${students.length}`, label: `answered on day ${day}` },
    { value: String(answered), label: 'questions answered so far' },
    { value: answered ? `${Math.round((right / answered) * 100)}%` : '–', label: 'answered right' },
  ];
  const quiet = (s: { answered: number }) => s.answered < day * 0.6;
  const needHelp = day < 5 ? [] : students.filter(s => quiet(s) || (s.percent ?? 0) < 60);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Class progress</h1>
        <p className="text-slate-400 mt-1">Sample class with invented students. The “You” row uses your own daily lesson answers.</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {stats.map(s => (
          <div key={s.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-2xl md:text-4xl font-bold text-blue-400">{s.value}</p>
            <p className="text-sm text-slate-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div>
        <label htmlFor="class-day" className="block text-sm font-medium text-slate-300">Sample class on day {day}</label>
        <input id="class-day" type="range" min={1} max={DAYS} value={day} onChange={e => setDay(Number(e.target.value))} className="w-full h-11 accent-blue-500" />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-x-auto scrollbar-thin">
        <div className="min-w-[720px] space-y-3">
          {[you, ...students].map(s => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span className="w-16 shrink-0 text-sm text-slate-200">{s.name}</span>
              {s.results.map((r, i) => (
                <span key={i} title={`Day ${i + 1}: ${LABEL[r ?? 'none']}`}
                  className={`flex-1 aspect-square rounded-full border-2 ${r === 'right' ? 'bg-amber-400 border-amber-400' : r === 'wrong' ? 'bg-blue-400 border-blue-400' : 'border-slate-600'}`} />
              ))}
              <span className="w-12 shrink-0 text-right text-sm font-semibold text-slate-200">{s.percent === null ? '–' : `${s.percent}%`}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-sm text-slate-400">Amber is right, blue is wrong, and an empty circle is no answer.</p>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-lg font-semibold text-white mb-2">Who needs help</h2>
        {day < 5 && <p className="text-slate-400">This list starts on day 5, when there are enough answers.</p>}
        {day >= 5 && needHelp.length === 0 && <p className="text-slate-400">No one right now.</p>}
        {needHelp.map(s => (
          <p key={s.name} className="text-slate-300">
            <strong className="text-white">{s.name}</strong>{' '}
            {quiet(s) ? `answered on only ${s.answered} of ${day} days.` : `answers often, but only ${s.percent}% are right.`}
          </p>
        ))}
      </div>
    </div>
  );
};
export default ClassProgress;
