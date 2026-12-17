import React, { useState } from 'react';
import { ComponentType } from '../types';
import { CircleDot, Disc, GitCommit, SlidersHorizontal, Activity, ArrowRightLeft } from 'lucide-react';

interface ToolPaletteProps {
  onAddComponent: (type: ComponentType) => void;
  activeTool?: ComponentType | null;
  onStartConnectDrive?: (type: 'belt' | 'chain') => void;
  isConnecting?: boolean;
}

export const ToolPalette: React.FC<ToolPaletteProps> = ({
  onAddComponent,
  onStartConnectDrive,
  isConnecting = false,
}) => {
  const [showTooltip, setShowTooltip] = useState(true);

  return (
    <div className="absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 sm:gap-2 select-none max-w-[98vw]">
      {/* Contextual Tooltip */}
      {showTooltip && (
        <div
          id="tool-palette-tooltip"
          className="bg-[#1E1E1E] text-white text-[9px] sm:text-[10px] px-2.5 sm:px-3 py-1 rounded-full uppercase tracking-wider opacity-90 flex items-center gap-2 shadow-md animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <span>CAD Parts: Tap to spawn gears, pulleys, worms & linkages</span>
          <button
            onClick={() => setShowTooltip(false)}
            className="text-white/60 hover:text-white text-xs leading-none ml-1 cursor-pointer"
            title="Dismiss"
          >
            &times;
          </button>
        </div>
      )}

      {/* Sleek Tool Palette Toolbar */}
      <div
        id="tool-palette-bar"
        className="control-pill px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl flex items-center gap-1 sm:gap-1.5 shadow-xl overflow-x-auto max-w-full border border-gray-300"
      >
        {/* 1. Add Gear */}
        <button
          id="tool-add-gear"
          onClick={() => onAddComponent('gear')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add Spur Gear"
        >
          <div className="w-5 h-5 sm:w-5 sm:h-5 border-2 border-[#1E1E1E] rounded-full flex items-center justify-center">
            <div className="w-[1px] h-full bg-[#1E1E1E] rotate-45"></div>
          </div>
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Gear
          </span>
        </button>

        {/* 2. Add Pulley */}
        <button
          id="tool-add-pulley"
          onClick={() => onAddComponent('pulley')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add V-Groove Pulley / Sheave"
        >
          <Disc className="w-5 h-5 text-[#1E1E1E]" />
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Pulley
          </span>
        </button>

        {/* 3. Add Belt Link */}
        <button
          id="tool-add-belt"
          onClick={() => (onStartConnectDrive ? onStartConnectDrive('belt') : onAddComponent('belt'))}
          className={`flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl group transition-all cursor-pointer shrink-0 ${
            isConnecting ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100 active:bg-gray-200'
          }`}
          title="Connect Belt Between Two Gears or Pulleys"
        >
          <div className="w-5 h-3.5 border-2 border-[#1E1E1E] rounded-full"></div>
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Belt
          </span>
        </button>

        {/* 4. Add Chain Link */}
        <button
          id="tool-add-chain"
          onClick={() => (onStartConnectDrive ? onStartConnectDrive('chain') : onAddComponent('chain'))}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Connect Roller Chain Drive"
        >
          <div className="w-5 h-3.5 border-2 border-[#1E1E1E] rounded-full flex items-center justify-center">
            <div className="w-2 h-1 border-y border-[#1E1E1E]"></div>
          </div>
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Chain
          </span>
        </button>

        {/* 5. Add Rack */}
        <button
          id="tool-add-rack"
          onClick={() => onAddComponent('rack')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add Linear Rack Actuator"
        >
          <div className="w-5 h-2 border-y border-[#1E1E1E]"></div>
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Rack
          </span>
        </button>

        {/* 6. Add Worm Drive */}
        <button
          id="tool-add-worm"
          onClick={() => onAddComponent('worm')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add Helical Worm Gear"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#1E1E1E] rotate-90" />
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Worm
          </span>
        </button>

        {/* 7. Add Piston */}
        <button
          id="tool-add-piston"
          onClick={() => onAddComponent('piston')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add Piston & Slider-Crank Mechanism"
        >
          <Activity className="w-4 h-4 text-[#1E1E1E]" />
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Piston
          </span>
        </button>

        {/* 8. Add Bevel Gear */}
        <button
          id="tool-add-bevel"
          onClick={() => onAddComponent('bevel')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add 90° Bevel Gear"
        >
          <ArrowRightLeft className="w-4 h-4 text-[#1E1E1E]" />
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Bevel
          </span>
        </button>

        {/* 9. Add Bearing */}
        <button
          id="tool-add-bearing"
          onClick={() => onAddComponent('bearing')}
          className="flex flex-col items-center justify-center px-2 py-1 sm:px-2.5 sm:py-1.5 hover:bg-gray-100 active:bg-gray-200 rounded-xl group transition-all cursor-pointer shrink-0"
          title="Add Ball Bearing"
        >
          <CircleDot className="w-4 h-4 text-[#1E1E1E]" />
          <span className="text-[8px] sm:text-[9px] font-bold mt-0.5 text-[#7F8C8D] group-hover:text-[#1E1E1E] uppercase">
            Bearing
          </span>
        </button>
      </div>
    </div>
  );
};
