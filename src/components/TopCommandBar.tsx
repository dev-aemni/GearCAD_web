import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Camera, Layers, Trash2, Gauge, ChevronDown } from 'lucide-react';
import { PRESETS } from '../utils/presets';

interface TopCommandBarProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onResetSimulation: () => void;
  onOpenSnapshot: () => void;
  onSelectPreset: (presetId: string) => void;
  onClearWorkspace: () => void;
  simSpeed: number;
  onChangeSimSpeed: (speed: number) => void;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  isPlaying,
  onTogglePlay,
  onResetSimulation,
  onOpenSnapshot,
  onSelectPreset,
  onClearWorkspace,
  simSpeed,
  onChangeSimSpeed,
}) => {
  const [showPresets, setShowPresets] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  return (
    <div className="absolute top-3 left-3 sm:top-6 sm:left-6 z-20 flex items-center gap-2 select-none max-w-[calc(100vw-5rem)]">
      {/* Top Command Pill Container */}
      <div
        id="top-command-bar"
        className="control-pill px-2.5 sm:px-3 py-1.5 rounded-full flex items-center gap-2 sm:gap-3 text-[#1E1E1E] shadow-md shrink-0"
      >
        {/* Play / Pause Toggle Buttons */}
        <div className="flex items-center gap-1">
          <button
            id="btn-play"
            onClick={() => {
              if (!isPlaying) onTogglePlay();
            }}
            className={`w-7 h-7 flex items-center justify-center rounded transition-all ${
              isPlaying
                ? 'bg-[#1E1E1E] text-white shadow-xs'
                : 'border border-gray-300 hover:bg-gray-100 text-gray-700'
            }`}
            title="Run Simulation (Space)"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>
          <button
            id="btn-pause"
            onClick={() => {
              if (isPlaying) onTogglePlay();
            }}
            className={`w-7 h-7 flex items-center justify-center rounded transition-all ${
              !isPlaying
                ? 'bg-[#1E1E1E] text-white shadow-xs'
                : 'border border-gray-300 hover:bg-gray-100 text-gray-700'
            }`}
            title="Pause Simulation (Space)"
          >
            <Pause className="w-3.5 h-3.5 fill-current" />
          </button>
        </div>

        <div className="h-5 w-[1px] bg-gray-300"></div>

        {/* Text Actions */}
        <div className="flex items-center gap-3 text-[11px] font-bold tracking-tight uppercase">
          <button
            id="btn-reset"
            onClick={onResetSimulation}
            className="hover:text-blue-600 cursor-pointer transition-colors"
            title="Reset Rotational Phases"
          >
            Reset
          </button>
          <button
            id="btn-snapshot"
            onClick={onOpenSnapshot}
            className="hover:text-blue-600 cursor-pointer transition-colors"
            title="Export CAD Snapshot"
          >
            Snapshot
          </button>

          {/* Presets Button */}
          <div className="relative">
            <button
              id="btn-presets-menu"
              onClick={() => {
                setShowPresets(!showPresets);
                setShowSpeedMenu(false);
              }}
              className="hover:text-blue-600 cursor-pointer flex items-center gap-0.5 transition-colors"
            >
              <span>Presets</span>
              <ChevronDown className="w-3 h-3 text-gray-500" />
            </button>

            {showPresets && (
              <div
                id="presets-dropdown"
                className="absolute top-full left-0 mt-3 w-72 bg-white/98 backdrop-blur-md border border-[#D1D5DB] rounded-xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
              >
                <div className="text-[10px] font-bold text-[#7F8C8D] px-2 py-1 uppercase tracking-wider">
                  CAD Assemblies
                </div>
                <div className="space-y-1">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => {
                        onSelectPreset(preset.id);
                        setShowPresets(false);
                      }}
                      className="w-full text-left p-2 rounded-lg hover:bg-gray-100 transition-all group"
                    >
                      <div className="text-xs font-semibold text-gray-900 group-hover:text-blue-600">
                        {preset.name}
                      </div>
                      <div className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
                        {preset.description}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="h-px bg-gray-200 my-1" />

                <button
                  onClick={() => {
                    onClearWorkspace();
                    setShowPresets(false);
                  }}
                  className="w-full flex items-center gap-2 p-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Workspace</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Speed multiplier selector */}
        <div className="relative hidden md:block">
          <button
            id="btn-speed-toggle"
            onClick={() => {
              setShowSpeedMenu(!showSpeedMenu);
              setShowPresets(false);
            }}
            className="flex items-center gap-1 font-mono text-[10px] font-bold px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 transition-all"
          >
            <span>{simSpeed}x</span>
            <ChevronDown className="w-2.5 h-2.5 text-gray-400" />
          </button>

          {showSpeedMenu && (
            <div className="absolute top-full left-0 mt-2 bg-white border border-[#D1D5DB] rounded-lg shadow-xl p-1 z-50 min-w-[90px] flex flex-col gap-0.5">
              {[0.25, 0.5, 1, 2, 4].map((spd) => (
                <button
                  key={spd}
                  onClick={() => {
                    onChangeSimSpeed(spd);
                    setShowSpeedMenu(false);
                  }}
                  className={`px-2 py-1 text-xs rounded text-left font-mono ${
                    simSpeed === spd ? 'bg-[#1E1E1E] text-white font-bold' : 'hover:bg-gray-100 text-gray-800'
                  }`}
                >
                  {spd}x Speed
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Version Tag Pill */}
      <div className="bg-[#1E1E1E] px-3 py-1.5 rounded-full text-white text-[10px] font-mono tracking-wider shadow-sm">
        VER 2.4.0-CAD
      </div>
    </div>
  );
};

