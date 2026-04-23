import { Loader2 } from 'lucide-react';

const sizeClasses = {
  sm: 'w-5 h-5',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

export default function LoadingSpinner({ size = 'md', text, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${className}`} role="status" aria-label="Loading">
      <div className="relative">
        <div className={`${sizeClasses[size]} rounded-full border-4 border-primary-100 border-t-primary animate-spin`} />
      </div>
      {text && <p className="text-text-secondary text-sm font-medium">{text}</p>}
      <span className="sr-only">Loading</span>
    </div>
  );
}
