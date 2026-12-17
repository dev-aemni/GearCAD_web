import React from 'react';
import {
  Zap,
  RotateCw,
  Plus,
  Play,
  Pause,
  Layers,
  ArrowRightLeft,
  Sliders,
  Maximize,
  HelpCircle,
  Activity,
  Compass,
} from 'lucide-react';
import { ComponentType, CADComponent, SpurGearComponent } from '../types';

interface DesktopFastEquipmentDockProps {
  onAddComponent: (type: ComponentType) => void;
  onStartConnectDrive: (type: 'belt' | 'chain') => void;
  selectedComponent: CADComponent | null;
  onUpdateComponent: (updated: CADComponent) => void;
  onSnapToMesh?: () => void;
  onAlignHorizontal?: () => void;
  onAlignVertical?: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onResetSimulation: () => void;
  onOpenHelp: () => void;
  hasOtherGears: boolean;
}

export const DesktopFastEquipmentDock: React.FC<DesktopFastEquipmentDockProps> = ({
  onAddComponent,
  onStartConnectDrive,
  selectedComponent,
  onUpdateComponent,
  onSnapToMesh,
  onAlignHorizontal,
  onAlignVertical,
  isPlaying,
  onTogglePlay,
  onResetSimulation,
  onOpenHelp,
  hasOtherGears,
}) => {
  const isGear = selectedComponent?.type === 'gear';
  const gear = isGear ? (selectedComponent as SpurGearComponent) : null;

  return (
    <aside
      id="desktop-fast-equipment-dock"
      aria-label="Desktop Fast CAD Equipment Panel"
      className="hidden lg:flex flex-col gap-2 absolute top-20 left-6 z-20 select-none animate-in fade-in slide-in-from-left-4 duration-200"
    >
      {/* Primary Fast Equipment Toolbar */}
      <div className="bg-[#1E1E1E]/95 backdrop-blur-md text-white p-2 rounded-2xl shadow-2xl border border-white/10 flex flex-col gap-1.5 w-48">
        <div className="px-2 py-1 flex items-center justify-between border-b border-white/10 mb-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="text-[10px] font-bold tracking-wider uppercase text-gray-300">Fast Equipment</span>
          </div>
          <span className="text-[9px] font-mono text-gray-400 bg-white/10 px-1 rounded">DESKTOP</span>
        </div>

        {/* 1-Click Equipment Grid */}
        <div className="grid grid-cols-2 gap-1 text-[10px]">
          <button
            id="fast-tool-gear"
            onClick={() => onAddComponent('gear')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [G] - Spawn Spur Gear"
          >
            <div className="w-3.5 h-3.5 border border-white/70 rounded-full flex items-center justify-center shrink-0">
              <div className="w-[1px] h-full bg-white/70 rotate-45"></div>
            </div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Gear</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">G</span>
          </button>

          <button
            id="fast-tool-pulley"
            onClick={() => onAddComponent('pulley')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [P] - Spawn V-Belt Pulley"
          >
            <div className="w-3.5 h-3.5 border-2 border-emerald-400 rounded-full shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Pulley</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">P</span>
          </button>

          <button
            id="fast-tool-belt"
            onClick={() => onStartConnectDrive('belt')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [B] - Interactive Belt Linker"
          >
            <div className="w-3.5 h-2.5 border border-amber-400 rounded-full shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Belt</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">B</span>
          </button>

          <button
            id="fast-tool-chain"
            onClick={() => onStartConnectDrive('chain')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [C] - Interactive Chain Linker"
          >
            <div className="w-3.5 h-2.5 border border-blue-400 rounded-full flex items-center justify-center shrink-0">
              <div className="w-1.5 h-[1px] bg-blue-400"></div>
            </div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Chain</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">C</span>
          </button>

          <button
            id="fast-tool-rack"
            onClick={() => onAddComponent('rack')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [R] - Linear Rack with Stroke Limits"
          >
            <div className="w-3.5 h-1.5 border-y border-purple-400 shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Rack</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">R</span>
          </button>

          <button
            id="fast-tool-piston"
            onClick={() => onAddComponent('piston')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [L] - Piston Crank-Slider Engine"
          >
            <div className="w-3.5 h-2.5 bg-cyan-500/30 border border-cyan-400 rounded-xs shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Piston</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">L</span>
          </button>

          <button
            id="fast-tool-worm"
            onClick={() => onAddComponent('worm')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [W] - Worm Screw Drive"
          >
            <div className="w-3.5 h-2 border-dashed border border-orange-400 shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Worm</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">W</span>
          </button>

          <button
            id="fast-tool-bevel"
            onClick={() => onAddComponent('bevel')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [V] - 90° Bevel Gear"
          >
            <div className="w-3 h-3 border-l-2 border-b-2 border-rose-400 shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Bevel</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">V</span>
          </button>

          <button
            id="fast-tool-shaft"
            onClick={() => onAddComponent('shaft')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [S] - Transmission Axle Shaft"
          >
            <div className="w-2 h-2 bg-gray-400 rounded-full shrink-0"></div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Shaft</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">S</span>
          </button>

          <button
            id="fast-tool-bearing"
            onClick={() => onAddComponent('bearing')}
            className="flex items-center gap-1.5 px-2 py-1.5 bg-white/5 hover:bg-white/15 active:bg-blue-600 rounded-lg text-left transition-all group"
            title="Hotkey: [E] - Ball Bearing Support"
          >
            <div className="w-3.5 h-3.5 border border-white/60 rounded-full flex items-center justify-center shrink-0">
              <div className="w-1.5 h-1.5 border border-white/80 rounded-full"></div>
            </div>
            <span className="font-semibold text-gray-200 group-hover:text-white truncate">Bearing</span>
            <span className="ml-auto text-[8px] font-mono text-gray-400 bg-white/10 px-1 rounded">E</span>
          </button>
        </div>

        {/* Fast Kinematic Alignment Tools */}
        <div className="pt-2 border-t border-white/10 flex flex-col gap-1">
          <span className="text-[9px] font-bold tracking-wider uppercase text-gray-400 px-1">Rapid Alignment</span>

          {isGear && hasOtherGears && onSnapToMesh && (
            <button
              id="dock-btn-snap-mesh"
              onClick={onSnapToMesh}
              className="flex items-center justify-between px-2 py-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-lg text-xs font-bold transition-all shadow-md active:scale-98"
              title="Hotkey: [M] - Snap and mesh involute teeth with adjacent gear"
            >
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>Snap to Mesh</span>
              </div>
              <span className="text-[9px] font-mono bg-blue-800/60 px-1.5 py-0.5 rounded">M</span>
            </button>
          )}

          {onAlignHorizontal && (
            <button
              onClick={onAlignHorizontal}
              className="flex items-center justify-between px-2 py-1 bg-white/5 hover:bg-white/15 text-gray-200 rounded-md text-[10px] transition-all"
              title="Align selected components horizontally"
            >
              <span>Align Horizontal</span>
              <span className="text-[8px] text-gray-400">Y-Axis</span>
            </button>
          )}

          {onAlignVertical && (
            <button
              onClick={onAlignVertical}
              className="flex items-center justify-between px-2 py-1 bg-white/5 hover:bg-white/15 text-gray-200 rounded-md text-[10px] transition-all"
              title="Align selected components vertically"
            >
              <span>Align Vertical</span>
              <span className="text-[8px] text-gray-400">X-Axis</span>
            </button>
          )}
        </div>

        {/* Selected Gear Fast Numeric Stepper */}
        {gear && (
          <div className="pt-2 border-t border-white/10 flex flex-col gap-1.5">
            <div className="flex justify-between items-center px-1 text-[10px]">
              <span className="text-gray-400 font-bold uppercase">Teeth Count</span>
              <span className="font-mono font-bold text-amber-400">{gear.teeth} T</span>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => onUpdateComponent({ ...gear, teeth: Math.max(8, gear.teeth - 1), pitchRadius: (gear.teeth - 1) * (gear.module / 2) })}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded font-mono font-bold text-xs active:scale-95"
              >
                -1
              </button>
              <button
                onClick={() => onUpdateComponent({ ...gear, teeth: Math.max(8, gear.teeth - 4), pitchRadius: (gear.teeth - 4) * (gear.module / 2) })}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded font-mono font-bold text-xs active:scale-95"
              >
                -4
              </button>
              <button
                onClick={() => onUpdateComponent({ ...gear, teeth: Math.min(120, gear.teeth + 1), pitchRadius: (gear.teeth + 1) * (gear.module / 2) })}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded font-mono font-bold text-xs active:scale-95"
              >
                +1
              </button>
              <button
                onClick={() => onUpdateComponent({ ...gear, teeth: Math.min(120, gear.teeth + 4), pitchRadius: (gear.teeth + 4) * (gear.module / 2) })}
                className="flex-1 py-1 bg-white/10 hover:bg-white/20 rounded font-mono font-bold text-xs active:scale-95"
              >
                +4
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
