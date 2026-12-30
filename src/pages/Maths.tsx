import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { QuestionSet } from '@/components/practice/QuestionSet';
import type { ChoiceQuestion } from '@/services/cards.service';
import { MATHS_TOPICS, mathsService } from '@/services/maths.service';

const EXAMPLES: Record<string, string> = {
  equations: '3x + 5 = 20', fractions: '1/2 + 1/3', percentages: '15% of 80', powers: 'x² × x³', factorising: 'x² + 5x + 6', gradients: '(0, 1) to (2, 7)',
};

const Maths = () => {
  const [topicId, setTopicId] = useState('');
  const [questions, setQuestions] = useState<ChoiceQuestion[]>([]);
  const [round, setRound] = useState(0);
  const { key } = useLocation();

  // Choosing Maths in the menu again returns to the topics.
  useEffect(() => setTopicId(''), [key]);
  const start = (id: string) => { setTopicId(id); setQuestions(mathsService.makeSet(id)); setRound(round + 1); };
  const topic = MATHS_TOPICS.find(t => t.id === topicId);

  if (topic) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <button onClick={() => setTopicId('')} className="flex items-center gap-2 py-2 text-slate-400 hover:text-white"><ArrowLeft size={16} />All topics</button>
        <h1 className="text-3xl font-bold text-white">{topic.name}</h1>
        <QuestionSet key={round} questions={questions} onRestart={() => start(topic.id)} onExit={() => setTopicId('')} exitLabel="All topics" />
      </div>
    );
  }
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-white">Maths practice</h1>
      <p className="text-slate-400 mt-1 mb-6">Five new questions each time, with the working shown.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MATHS_TOPICS.map(t => (
          <button key={t.id} onClick={() => start(t.id)} className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-left hover:border-blue-500 transition-colors">
            <span className="block text-lg font-semibold text-white">{t.name}</span><span className="block mt-3 text-xl text-blue-400">{EXAMPLES[t.id]}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
export default Maths;
