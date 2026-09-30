import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Send, Trash2, BrainCircuit, User, Cpu } from 'lucide-react';
import { tutorService } from '@/services/tutor.service';
import { useAppStore } from '@/stores/app.store';
import type { AIConversation, AIMessage as DBMessage } from '@/types';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

const QUICK_PROMPTS = [
  "Explain today's topic in simple terms",
  'Quiz me on what I should know today',
  "I'm stuck on a concept \u2014 can you help?",
  "Give me a coding challenge for today's topic",
];

// Simple markdown renderer — safe for personal offline app
function renderMarkdown(text: string): string {
  return text
    // Code blocks
    .replace(/```(\w*)\n?([\s\S]*?)```/g, (_m, lang, code: string) =>
      `<pre class="bg-slate-950 rounded-lg p-4 overflow-x-auto my-2"><div class="text-xs text-slate-500 mb-1">${lang || 'code'}</div><code class="font-mono text-sm text-slate-200">${code.trim().replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`
    )
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="bg-slate-700 px-1.5 py-0.5 rounded text-sm font-mono text-blue-300">$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-white">$1</strong>')
    // Bullet lists
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/((<li[^>]*>.*<\/li>\n?)+)/gs, '<ul class="my-2 space-y-1">$1</ul>')
    // Line breaks
    .replace(/\n\n/g, '</p><p class="mb-2">')
    .replace(/\n/g, '<br/>');
}

function MessageBubble({ message, isStreaming }: { message: DBMessage; isStreaming?: boolean }) {
  const isUser = message.role === 'user';
  const timeAgo = (() => {
    const diff = Date.now() - new Date(message.createdAt).getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min ago`;
    return new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  })();

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
        isUser ? 'bg-blue-600' : 'bg-purple-600/30 border border-purple-500/30'
      }`}>
        {isUser ? <User size={14} className="text-white" /> : <BrainCircuit size={14} className="text-purple-400" />}
      </div>
      <div className={`max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div className={`rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-blue-600 text-white rounded-tr-sm'
            : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-tl-sm'
        }`}>
          {isUser ? (
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
          ) : (
            <div
              className="text-sm prose-sm"
              dangerouslySetInnerHTML={{ __html: `<p class="mb-2">${renderMarkdown(message.content)}</p>` }}
            />
          )}
          {isStreaming && (
            <span className="inline-flex gap-1 ml-1">
              <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500 px-1">{timeAgo}</span>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-purple-600/30 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
        <BrainCircuit size={14} className="text-purple-400" />
      </div>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1 items-center h-4">
          <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

const Tutor = () => {
  const { activeCourseId, isAIAvailable } = useAppStore();
  const [conversation, setConversation] = useState<AIConversation | null>(null);
  const [messages, setMessages] = useState<DBMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages, streamingContent]);

  const loadConversation = useCallback(async () => {
    if (!activeCourseId) { setIsLoading(false); return; }
    try {
      const conv = await tutorService.getOrCreateTodayConversation(activeCourseId);
      setConversation(conv);
      const msgs = await tutorService.getMessages(conv.id);
      setMessages(msgs);
    } catch (err) {
      console.error('Failed to load conversation:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeCourseId]);

  useEffect(() => { loadConversation(); }, [loadConversation]);

  const handleSend = async () => {
    if (!input.trim() || !conversation || !activeCourseId || isSending) return;
    const text = input.trim();
    setInput('');
    setIsSending(true);

    // Optimistic user message
    const optimisticUser: DBMessage = {
      id: 'optimistic-user', conversationId: conversation.id,
      role: 'user', content: text, sources: [], contextUsed: [],
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimisticUser]);

    try {
      if (isAIAvailable) {
        setStreamingContent('');
        let accumulated = '';
        await tutorService.streamMessage(conversation.id, text, activeCourseId, (chunk) => {
          accumulated += chunk;
          setStreamingContent(accumulated);
        });
        setStreamingContent('');
        const updatedMsgs = await tutorService.getMessages(conversation.id);
        setMessages(updatedMsgs);
      } else {
        const assistantMsg = await tutorService.sendMessage(conversation.id, text, activeCourseId);
        setMessages(prev => [
          ...prev.filter(m => m.id !== 'optimistic-user'),
          { ...optimisticUser, id: 'saved-user' },
          assistantMsg,
        ]);
        // Reload to get proper IDs
        const updatedMsgs = await tutorService.getMessages(conversation.id);
        setMessages(updatedMsgs);
      }
    } catch (err) {
      console.error('Send error:', err);
      setMessages(prev => prev.filter(m => m.id !== 'optimistic-user'));
    } finally {
      setIsSending(false);
      setStreamingContent('');
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = async () => {
    if (!conversation) return;
    await tutorService.clearConversation(conversation.id);
    setMessages([]);
  };

  const handleQuickPrompt = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!activeCourseId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <BrainCircuit size={48} className="text-slate-600 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">AI Tutor</h2>
        <p className="text-slate-400 mb-6">Import a curriculum first to start your AI-powered study sessions.</p>
        <Link to="/curriculum" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium">
          Import Curriculum
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-purple-600/20 rounded-lg">
            <BrainCircuit className="text-purple-400" size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">AI Tutor</h1>
            {conversation && <p className="text-xs text-slate-400">{conversation.title}</p>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border ${
            isAIAvailable
              ? 'bg-green-500/10 border-green-500/20 text-green-400'
              : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
          }`}>
            <Cpu size={10} />{isAIAvailable ? 'AI Ready' : 'Demo Mode'}
          </span>
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-500/10"
            title="Clear conversation"
          >
            <Trash2 size={14} /> Clear
          </button>
        </div>
      </div>

      {/* AI offline notice */}
      {!isAIAvailable && (
        <div className="mx-4 mt-3 px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-sm text-amber-400 flex items-center gap-2">
          <Cpu size={14} />
          Demo mode active. Start Ollama for real AI: <code className="ml-1 font-mono text-xs bg-slate-800 px-1.5 py-0.5 rounded">ollama run qwen2.5-coder</code>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 scrollbar-thin">
        {messages.length === 0 && !streamingContent && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 bg-purple-600/10 rounded-full flex items-center justify-center mb-4">
              <BrainCircuit size={32} className="text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Ready to help you learn</h3>
            <p className="text-slate-500 text-sm max-w-xs">Ask me anything about today's topic, or use a quick prompt below.</p>
          </div>
        )}

        {messages.map(msg => (
          <MessageBubble key={msg.id} message={msg} />
        ))}

        {/* Streaming message */}
        {streamingContent && (
          <MessageBubble
            message={{
              id: 'streaming', conversationId: conversation?.id ?? '',
              role: 'assistant', content: streamingContent,
              sources: [], contextUsed: [], createdAt: new Date().toISOString(),
            }}
            isStreaming
          />
        )}

        {/* Typing indicator (non-streaming AI) */}
        {isSending && !isAIAvailable && !streamingContent && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick prompts */}
      <div className="px-6 py-2 border-t border-slate-800/50 flex gap-2 flex-wrap">
        {QUICK_PROMPTS.map(prompt => (
          <button
            key={prompt}
            onClick={() => handleQuickPrompt(prompt)}
            className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-300 rounded-full transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="px-4 pb-4 pt-2 border-t border-slate-800">
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about today's topic... (Enter to send, Shift+Enter for newline)"
            rows={2}
            disabled={isSending}
            className="flex-1 resize-none bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none transition-colors scrollbar-thin disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isSending}
            className="h-11 w-11 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors flex-shrink-0"
            aria-label="Send message"
          >
            {isSending ? <LoadingSpinner size="sm" /> : <Send size={18} />}
          </button>
        </div>
        <p className="text-xs text-slate-600 mt-1.5 text-center">
          {isAIAvailable ? 'Powered by Ollama (local AI)' : 'Demo mode — responses are simulated'}
        </p>
      </div>
    </div>
  );
};

export default Tutor;
