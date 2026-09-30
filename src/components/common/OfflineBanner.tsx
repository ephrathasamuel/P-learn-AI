import { WifiOff } from 'lucide-react';
import { useAppStore } from '@/stores/app.store';
export const OfflineBanner = () => {
  const isOnline = useAppStore(s => s.isOnline);
  if (isOnline) return null;
  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-amber-400 text-sm" role="alert">
      <WifiOff size={14} />
      <span>You're offline. Local features continue to work normally.</span>
    </div>
  );
};
