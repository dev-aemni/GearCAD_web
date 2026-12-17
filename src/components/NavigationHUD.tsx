import React from 'react';
import { Plus, Minus, Maximize2, Hand, Compass } from 'lucide-react';
import { ViewportState } from '../types';

interface NavigationHUDProps {
  viewport: ViewportState;
  onUpdateViewport: (updater: (prev: ViewportState) => ViewportState) => void;
  onResetView: () => void;
  onTogglePanMode: () => void;
}

export const NavigationHUD: React.FC<NavigationHUDProps> = ({
  viewport,
  onUpdateViewport,
  onResetView,
  onTogglePanMode,
}) => {
  const handleZoom = (factor: number) => {
    onUpdateViewport((prev) => {
      const newZoom = Math.min(4.0, Math.max(0.15, prev.zoom * factor));
      return {
        ...prev,
        zoom: newZoom,
      };
    });
  };

  const zoomPercent = Math.round(viewport.zoom * 100);

  return (
    <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 z-20 flex flex-col items-end gap-1.5 sm:gap-2 select-none">
      {/* Zoom % & Coordinates Readout Badge */}
      <div
        id="hud-zoom-badge"
        className="bg-white/90 border border-[#D1D5DB] rounded px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-[10px] font-mono flex items-center gap-1.5 sm:gap-2 shadow-xs text-[#1E1E1E]"
      >
        <span className="text-[#7F8C8D] font-bold">SCALE:</span>
        <span className="font-bold">{zoomPercent}%</span>
        <span className="text-gray-300">|</span>
        <span className="text-gray-500">
          X: <span className="font-bold text-gray-800">{Math.round(viewport.x)}</span> Y:{' '}
          <span className="font-bold text-gray-800">{Math.round(viewport.y)}</span>
        </span>
      </div>

      {/* Navigation Stack */}
      <div
        id="hud-nav-stack"
        className="control-pill flex flex-col items-center rounded-lg overflow-hidden text-[#1E1E1E]"
      >
        {/* Zoom In */}
        <button
          id="btn-zoom-in"
          onClick={() => handleZoom(1.2)}
          className="w-10 h-10 flex items-center justify-center border-b border-gray-200 hover:bg-gray-100 transition-all cursor-pointer"
          title="Zoom In (+)"
        >
          <Plus className="w-4 h-4 text-[#1E1E1E]" />
        </button>

        {/* Zoom Out */}
        <button
          id="btn-zoom-out"
          onClick={() => handleZoom(0.83)}
          className="w-10 h-10 flex items-center justify-center border-b border-gray-200 hover:bg-gray-100 transition-all cursor-pointer"
          title="Zoom Out (-)"
        >
          <Minus className="w-4 h-4 text-[#1E1E1E]" />
        </button>

        {/* Pan Mode Hand Toggle */}
        <button
          id="btn-pan-mode"
          onClick={onTogglePanMode}
          className={`w-10 h-10 flex items-center justify-center border-b border-gray-200 transition-all cursor-pointer ${
            viewport.panMode ? 'bg-[#1E1E1E] text-white' : 'hover:bg-gray-100 text-[#1E1E1E]'
          }`}
          title="Toggle Pan Mode (H)"
        >
          <Hand className="w-4 h-4" />
        </button>

        {/* Fit to Viewport / Home */}
        <button
          id="btn-home-view"
          onClick={onResetView}
          className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 transition-all cursor-pointer"
          title="Fit Assembly to Viewport / Reset View"
        >
          <Maximize2 className="w-4 h-4 text-[#1E1E1E]" />
        </button>
      </div>
    </div>
  );
};

