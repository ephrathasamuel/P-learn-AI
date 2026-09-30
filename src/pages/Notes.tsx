import { useEffect, useState, useRef } from 'react';
import { useAppStore } from '@/stores/app.store';
import { noteRepository } from '@/repositories/note.repository';
import type { Note } from '@/types';

export function Notes() {
  const activeCourseId = useAppStore(state => state.activeCourseId);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Editor state to handle debounced saving without lag
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const loadNotes = async () => {
    if (!activeCourseId) return;
    try {
      const data = await noteRepository.getByCourse(activeCourseId);
      // Sort newest first
      data.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      setNotes(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, [activeCourseId]);

  useEffect(() => {
    if (selectedNote) {
      setEditTitle(selectedNote.title);
      setEditContent(selectedNote.content);
    } else {
      setEditTitle('');
      setEditContent('');
    }
  }, [selectedNote?.id]); // Only run when the selected note ID changes

  const triggerSave = (id: string, title: string, content: string) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    saveTimeoutRef.current = setTimeout(async () => {
      try {
        await noteRepository.update(id, { title, content });
        // Update local state without fetching all
        setNotes(prev => {
          const updated = prev.map(n => n.id === id ? { ...n, title, content, updatedAt: new Date().toISOString() } : n);
          return updated.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        });
      } catch (e) {
        console.error('Failed to save note', e);
      }
    }, 1000);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditTitle(e.target.value);
    if (selectedNote) triggerSave(selectedNote.id, e.target.value, editContent);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setEditContent(e.target.value);
    if (selectedNote) triggerSave(selectedNote.id, editTitle, e.target.value);
  };

  const handleCreateNote = async () => {
    if (!activeCourseId) return;
    const newNote: Note = {
      id: crypto.randomUUID(),
      courseId: activeCourseId,
      entityType: 'course',
      entityId: activeCourseId,
      title: 'Untitled Note',
      content: '',
      tags: [],
      isPinned: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    try {
      await noteRepository.create(newNote);
      await loadNotes();
      setSelectedNote(newNote);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteNote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await noteRepository.delete(id);
      if (selectedNote?.id === id) {
        setSelectedNote(null);
      }
      await loadNotes();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500"></div>
      </div>
    );
  }

  if (!activeCourseId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <h2 className="text-2xl font-bold mb-4">No Active Course</h2>
        <p className="text-slate-400 mb-8 max-w-md">You need to import a curriculum to start taking notes.</p>
      </div>
    );
  }

  return (
    <div className="flex h-full p-4 gap-4 overflow-hidden">
      
      {/* Sidebar List */}
      <div className="w-80 flex flex-col bg-slate-800 rounded-lg border border-slate-700 shadow-sm overflow-hidden flex-shrink-0">
        <div className="p-4 border-b border-slate-700 flex flex-col gap-3 bg-slate-850">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-slate-200">Notes</h2>
            <button 
              onClick={handleCreateNote}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
            >
              + New Note
            </button>
          </div>
          <input 
            type="text" 
            placeholder="Search notes..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-700/50">
          {filteredNotes.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">
              {searchQuery ? 'No notes match your search.' : 'No notes yet. Create one!'}
            </div>
          ) : (
            filteredNotes.map(note => (
              <div 
                key={note.id}
                onClick={() => setSelectedNote(note)}
                className={`p-4 cursor-pointer hover:bg-slate-750 transition-colors group relative ${selectedNote?.id === note.id ? 'bg-slate-700/50 border-l-2 border-blue-500' : 'border-l-2 border-transparent'}`}
              >
                <button 
                  onClick={(e) => handleDeleteNote(note.id, e)}
                  className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-all p-1"
                  title="Delete Note"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
                <h3 className="font-medium text-slate-200 truncate pr-6">{note.title || 'Untitled Note'}</h3>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  {note.content.replace(/\n/g, ' ') || 'No content...'}
                </p>
                <div className="text-[10px] text-slate-500 mt-2">
                  {new Date(note.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 bg-slate-800 rounded-lg border border-slate-700 shadow-sm flex flex-col min-w-0">
        {selectedNote ? (
          <div className="flex-1 flex flex-col h-full">
            <div className="p-6 border-b border-slate-700 bg-slate-850">
              <input 
                type="text" 
                value={editTitle}
                onChange={handleTitleChange}
                placeholder="Note Title"
                className="w-full bg-transparent text-2xl font-bold text-slate-100 placeholder-slate-600 focus:outline-none"
              />
              <div className="text-xs text-slate-500 mt-2 flex gap-4">
                <span>Last updated: {new Date(selectedNote.updatedAt).toLocaleString()}</span>
              </div>
            </div>
            <textarea 
              value={editContent}
              onChange={handleContentChange}
              placeholder="Start typing your notes here..."
              className="flex-1 w-full bg-transparent p-6 text-slate-300 resize-none focus:outline-none font-mono text-sm leading-relaxed"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
            <div className="w-16 h-16 mb-4 opacity-50">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <p>Select a note from the sidebar or create a new one.</p>
          </div>
        )}
      </div>
      
    </div>
  );
}

export default Notes;
