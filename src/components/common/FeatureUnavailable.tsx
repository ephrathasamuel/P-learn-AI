import { WifiOff, Cpu, AlertCircle } from 'lucide-react';
type Reason = 'offline' | 'ai-unavailable' | 'api-unavailable';
interface FeatureUnavailableProps { featureName: string; reason: Reason; retryAction?: () => void; }
const MESSAGES: Record<Reason, { icon: typeof WifiOff; text: string }> = {
  'offline': { icon: WifiOff, text: 'This feature requires an internet connection.' },
  'ai-unavailable': { icon: Cpu, text: 'This feature requires Ollama to be running locally.' },
  'api-unavailable': { icon: AlertCircle, text: 'This feature is temporarily unavailable.' },
};
export const FeatureUnavailable = ({ featureName, reason, retryAction }: FeatureUnavailableProps) => {
  const { icon: Icon, text } = MESSAGES[reason];
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center border border-slate-800 rounded-lg bg-slate-900/50">
      <Icon size={32} className="text-slate-500 mb-3" />
      <p className="font-medium text-slate-300 mb-1">{featureName} unavailable</p>
      <p className="text-sm text-slate-500 mb-4">{text}</p>
      {retryAction && <button onClick={retryAction} className="text-sm text-blue-400 hover:text-blue-300">Try again</button>}
    </div>
  );
};
