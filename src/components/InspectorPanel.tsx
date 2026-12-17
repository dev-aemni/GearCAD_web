import React, { useState } from 'react';
import { Trash2, Copy, Zap, Anchor, Minimize2, Maximize2, X, RefreshCw, ArrowRightLeft } from 'lucide-react';
import {
  CADComponent,
  SpurGearComponent,
  RackComponent,
  BearingComponent,
  ShaftComponent,
  PulleyComponent,
  WormDriveComponent,
  PistonLinkageComponent,
  BevelGearComponent,
  BeltChainDriveComponent,
  MaterialType,
} from '../types';
import { calculateGearDimensions } from '../utils/cadMath';

interface InspectorPanelProps {
  selectedComponent: CADComponent | null;
  allComponents?: CADComponent[];
  onUpdateComponent: (updated: CADComponent) => void;
  onDeleteComponent: (id: string) => void;
  onDuplicateComponent: (component: CADComponent) => void;
  onClose: () => void;
  onSnapToMesh?: () => void;
  hasOtherGears?: boolean;
}

const MATERIALS: MaterialType[] = ['Steel', 'Plastic', 'Brass', 'Aluminum', 'Dark Alloy', 'Bronze', 'Cast Iron'];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  selectedComponent,
  allComponents = [],
  onUpdateComponent,
  onDeleteComponent,
  onDuplicateComponent,
  onClose,
  onSnapToMesh,
  hasOtherGears = false,
}) => {
  const [panelPos, setPanelPos] = useState({ x: 0, y: 0 });
  const [isDraggingHeader, setIsDraggingHeader] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isCollapsed, setIsCollapsed] = useState(false);

  if (!selectedComponent) return null;

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (window.innerWidth < 768) return;
    setIsDraggingHeader(true);
    setDragStart({ x: e.clientX - panelPos.x, y: e.clientY - panelPos.y });
  };

  const handleHeaderMouseMove = (e: React.MouseEvent) => {
    if (isDraggingHeader) {
      setPanelPos({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleHeaderMouseUp = () => {
    setIsDraggingHeader(false);
  };

  const hexId =
    '0x' +
    (
      Math.abs(selectedComponent.id.split('').reduce((a, b) => (a << 5) - a + b.charCodeAt(0), 0)) %
      0xfffff
    )
      .toString(16)
      .toUpperCase()
      .padStart(5, '0');

  const gearsAndPulleys = allComponents.filter((c) => c.type === 'gear' || c.type === 'pulley');

  return (
    <div
      id="cad-inspector-window"
      onMouseMove={handleHeaderMouseMove}
      onMouseUp={handleHeaderMouseUp}
      style={{
        transform: window.innerWidth >= 768 ? `translate(${panelPos.x}px, ${panelPos.y}px)` : undefined,
      }}
      className="fixed md:top-6 md:right-6 md:w-80 max-md:inset-x-2 max-md:bottom-2 z-30 inspector-glass rounded-2xl overflow-hidden shadow-2xl text-[#1E1E1E] select-none animate-in fade-in slide-in-from-bottom-4 md:slide-in-from-right-4 duration-200 flex flex-col max-h-[75vh] md:max-h-[85vh] border border-gray-300"
    >
      {/* Header */}
      <div
        id="inspector-header"
        onMouseDown={handleHeaderMouseDown}
        className="bg-[#1E1E1E] p-3 flex justify-between items-center cursor-grab active:cursor-grabbing shrink-0"
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full border border-white/40"
            style={{ backgroundColor: selectedComponent.color || '#94A3B8' }}
          />
          <span className="text-white text-[11px] font-bold uppercase tracking-widest">
            {selectedComponent.type} Specs
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-white opacity-70 hover:opacity-100 p-1 rounded hover:bg-white/10 transition-colors"
            title={isCollapsed ? 'Expand Specs' : 'Collapse Specs'}
          >
            {isCollapsed ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            id="btn-close-inspector"
            onClick={onClose}
            className="text-white opacity-70 hover:opacity-100 p-1 rounded hover:bg-white/10 transition-colors"
            title="Close Inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsed Strip */}
      {isCollapsed ? (
        <div className="p-2.5 bg-white/90 flex items-center justify-between text-xs">
          <span className="font-bold truncate text-[#1E1E1E]">{selectedComponent.name}</span>
          <button
            onClick={() => setIsCollapsed(false)}
            className="text-[10px] font-bold text-blue-600 uppercase hover:underline"
          >
            Open Details
          </button>
        </div>
      ) : (
        /* Expanded Content */
        <div className="p-3.5 space-y-3 overflow-y-auto text-xs bg-white/85">
          {/* Snap to Mesh Quick Action */}
          {selectedComponent.type === 'gear' && hasOtherGears && onSnapToMesh && (
            <button
              id="btn-inspector-snap-mesh"
              onClick={onSnapToMesh}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-bold text-xs shadow-md transition-all active:scale-[0.98]"
            >
              <Zap className="w-4 h-4 fill-amber-300 text-amber-300" />
              <span>Snap & Mesh to Closest Gear</span>
            </button>
          )}

          {/* Component Name */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Component Name</label>
            <input
              id="input-comp-name"
              type="text"
              value={selectedComponent.name}
              onChange={(e) => onUpdateComponent({ ...selectedComponent, name: e.target.value })}
              className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2.5 py-1 text-xs outline-none focus:border-[#1E1E1E]"
            />
          </div>

          {/* Position Coordinates */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Pos X (mm)</label>
              <input
                id="input-pos-x"
                type="number"
                value={Math.round(selectedComponent.x)}
                onChange={(e) =>
                  onUpdateComponent({
                    ...selectedComponent,
                    x: parseFloat(e.target.value) || 0,
                    ...(selectedComponent.type === 'rack'
                      ? { baseX: parseFloat(e.target.value) || 0, linearPosition: 0 }
                      : {}),
                  })
                }
                className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs font-mono outline-none focus:border-[#1E1E1E]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Pos Y (mm)</label>
              <input
                id="input-pos-y"
                type="number"
                value={Math.round(selectedComponent.y)}
                onChange={(e) =>
                  onUpdateComponent({
                    ...selectedComponent,
                    y: parseFloat(e.target.value) || 0,
                    ...(selectedComponent.type === 'rack' ? { baseY: parseFloat(e.target.value) || 0 } : {}),
                  })
                }
                className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs font-mono outline-none focus:border-[#1E1E1E]"
              />
            </div>
          </div>

          {/* 1. GEAR SPECIFIC CONTROLS */}
          {selectedComponent.type === 'gear' && (() => {
            const gear = selectedComponent as SpurGearComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                {/* Teeth Count */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Teeth Count (N)</label>
                    <span className="font-mono text-xs font-bold text-[#1E1E1E]">{gear.teeth}T</span>
                  </div>
                  <input
                    id="slider-teeth-count"
                    type="range"
                    min="8"
                    max="80"
                    value={gear.teeth}
                    onChange={(e) => {
                      const count = parseInt(e.target.value);
                      const dims = calculateGearDimensions(count, gear.module, false);
                      onUpdateComponent({ ...gear, ...dims });
                    }}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {/* Pitch Radius Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Pitch Radius (r)</label>
                    <span className="font-mono text-xs font-bold text-[#1E1E1E]">{Math.round(gear.pitchRadius)} mm</span>
                  </div>
                  <input
                    id="slider-pitch-radius"
                    type="range"
                    min="20"
                    max="200"
                    value={Math.round(gear.pitchRadius)}
                    onChange={(e) => {
                      const radius = parseFloat(e.target.value);
                      const dims = calculateGearDimensions(gear.teeth, radius, true);
                      onUpdateComponent({ ...gear, ...dims });
                    }}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {/* Readout stats */}
                <div className="grid grid-cols-3 gap-1.5 text-xs">
                  <div className="bg-white/90 border border-[#D1D5DB] rounded-lg p-1.5 text-center">
                    <div className="text-[8px] uppercase text-[#7F8C8D] font-bold">Pitch Dia (Ø)</div>
                    <div className="font-mono font-bold text-[#1E1E1E] text-xs mt-0.5">
                      {Math.round(gear.pitchRadius * 2)} mm
                    </div>
                  </div>
                  <div className="bg-white/90 border border-[#D1D5DB] rounded-lg p-1.5 text-center">
                    <div className="text-[8px] uppercase text-[#7F8C8D] font-bold">Module (m)</div>
                    <div className="font-mono font-bold text-[#1E1E1E] text-xs mt-0.5">{gear.module.toFixed(2)}</div>
                  </div>
                  <div className="bg-white/90 border border-[#D1D5DB] rounded-lg p-1.5 text-center">
                    <div className="text-[8px] uppercase text-[#7F8C8D] font-bold">Outer Dia (Ø)</div>
                    <div className="font-mono font-bold text-[#1E1E1E] text-xs mt-0.5">
                      {Math.round(gear.outerRadius * 2)} mm
                    </div>
                  </div>
                </div>

                {/* Crank Handle Toggle */}
                <div className="flex items-center justify-between py-1 border-t border-gray-200">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold flex items-center gap-1 cursor-pointer">
                    <Anchor className="w-3.5 h-3.5 text-[#1E1E1E]" />
                    <span>Rotatable Crank Handle</span>
                  </label>
                  <input
                    type="checkbox"
                    checked={gear.hasCrank}
                    onChange={(e) => onUpdateComponent({ ...gear, hasCrank: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {/* Driver Motor */}
                <div className="flex items-center justify-between py-1 border-t border-gray-200">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold flex items-center gap-1 cursor-pointer">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>Motor Driver</span>
                  </label>
                  <input
                    type="checkbox"
                    checked={gear.isDriver}
                    onChange={(e) => onUpdateComponent({ ...gear, isDriver: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {gear.isDriver && (
                  <div className="space-y-1 bg-white/90 border border-[#D1D5DB] rounded-lg p-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-[#7F8C8D] uppercase font-bold">Motor Speed (RPM)</span>
                      <span className="font-bold">{gear.targetRpm} RPM</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      step="5"
                      value={gear.targetRpm}
                      onChange={(e) => onUpdateComponent({ ...gear, targetRpm: parseInt(e.target.value) })}
                      className="w-full accent-[#1E1E1E] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* 2. PULLEY SPECIFIC CONTROLS */}
          {selectedComponent.type === 'pulley' && (() => {
            const pulley = selectedComponent as PulleyComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Outer Diameter</label>
                    <span className="font-mono font-bold text-xs">Ø{pulley.diameter} mm</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="300"
                    step="5"
                    value={pulley.diameter}
                    onChange={(e) => {
                      const d = parseInt(e.target.value);
                      onUpdateComponent({ ...pulley, diameter: d, pitchRadius: d * 0.45 });
                    }}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Spokes / Cutouts</label>
                  <input
                    type="checkbox"
                    checked={pulley.hasSpokes}
                    onChange={(e) => onUpdateComponent({ ...pulley, hasSpokes: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-gray-200">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Motor Driver</span>
                  </label>
                  <input
                    type="checkbox"
                    checked={pulley.isDriver}
                    onChange={(e) => onUpdateComponent({ ...pulley, isDriver: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {pulley.isDriver && (
                  <div className="space-y-1 bg-white/90 border border-[#D1D5DB] rounded-lg p-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-[#7F8C8D] uppercase font-bold">Motor Speed (RPM)</span>
                      <span className="font-bold">{pulley.targetRpm} RPM</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      step="5"
                      value={pulley.targetRpm}
                      onChange={(e) => onUpdateComponent({ ...pulley, targetRpm: parseInt(e.target.value) })}
                      className="w-full accent-[#1E1E1E] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* 3. WORM DRIVE CONTROLS */}
          {selectedComponent.type === 'worm' && (() => {
            const worm = selectedComponent as WormDriveComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Lead Pitch</label>
                    <span className="font-mono font-bold text-xs">{worm.leadPitch} mm/rev</span>
                  </div>
                  <input
                    type="range"
                    min="8"
                    max="30"
                    value={worm.leadPitch}
                    onChange={(e) => onUpdateComponent({ ...worm, leadPitch: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Worm Length</label>
                    <span className="font-mono font-bold text-xs">{worm.length} mm</span>
                  </div>
                  <input
                    type="range"
                    min="80"
                    max="300"
                    value={worm.length}
                    onChange={(e) => onUpdateComponent({ ...worm, length: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-gray-200">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Motor Driver</label>
                  <input
                    type="checkbox"
                    checked={worm.isDriver}
                    onChange={(e) => onUpdateComponent({ ...worm, isDriver: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                {worm.isDriver && (
                  <div className="space-y-1 bg-white/90 border border-[#D1D5DB] rounded-lg p-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-[#7F8C8D] uppercase font-bold">Motor RPM</span>
                      <span className="font-bold">{worm.targetRpm} RPM</span>
                    </div>
                    <input
                      type="range"
                      min="-60"
                      max="60"
                      step="5"
                      value={worm.targetRpm}
                      onChange={(e) => onUpdateComponent({ ...worm, targetRpm: parseInt(e.target.value) })}
                      className="w-full accent-[#1E1E1E] cursor-pointer"
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* 4. PISTON LINKAGE CONTROLS */}
          {selectedComponent.type === 'piston' && (() => {
            const piston = selectedComponent as PistonLinkageComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Connected Driver Gear</label>
                  <select
                    value={piston.driverGearId}
                    onChange={(e) => onUpdateComponent({ ...piston, driverGearId: e.target.value })}
                    className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs"
                  >
                    {allComponents
                      .filter((c) => c.type === 'gear')
                      .map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Crank Throw Radius (r)</label>
                    <span className="font-mono font-bold text-xs">{piston.crankRadius} mm</span>
                  </div>
                  <input
                    type="range"
                    min="25"
                    max="90"
                    value={piston.crankRadius}
                    onChange={(e) => onUpdateComponent({ ...piston, crankRadius: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Connecting Rod Length (L)</label>
                    <span className="font-mono font-bold text-xs">{piston.conRodLength} mm</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="300"
                    value={piston.conRodLength}
                    onChange={(e) => onUpdateComponent({ ...piston, conRodLength: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 text-[10px] text-blue-900 font-mono">
                  <div>Live Stroke: {Math.round(piston.crankRadius * 2)} mm total travel</div>
                  <div>Live Pos: {Math.round(piston.pistonDisplacement || 0)} mm</div>
                </div>
              </div>
            );
          })()}

          {/* 5. BEVEL GEAR CONTROLS */}
          {selectedComponent.type === 'bevel' && (() => {
            const bevel = selectedComponent as BevelGearComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Teeth Count (N)</label>
                    <span className="font-mono font-bold text-xs">{bevel.teeth}T</span>
                  </div>
                  <input
                    type="range"
                    min="12"
                    max="48"
                    value={bevel.teeth}
                    onChange={(e) => {
                      const t = parseInt(e.target.value);
                      onUpdateComponent({ ...bevel, teeth: t, pitchRadius: (t * bevel.module) / 2 });
                    }}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between py-1 border-t border-gray-200">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Motor Driver</label>
                  <input
                    type="checkbox"
                    checked={bevel.isDriver}
                    onChange={(e) => onUpdateComponent({ ...bevel, isDriver: e.target.checked })}
                    className="w-4 h-4 rounded accent-[#1E1E1E] cursor-pointer"
                  />
                </div>
              </div>
            );
          })()}

          {/* 6. RACK CONTROLS */}
          {selectedComponent.type === 'rack' && (() => {
            const rack = selectedComponent as RackComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Rack Width</label>
                    <span className="text-[10px] font-mono font-bold">{rack.width} mm</span>
                  </div>
                  <input
                    type="range"
                    min="200"
                    max="1200"
                    step="50"
                    value={rack.width}
                    onChange={(e) => onUpdateComponent({ ...rack, width: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] uppercase text-[#7F8C8D] font-bold">Stroke Limit (Guide Stop)</label>
                    <span className="text-[10px] font-mono font-bold">±{rack.strokeLimit || 160} mm</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="400"
                    step="10"
                    value={rack.strokeLimit || 160}
                    onChange={(e) => onUpdateComponent({ ...rack, strokeLimit: parseInt(e.target.value) })}
                    className="w-full accent-[#1E1E1E] cursor-pointer"
                  />
                </div>

                <button
                  onClick={() =>
                    onUpdateComponent({
                      ...rack,
                      linearPosition: 0,
                      linearVelocity: 0,
                      x: rack.baseX ?? rack.x,
                    })
                  }
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Center Rack Position</span>
                </button>
              </div>
            );
          })()}

          {/* 7. BELT & CHAIN CONTROLS */}
          {(selectedComponent.type === 'belt' || selectedComponent.type === 'chain') && (() => {
            const drive = selectedComponent as BeltChainDriveComponent;
            return (
              <div className="space-y-3 pt-1 border-t border-gray-200">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Source Part</label>
                  <select
                    value={drive.sourceGearId}
                    onChange={(e) => onUpdateComponent({ ...drive, sourceGearId: e.target.value })}
                    className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs"
                  >
                    {gearsAndPulleys.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Target Part</label>
                  <select
                    value={drive.targetGearId}
                    onChange={(e) => onUpdateComponent({ ...drive, targetGearId: e.target.value })}
                    className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs"
                  >
                    {gearsAndPulleys.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() =>
                    onUpdateComponent({
                      ...drive,
                      sourceGearId: drive.targetGearId,
                      targetGearId: drive.sourceGearId,
                    })
                  }
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-semibold"
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>Swap Source & Target</span>
                </button>
              </div>
            );
          })()}

          {/* Material Selection */}
          <div className="space-y-1 pt-1 border-t border-gray-200">
            <label className="text-[10px] uppercase text-[#7F8C8D] font-bold block">Material</label>
            <select
              id="select-material"
              value={selectedComponent.material}
              onChange={(e) => onUpdateComponent({ ...selectedComponent, material: e.target.value as MaterialType })}
              className="w-full bg-white border border-[#D1D5DB] rounded-lg px-2 py-1 text-xs outline-none focus:border-[#1E1E1E]"
            >
              {MATERIALS.map((mat) => (
                <option key={mat} value={mat}>
                  {mat} (Standard CAD)
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons: Copy / Delete */}
          <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
            <button
              id="btn-duplicate-comp"
              onClick={() => onDuplicateComponent(selectedComponent)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-white border border-[#D1D5DB] hover:bg-gray-50 active:bg-gray-100 rounded-xl font-semibold text-[11px] text-gray-800 transition-all uppercase"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
            <button
              id="btn-delete-comp"
              onClick={() => onDeleteComponent(selectedComponent.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 border border-red-200 hover:bg-red-100 active:bg-red-200 rounded-xl font-semibold text-[11px] text-red-700 transition-all uppercase"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      {!isCollapsed && (
        <div className="border-t border-[#D1D5DB] p-2.5 bg-gray-50/70 flex items-center justify-between mt-auto shrink-0">
          <div
            className="w-4 h-4 rounded-full border border-[#1E1E1E]"
            style={{ backgroundColor: selectedComponent.color || '#B0B3B8' }}
          />
          <span className="text-[9px] font-mono opacity-60 uppercase text-[#1E1E1E]">ID: {hexId}</span>
        </div>
      )}
    </div>
  );
};
