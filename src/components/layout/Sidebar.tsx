import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, BookOpen, Calendar, Library, Briefcase, TrendingUp, BrainCircuit, MessageSquare, FileText, BarChart, Settings, Sparkles, Users, Layers, Sigma, Target, X } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/daily', label: 'Daily Lesson', icon: Sparkles },
  { path: '/cards', label: 'Cards', icon: Layers },
  { path: '/maths', label: 'Maths', icon: Sigma },
  { path: '/plan', label: 'Exam Plan', icon: Target },
  { path: '/today', label: 'Today', icon: CalendarDays },
  { path: '/curriculum', label: 'Curriculum', icon: BookOpen },
  { path: '/calendar', label: 'Calendar', icon: Calendar },
  { path: '/resources', label: 'Resources', icon: Library },
  { path: '/projects', label: 'Projects', icon: Briefcase },
  { path: '/jobs', label: 'Job Market', icon: TrendingUp },
  { path: '/skills', label: 'Skills', icon: BrainCircuit },
  { path: '/tutor', label: 'AI Tutor', icon: MessageSquare },
  { path: '/notes', label: 'Notes', icon: FileText },
  { path: '/progress', label: 'Progress', icon: BarChart },
  { path: '/class', label: 'Class', icon: Users },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar = ({ onClose }: { onClose?: () => void }) => (
  <div className="flex flex-col h-full bg-slate-900 text-slate-300">
    <div className="p-4 flex items-center justify-between border-b border-slate-800">
      <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
        <span className="h-3.5 w-3.5 rounded-full bg-sun" aria-hidden="true" />
        P-learn
      </h1>
      {onClose && <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white"><X size={20} /></button>}
    </div>
    <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5 scrollbar-thin">
      {navItems.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={path} onClick={onClose} end={path === '/'}
          className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${isActive ? 'bg-blue-600/15 text-blue-400 font-medium' : 'hover:bg-slate-800 hover:text-slate-100'}`}>
          <Icon size={17} /><span>{label}</span>
        </NavLink>
      ))}
    </nav>
    <div className="mt-auto pt-4 border-t border-slate-800 px-3 py-3">
      <p className="text-xs text-slate-500 text-center">P-learn v0.1.0</p>
    </div>
  </div>
);
