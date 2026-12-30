import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { documentExtractorService } from '@/services/document-extractor.service';
import { curriculumParserService } from '@/services/curriculum-parser.service';
import { courseService } from '@/services/course.service';
import { SAMPLE_CURRICULUM } from '@/data/sample-curriculum';
import { useAppStore } from '@/stores/app.store';
import type { ParsedCurriculum, ParsedCurriculumNode } from '@/types';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

type ImportStep = 'idle' | 'uploading' | 'parsing' | 'reviewing' | 'saving' | 'done';

// ─── Upload Zone ─────────────────────────────────────────────────────────────
const UploadZone = ({ onTextExtracted, isProcessing }: { onTextExtracted: (text: string, name: string) => void; isProcessing: boolean }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    if (!documentExtractorService.isSupported(file.name)) {
      setError(`Unsupported file type. Please use: ${documentExtractorService.getSupportedExtensions().join(', ')}`);
      return;
    }
    try {
      const text = await documentExtractorService.extract(file);
      if (text.startsWith('PDF_EXTRACTION_UNAVAILABLE')) {
        setError('PDF parsing is not available in the browser. Please paste your curriculum text below or use a .txt or .md file.');
        setPasteMode(true);
        return;
      }
      onTextExtracted(text, file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read file');
    }
  }, [onTextExtracted]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${isDragging ? 'border-blue-500 bg-blue-500/5' : 'border-slate-700 hover:border-slate-600'}`}
        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => document.getElementById('file-input')?.click()}
        role="button" tabIndex={0} aria-label="Upload curriculum file"
        onKeyDown={e => e.key === 'Enter' && document.getElementById('file-input')?.click()}
      >
        {isProcessing ? (
          <div className="flex flex-col items-center"><LoadingSpinner size="lg" /><p className="mt-4 text-slate-400">Extracting text...</p></div>
        ) : (
          <>
            <Upload size={40} className="text-slate-500 mx-auto mb-4" />
            <p className="text-slate-300 font-medium mb-1">Drop your curriculum file here</p>
            <p className="text-slate-500 text-sm">Supports: .txt, .md, .docx, .json (PDF: paste text below)</p>
          </>
        )}
      </div>
      <input id="file-input" type="file" className="hidden" accept=".txt,.md,.docx,.json,.pdf" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      {error && <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">{error}</div>}
      <div>
        <button onClick={() => setPasteMode(!pasteMode)} className="text-sm text-blue-400 hover:text-blue-300">
          {pasteMode ? '↑ Hide' : '↓ Or paste curriculum text directly'}
        </button>
        {pasteMode && (
          <div className="mt-3">
            <textarea
              className="w-full h-48 bg-slate-950 border border-slate-700 rounded-lg p-3 text-slate-300 text-sm font-mono resize-y focus:outline-none focus:border-blue-500"
              placeholder="Paste your curriculum, syllabus, or study plan here..."
              value={pasteText}
              onChange={e => setPasteText(e.target.value)}
            />
            <button
              disabled={!pasteText.trim()}
              onClick={() => onTextExtracted(pasteText, 'pasted-curriculum.txt')}
              className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
            >Analyze this text →</button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Confidence Badge ─────────────────────────────────────────────────────────
const ConfidenceDot = ({ level }: { level: 'high' | 'medium' | 'low' }) => {
  const colors = { high: 'bg-green-500', medium: 'bg-amber-500', low: 'bg-red-500' };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[level]} flex-shrink-0`} title={`${level} confidence`} />;
};

// ─── Review Node ─────────────────────────────────────────────────────────────
const ReviewNode = ({ node, depth, onUpdate }: { node: ParsedCurriculumNode; depth: number; onUpdate: (id: string, action: 'accepted' | 'rejected', content?: string) => void }) => {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(node.content);
  const isActioned = !!node.userAction;

  return (
    <div className={`${depth > 0 ? 'ml-4 border-l border-slate-800 pl-4' : ''}`}>
      <div className={`flex items-start gap-2 py-1.5 px-2 rounded-md mb-1 ${
        node.userAction === 'rejected' ? 'opacity-40 line-through' :
        node.confidence === 'low' && !isActioned ? 'bg-red-500/5 border border-red-500/20' :
        node.confidence === 'medium' && !isActioned ? 'bg-amber-500/5 border border-amber-500/20' : ''
      }`}>
        <ConfidenceDot level={node.confidence} />
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="flex gap-2">
              <input className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-0.5 text-sm text-white" value={editContent} onChange={e => setEditContent(e.target.value)} autoFocus />
              <button onClick={() => { onUpdate(node.id, 'accepted', editContent); setEditing(false); }} className="text-xs text-green-400 hover:text-green-300">Save</button>
              <button onClick={() => setEditing(false)} className="text-xs text-slate-500 hover:text-slate-400">Cancel</button>
            </div>
          ) : (
            <span className={`text-sm ${depth === 0 ? 'font-semibold text-white' : depth === 1 ? 'font-medium text-slate-200' : 'text-slate-400'}`}>
              <span className="text-slate-600 text-xs mr-1">[{node.type}]</span>
              {node.userAction === 'edited' ? editContent : node.content}
            </span>
          )}
          {(node.confidence !== 'high' || node.userAction) && !editing && (
            <p className="text-xs text-slate-500 mt-0.5">{node.confidenceReason}</p>
          )}
        </div>
        {node.userAction !== 'rejected' && !editing && (
          <div className="flex items-center gap-1 flex-shrink-0">
            {!node.userAction && <button onClick={() => onUpdate(node.id, 'accepted')} className="text-xs text-green-400 hover:text-green-300 px-1.5 py-0.5 rounded hover:bg-green-500/10">✓</button>}
            <button onClick={() => setEditing(true)} className="text-xs text-blue-400 hover:text-blue-300 px-1.5 py-0.5 rounded hover:bg-blue-500/10">Edit</button>
            <button onClick={() => onUpdate(node.id, 'rejected')} className="text-xs text-red-400 hover:text-red-300 px-1.5 py-0.5 rounded hover:bg-red-500/10">✗</button>
          </div>
        )}
        {node.userAction === 'rejected' && (
          <button onClick={() => onUpdate(node.id, 'accepted')} className="text-xs text-slate-500 hover:text-slate-400 px-1.5">Restore</button>
        )}
      </div>
      {node.children.map(child => <ReviewNode key={child.id} node={child} depth={depth + 1} onUpdate={onUpdate} />)}
    </div>
  );
};

// ─── Parser Review Screen ────────────────────────────────────────────────────
const ParserReviewScreen = ({ parsed, onConfirm, onBack, isSaving }: { parsed: ParsedCurriculum; onConfirm: (reviewed: ParsedCurriculum) => Promise<void>; onBack: () => void; isSaving: boolean }) => {
  const [nodes, setNodes] = useState<ParsedCurriculumNode[]>(parsed.nodes);

  const updateNode = (id: string, action: 'accepted' | 'rejected', content?: string) => {
    const update = (ns: ParsedCurriculumNode[]): ParsedCurriculumNode[] =>
      ns.map(n => n.id === id
        ? { ...n, userAction: action, content: content ?? n.content }
        : { ...n, children: update(n.children) }
      );
    setNodes(update(nodes));
  };

  const flaggedCount = countUnreviewedFlagged(nodes);

  const acceptAllHigh = () => {
    const accept = (ns: ParsedCurriculumNode[]): ParsedCurriculumNode[] =>
      ns.map(n => ({ ...n, userAction: n.confidence === 'high' && !n.userAction ? 'accepted' as const : n.userAction, children: accept(n.children) }));
    setNodes(accept(nodes));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">{parsed.courseTitle}</h2>
          <p className="text-slate-400 text-sm">{parsed.provider} · {countNodes(nodes)} structural elements detected</p>
        </div>
        <div className="flex items-center gap-3">
          {flaggedCount > 0 && (
            <span className="text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-full px-3 py-1">
              {flaggedCount} item{flaggedCount !== 1 ? 's' : ''} need review
            </span>
          )}
          <button onClick={acceptAllHigh} className="text-sm px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors">Accept all high confidence</button>
        </div>
      </div>

      <div className="flex gap-2 text-xs text-slate-500">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" />High confidence</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />Medium — review</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" />Low — must review</span>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 max-h-96 overflow-y-auto scrollbar-thin">
        {nodes.length === 0 ? (
          <p className="text-slate-500 text-center py-8">No structural elements were detected. Try pasting more structured curriculum text.</p>
        ) : (
          nodes.map(node => <ReviewNode key={node.id} node={node} depth={0} onUpdate={updateNode} />)
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-colors">← Back</button>
        <button
          onClick={() => onConfirm({ ...parsed, nodes })}
          disabled={flaggedCount > 0 || isSaving}
          className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
        >
          {isSaving ? <><Loader2 size={16} className="animate-spin" /> Building your study plan...</> : 'Confirm & Save →'}
        </button>
      </div>
      {flaggedCount > 0 && <p className="text-center text-xs text-slate-500">Please review all flagged items before saving.</p>}
    </div>
  );
};

function countNodes(nodes: ParsedCurriculumNode[]): number {
  return nodes.reduce((sum, n) => sum + 1 + countNodes(n.children), 0);
}

function countUnreviewedFlagged(nodes: ParsedCurriculumNode[]): number {
  return nodes.reduce((sum, n) => {
    const selfFlagged = (n.confidence !== 'high' && !n.userAction) ? 1 : 0;
    return sum + selfFlagged + countUnreviewedFlagged(n.children);
  }, 0);
}

// ─── Main Curriculum Page ─────────────────────────────────────────────────────
const Curriculum = () => {
  const navigate = useNavigate();
  const setActiveCourseId = useAppStore((s) => s.setActiveCourseId);
  const [step, setStep] = useState<ImportStep>('idle');
  const [parsed, setParsed] = useState<ParsedCurriculum | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);

  const handleTextExtracted = async (text: string, name: string) => {
    setFileName(name);
    setIsExtracting(false);
    setStep('parsing');
    await new Promise(r => setTimeout(r, 300)); // brief pause for UX
    const result = curriculumParserService.parse(text);
    setParsed(result);
    setStep('reviewing');
  };

  const handleConfirm = async (reviewed: ParsedCurriculum) => {
    setStep('saving');
    try {
      const courseId = await courseService.createCourseFromParsed(reviewed);
      setActiveCourseId(courseId);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save curriculum');
      setStep('reviewing');
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white">Curriculum</h1>
        <p className="text-slate-400 text-sm mt-1">Import and manage your learning curriculum</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-3 text-red-300 hover:text-red-200">Dismiss</button>
        </div>
      )}

      {step === 'idle' && (
        <div className="space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-600/20 rounded-lg"><FileText className="text-blue-400" size={24} /></div>
              <div><h2 className="font-semibold text-white">Import Curriculum</h2><p className="text-slate-400 text-sm">Upload a file or paste your curriculum text</p></div>
            </div>
            <button onClick={() => setStep('uploading')} className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">Start Import →</button>
            <button onClick={() => handleConfirm(curriculumParserService.parse(SAMPLE_CURRICULUM))} className="mt-3 w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors">Try the sample algebra course</button>
          </div>
        </div>
      )}

      {step === 'uploading' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="font-semibold text-white mb-4">Upload Your Curriculum</h2>
          <UploadZone onTextExtracted={handleTextExtracted} isProcessing={isExtracting} />
          <button onClick={() => setStep('idle')} className="mt-4 text-sm text-slate-500 hover:text-slate-400">← Cancel</button>
        </div>
      )}

      {step === 'parsing' && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-6 text-lg font-medium text-white">Analyzing your curriculum...</p>
          <p className="text-slate-400 text-sm mt-2">Detecting modules, weeks, days, and learning objectives</p>
          {fileName && <p className="text-slate-500 text-xs mt-2 font-mono">{fileName}</p>}
        </div>
      )}

      {step === 'reviewing' && parsed && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <ParserReviewScreen
            parsed={parsed}
            onConfirm={handleConfirm}
            onBack={() => setStep('uploading')}
            isSaving={false}
          />
        </div>
      )}

      {step === 'saving' && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-6 text-lg font-medium text-white">Building your study plan...</p>
          <p className="text-slate-400 text-sm mt-2">Creating modules, weeks, days, tasks, and skills</p>
        </div>
      )}

      {step === 'done' && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mb-4">
            <CheckCircle size={40} className="text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Curriculum imported!</h2>
          <p className="text-slate-400 mb-6">Your personalized study plan is ready.</p>
          <div className="flex gap-3">
            <button onClick={() => navigate('/today')} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">Go to Today's Plan →</button>
            <button onClick={() => { setStep('idle'); setParsed(null); }} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium">Import another</button>
          </div>
        </div>
      )}
    </div>
  );
};
export default Curriculum;
