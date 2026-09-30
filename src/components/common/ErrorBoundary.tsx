import { Component, type ErrorInfo, type ReactNode } from 'react';
interface Props { children: ReactNode; }
interface State { hasError: boolean; error?: Error; }
export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };
  public static getDerivedStateFromError(error: Error): State { return { hasError: true, error }; }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) { console.error('Uncaught error:', error, errorInfo); }
  public render() {
    if (this.state.hasError) return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 p-4">
        <h1 className="text-2xl font-bold mb-4">Something went wrong.</h1>
        <p className="text-red-400 mb-4 font-mono text-sm">{this.state.error?.message}</p>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
    return this.props.children;
  }
}
