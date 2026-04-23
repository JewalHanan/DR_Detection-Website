import { useEffect, useState } from 'react';

export default function ConfidenceBar({ confidence, result, showRing = true }) {
  const [animatedConfidence, setAnimatedConfidence] = useState(0);
  const percentage = Math.round(confidence * 100);
  const isDR = result === 'DR';

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedConfidence(percentage);
    }, 300);
    return () => clearTimeout(timer);
  }, [percentage]);

  // SVG ring calculation
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedConfidence / 100) * circumference;

  const colorClass = isDR ? 'text-danger' : 'text-success';
  const bgColorClass = isDR ? 'bg-danger' : 'bg-success';
  const trackColor = isDR ? '#FEE2E2' : '#D1FAE5';
  const strokeColor = isDR ? '#DC2626' : '#059669';

  return (
    <div className="flex flex-col sm:flex-row items-center gap-8">
      {/* Confidence Ring */}
      {showRing && (
        <div className="relative w-36 h-36 flex-shrink-0">
          <svg className="w-full h-full confidence-ring" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={trackColor}
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-3xl font-bold ${colorClass}`}>
              {animatedConfidence}%
            </span>
            <span className="text-xs text-text-muted font-medium">Confidence</span>
          </div>
        </div>
      )}

      {/* Probability Breakdown */}
      <div className="flex-1 w-full space-y-4">
        <h3 className="text-sm font-semibold text-text uppercase tracking-wider">
          Probability Breakdown
        </h3>

        {/* DR Bar */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-sm font-medium text-text">DR Detected</span>
            <span className="text-sm font-bold text-danger">
              {isDR ? percentage : 100 - percentage}%
            </span>
          </div>
          <div className="h-3 bg-danger-light rounded-full overflow-hidden">
            <div
              className="h-full bg-danger rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${isDR ? animatedConfidence : 100 - animatedConfidence}%` }}
            />
          </div>
        </div>

        {/* No DR Bar */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-sm font-medium text-text">No DR</span>
            <span className="text-sm font-bold text-success">
              {isDR ? 100 - percentage : percentage}%
            </span>
          </div>
          <div className="h-3 bg-success-light rounded-full overflow-hidden">
            <div
              className="h-full bg-success rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${isDR ? 100 - animatedConfidence : animatedConfidence}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
