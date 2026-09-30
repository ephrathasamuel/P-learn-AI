interface LoadingSpinnerProps { size?: 'sm' | 'md' | 'lg'; className?: string; }
export const LoadingSpinner = ({ size = 'md', className = '' }: LoadingSpinnerProps) => {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return <div className={`${sizes[size]} border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin ${className}`} role="status" aria-label="Loading" />;
};
