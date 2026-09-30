import { useAppStore } from '@/stores/app.store';
import { Wifi, WifiOff, Cpu } from 'lucide-react';
export const TopBar = () => {
  const { isOnline, isAIAvailable } = useAppStore();
  return (
    <header className="h-14 hidden lg:flex items-center justify-end px-6 bg-slate-950 border-b border-slate-800 gap-3">
      <span className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${isOnline ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
        {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}{isOnline ? 'Online' : 'Offline'}
      </span>
      <span className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${isAIAvailable ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-slate-800 border-slate-700 text-slate-500'}`}>
        <Cpu size={12} />{isAIAvailable ? 'AI Ready' : 'AI Offline'}
      </span>
    </header>
  );
};
