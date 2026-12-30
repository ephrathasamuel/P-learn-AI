import { useEffect, useRef } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { DAILY_TOPICS } from '@/data/daily-lessons';
import { dailyLessonService, RETURN_AFTER_DAYS } from '@/services/daily-lesson.service';
import { useDailyStore } from '@/stores/daily.store';

const bubble = 'max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-slate-800 px-4 py-3 text-slate-100';

const DailyLesson = () => {
  const { daily, chooseTopic, answer, nextDay } = useDailyStore();
  const chatRef = useRef<HTMLDivElement>(null);
  const today = dailyLessonService.current(daily);
  const todayResult = dailyLessonService.result(daily, today);
  const finished = today.lessonIndex === null;

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [daily]);

  let status = 'Read the lesson, then choose an answer.';
  if (finished) status = 'Topic finished. Choose another topic to continue.';
  else if (todayResult === 'right') status = 'Learned one thing. Go to the next day for more.';
  else if (todayResult === 'wrong') status = `Saved for later. This question returns on day ${today.day + RETURN_AFTER_DAYS}.`;
  else if (today.returnedFromDay !== null) status = `You missed this on day ${today.returnedFromDay}. Here is another try.`;

  return (
    <div className="p-6 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <div className="space-y-5">
        <h1 className="text-3xl font-bold text-white">One lesson and one question a day</h1>
        <div>
          <label htmlFor="daily-topic" className="block text-sm font-medium text-slate-300 mb-2">Topic</label>
          <select id="daily-topic" value={daily.topicId} onChange={e => chooseTopic(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500">
            {DAILY_TOPICS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <p role="status" className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-slate-200">{status}</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={nextDay} disabled={finished}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-medium flex items-center gap-2 transition-colors">
            Go to the next day <ArrowRight size={16} />
          </button>
          <button onClick={() => chooseTopic(daily.topicId)}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium flex items-center gap-2 transition-colors">
            <RotateCcw size={16} /> Start again
          </button>
        </div>
        <p className="text-sm text-slate-400">Preview of the Telegram lesson. In real use, one message arrives each day.</p>
      </div>

      <div className="h-[600px] flex flex-col overflow-hidden rounded-3xl border-4 border-slate-700 bg-slate-950">
        <div className="flex items-center gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-amber-400 font-bold text-slate-950">P</span>
          <span className="font-semibold text-white">P-Learn</span>
        </div>
        <div ref={chatRef} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 scrollbar-thin">
          {daily.entries.map(entry => {
            const lesson = dailyLessonService.getLesson(daily, entry);
            const result = dailyLessonService.result(daily, entry);
            return (
              <div key={entry.day} className="flex flex-col gap-3">
                <p className="text-center text-sm text-slate-400">Day {entry.day}</p>
                {!lesson ? <p className={bubble}>Topic finished. You answered every question.</p> : (
                  <>
                    <div className={bubble}>
                      <p className="font-semibold">{entry.returnedFromDay === null ? lesson.title : `Back from day ${entry.returnedFromDay}: ${lesson.title}`}</p>
                      <p className="mt-1">{lesson.body}</p>
                    </div>
                    <p className={bubble}>{lesson.question}</p>
                    {result === null && entry === today && (
                      <div className="flex flex-wrap gap-2">
                        {lesson.options.map((option, i) => (
                          <button key={option} onClick={() => answer(i)}
                            className="flex-1 min-w-[30%] rounded-xl border border-blue-500/50 px-3 py-2.5 font-semibold text-blue-300 hover:bg-blue-600/20 transition-colors">
                            {option}
                          </button>
                        ))}
                      </div>
                    )}
                    {result === null && entry !== today && <p className="text-center text-sm text-slate-400">Not answered</p>}
                    {result !== null && entry.answerIndex !== null && (
                      <>
                        <p className="self-end rounded-2xl rounded-br-sm bg-blue-600 px-4 py-2 font-semibold text-white">{lesson.options[entry.answerIndex]}</p>
                        <p className={bubble}><strong>{result === 'right' ? 'Right.' : 'Not yet.'}</strong> {lesson.explanation}</p>
                      </>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default DailyLesson;
