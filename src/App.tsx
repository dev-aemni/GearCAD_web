import React, { useState, useEffect } from 'react';
import {
  CADComponent,
  SpurGearComponent,
  RackComponent,
  BeltChainDriveComponent,
  BearingComponent,
  ShaftComponent,
  PulleyComponent,
  WormDriveComponent,
  PistonLinkageComponent,
  BevelGearComponent,
  ViewportState,
  ComponentType,
  DeviceMode,
} from './types';
import { calculateGearDimensions, snapGearToClosestMesh } from './utils/cadMath';
import { createDefaultDrivetrainPreset, PRESETS } from './utils/presets';
import { useDeviceDetect } from './utils/deviceDetection';
import { CADCanvas } from './components/CADCanvas';
import { TopCommandBar } from './components/TopCommandBar';
import { HeaderBar } from './components/HeaderBar';
import { ToolPalette } from './components/ToolPalette';
import { NavigationHUD } from './components/NavigationHUD';
import { InspectorPanel } from './components/InspectorPanel';
import { SelectionQuickBar } from './components/SelectionQuickBar';
import { SnapshotModal } from './components/SnapshotModal';
import { HelpModal } from './components/HelpModal';
import { DesktopFastEquipmentDock } from './components/DesktopFastEquipmentDock';
import { X, ArrowRightLeft } from 'lucide-react';

export default function App() {
  // 1. Mechanical Components State (starts with screenshot drivetrain preset)
  const [components, setComponents] = useState<CADComponent[]>(() => createDefaultDrivetrainPreset());

  // 2. Selection State
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);

  // 3. Viewport State
  const [viewport, setViewport] = useState<ViewportState>({
    x: 0,
    y: 0,
    zoom: 1.0,
    isPanning: false,
    panMode: false,
  });

  // 4. Simulation Engine State
  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1.0);

  // 5. View Overlays
  const [showGrid, setShowGrid] = useState(true);
  const [showPitchCircles, setShowPitchCircles] = useState(true);
  const [showCenterlines, setShowCenterlines] = useState(true);

  // 6. Device Detection & Mode
  const { isDesktop: isHardwareDesktop } = useDeviceDetect();
  const [deviceMode, setDeviceMode] = useState<DeviceMode>('auto');
  const isDesktopActive = deviceMode === 'desktop' || (deviceMode === 'auto' && isHardwareDesktop);

  // 7. Interactive Drive Connection Mode (Belt & Chain)
  const [connectingDrive, setConnectingDrive] = useState<{
    type: 'belt' | 'chain';
    sourceId: string | null;
  } | null>(null);

  // 8. Modals & Toast HUD
  const [isSnapshotOpen, setIsSnapshotOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Show auto-dismissing toast
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 2800);
  };

  // Reset Simulation (phases back to 0)
  const handleResetSimulation = () => {
    setComponents((prev) =>
      prev.map((c) => ({
        ...c,
        rotation: 0,
        angularVelocity: 0,
        linearPosition: 0,
        linearVelocity: 0,
      }))
    );
    showToast('Simulation reset to 0° initial phase');
  };

  // Add Component dynamically
  const handleAddComponent = (type: ComponentType) => {
    const spawnWorldX = (-viewport.x + window.innerWidth / 2) / viewport.zoom;
    const spawnWorldY = (-viewport.y + window.innerHeight / 2) / viewport.zoom;
    const uid = `${type}-${Date.now()}`;

    if (type === 'gear') {
      const teeth = 24;
      const pitchRadius = 50;
      const dims = calculateGearDimensions(teeth, pitchRadius, true);
      const newGear: SpurGearComponent = {
        id: uid,
        name: `Spur Gear (${teeth}T Ø${pitchRadius * 2})`,
        type: 'gear',
        x: Math.round(spawnWorldX / 20) * 20,
        y: Math.round(spawnWorldY / 20) * 20,
        ...dims,
        hasSpokes: true,
        spokeCount: 5,
        isDriver: false,
        targetRpm: 0,
        hasCrank: false,
        crankLength: 75,
        crankAngleOffset: 0,
        material: 'Steel',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newGear]);
      setSelectedId(uid);
      showToast(`Added ${newGear.name}`);
    } else if (type === 'pulley') {
      const newPulley: PulleyComponent = {
        id: uid,
        name: 'V-Belt Pulley Ø90',
        type: 'pulley',
        x: Math.round(spawnWorldX / 20) * 20,
        y: Math.round(spawnWorldY / 20) * 20,
        diameter: 90,
        pitchRadius: 42,
        grooveDepth: 8,
        boreRadius: 14,
        hasSpokes: true,
        spokeCount: 5,
        isDriver: false,
        targetRpm: 0,
        hasCrank: false,
        crankLength: 70,
        crankAngleOffset: 0,
        material: 'Aluminum',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newPulley]);
      setSelectedId(uid);
      showToast('Added V-Belt Pulley');
    } else if (type === 'shaft') {
      const newShaft: ShaftComponent = {
        id: uid,
        name: 'Drive Shaft Ø20',
        type: 'shaft',
        x: spawnWorldX,
        y: spawnWorldY,
        length: 240,
        diameter: 18,
        orientation: 'horizontal',
        connectedGearIds: [],
        material: 'Steel',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newShaft]);
      setSelectedId(uid);
      showToast('Added Drive Shaft');
    } else if (type === 'rack') {
      const newRack: RackComponent = {
        id: uid,
        name: 'Linear Guide Rack M5',
        type: 'rack',
        x: spawnWorldX,
        y: spawnWorldY,
        baseX: spawnWorldX,
        baseY: spawnWorldY,
        teethCount: 40,
        module: 4.166667,
        width: 450,
        height: 24,
        linearPosition: 0,
        linearVelocity: 0,
        strokeLimit: 180,
        hasEndStops: true,
        orientation: 'horizontal',
        material: 'Steel',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newRack]);
      setSelectedId(uid);
      showToast('Added Linear Rack (±180mm Stroke)');
    } else if (type === 'worm') {
      const newWorm: WormDriveComponent = {
        id: uid,
        name: 'Worm Screw Shaft',
        type: 'worm',
        x: spawnWorldX,
        y: spawnWorldY,
        leadPitch: 14,
        length: 180,
        diameter: 32,
        starts: 1,
        isDriver: true,
        targetRpm: 30,
        material: 'Bronze',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newWorm]);
      setSelectedId(uid);
      showToast('Added Worm Drive (1-Start, Lead 14mm)');
    } else if (type === 'piston') {
      const firstGear = components.find((c) => c.type === 'gear');
      const newPiston: PistonLinkageComponent = {
        id: uid,
        name: 'Piston Engine Linkage',
        type: 'piston',
        x: firstGear ? firstGear.x : spawnWorldX - 100,
        y: firstGear ? firstGear.y : spawnWorldY,
        driverGearId: firstGear ? firstGear.id : '',
        crankRadius: 55,
        conRodLength: 170,
        cylinderLength: 140,
        cylinderWidth: 48,
        orientationAngle: 0,
        pistonDisplacement: 0,
        pistonVelocity: 0,
        material: 'Steel',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newPiston]);
      setSelectedId(uid);
      showToast('Added Piston Slider-Crank Assembly');
    } else if (type === 'bevel') {
      const newBevel: BevelGearComponent = {
        id: uid,
        name: '90° Bevel Gear (24T)',
        type: 'bevel',
        x: spawnWorldX,
        y: spawnWorldY,
        teeth: 24,
        module: 4.5,
        pitchRadius: 54,
        outerRadius: 60,
        coneAngle: Math.PI / 4,
        isDriver: false,
        targetRpm: 0,
        material: 'Brass',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newBevel]);
      setSelectedId(uid);
      showToast('Added 90° Bevel Gear');
    } else if (type === 'bearing') {
      const newBearing: BearingComponent = {
        id: uid,
        name: 'Deep Groove Bearing',
        type: 'bearing',
        x: spawnWorldX,
        y: spawnWorldY,
        outerDiameter: 44,
        innerDiameter: 20,
        ballCount: 8,
        ballRadius: 4,
        cageRotation: 0,
        material: 'Steel',
        rotation: 0,
        angularVelocity: 0,
      };
      setComponents((prev) => [...prev, newBearing]);
      setSelectedId(uid);
      showToast('Added Ball Bearing');
    } else if (type === 'chain' || type === 'belt') {
      // Start interactive connect mode
      handleStartConnectDrive(type);
    }
  };

  // Start Interactive Belt/Chain Connection Mode
  const handleStartConnectDrive = (type: 'belt' | 'chain') => {
    const selectedComp = components.find((c) => c.id === selectedId);
    const initialSource =
      selectedComp && (selectedComp.type === 'gear' || selectedComp.type === 'pulley')
        ? selectedComp.id
        : null;

    setConnectingDrive({
      type,
      sourceId: initialSource,
    });

    if (initialSource) {
      showToast(`Select target Gear or Pulley to link with ${type}`);
    } else {
      showToast(`Click first Gear or Pulley to start ${type} link`);
    }
  };

  // Select source on canvas
  const handleSelectConnectSource = (id: string) => {
    if (!connectingDrive) return;
    setConnectingDrive({
      ...connectingDrive,
      sourceId: id,
    });
    const srcComp = components.find((c) => c.id === id);
    showToast(`Source selected: ${srcComp?.name || 'Part'}. Now click target.`);
  };

  // Complete Drive Connection
  const handleCompleteConnectDrive = (sourceId: string, targetId: string, type: 'belt' | 'chain') => {
    if (sourceId === targetId) {
      showToast('Cannot connect a part to itself');
      return;
    }

    const srcComp = components.find((c) => c.id === sourceId);
    const tgtComp = components.find((c) => c.id === targetId);

    const uid = `${type}-${Date.now()}`;
    const newDrive: BeltChainDriveComponent = {
      id: uid,
      name: type === 'chain' ? `Chain: ${srcComp?.name} ➔ ${tgtComp?.name}` : `Belt: ${srcComp?.name} ➔ ${tgtComp?.name}`,
      type,
      x: 0,
      y: 0,
      rotation: 0,
      angularVelocity: 0,
      material: 'Dark Alloy',
      sourceGearId: sourceId,
      targetGearId: targetId,
      linkPitch: 14,
      beltWidth: 14,
      phaseOffset: 0,
    };

    setComponents((prev) => [...prev, newDrive]);
    setSelectedId(uid);
    setConnectingDrive(null);
    showToast(`Connected ${srcComp?.name || 'Source'} to ${tgtComp?.name || 'Target'} with ${type}!`);
  };

  // Cancel Drive Connection
  const handleCancelConnectDrive = () => {
    setConnectingDrive(null);
    showToast('Connection cancelled');
  };

  // Duplicate component
  const handleDuplicateComponent = (comp: CADComponent) => {
    const newId = `${comp.type}-${Date.now()}`;
    const duplicated: CADComponent = {
      ...comp,
      id: newId,
      name: `${comp.name} (Copy)`,
      x: comp.x + 50,
      y: comp.y + 50,
      ...(comp.type === 'rack' ? { baseX: comp.x + 50, linearPosition: 0 } : {}),
    };
    setComponents((prev) => [...prev, duplicated]);
    setSelectedId(newId);
    showToast(`Duplicated ${comp.name}`);
  };

  // Delete component
  const handleDeleteComponent = (id: string) => {
    setComponents((prev) =>
      prev
        .filter((c) => c.id !== id)
        .filter((c) => {
          if (c.type === 'belt' || c.type === 'chain') {
            const bc = c as BeltChainDriveComponent;
            return bc.sourceGearId !== id && bc.targetGearId !== id;
          }
          return true;
        })
    );
    if (selectedId === id) {
      setSelectedId(null);
      setIsInspectorOpen(false);
    }
    showToast('Deleted component');
  };

  // Dedicated Snap to Mesh Handler
  const handleSnapToMesh = (gearId?: string) => {
    const targetId = gearId || selectedId;
    if (!targetId) return;

    const currentGear = components.find((c) => c.id === targetId && c.type === 'gear') as SpurGearComponent | undefined;
    if (!currentGear) return;

    const otherGears = components.filter((c) => c.type === 'gear' && c.id !== targetId) as SpurGearComponent[];
    if (otherGears.length === 0) {
      showToast('No other gears available to mesh with');
      return;
    }

    const snapResult = snapGearToClosestMesh(currentGear, otherGears);
    if (snapResult) {
      setComponents((prev) =>
        prev.map((c) => {
          if (c.id === targetId) {
            return {
              ...c,
              x: Math.round(snapResult.snappedX * 10) / 10,
              y: Math.round(snapResult.snappedY * 10) / 10,
              rotation: snapResult.phaseAngle,
            };
          }
          return c;
        })
      );
      showToast(`⚡ Snapped & Meshed to ${snapResult.targetGear.name}`);
    }
  };

  // Center Rack
  const handleCenterRack = () => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id === selectedId && c.type === 'rack') {
          const rack = c as RackComponent;
          return {
            ...rack,
            linearPosition: 0,
            linearVelocity: 0,
            x: rack.baseX ?? rack.x,
          };
        }
        return c;
      })
    );
    showToast('Rack centered on guide track');
  };

  // Toggle Rotatable Crank Handle on active gear
  const handleToggleCrank = () => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) => {
        if (c.id === selectedId && c.type === 'gear') {
          const g = c as SpurGearComponent;
          const nextVal = !g.hasCrank;
          showToast(nextVal ? 'Crank handle attached' : 'Crank handle removed');
          return {
            ...g,
            hasCrank: nextVal,
            crankLength: g.crankLength || 75,
          };
        }
        return c;
      })
    );
  };

  // Apply Preset Kinematic Mechanism
  const handleSelectPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setComponents(JSON.parse(JSON.stringify(preset.components)));
      setSelectedId(null);
      setIsInspectorOpen(false);
      setConnectingDrive(null);
      setViewport({
        x: 0,
        y: 0,
        zoom: 1.0,
        isPanning: false,
        panMode: false,
      });
      showToast(`Loaded Preset: ${preset.name}`);
    }
  };

  // Clear workspace
  const handleClearWorkspace = () => {
    setComponents([]);
    setSelectedId(null);
    setIsInspectorOpen(false);
    setConnectingDrive(null);
    showToast('Workspace cleared');
  };

  // Reset view
  const handleResetView = () => {
    setViewport({
      x: 0,
      y: 0,
      zoom: 1.0,
      isPanning: false,
      panMode: false,
    });
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === 'KeyH') {
        setViewport((prev) => ({ ...prev, panMode: !prev.panMode }));
      } else if (e.code === 'KeyM') {
        handleSnapToMesh();
      } else if (e.code === 'KeyI') {
        if (selectedId) {
          setIsInspectorOpen((prev) => !prev);
        }
      } else if (e.code === 'KeyG') {
        handleAddComponent('gear');
      } else if (e.code === 'KeyP') {
        handleAddComponent('pulley');
      } else if (e.code === 'KeyB') {
        handleStartConnectDrive('belt');
      } else if (e.code === 'KeyC') {
        handleStartConnectDrive('chain');
      } else if (e.code === 'KeyR') {
        handleAddComponent('rack');
      } else if (e.code === 'KeyL') {
        handleAddComponent('piston');
      } else if (e.code === 'KeyW') {
        handleAddComponent('worm');
      } else if (e.code === 'KeyV') {
        handleAddComponent('bevel');
      } else if (e.code === 'Escape') {
        if (connectingDrive) {
          handleCancelConnectDrive();
        } else {
          setSelectedId(null);
          setIsInspectorOpen(false);
        }
      } else if (e.code === 'Delete' || e.code === 'Backspace') {
        if (selectedId) {
          handleDeleteComponent(selectedId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, components, connectingDrive]);

  const selectedComponent = components.find((c) => c.id === selectedId) || null;
  const gearCount = components.filter((c) => c.type === 'gear').length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#E6E8EA] select-none font-sans text-[#1E1E1E]">
      {/* 1. Main Infinite CAD Canvas Workspace */}
      <CADCanvas
        components={components}
        onUpdateComponents={setComponents}
        selectedId={selectedId}
        onSelectComponent={(id) => {
          setSelectedId(id);
          if (!id) {
            setIsInspectorOpen(false);
          }
        }}
        viewport={viewport}
        onUpdateViewport={setViewport}
        isPlaying={isPlaying}
        simSpeed={simSpeed}
        showGrid={showGrid}
        showPitchCircles={showPitchCircles}
        showCenterlines={showCenterlines}
        connectingDrive={connectingDrive}
        onSelectConnectSource={handleSelectConnectSource}
        onCompleteConnectDrive={handleCompleteConnectDrive}
        onCancelConnectDrive={handleCancelConnectDrive}
      />

      {/* Floating HUD Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-2 bg-[#1E1E1E]/90 backdrop-blur-md text-white text-xs font-semibold rounded-full shadow-lg border border-white/20 animate-in fade-in zoom-in-95 duration-150 pointer-events-none">
          {toastMessage}
        </div>
      )}

      {/* Interactive Drive Connection Prompt Banner */}
      {connectingDrive && (
        <div
          id="connect-drive-banner"
          className="fixed top-16 sm:top-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-2xl shadow-2xl border border-blue-400 animate-in fade-in slide-in-from-top-3 duration-200"
        >
          <ArrowRightLeft className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>
            {!connectingDrive.sourceId
              ? `Click first Gear or Pulley to connect ${connectingDrive.type.toUpperCase()}`
              : `Click second Gear or Pulley to complete ${connectingDrive.type.toUpperCase()} link`}
          </span>
          <button
            onClick={handleCancelConnectDrive}
            className="p-1 bg-white/20 hover:bg-white/30 rounded-lg transition-all"
            title="Cancel linking"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Bottom-left CAD Engine Branding Watermark */}
      <div className="absolute bottom-6 left-6 z-10 pointer-events-none select-none hidden sm:block">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-black tracking-tighter text-[#1E1E1E] uppercase">Gear CAD</span>
          <span className="text-[10px] text-[#7F8C8D] font-mono">SIMULATION_ENGINE_X1</span>
        </div>
        <p className="text-[9px] text-[#7F8C8D] mt-0.5 uppercase tracking-widest leading-none">
          MECHANICAL DESIGN & KINEMATICS WORKSPACE
        </p>
      </div>

      {/* 2. Top-Left Floating Command Bar */}
      <TopCommandBar
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying(!isPlaying)}
        onResetSimulation={handleResetSimulation}
        onOpenSnapshot={() => setIsSnapshotOpen(true)}
        onSelectPreset={handleSelectPreset}
        onClearWorkspace={handleClearWorkspace}
        simSpeed={simSpeed}
        onChangeSimSpeed={setSimSpeed}
      />

      {/* 3. Top-Right Header Bar with Device Mode Selector */}
      <HeaderBar
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid(!showGrid)}
        showPitchCircles={showPitchCircles}
        onTogglePitchCircles={() => setShowPitchCircles(!showPitchCircles)}
        showCenterlines={showCenterlines}
        onToggleCenterlines={() => setShowCenterlines(!showCenterlines)}
        onOpenHelp={() => setIsHelpOpen(true)}
        componentCount={components.length}
        deviceMode={deviceMode}
        isDetectedDesktop={isHardwareDesktop}
        onChangeDeviceMode={setDeviceMode}
      />

      {/* 4. Desktop Fast Equipment Dock (When in Desktop Mode) */}
      {isDesktopActive && (
        <DesktopFastEquipmentDock
          onAddComponent={handleAddComponent}
          onStartConnectDrive={handleStartConnectDrive}
          selectedComponent={selectedComponent}
          onUpdateComponent={(updated) =>
            setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
          }
          onSnapToMesh={() => handleSnapToMesh(selectedComponent?.id)}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying(!isPlaying)}
          onResetSimulation={handleResetSimulation}
          onOpenHelp={() => setIsHelpOpen(true)}
          hasOtherGears={gearCount > 1}
        />
      )}

      {/* 5. Bottom-Center Floating Tool Palette */}
      <ToolPalette
        onAddComponent={handleAddComponent}
        onStartConnectDrive={handleStartConnectDrive}
        isConnecting={connectingDrive !== null}
      />

      {/* 6. Bottom-Right Navigation HUD */}
      <NavigationHUD
        viewport={viewport}
        onUpdateViewport={setViewport}
        onResetView={handleResetView}
        onTogglePanMode={() => setViewport((prev) => ({ ...prev, panMode: !prev.panMode }))}
      />

      {/* 7. Non-Intrusive Quick Action Bar when Component is Selected */}
      {selectedComponent && !connectingDrive && (
        <SelectionQuickBar
          selectedComponent={selectedComponent}
          onSnapToMesh={() => handleSnapToMesh(selectedComponent.id)}
          onToggleInspector={() => setIsInspectorOpen(!isInspectorOpen)}
          isInspectorOpen={isInspectorOpen}
          onToggleCrank={selectedComponent.type === 'gear' ? handleToggleCrank : undefined}
          onStartConnectDrive={handleStartConnectDrive}
          onCenterRack={selectedComponent.type === 'rack' ? handleCenterRack : undefined}
          onDuplicate={() => handleDuplicateComponent(selectedComponent)}
          onDelete={() => handleDeleteComponent(selectedComponent.id)}
          onDeselect={() => {
            setSelectedId(null);
            setIsInspectorOpen(false);
          }}
          hasOtherGears={gearCount > 1}
        />
      )}

      {/* 8. Detailed Parameters CAD Inspector Window (when opened explicitly) */}
      {selectedComponent && isInspectorOpen && (
        <InspectorPanel
          selectedComponent={selectedComponent}
          allComponents={components}
          onUpdateComponent={(updated) =>
            setComponents((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
          }
          onDeleteComponent={handleDeleteComponent}
          onDuplicateComponent={handleDuplicateComponent}
          onClose={() => setIsInspectorOpen(false)}
          onSnapToMesh={() => handleSnapToMesh(selectedComponent.id)}
          hasOtherGears={gearCount > 1}
        />
      )}

      {/* 9. Snapshot & Vector Export Modal */}
      <SnapshotModal
        isOpen={isSnapshotOpen}
        onClose={() => setIsSnapshotOpen(false)}
        components={components}
      />

      {/* 10. Help & CAD Controls Guide Modal */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}
