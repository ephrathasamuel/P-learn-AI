import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { OfflineBanner } from '../common/OfflineBanner';
import { PWAInstallBanner } from '../common/PWAInstallBanner';
import { Menu } from 'lucide-react';

export const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
      <div className={`fixed inset-y-0 left-0 z-30 w-64 transform transition-transform duration-200 lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <div className="lg:hidden p-3 flex items-center border-b border-slate-800 bg-slate-900">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-300 hover:text-white" aria-label="Open menu"><Menu size={22} /></button>
          <span className="ml-3 h-3.5 w-3.5 rounded-full bg-sun" aria-hidden="true" />
          <span className="ml-2 font-bold text-slate-100">P-learn</span>
        </div>
        <TopBar />
        <OfflineBanner />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <Outlet />
        </main>
      </div>
      <PWAInstallBanner />
    </div>
  );
};
