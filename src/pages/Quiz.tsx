import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/app.store';
import { quizService } from '@/services/quiz.service';
import { todayService } from '@/services/today.service';
import type { Quiz as QuizType, QuizQuestion, QuizAttempt } from '@/types';

export function Quiz() {
  const { dayId } = useParams<{ dayId: string }>();
  const navigate = useNavigate();
  const activeCourseId = useAppStore((state) => state.activeCourseId);

  const [state, setState] = useState<'loading' | 'generating' | 'taking' | 'results'>('loading');
  const [quiz, setQuiz] = useState<QuizType | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dayId || !activeCourseId) return;

    const init = async () => {
      try {
        const existing = await quizService.getQuizForDay(dayId);
        if (existing) {
          setQuiz(existing.quiz);
          setQuestions(existing.questions);
          const newAttempt = await quizService.startAttempt(existing.quiz.id, activeCourseId, dayId);
          setAttempt(newAttempt);
          setState('taking');
        } else {
          setState('generating');
          const todayData = await todayService.getTodayData(activeCourseId);
          if (!todayData.day) throw new Error('Day not found');
          
          await quizService.generateQuiz(
            dayId,
            activeCourseId,
            todayData.day.topic,
            todayData.day.learningObjectives
          );
          
          const fullData = await quizService.getQuizForDay(dayId);
          if (!fullData) throw new Error('Failed to load generated quiz');
          
          setQuiz(fullData.quiz);
          setQuestions(fullData.questions);
          
          const newAttempt = await quizService.startAttempt(fullData.quiz.id, activeCourseId, dayId);
          setAttempt(newAttempt);
          setState('taking');
        }
      } catch (err: any) {
        console.error(err);
        setError(err.message || 'Failed to initialize quiz');
        setState('loading'); // Show error state
      }
    };

    init();
  }, [dayId, activeCourseId]);

  const handleSelectAnswer = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!attempt || !quiz) return;
    try {
      const finalAttempt = await quizService.submitAttempt(attempt.id, quiz.id, answers);
      setAttempt(finalAttempt);
      setState('results');
    } catch (e) {
      console.error(e);
      setError('Failed to submit quiz');
    }
  };

  const handleRetry = async () => {
    if (!quiz || !activeCourseId || !dayId) return;
    setState('loading');
    setAnswers({});
    setCurrentQuestionIndex(0);
    try {
      const newAttempt = await quizService.startAttempt(quiz.id, activeCourseId, dayId);
      setAttempt(newAttempt);
      setState('taking');
    } catch (e) {
      console.error(e);
      setError('Failed to start new attempt');
    }
  };

  if (error) {
    return (
      <div className="flex flex-col h-full items-center justify-center p-8 text-center">
        <h2 className="text-xl font-bold text-red-400 mb-4">Error</h2>
        <p className="text-slate-300 mb-6">{error}</p>
        <button onClick={() => navigate('/today')} className="bg-slate-700 px-4 py-2 rounded-md hover:bg-slate-600">Back to Today</button>
      </div>
    );
  }

  if (state === 'loading') {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (state === 'generating') {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center p-8">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-purple-500 mb-6"></div>
        <h2 className="text-xl font-bold mb-2">Generating your quiz with AI...</h2>
        <p className="text-slate-400 max-w-md">Creating personalized questions based on today's learning objectives.</p>
      </div>
    );
  }

  if (state === 'taking' && quiz && attempt) {
    const question = questions[currentQuestionIndex];
    const isLast = currentQuestionIndex === questions.length - 1;
    const allAnswered = questions.every(q => answers[q.id]);
    
    return (
      <div className="flex flex-col h-full max-w-3xl mx-auto w-full p-6">
        <header className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">{quiz.title}</h1>
          <div className="flex items-center justify-between text-sm text-slate-400 mb-2">
            <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
            <span>{Object.keys(answers).length} / {questions.length} answered</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-700 overflow-hidden">
            <div 
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${(Object.keys(answers).length / questions.length) * 100}%` }}
            />
          </div>
        </header>

        <div className="flex-1 bg-slate-800 rounded-lg p-6 shadow-lg border border-slate-700 flex flex-col">
          <h2 className="text-lg font-medium text-white mb-6 leading-relaxed">
            {question.questionText}
          </h2>

          <div className="flex flex-col gap-3 mb-8 flex-1">
            {question.questionType === 'multiple_choice' && question.options?.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleSelectAnswer(question.id, opt)}
                className={`p-4 rounded-lg border text-left transition-all ${
                  answers[question.id] === opt 
                    ? 'border-blue-500 bg-blue-900/30 text-white' 
                    : 'border-slate-600 bg-slate-750 text-slate-300 hover:border-slate-500 hover:bg-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
            {question.questionType === 'true_false' && ['True', 'False'].map((opt) => (
              <button
                key={opt}
                onClick={() => handleSelectAnswer(question.id, opt)}
                className={`p-4 rounded-lg border text-left transition-all ${
                  answers[question.id] === opt 
                    ? 'border-blue-500 bg-blue-900/30 text-white' 
                    : 'border-slate-600 bg-slate-750 text-slate-300 hover:border-slate-500 hover:bg-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <div className="flex justify-between items-center mt-auto pt-4 border-t border-slate-700">
            <button
              onClick={handlePrev}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 rounded-md font-medium bg-slate-700 text-slate-300 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            
            {isLast ? (
              <button
                onClick={handleSubmit}
                disabled={!allAnswered}
                className="px-6 py-2 rounded-md font-medium bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-6 py-2 rounded-md font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (state === 'results' && quiz && attempt) {
    return (
      <div className="flex flex-col h-full max-w-4xl mx-auto w-full p-6 overflow-y-auto">
        <div className="bg-slate-800 rounded-lg p-8 shadow-lg border border-slate-700 text-center mb-8">
          <div className={`inline-block px-4 py-1 rounded-full text-sm font-bold mb-4 ${attempt.passed ? 'bg-green-900/50 text-green-400' : 'bg-red-900/50 text-red-400'}`}>
            {attempt.passed ? 'PASSED' : 'NEEDS REVIEW'}
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">{Math.round(attempt.percentage)}%</h1>
          <p className="text-slate-400 mb-6">Score: {attempt.score} / {attempt.maxScore}</p>
          
          <div className="flex justify-center gap-4">
            <button onClick={handleRetry} className="px-6 py-2 rounded-md font-medium bg-slate-700 text-white hover:bg-slate-600 transition-colors">
              Try Again
            </button>
            <button onClick={() => navigate('/today')} className="px-6 py-2 rounded-md font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors">
              Back to Today
            </button>
          </div>
        </div>

        <h2 className="text-xl font-semibold text-white mb-4">Question Breakdown</h2>
        <div className="space-y-6">
          {questions.map((q, i) => {
            const isCorrect = attempt.answers[q.id] === q.correctAnswer;
            return (
              <div key={q.id} className="bg-slate-800 rounded-lg p-6 border border-slate-700">
                <div className="flex items-start gap-4 mb-4">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold ${isCorrect ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                    {isCorrect ? '✓' : '✗'}
                  </div>
                  <div>
                    <span className="text-sm text-slate-400 font-medium">Question {i + 1}</span>
                    <p className="text-slate-200 mt-1">{q.questionText}</p>
                  </div>
                </div>
                
                <div className="ml-12 grid gap-3 text-sm">
                  <div className="flex gap-2">
                    <span className="text-slate-400 w-24">Your answer:</span>
                    <span className={isCorrect ? 'text-green-400' : 'text-red-400'}>{attempt.answers[q.id] || '(Skipped)'}</span>
                  </div>
                  {!isCorrect && (
                    <div className="flex gap-2">
                      <span className="text-slate-400 w-24">Correct:</span>
                      <span className="text-green-400">{q.correctAnswer}</span>
                    </div>
                  )}
                  {q.explanation && (
                    <div className="mt-3 p-3 bg-slate-900 rounded-md text-slate-300">
                      <span className="font-semibold text-slate-400 block mb-1">Explanation:</span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

export default Quiz;
