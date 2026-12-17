import React from 'react';
import { Zap, Settings2, Trash2, RotateCw, Copy, X, ArrowRightLeft, RefreshCw } from 'lucide-react';
import { CADComponent, SpurGearComponent, PulleyComponent, RackComponent, BeltChainDriveComponent } from '../types';

interface SelectionQuickBarProps {
  selectedComponent: CADComponent;
  onSnapToMesh?: () => void;
  onToggleInspector: () => void;
  isInspectorOpen: boolean;
  onToggleCrank?: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onDeselect: () => void;
  hasOtherGears: boolean;
  onStartConnectDrive?: (type: 'belt' | 'chain') => void;
  onCenterRack?: () => void;
}

export const SelectionQuickBar: React.FC<SelectionQuickBarProps> = ({
  selectedComponent,
  onSnapToMesh,
  onToggleInspector,
  isInspectorOpen,
  onToggleCrank,
  onDuplicate,
  onDelete,
  onDeselect,
  hasOtherGears,
  onStartConnectDrive,
  onCenterRack,
}) => {
  const isGear = selectedComponent.type === 'gear';
  const isPulley = selectedComponent.type === 'pulley';
  const isRack = selectedComponent.type === 'rack';
  const isBeltOrChain = selectedComponent.type === 'belt' || selectedComponent.type === 'chain';

  const gear = isGear ? (selectedComponent as SpurGearComponent) : null;
  const pulley = isPulley ? (selectedComponent as PulleyComponent) : null;
  const rack = isRack ? (selectedComponent as RackComponent) : null;

  return (
    <div
      id="selection-quick-bar"
      className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 bg-[#1E1E1E]/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-white/15 max-w-[94vw] overflow-x-auto select-none transition-all animate-in fade-in slide-in-from-bottom-3 duration-200"
    >
      {/* Component Title Pill */}
      <div className="flex items-center gap-2 px-2.5 py-1 bg-white/10 rounded-xl text-xs">
        <span
          className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
          style={{ backgroundColor: selectedComponent.color || '#94A3B8' }}
        />
        <div className="flex flex-col">
          <span className="font-bold text-[11px] leading-tight truncate max-w-[110px] sm:max-w-[150px]">
            {selectedComponent.name}
          </span>
          {gear && (
            <span className="text-[9px] text-gray-300 font-mono">
              {gear.teeth}T • Ø{Math.round(gear.pitchRadius * 2)}mm • m{gear.module.toFixed(1)}
            </span>
          )}
          {pulley && (
            <span className="text-[9px] text-gray-300 font-mono">
              Ø{pulley.diameter}mm Sheave
            </span>
          )}
          {rack && (
            <span className="text-[9px] text-gray-300 font-mono">
              Stroke: ±{rack.strokeLimit || 160}mm
            </span>
          )}
        </div>
      </div>

      {/* Snap to Mesh Quick Action (for Gears) */}
      {isGear && hasOtherGears && onSnapToMesh && (
        <button
          id="btn-quick-snap-mesh"
          onClick={onSnapToMesh}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 shrink-0"
          title="Auto-snap and mesh teeth with closest gear"
        >
          <Zap className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
          <span className="whitespace-nowrap">Snap Mesh</span>
        </button>
      )}

      {/* Link with Belt/Chain (for Gears & Pulleys) */}
      {(isGear || isPulley) && onStartConnectDrive && (
        <button
          id="btn-quick-link-belt"
          onClick={() => onStartConnectDrive('belt')}
          className="flex items-center gap-1 px-2 py-1.5 bg-white/10 hover:bg-white/20 active:bg-white/30 text-gray-200 rounded-xl text-xs font-semibold transition-all shrink-0"
          title="Link this part to another via belt"
        >
          <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden sm:inline">Link Belt</span>
        </button>
      )}

      {/* Center Rack Linear Position */}
      {isRack && onCenterRack && (
        <button
          id="btn-quick-center-rack"
          onClick={onCenterRack}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 active:bg-white/30 text-gray-200 rounded-xl text-xs font-semibold transition-all shrink-0"
          title="Reset rack to centered guide position"
        >
          <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
          <span>Center</span>
        </button>
      )}

      {/* Toggle Rotatable Crank Handle */}
      {isGear && onToggleCrank && (
        <button
          id="btn-quick-toggle-crank"
          onClick={onToggleCrank}
          className={`flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
            gear?.hasCrank
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-white/10 text-gray-200 hover:bg-white/20'
          }`}
          title="Toggle rotatable handle on gear"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Crank</span>
        </button>
      )}

      {/* Toggle Inspector Modal */}
      <button
        id="btn-quick-toggle-inspector"
        onClick={onToggleInspector}
        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
          isInspectorOpen ? 'bg-white text-black font-bold' : 'bg-white/10 text-gray-200 hover:bg-white/20'
        }`}
        title="Open Full Parameter Inspector"
      >
        <Settings2 className="w-3.5 h-3.5" />
        <span>Specs</span>
      </button>

      {/* Duplicate */}
      <button
        id="btn-quick-duplicate"
        onClick={onDuplicate}
        className="p-1.5 bg-white/10 hover:bg-white/20 active:bg-white/30 text-gray-200 rounded-xl transition-all shrink-0"
        title="Duplicate Component"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>

      {/* Delete */}
      <button
        id="btn-quick-delete"
        onClick={onDelete}
        className="p-1.5 bg-red-500/20 hover:bg-red-500/30 active:bg-red-500/40 text-red-300 rounded-xl transition-all shrink-0"
        title="Delete Component"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {/* Deselect */}
      <button
        id="btn-quick-deselect"
        onClick={onDeselect}
        className="p-1 bg-white/10 hover:bg-white/20 text-gray-400 hover:text-white rounded-xl transition-all shrink-0 ml-0.5"
        title="Deselect"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
