import { CheckCircle, AlertTriangle } from 'lucide-react';

export default function ResultBanner({ result, className = '' }) {
  const isDR = result === 'DR';

  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl px-8 py-6 text-white
        ${isDR ? 'result-dr' : 'result-no-dr'}
        animate-fade-in-up ${className}
      `}
      role="alert"
      aria-live="polite"
    >
      {/* Decorative circles */}
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -bottom-4 -left-4 w-16 h-16 rounded-full bg-white/5" />

      <div className="relative flex items-center gap-5">
        <div
          className={`
            w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0
            ${isDR ? 'bg-white/20' : 'bg-white/20'}
          `}
        >
          {isDR ? (
            <AlertTriangle className="w-9 h-9" />
          ) : (
            <CheckCircle className="w-9 h-9" />
          )}
        </div>

        <div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-1">
            {isDR
              ? 'Diabetic Retinopathy Detected'
              : 'No Diabetic Retinopathy Detected'}
          </h2>
          <p className="text-white/80 text-sm sm:text-base">
            {isDR
              ? 'Signs consistent with diabetic retinopathy were identified by the AI model.'
              : 'The AI model did not detect signs of diabetic retinopathy in this image.'}
          </p>
        </div>
      </div>
    </div>
  );
}
