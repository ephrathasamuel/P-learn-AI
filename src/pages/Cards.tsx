import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { QuestionSet } from '@/components/practice/QuestionSet';
import { cardsService, GAP, type CardDraft, type ChoiceQuestion, type Rating } from '@/services/cards.service';
import { documentExtractorService } from '@/services/document-extractor.service';
import { useCardsStore } from '@/stores/cards.store';

type View = 'list' | 'add' | 'material' | 'review' | 'quiz';

const RATINGS: { id: Rating; label: string; hint: string; look: string }[] = [
  { id: 'again', label: 'Again', hint: 'Forgot', look: 'bg-red-200 text-red-400 hover:bg-red-300' },
  { id: 'hard', label: 'Hard', hint: 'Slow to recall', look: 'bg-amber-200 text-amber-300 hover:bg-amber-300' },
  { id: 'good', label: 'Good', hint: 'Recalled', look: 'bg-green-200 text-green-300 hover:bg-green-300' },
  { id: 'easy', label: 'Easy', hint: 'Instant', look: 'bg-blue-200 text-blue-400 hover:bg-blue-300' },
];
const primary = 'px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50';
const secondary = 'px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors disabled:opacity-50';
const field = 'w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 text-white focus:outline-none focus:border-blue-500';

const Cards = () => {
  const { materials, cards, addMaterial, removeMaterial, addCards, rate } = useCardsStore();
  const [view, setView] = useState<View>('list');
  const [materialId, setMaterialId] = useState('');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [drafts, setDrafts] = useState<(CardDraft & { keep: boolean })[]>([]);
  const [queue, setQueue] = useState<string[]>([]);
  const [reviewed, setReviewed] = useState(0);
  const [shown, setShown] = useState(false);
  const [quiz, setQuiz] = useState<ChoiceQuestion[]>([]);
  const [round, setRound] = useState(0);
  const { key } = useLocation();

  // Choosing Cards in the menu again returns to the list.
  useEffect(() => setView('list'), [key]);

  const material = materials.find(m => m.id === materialId);
  const own = cards.filter(c => c.materialId === materialId);
  const due = cardsService.due(cards);

  const go = (next: View) => { setMessage(''); setView(next); };
  const open = (id: string) => { setMaterialId(id); setDrafts([]); go('material'); };
  const back = (label: string, onClick: () => void) => (
    <button onClick={onClick} className="flex items-center gap-2 py-2 text-slate-400 hover:text-white"><ArrowLeft size={16} />{label}</button>
  );

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await documentExtractorService.extract(file);
      if (content.startsWith('PDF_EXTRACTION_UNAVAILABLE')) { setMessage('PDF files can’t be read yet. Copy the text and paste it below.'); return; }
      setText(content);
      setTitle(current => current || file.name.replace(/\.[^.]+$/, ''));
      setMessage('');
    } catch (e) { setMessage(e instanceof Error ? e.message : 'This file could not be read. Paste the text instead.'); }
  };

  const makeDrafts = () => {
    const have = new Set(own.map(c => c.prompt));
    const found = cardsService.makeDrafts(material?.text ?? '').filter(d => !have.has(d.prompt));
    setDrafts(found.map(d => ({ ...d, keep: true })));
    setMessage(found.length ? '' : own.length ? 'Every card from these notes is already saved.' : 'No cards found. Short sentences such as “Osmosis is the movement of water” work best.');
  };
  const editDraft = (i: number, change: Partial<CardDraft & { keep: boolean }>) => setDrafts(drafts.map((d, n) => (n === i ? { ...d, ...change } : d)));
  const keepers = drafts.filter(d => d.keep && d.prompt.trim() && d.answer.trim());

  const startReview = (ids: string[]) => { setQueue(ids); setReviewed(0); setShown(false); go('review'); };
  const startQuiz = () => { setQuiz(cardsService.makeQuiz(own)); setRound(round + 1); go('quiz'); };
  const rateCard = (rating: Rating) => {
    rate(queue[0], rating);
    setQueue(rating === 'again' ? [...queue.slice(1), queue[0]] : queue.slice(1));
    if (rating !== 'again') setReviewed(reviewed + 1);
    setShown(false);
  };

  if (view === 'quiz') {
    return <div className="p-6 max-w-2xl mx-auto space-y-4">{back('Back to material', () => go('material'))}<QuestionSet key={round} questions={quiz} onRestart={startQuiz} onExit={() => go('material')} exitLabel="Back to material" /></div>;
  }

  if (view === 'review') {
    const card = cards.find(c => c.id === queue[0]);
    const total = reviewed + queue.length;
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {back('Stop reviewing', () => go('list'))}
        <div className="h-2 rounded-full bg-slate-700"><div className="h-full rounded-full bg-sun" style={{ width: `${total ? (reviewed / total) * 100 : 100}%` }} /></div>
        <p className="flex justify-between text-slate-400"><span>{reviewed} reviewed · {queue.length} left</span><span>{card?.reviews === 0 ? 'New card' : ''}</span></p>
        {!card ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
            <h1 className="text-2xl font-bold text-white">Review finished</h1>
            <p className="text-slate-400 mt-2 mb-6">Each card returns when it is time to see it again.</p>
            <button onClick={() => go('list')} className={primary}>All material</button>
          </div>
        ) : (
          <>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 min-h-[280px] flex flex-col justify-center text-center">
              <p className="text-2xl font-semibold text-white leading-relaxed">
                {card.prompt.split(GAP).map((part, i) => <span key={i}>{i > 0 && <span className="inline-block w-28 h-9 align-middle rounded-lg border-2 border-dashed border-amber-600 bg-amber-50" role="img" aria-label="gap" />}{part}</span>)}
              </p>
              {shown && <p className="mt-6 pt-6 border-t border-slate-700 text-2xl font-bold text-blue-400" role="status">{card.answer}</p>}
            </div>
            {shown ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {RATINGS.map(r => <button key={r.id} onClick={() => rateCard(r.id)} className={`rounded-xl p-3 transition-colors ${r.look}`}><span className="block font-semibold">{r.label}</span><span className="text-sm">{r.hint}</span></button>)}
              </div>
            ) : <button onClick={() => setShown(true)} className={`${primary} w-full`}>Show the answer</button>}
            <p className="text-center text-sm text-slate-400">Try to answer in your head before you look.</p>
          </>
        )}
      </div>
    );
  }

  if (view === 'add') {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {back('All material', () => go('list'))}
        <h1 className="text-3xl font-bold text-white">Add your notes</h1>
        <div><label htmlFor="notes-file" className="block text-sm font-medium text-slate-300 mb-2">Choose a text or Word file</label><input id="notes-file" type="file" accept=".txt,.md,.docx" onChange={e => { void readFile(e.target.files?.[0]); }} className="w-full text-slate-300" /></div>
        <div><label htmlFor="notes-title" className="block text-sm font-medium text-slate-300 mb-2">Title</label><input id="notes-title" value={title} onChange={e => setTitle(e.target.value)} className={field} placeholder="e.g. Biology notes" /></div>
        <div><label htmlFor="notes-text" className="block text-sm font-medium text-slate-300 mb-2">Notes</label><textarea id="notes-text" value={text} onChange={e => setText(e.target.value)} className={`${field} h-56`} placeholder="Paste your notes here" /></div>
        {message && <p role="alert" className="text-red-400">{message}</p>}
        <button disabled={!text.trim()} onClick={() => { const id = addMaterial(title.trim() || 'My notes', text); setTitle(''); setText(''); open(id); }} className={primary}>Save notes</button>
      </div>
    );
  }

  if (view === 'material' && material) {
    const canQuiz = new Set(own.map(c => c.answer)).size >= 2;
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {back('All material', () => go('list'))}
        <div><h1 className="text-3xl font-bold text-white">{material.title}</h1><p className="text-slate-400 mt-1">{own.length} {own.length === 1 ? 'card' : 'cards'} · {cardsService.due(own).length} to review today</p></div>
        <div className="flex flex-wrap gap-3">
          <button onClick={makeDrafts} className={own.length ? secondary : primary}>Make cards</button>
          <button onClick={() => startReview((cardsService.due(own).length ? cardsService.due(own) : own).map(c => c.id))} disabled={!own.length} className={own.length ? primary : secondary}>Review cards</button>
          <button onClick={startQuiz} disabled={!canQuiz} className={secondary}>Take a quiz</button>
        </div>
        {message && <p role="status" className="text-slate-300">{message}</p>}
        {drafts.length > 0 && (
          <>
            <p className="text-slate-300">Check each draft. Keep only cards that test one clear fact.</p>
            {drafts.map((d, i) => (
              <div key={i} className={`bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3 ${d.keep ? '' : 'opacity-60'}`}>
                <label className="flex items-center gap-2 text-sm text-slate-400"><input type="checkbox" checked={d.keep} onChange={e => editDraft(i, { keep: e.target.checked })} className="h-5 w-5 accent-blue-600" />Keep this card</label>
                <textarea aria-label={`Card ${i + 1} question`} value={d.prompt} onChange={e => editDraft(i, { prompt: e.target.value })} className={field} rows={2} />
                <input aria-label={`Card ${i + 1} answer`} value={d.answer} onChange={e => editDraft(i, { answer: e.target.value })} className={`${field} font-bold`} />
              </div>
            ))}
            <button disabled={!keepers.length} onClick={() => { addCards(material.id, keepers.map(({ prompt, answer }) => ({ prompt, answer }))); setDrafts([]); setMessage(`${keepers.length} ${keepers.length === 1 ? 'card' : 'cards'} saved.`); }} className={primary}>Save {keepers.length} {keepers.length === 1 ? 'card' : 'cards'}</button>
          </>
        )}
        {drafts.length === 0 && own.map(c => <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5"><p className="text-white">{c.prompt}</p><p className="mt-2 font-bold text-blue-400">{c.answer}</p></div>)}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold text-white">Your cards</h1><button onClick={() => go('add')} className={`${primary} flex items-center gap-2`}><Plus size={18} />Add notes</button></div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-slate-300"><strong className="block text-4xl text-blue-400">{due.length}</strong>{due.length === 1 ? 'card' : 'cards'} to review today</p>
        <button disabled={!due.length} onClick={() => startReview(due.map(c => c.id))} className={primary}>Start review</button>
      </div>
      {materials.length === 0 && <p className="text-slate-400">Add your notes to make your first cards.</p>}
      {materials.map(m => {
        const n = cards.filter(c => c.materialId === m.id).length;
        return (
          <div key={m.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex items-center gap-4">
            <button onClick={() => open(m.id)} className="flex-1 min-w-0 text-left"><span className="block font-semibold text-white">{m.title}</span><span className="text-sm text-slate-400">{n} {n === 1 ? 'card' : 'cards'}</span></button>
            <button onClick={() => open(m.id)} className={secondary}>Open</button>
            <button onClick={() => { if (window.confirm(`Delete “${m.title}” and its cards?`)) removeMaterial(m.id); }} aria-label={`Delete ${m.title}`} className="p-3 text-slate-500 hover:text-red-400"><Trash2 size={18} /></button>
          </div>
        );
      })}
    </div>
  );
};
export default Cards;
