import { Link } from 'react-router-dom';
import { Calendar, Percent, Eye } from 'lucide-react';
import { getImageUrl } from '../services/api';

export default function ScanCard({ scan, onClick, compact = false }) {
  const isDR = scan.prediction === 'DR';
  const confidence = Math.round((scan.confidence || 0) * 100);
  const date = new Date(scan.created_at || scan.date);

  const thumbnail = scan.original_image
    ? getImageUrl(scan.original_image)
    : null;

  return (
    <div
      className={`
        bg-white rounded-2xl border border-border overflow-hidden
        hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5
        transition-all duration-300 cursor-pointer group
        ${compact ? '' : 'animate-fade-in'}
      `}
      onClick={() => onClick?.(scan)}
      role="button"
      tabIndex={0}
      aria-label={`Scan from ${date.toLocaleDateString()} — ${isDR ? 'DR Detected' : 'No DR'}`}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.(scan)}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] bg-gray-900 overflow-hidden">
        {thumbnail ? (
          <img
            src={thumbnail}
            alt="Retinal scan thumbnail"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Eye className="w-12 h-12 text-gray-700" />
          </div>
        )}
        {/* Result badge */}
        <div
          className={`
            absolute top-3 right-3 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider
            ${isDR ? 'bg-danger text-white' : 'bg-success text-white'}
            shadow-lg
          `}
        >
          {isDR ? 'DR Detected' : 'No DR'}
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-text-secondary">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {date.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <Percent className="w-3.5 h-3.5 text-text-muted" />
            <span className={isDR ? 'text-danger' : 'text-success'}>
              {confidence}%
            </span>
          </div>
        </div>

        {!compact && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-2 bg-surface-alt rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${isDR ? 'bg-danger' : 'bg-success'}`}
                style={{ width: `${confidence}%` }}
              />
            </div>
            <span className="text-xs text-text-muted">{confidence}% confident</span>
          </div>
        )}

        {scan.time && (
          <p className="mt-1 text-xs text-text-muted">
            {new Date(scan.created_at).toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        )}
      </div>
    </div>
  );
}
