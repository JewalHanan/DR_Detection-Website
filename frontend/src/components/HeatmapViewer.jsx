import { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2 } from 'lucide-react';

export default function HeatmapViewer({ originalUrl, heatmapUrl }) {
  const [zoom, setZoom] = useState(1);
  const [activeTab, setActiveTab] = useState('side-by-side'); // 'original' | 'heatmap' | 'side-by-side'

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.25, 3));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.25, 0.5));
  const handleReset = () => setZoom(1);

  return (
    <div className="animate-fade-in">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-3">
        <div className="flex items-center bg-surface-alt rounded-xl p-1 gap-0.5">
          {[
            { key: 'side-by-side', label: 'Side by Side' },
            { key: 'original', label: 'Original' },
            { key: 'heatmap', label: 'Heatmap' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === tab.key
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-text-secondary hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-surface-alt rounded-xl p-1">
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-lg text-text-secondary hover:text-text hover:bg-white transition-all"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-medium text-text-secondary min-w-[3rem] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-lg text-text-secondary hover:text-text hover:bg-white transition-all"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleReset}
            className="p-2 rounded-lg text-text-secondary hover:text-text hover:bg-white transition-all"
            aria-label="Reset zoom"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Images */}
      <div
        className={`
          overflow-auto rounded-2xl border border-border bg-gray-950
          ${activeTab === 'side-by-side' ? 'grid grid-cols-1 md:grid-cols-2 gap-px bg-border' : ''}
        `}
        style={{ maxHeight: '500px' }}
      >
        {(activeTab === 'original' || activeTab === 'side-by-side') && (
          <div className="relative bg-gray-950 overflow-auto">
            {activeTab === 'side-by-side' && (
              <div className="absolute top-3 left-3 z-10 bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-lg">
                Original Image
              </div>
            )}
            <div className="flex items-center justify-center min-h-[300px] p-4">
              <img
                src={originalUrl}
                alt="Original retinal fundus image"
                className="max-w-full max-h-[460px] object-contain transition-transform duration-200"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
          </div>
        )}

        {(activeTab === 'heatmap' || activeTab === 'side-by-side') && (
          <div className="relative bg-gray-950 overflow-auto">
            {activeTab === 'side-by-side' && (
              <div className="absolute top-3 left-3 z-10 bg-black/60 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-lg">
                Grad-CAM Heatmap
              </div>
            )}
            <div className="flex items-center justify-center min-h-[300px] p-4">
              <img
                src={heatmapUrl}
                alt="Grad-CAM heatmap showing AI focus areas — warm colors indicate regions of concern"
                className="max-w-full max-h-[460px] object-contain transition-transform duration-200"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Caption */}
      <p className="mt-3 text-sm text-text-muted text-center italic">
        The highlighted areas in the heatmap show regions the AI identified as relevant
        for its diagnosis. Warmer colours (red/yellow) indicate higher areas of concern.
      </p>
    </div>
  );
}
