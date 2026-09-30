import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppRoutes } from './routes';
import { useAppStore } from './stores/app.store';
import { aiService } from './ai/ai-service';
import { userService } from './services/user.service';
import { LoadingSpinner } from './components/common/LoadingSpinner';

const AppContent = () => {
  const { setTheme, setOnline, setAIAvailable, isInitialized, setInitialized } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [checkingProfile, setCheckingProfile] = useState(true);

  useEffect(() => {
    const updateOnlineStatus = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    document.documentElement.classList.add('dark');
    setTheme('dark');

    const initialize = async () => {
      const aiAvailable = await aiService.checkAvailability();
      setAIAvailable(aiAvailable);
      const hasProfile = await userService.hasProfile();
      if (!hasProfile && location.pathname !== '/onboarding') {
        navigate('/onboarding', { replace: true });
      } else if (hasProfile && location.pathname === '/onboarding') {
        navigate('/today', { replace: true });
      }
      setCheckingProfile(false);
      setInitialized(true);
    };

    initialize();
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [navigate, location.pathname, setAIAvailable, setInitialized, setOnline, setTheme]);

  if (checkingProfile || !isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-slate-400 text-sm">Loading P-Learn AI...</p>
        </div>
      </div>
    );
  }

  return <AppRoutes />;
};

const App = () => <AppContent />;
export default App;
