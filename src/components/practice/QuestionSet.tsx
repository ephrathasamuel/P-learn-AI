import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { ChoiceQuestion } from '@/services/cards.service';

interface Props { questions: ChoiceQuestion[]; onRestart: () => void; onExit: () => void; exitLabel: string; }

export const QuestionSet = ({ questions, onRestart, onExit, exitLabel }: Props) => {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  if (index >= questions.length) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <p className="text-5xl font-bold text-blue-400">{score} of {questions.length}</p>
        <p className="text-slate-400 mt-2 mb-6">answered right</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={onRestart} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">Try again</button>
          <button onClick={onExit} className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium">{exitLabel}</button>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.correctIndex) setScore(score + 1);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex gap-1.5 mb-3" aria-hidden="true">
        {questions.map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i <= index ? 'bg-sun' : 'bg-slate-700'}`} />)}
      </div>
      <p className="text-sm text-slate-400">Question {index + 1} of {questions.length}</p>
      <h2 className="text-xl font-semibold text-white mt-1 mb-5">{q.question}</h2>
      <div className="space-y-3">
        {q.options.map((option, i) => {
          const right = picked !== null && i === q.correctIndex;
          const wrong = picked === i && i !== q.correctIndex;
          return (
            <button key={option} onClick={() => pick(i)} disabled={picked !== null}
              className={`w-full flex items-center gap-4 rounded-2xl border-2 p-3 text-left text-white transition-colors ${right ? 'border-green-600 bg-green-50' : wrong ? 'border-red-500 bg-red-50' : 'border-slate-700 enabled:hover:border-blue-500'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${right ? 'bg-green-700 text-white' : wrong ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                {right ? <Check size={18} /> : wrong ? <X size={18} /> : 'ABCD'[i]}
              </span>
              <span>{option}{right && <span className="block text-sm text-green-400">Right answer</span>}{wrong && <span className="block text-sm text-red-400">Your answer</span>}</span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="mt-5" role="status">
          <p className="text-slate-300"><strong className="text-white">{picked === q.correctIndex ? 'Right.' : 'Not yet.'}</strong> {q.explanation}</p>
          <button onClick={() => { setIndex(index + 1); setPicked(null); }} className="mt-4 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
            {index + 1 === questions.length ? 'See my result' : 'Next'}
          </button>
        </div>
      )}
    </div>
  );
};
