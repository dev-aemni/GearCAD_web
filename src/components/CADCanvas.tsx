import React, { useRef, useEffect, useCallback, useState } from 'react';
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
} from '../types';
import {
  calculateGearDimensions,
  getGearCachedPath,
  calculateBeltTangents,
  getPointOnBeltPath,
  checkGearSnapping,
  snapToGrid,
  solveKinematics,
} from '../utils/cadMath';

interface CADCanvasProps {
  components: CADComponent[];
  onUpdateComponents: (components: CADComponent[]) => void;
  selectedId: string | null;
  onSelectComponent: (id: string | null) => void;
  viewport: ViewportState;
  onUpdateViewport: React.Dispatch<React.SetStateAction<ViewportState>>;
  isPlaying: boolean;
  simSpeed: number;
  showGrid: boolean;
  showPitchCircles: boolean;
  showCenterlines: boolean;
  onSnapFeedback?: () => void;
  connectingDrive?: { type: 'belt' | 'chain'; sourceId: string | null } | null;
  onSelectConnectSource?: (id: string) => void;
  onCompleteConnectDrive?: (sourceId: string, targetId: string, type: 'belt' | 'chain') => void;
  onCancelConnectDrive?: () => void;
}

export const CADCanvas: React.FC<CADCanvasProps> = ({
  components,
  onUpdateComponents,
  selectedId,
  onSelectComponent,
  viewport,
  onUpdateViewport,
  isPlaying,
  simSpeed,
  showGrid,
  showPitchCircles,
  showCenterlines,
  onSnapFeedback,
  connectingDrive,
  onSelectConnectSource,
  onCompleteConnectDrive,
  onCancelConnectDrive,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live mutable references for zero-latency 60-120fps simulation
  const componentsRef = useRef<CADComponent[]>(components);
  const viewportRef = useRef<ViewportState>(viewport);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const simSpeedRef = useRef<number>(simSpeed);
  const selectedIdRef = useRef<string | null>(selectedId);
  const showGridRef = useRef<boolean>(showGrid);
  const showPitchCirclesRef = useRef<boolean>(showPitchCircles);
  const showCenterlinesRef = useRef<boolean>(showCenterlines);
  const connectingDriveRef = useRef(connectingDrive);

  // Pointer position in world space for live rubber-band connection lines
  const mouseWorldPosRef = useRef<{ x: number; y: number } | null>(null);

  // Synchronize state into refs
  useEffect(() => {
    componentsRef.current = components;
  }, [components]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    simSpeedRef.current = simSpeed;
  }, [simSpeed]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    showGridRef.current = showGrid;
  }, [showGrid]);

  useEffect(() => {
    showPitchCirclesRef.current = showPitchCircles;
  }, [showPitchCircles]);

  useEffect(() => {
    showCenterlinesRef.current = showCenterlines;
  }, [showCenterlines]);

  useEffect(() => {
    connectingDriveRef.current = connectingDrive;
  }, [connectingDrive]);

  // Visual Snap Indicator
  const snapGuideRef = useRef<{ x: number; y: number; targetX: number; targetY: number } | null>(null);
  const [snapGuide, setSnapGuide] = useState<{ x: number; y: number; targetX: number; targetY: number } | null>(null);

  useEffect(() => {
    snapGuideRef.current = snapGuide;
  }, [snapGuide]);

  // Pointer Interaction State
  const dragStateRef = useRef<{
    type: 'component' | 'crank' | 'rotate' | 'rack' | 'pan';
    componentId?: string;
    startX: number;
    startY: number;
    initialCompX?: number;
    initialCompY?: number;
    initialRotation?: number;
    initialRackPos?: number;
    lastAngle?: number;
    hasMoved?: boolean;
  } | null>(null);

  // Multi-Touch Pinch State
  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartZoom = useRef<number>(1.0);
  const pinchStartMidpoint = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Hover detection
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoveredCrankId, setHoveredCrankId] = useState<string | null>(null);

  // Screen to world coordinates helper
  const screenToWorld = useCallback((screenX: number, screenY: number, vp: ViewportState = viewportRef.current) => {
    return {
      x: (screenX - vp.x) / vp.zoom,
      y: (screenY - vp.y) / vp.zoom,
    };
  }, []);

  // Responsive canvas resizing with DPR clamping
  useEffect(() => {
    const handleResize = () => {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Main High-Performance Simulation & 60-120FPS Canvas Render Loop
  useEffect(() => {
    let animFrameId: number;
    let lastTime = performance.now();

    const renderLoop = (currentTime: number) => {
      const deltaSec = Math.min((currentTime - lastTime) / 1000, 0.05);
      lastTime = currentTime;

      const currentDrag = dragStateRef.current;
      const isManualDriving = currentDrag && (currentDrag.type === 'crank' || currentDrag.type === 'rotate');

      // 1. Advance Kinematic Simulation when active and not driving manual rotation
      if (isPlayingRef.current && !isManualDriving) {
        componentsRef.current = solveKinematics(componentsRef.current, deltaSec * simSpeedRef.current);
      }

      // 2. Render Canvas Frame
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          drawFrame(ctx, canvas);
        }
      }

      animFrameId = requestAnimationFrame(renderLoop);
    };

    animFrameId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animFrameId);
  }, []);

  // Core Canvas Drawing Routine
  const drawFrame = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;
    const vp = viewportRef.current;
    const comps = componentsRef.current;
    const selId = selectedIdRef.current;
    const hovId = hoveredId;
    const hovCrank = hoveredCrankId;
    const guide = snapGuideRef.current;
    const isGrid = showGridRef.current;
    const isPitch = showPitchCirclesRef.current;
    const isCenterlines = showCenterlinesRef.current;
    const conn = connectingDriveRef.current;
    const mouseWorld = mouseWorldPosRef.current;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Draw CAD Workspace Background (#E6E8EA to #ECECEC)
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#E6E8EA');
    bgGrad.addColorStop(1, '#ECECEC');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Apply Viewport Transformation
    ctx.save();
    ctx.translate(vp.x, vp.y);
    ctx.scale(vp.zoom, vp.zoom);

    // 2. Draw CAD Engineering Orthogonal Grid
    if (isGrid) {
      const startWorldX = (0 - vp.x) / vp.zoom;
      const startWorldY = (0 - vp.y) / vp.zoom;
      const endWorldX = (width - vp.x) / vp.zoom;
      const endWorldY = (height - vp.y) / vp.zoom;

      const minorStep = 20;
      const majorStep = 100;

      // Minor grid
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(127, 140, 141, 0.15)';
      ctx.lineWidth = 0.6 / vp.zoom;

      const minX = Math.floor(startWorldX / minorStep) * minorStep;
      const maxX = Math.ceil(endWorldX / minorStep) * minorStep;
      const minY = Math.floor(startWorldY / minorStep) * minorStep;
      const maxY = Math.ceil(endWorldY / minorStep) * minorStep;

      for (let x = minX; x <= maxX; x += minorStep) {
        if (x % majorStep !== 0) {
          ctx.moveTo(x, minY);
          ctx.lineTo(x, maxY);
        }
      }
      for (let y = minY; y <= maxY; y += minorStep) {
        if (y % majorStep !== 0) {
          ctx.moveTo(minX, y);
          ctx.lineTo(maxX, y);
        }
      }
      ctx.stroke();

      // Major grid
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(127, 140, 141, 0.28)';
      ctx.lineWidth = 1.0 / vp.zoom;

      for (let x = Math.floor(startWorldX / majorStep) * majorStep; x <= maxX; x += majorStep) {
        ctx.moveTo(x, minY);
        ctx.lineTo(x, maxY);
      }
      for (let y = Math.floor(startWorldY / majorStep) * majorStep; y <= maxY; y += majorStep) {
        ctx.moveTo(minX, y);
        ctx.lineTo(maxX, y);
      }
      ctx.stroke();

      // Origin Axes
      ctx.beginPath();
      ctx.strokeStyle = '#7F8C8D';
      ctx.lineWidth = 1.5 / vp.zoom;
      ctx.moveTo(0, minY);
      ctx.lineTo(0, maxY);
      ctx.moveTo(minX, 0);
      ctx.lineTo(maxX, 0);
      ctx.stroke();
    }

    // 3. Draw Tangent Snap Guide
    if (guide) {
      ctx.beginPath();
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2.0 / vp.zoom;
      ctx.setLineDash([4 / vp.zoom, 4 / vp.zoom]);
      ctx.moveTo(guide.x, guide.y);
      ctx.lineTo(guide.targetX, guide.targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      const midX = (guide.x + guide.targetX) / 2;
      const midY = (guide.y + guide.targetY) / 2;
      ctx.beginPath();
      ctx.arc(midX, midY, 5 / vp.zoom, 0, Math.PI * 2);
      ctx.fillStyle = '#2563EB';
      ctx.fill();
    }

    // 4. Draw Shafts
    comps
      .filter((c) => c.type === 'shaft')
      .forEach((c) => {
        const shaft = c as ShaftComponent;
        const isSelected = shaft.id === selId;
        const isHovered = shaft.id === hovId;
        const isHoriz = shaft.orientation === 'horizontal';

        ctx.save();
        ctx.translate(shaft.x, shaft.y);

        const w = isHoriz ? shaft.length : shaft.diameter;
        const h = isHoriz ? shaft.diameter : shaft.length;

        ctx.fillStyle = isSelected ? '#CBD5E1' : '#94A3B8';
        ctx.fillRect(-w / 2, -h / 2, w, h);

        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E293B';
        ctx.lineWidth = isSelected ? 2.5 / vp.zoom : 1.5 / vp.zoom;
        ctx.strokeRect(-w / 2, -h / 2, w, h);

        ctx.restore();
      });

    // 5. Draw Bearings
    comps
      .filter((c) => c.type === 'bearing')
      .forEach((c) => {
        const bearing = c as BearingComponent;
        const isSelected = bearing.id === selId;
        const isHovered = bearing.id === hovId;
        const outerR = bearing.outerDiameter / 2;
        const innerR = bearing.innerDiameter / 2;
        const pitchR = (outerR + innerR) / 2;
        const ballR = ((outerR - innerR) / 2) * 0.75;
        const ballCount = bearing.ballCount || 8;

        ctx.save();
        ctx.translate(bearing.x, bearing.y);

        // Outer Ring
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E1E1E';
        ctx.lineWidth = 1.8 / vp.zoom;
        ctx.stroke();

        // Raceway
        ctx.beginPath();
        ctx.arc(0, 0, outerR - 3, 0, Math.PI * 2);
        ctx.fillStyle = '#475569';
        ctx.fill();

        // Inner Ring
        ctx.beginPath();
        ctx.arc(0, 0, innerR, 0, Math.PI * 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke();

        // Balls
        ctx.save();
        ctx.rotate(bearing.cageRotation || 0);
        for (let b = 0; b < ballCount; b++) {
          const angle = (b * 2 * Math.PI) / ballCount;
          const bx = Math.cos(angle) * pitchR;
          const by = Math.sin(angle) * pitchR;
          ctx.beginPath();
          ctx.arc(bx, by, ballR, 0, Math.PI * 2);
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
          ctx.strokeStyle = '#1E1E1E';
          ctx.lineWidth = 1.0 / vp.zoom;
          ctx.stroke();
        }
        ctx.restore();

        ctx.restore();
      });

    // 6. Draw Linear Racks (with Physical Guide Rail and Mechanical Endstop Bumpers)
    comps
      .filter((c) => c.type === 'rack')
      .forEach((c) => {
        const rack = c as RackComponent;
        const isSelected = rack.id === selId;
        const isHovered = rack.id === hovId;
        const toothPitch = rack.module * Math.PI;
        const toothHeight = 2.25 * rack.module;
        const teethCount = Math.floor(rack.width / toothPitch);
        const startX = -rack.width / 2;
        const beamY = toothHeight;
        const strokeLimit = rack.strokeLimit || 160;
        const baseX = rack.baseX ?? rack.x;
        const baseY = rack.baseY ?? rack.y;

        ctx.save();

        // A. Draw Fixed Linear Guide Rail / Base Channel (stays stationary while rack slides)
        ctx.save();
        ctx.translate(baseX, baseY);
        const railHalfWidth = rack.width / 2 + strokeLimit + 20;

        // Rail Bed
        ctx.fillStyle = 'rgba(71, 85, 105, 0.2)';
        ctx.fillRect(-railHalfWidth, beamY + rack.height, railHalfWidth * 2, 8);
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.0 / vp.zoom;
        ctx.strokeRect(-railHalfWidth, beamY + rack.height, railHalfWidth * 2, 8);

        // Mechanical End-Stop Hard Bumpers
        ctx.fillStyle = '#DC2626'; // Red bumper cushions
        ctx.fillRect(-railHalfWidth, beamY - 4, 10, rack.height + 20);
        ctx.fillRect(railHalfWidth - 10, beamY - 4, 10, rack.height + 20);
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 1.2 / vp.zoom;
        ctx.strokeRect(-railHalfWidth, beamY - 4, 10, rack.height + 20);
        ctx.strokeRect(railHalfWidth - 10, beamY - 4, 10, rack.height + 20);

        // Center zero mark on guide rail
        ctx.beginPath();
        ctx.moveTo(0, beamY + rack.height + 8);
        ctx.lineTo(0, beamY + rack.height + 16);
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke();

        ctx.restore();

        // B. Draw Sliding Rack Body
        ctx.translate(rack.x, rack.y);

        ctx.beginPath();
        ctx.moveTo(startX, beamY);
        for (let i = 0; i < teethCount; i++) {
          const x0 = startX + i * toothPitch;
          const x1 = x0 + toothPitch * 0.25;
          const x2 = x0 + toothPitch * 0.5;
          const x3 = x0 + toothPitch * 0.75;
          const x4 = x0 + toothPitch;

          ctx.lineTo(x0, beamY);
          ctx.lineTo(x1, 0);
          ctx.lineTo(x2, 0);
          ctx.lineTo(x3, beamY);
          ctx.lineTo(x4, beamY);
        }
        ctx.lineTo(startX + rack.width, beamY);
        ctx.lineTo(startX + rack.width, beamY + rack.height);
        ctx.lineTo(startX, beamY + rack.height);
        ctx.closePath();

        ctx.fillStyle = '#B0B5BA';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E1E1E';
        ctx.lineWidth = isSelected ? 2.5 / vp.zoom : 1.8 / vp.zoom;
        ctx.stroke();

        // Travel pointer index
        ctx.beginPath();
        ctx.arc(0, beamY + rack.height / 2, 3 / vp.zoom, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#2563EB' : '#1E1E1E';
        ctx.fill();

        ctx.restore();
      });

    // 7. Draw Worm Drives
    comps
      .filter((c) => c.type === 'worm')
      .forEach((c) => {
        const worm = c as WormDriveComponent;
        const isSelected = worm.id === selId;
        const isHovered = worm.id === hovId;
        const halfL = worm.length / 2;
        const r = worm.diameter / 2;

        ctx.save();
        ctx.translate(worm.x, worm.y);

        // Shaft core
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(-halfL, -r, worm.length, worm.diameter);
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E1E1E';
        ctx.lineWidth = 1.8 / vp.zoom;
        ctx.strokeRect(-halfL, -r, worm.length, worm.diameter);

        // Helical Thread Grooves (Dynamic based on rotation)
        const pitch = worm.leadPitch || 14;
        const phaseOffset = (worm.rotation * pitch) / (Math.PI * 2);
        const threadCount = Math.floor(worm.length / pitch) + 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(-halfL, -r, worm.length, worm.diameter);
        ctx.clip();

        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3.5 / vp.zoom;
        for (let i = -1; i <= threadCount; i++) {
          const tx = -halfL + i * pitch + (phaseOffset % pitch);
          ctx.beginPath();
          ctx.moveTo(tx - 8, -r);
          ctx.lineTo(tx + 8, r);
          ctx.stroke();
        }
        ctx.restore();

        // Shaft Extrusion Pins
        ctx.fillStyle = '#64748B';
        ctx.fillRect(-halfL - 25, -r * 0.4, 25, r * 0.8);
        ctx.fillRect(halfL, -r * 0.4, 25, r * 0.8);
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.2 / vp.zoom;
        ctx.strokeRect(-halfL - 25, -r * 0.4, 25, r * 0.8);
        ctx.strokeRect(halfL, -r * 0.4, 25, r * 0.8);

        ctx.restore();
      });

    // 8. Draw Reciprocating Piston & Crank-Slider Linkages
    comps
      .filter((c) => c.type === 'piston')
      .forEach((c) => {
        const piston = c as PistonLinkageComponent;
        const isSelected = piston.id === selId;
        const isHovered = piston.id === hovId;
        const crankR = piston.crankRadius || 55;
        const conRodL = piston.conRodLength || 170;
        const cylL = piston.cylinderLength || 130;
        const cylW = piston.cylinderWidth || 48;

        // Crankpin coordinate (calculated from driver gear rotation)
        const driverGear = comps.find((g) => g.id === piston.driverGearId);
        const crankAngle = driverGear ? driverGear.rotation : piston.rotation;
        const pinX = piston.x + Math.cos(crankAngle) * crankR;
        const pinY = piston.y + Math.sin(crankAngle) * crankR;

        // Slider wristpin position
        const angleSin = (crankR / conRodL) * Math.sin(crankAngle);
        const rodAngle = Math.asin(Math.max(-1, Math.min(1, angleSin)));
        const sliderX = piston.x + crankR * Math.cos(crankAngle) + conRodL * Math.cos(rodAngle);
        const sliderY = piston.y;

        ctx.save();

        // Cylinder Head & Sleeve (stationary engine block)
        const cylStartX = piston.x + conRodL - crankR - 10;
        ctx.fillStyle = 'rgba(100, 116, 139, 0.18)';
        ctx.fillRect(cylStartX, piston.y - cylW / 2, cylL, cylW);
        ctx.strokeStyle = isSelected ? '#2563EB' : '#475569';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.strokeRect(cylStartX, piston.y - cylW / 2, cylL, cylW);

        // Cylinder Cooling Fins
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.4)';
        ctx.lineWidth = 1.2 / vp.zoom;
        for (let fx = cylStartX + 15; fx < cylStartX + cylL; fx += 18) {
          ctx.beginPath();
          ctx.moveTo(fx, piston.y - cylW / 2 - 8);
          ctx.lineTo(fx, piston.y - cylW / 2);
          ctx.moveTo(fx, piston.y + cylW / 2);
          ctx.lineTo(fx, piston.y + cylW / 2 + 8);
          ctx.stroke();
        }

        // Piston Head (Sliding block inside cylinder)
        const pWidth = 50;
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(sliderX - pWidth / 2, sliderY - (cylW - 4) / 2, pWidth, cylW - 4);
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.6 / vp.zoom;
        ctx.strokeRect(sliderX - pWidth / 2, sliderY - (cylW - 4) / 2, pWidth, cylW - 4);

        // Piston Rings
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.2 / vp.zoom;
        ctx.beginPath();
        ctx.moveTo(sliderX - pWidth / 2 + 10, sliderY - (cylW - 4) / 2);
        ctx.lineTo(sliderX - pWidth / 2 + 10, sliderY + (cylW - 4) / 2);
        ctx.moveTo(sliderX - pWidth / 2 + 20, sliderY - (cylW - 4) / 2);
        ctx.lineTo(sliderX - pWidth / 2 + 20, sliderY + (cylW - 4) / 2);
        ctx.stroke();

        // Connecting Rod (I-Beam link between pin and slider)
        ctx.beginPath();
        ctx.moveTo(pinX, pinY);
        ctx.lineTo(sliderX, sliderY);
        ctx.strokeStyle = isSelected ? '#2563EB' : '#334155';
        ctx.lineWidth = 7.0 / vp.zoom;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3.0 / vp.zoom;
        ctx.stroke();

        // Crankpin joint
        ctx.beginPath();
        ctx.arc(pinX, pinY, 6 / vp.zoom, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke();

        // Wristpin joint
        ctx.beginPath();
        ctx.arc(sliderX, sliderY, 5 / vp.zoom, 0, Math.PI * 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke();

        ctx.restore();
      });

    // 9. Draw Pulleys & Sheaves
    comps
      .filter((c) => c.type === 'pulley')
      .forEach((c) => {
        const pulley = c as PulleyComponent;
        const isSelected = pulley.id === selId;
        const isHovered = pulley.id === hovId;
        const outerR = pulley.diameter / 2;
        const pitchR = pulley.pitchRadius || outerR * 0.9;
        const boreR = pulley.boreRadius || 12;

        ctx.save();
        ctx.translate(pulley.x, pulley.y);
        ctx.rotate(pulley.rotation);

        // Pulley Outer Rim
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fillStyle = pulley.color || '#CBD5E1';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E1E1E';
        ctx.lineWidth = isSelected ? 2.5 / vp.zoom : 1.8 / vp.zoom;
        ctx.stroke();

        // V-Belt Groove Inset Line
        ctx.beginPath();
        ctx.arc(0, 0, pitchR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(75, 85, 99, 0.6)';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.setLineDash([4 / vp.zoom, 3 / vp.zoom]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Spokes / Cutouts
        if (pulley.hasSpokes) {
          const spokeCount = pulley.spokeCount || 5;
          const spokeR = (outerR + boreR) / 2;
          const holeR = (outerR - boreR) * 0.22;
          ctx.fillStyle = '#E6E8EA'; // Cutout matches canvas background
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.2 / vp.zoom;
          for (let s = 0; s < spokeCount; s++) {
            const angle = (s * 2 * Math.PI) / spokeCount;
            const hx = Math.cos(angle) * spokeR;
            const hy = Math.sin(angle) * spokeR;
            ctx.beginPath();
            ctx.arc(hx, hy, holeR, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Center Hub & Bore
        ctx.beginPath();
        ctx.arc(0, 0, boreR + 6, 0, Math.PI * 2);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.strokeStyle = '#1E1E1E';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, boreR, 0, Math.PI * 2);
        ctx.fillStyle = '#1E1E1E';
        ctx.fill();

        // Motor indicator
        if (pulley.isDriver) {
          ctx.beginPath();
          ctx.arc(0, 0, outerR + 10, 0, Math.PI * 2);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.0 / vp.zoom;
          ctx.setLineDash([4 / vp.zoom, 4 / vp.zoom]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.restore();
      });

    // 10. Draw Bevel Gears (90-Degree Power Cones)
    comps
      .filter((c) => c.type === 'bevel')
      .forEach((c) => {
        const bevel = c as BevelGearComponent;
        const isSelected = bevel.id === selId;
        const isHovered = bevel.id === hovId;
        const outerR = bevel.outerRadius || 65;
        const pitchR = bevel.pitchRadius || 60;
        const teeth = bevel.teeth || 24;

        ctx.save();
        ctx.translate(bevel.x, bevel.y);
        ctx.rotate(bevel.rotation);

        // Bevel Pitch Cone Circle
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fillStyle = '#B45309';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#475569' : '#1E1E1E';
        ctx.lineWidth = 2.0 / vp.zoom;
        ctx.stroke();

        // Conical Teeth Radial Teeth Lines
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.6 / vp.zoom;
        for (let t = 0; t < teeth; t++) {
          const angle = (t * 2 * Math.PI) / teeth;
          const x1 = Math.cos(angle) * (outerR * 0.45);
          const y1 = Math.sin(angle) * (outerR * 0.45);
          const x2 = Math.cos(angle) * outerR;
          const y2 = Math.sin(angle) * outerR;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }

        // Inner Cone Bore
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#1E1E1E';
        ctx.fill();

        ctx.restore();
      });

    // 11. Draw Belts & Chains (Optimized)
    comps
      .filter((c) => c.type === 'belt' || c.type === 'chain')
      .forEach((c) => {
        const bc = c as BeltChainDriveComponent;
        const gSource = comps.find((g) => g.id === bc.sourceGearId) as
          | SpurGearComponent
          | PulleyComponent
          | undefined;
        const gTarget = comps.find((g) => g.id === bc.targetGearId) as
          | SpurGearComponent
          | PulleyComponent
          | undefined;

        if (!gSource || !gTarget) return;

        const isSelected = bc.id === selId;
        const sourceR = 'pitchRadius' in gSource ? gSource.pitchRadius : 45;
        const targetR = 'pitchRadius' in gTarget ? gTarget.pitchRadius : 45;

        const tangents = calculateBeltTangents(
          { x: gSource.x, y: gSource.y },
          sourceR,
          { x: gTarget.x, y: gTarget.y },
          targetR
        );
        if (!tangents) return;

        ctx.save();

        if (bc.type === 'chain') {
          // --- ROLLER CHAIN RENDERING ---
          ctx.beginPath();
          ctx.moveTo(tangents.t1Bottom.x, tangents.t1Bottom.y);
          ctx.arc(gSource.x, gSource.y, sourceR, tangents.arc1Start, tangents.arc1End, false);
          ctx.lineTo(tangents.t2Top.x, tangents.t2Top.y);
          ctx.arc(gTarget.x, gTarget.y, targetR, tangents.arc2Start, tangents.arc2End, false);
          ctx.lineTo(tangents.t1Bottom.x, tangents.t1Bottom.y);
          ctx.closePath();

          ctx.strokeStyle = isSelected ? '#2563EB' : '#1E1E1E';
          ctx.lineWidth = 9 / vp.zoom;
          ctx.stroke();

          ctx.strokeStyle = '#4B5563';
          ctx.lineWidth = 5 / vp.zoom;
          ctx.stroke();

          // Link Pins
          const linkPitch = Math.max(16, bc.linkPitch || 16);
          const numLinks = Math.max(6, Math.floor(tangents.totalLength / linkPitch));
          const actualPitch = tangents.totalLength / numLinks;

          ctx.fillStyle = '#E2E8F0';
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 0.8 / vp.zoom;

          for (let i = 0; i < numLinks; i++) {
            const dist = (i * actualPitch + bc.phaseOffset) % tangents.totalLength;
            const pt = getPointOnBeltPath(tangents, dist);

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, 3 / vp.zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        } else {
          // --- TIMING / DRIVE BELT RENDERING ---
          ctx.beginPath();
          ctx.moveTo(tangents.t1Bottom.x, tangents.t1Bottom.y);
          ctx.arc(gSource.x, gSource.y, sourceR, tangents.arc1Start, tangents.arc1End, false);
          ctx.lineTo(tangents.t2Top.x, tangents.t2Top.y);
          ctx.arc(gTarget.x, gTarget.y, targetR, tangents.arc2Start, tangents.arc2End, false);
          ctx.lineTo(tangents.t1Bottom.x, tangents.t1Bottom.y);
          ctx.closePath();

          ctx.strokeStyle = isSelected ? '#2563EB' : '#1E1E1E';
          ctx.lineWidth = (bc.beltWidth || 14) / vp.zoom;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          ctx.strokeStyle = '#4A5056';
          ctx.lineWidth = Math.max(1, (bc.beltWidth || 14) - 4) / vp.zoom;
          ctx.stroke();
        }

        ctx.restore();
      });

    // 12. Draw Spur Gears (Cached Geometry & Instantaneous Rotation)
    comps
      .filter((c) => c.type === 'gear')
      .forEach((c) => {
        const gear = c as SpurGearComponent;
        const isSelected = gear.id === selId;
        const isHovered = gear.id === hovId;

        // Retrieve pre-compiled Path2D geometry
        const { outerPath, innerCutouts, borePath } = getGearCachedPath(gear);

        // 1. Draw Pitch Circle Overlay
        if (isPitch) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(gear.x, gear.y, gear.pitchRadius, 0, Math.PI * 2);
          ctx.strokeStyle = isSelected ? '#2563EB' : 'rgba(59, 130, 246, 0.6)';
          ctx.lineWidth = 1.2 / vp.zoom;
          ctx.setLineDash([6 / vp.zoom, 4 / vp.zoom]);
          ctx.stroke();
          ctx.restore();
        }

        // 2. Main Gear Body Transformation
        ctx.save();
        ctx.translate(gear.x, gear.y);
        ctx.rotate(gear.rotation);

        // Fill Outer Involute Contour
        ctx.fillStyle = gear.color || '#C2C6CA';
        ctx.fill(outerPath);

        // Cutout Lightening Holes / Spokes
        if (innerCutouts && innerCutouts.length > 0) {
          ctx.fillStyle = '#E6E8EA'; // Workspace background tone creates solid cutout
          ctx.strokeStyle = isSelected ? '#2563EB' : '#374151';
          ctx.lineWidth = 1.2 / vp.zoom;
          for (const cutout of innerCutouts) {
            ctx.fill(cutout);
            ctx.stroke(cutout);
          }
        }

        // Center Bore Hole
        ctx.fillStyle = '#1E1E1E';
        ctx.fill(borePath);
        ctx.strokeStyle = isSelected ? '#2563EB' : '#4B5563';
        ctx.lineWidth = 1.5 / vp.zoom;
        ctx.stroke(borePath);

        // Outer Gear Contour Stroke
        ctx.strokeStyle = isSelected ? '#2563EB' : isHovered ? '#4B5563' : '#1E1E1E';
        ctx.lineWidth = isSelected ? 2.5 / vp.zoom : 1.8 / vp.zoom;
        ctx.stroke(outerPath);

        // 3. Selected Gear Rotation Guide Ring & Top Grab Node
        if (isSelected) {
          ctx.save();
          const handleR = gear.outerRadius + 14;

          // Subtle dashed selection/rotation ring
          ctx.beginPath();
          ctx.arc(0, 0, handleR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
          ctx.lineWidth = 1.2 / vp.zoom;
          ctx.setLineDash([4 / vp.zoom, 4 / vp.zoom]);
          ctx.stroke();

          // Top Rotation Handle Node (makes it obvious to rotate any gear by touch)
          ctx.beginPath();
          ctx.arc(0, -handleR, 7 / vp.zoom, 0, Math.PI * 2);
          ctx.fillStyle = '#2563EB';
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.0 / vp.zoom;
          ctx.stroke();

          ctx.restore();
        }

        // 4. Manual Crank Handle (if attached)
        if (gear.hasCrank) {
          ctx.save();
          ctx.rotate(gear.crankAngleOffset || 0);

          const crankLen = gear.crankLength || 75;
          const isCrankHovered = gear.id === hovCrank;

          // Crank Arm Body
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(crankLen, -6);
          ctx.arc(crankLen, 0, 13, -Math.PI / 2, Math.PI / 2);
          ctx.lineTo(0, 9);
          ctx.arc(0, 0, 9, Math.PI / 2, -Math.PI / 2);
          ctx.closePath();

          ctx.fillStyle = '#374151';
          ctx.fill();
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1.6 / vp.zoom;
          ctx.stroke();

          // Crank Knob
          ctx.beginPath();
          ctx.arc(crankLen, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = isCrankHovered ? '#60A5FA' : '#E5E7EB';
          ctx.fill();
          ctx.strokeStyle = isCrankHovered ? '#2563EB' : '#1E1E1E';
          ctx.lineWidth = 2.2 / vp.zoom;
          ctx.stroke();

          // Grab Ring Indicator
          ctx.beginPath();
          ctx.arc(crankLen, 0, 15, 0, Math.PI * 2);
          ctx.strokeStyle = isCrankHovered ? 'rgba(37, 99, 235, 0.8)' : 'rgba(30, 30, 30, 0.3)';
          ctx.lineWidth = 1.4 / vp.zoom;
          ctx.stroke();

          ctx.restore();
        }

        // Active Motor Driver Indicator
        if (gear.isDriver) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(0, 0, gear.boreRadius + 14, 0, Math.PI * 2);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.0 / vp.zoom;
          ctx.setLineDash([4 / vp.zoom, 4 / vp.zoom]);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      });

    // 13. Interactive Connection Mode Guides & Visual Prompts
    if (conn) {
      ctx.save();
      // Highlight valid connectable elements (Gears and Pulleys)
      comps.forEach((c) => {
        if (c.type === 'gear' || c.type === 'pulley') {
          const r = c.type === 'gear' ? (c as SpurGearComponent).outerRadius + 8 : (c as PulleyComponent).diameter / 2 + 8;
          const isSource = conn.sourceId === c.id;

          ctx.beginPath();
          ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = isSource ? '#22C55E' : '#3B82F6';
          ctx.lineWidth = 2.5 / vp.zoom;
          ctx.setLineDash([6 / vp.zoom, 4 / vp.zoom]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Center target badge
          ctx.beginPath();
          ctx.arc(c.x, c.y, 6 / vp.zoom, 0, Math.PI * 2);
          ctx.fillStyle = isSource ? '#22C55E' : '#3B82F6';
          ctx.fill();
        }
      });

      // Live rubber-band preview line from source to mouse position
      if (conn.sourceId && mouseWorld) {
        const sourceComp = comps.find((c) => c.id === conn.sourceId);
        if (sourceComp) {
          ctx.beginPath();
          ctx.moveTo(sourceComp.x, sourceComp.y);
          ctx.lineTo(mouseWorld.x, mouseWorld.y);
          ctx.strokeStyle = conn.type === 'chain' ? '#3B82F6' : '#F59E0B';
          ctx.lineWidth = 3.0 / vp.zoom;
          ctx.setLineDash([6 / vp.zoom, 6 / vp.zoom]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }

    // 14. Draw Centerline Crosshairs
    if (isCenterlines) {
      comps.forEach((c) => {
        if (c.type === 'gear' || c.type === 'bearing' || c.type === 'pulley' || c.type === 'bevel') {
          const r =
            c.type === 'gear'
              ? (c as SpurGearComponent).outerRadius + 15
              : c.type === 'pulley'
              ? (c as PulleyComponent).diameter / 2 + 15
              : c.type === 'bevel'
              ? (c as BevelGearComponent).outerRadius + 15
              : (c as BearingComponent).outerDiameter / 2 + 10;

          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(127, 140, 141, 0.45)';
          ctx.lineWidth = 1.0 / vp.zoom;
          ctx.setLineDash([8 / vp.zoom, 4 / vp.zoom, 2 / vp.zoom, 4 / vp.zoom]);

          ctx.moveTo(-r, 0);
          ctx.lineTo(r, 0);
          ctx.moveTo(0, -r);
          ctx.lineTo(0, r);
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    ctx.restore(); // Restore Viewport
    ctx.restore(); // Restore DPR scale
  };

  // Robust Pointer / Touch Dragging & Multi-Touch Gesture Handling
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignored if capture unsupported
    }

    const rect = canvas.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    activePointers.current.set(e.pointerId, { x: screenX, y: screenY });

    // Multi-touch Pinch Zoom & Pan
    if (activePointers.current.size === 2) {
      const pts: { x: number; y: number }[] = Array.from(activePointers.current.values());
      pinchStartDist.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom.current = viewportRef.current.zoom;
      pinchStartMidpoint.current = {
        x: (pts[0].x + pts[1].x) / 2,
        y: (pts[0].y + pts[1].y) / 2,
      };
      dragStateRef.current = null;
      return;
    }

    const worldPos = screenToWorld(screenX, screenY);
    mouseWorldPosRef.current = worldPos;
    const comps = componentsRef.current;
    const isTouch = e.pointerType === 'touch';
    const touchTolerance = isTouch ? 36 : 22;

    // Handle Interactive Connection Mode if active
    const conn = connectingDriveRef.current;
    if (conn) {
      for (let i = comps.length - 1; i >= 0; i--) {
        const c = comps[i];
        if (c.type === 'gear' || c.type === 'pulley') {
          const r = c.type === 'gear' ? (c as SpurGearComponent).outerRadius : (c as PulleyComponent).diameter / 2;
          if (Math.hypot(worldPos.x - c.x, worldPos.y - c.y) <= r + 15) {
            if (!conn.sourceId) {
              onSelectConnectSource?.(c.id);
            } else if (conn.sourceId !== c.id) {
              onCompleteConnectDrive?.(conn.sourceId, c.id, conn.type);
            }
            return;
          }
        }
      }
      onCancelConnectDrive?.();
      return;
    }

    // Middle-click or Pan Mode
    if (e.button === 1 || viewportRef.current.panMode || e.altKey) {
      dragStateRef.current = {
        type: 'pan',
        startX: screenX,
        startY: screenY,
      };
      return;
    }

    // 1. Check if touching Crank Knob
    for (const c of comps) {
      if (c.type === 'gear' && (c as SpurGearComponent).hasCrank) {
        const gear = c as SpurGearComponent;
        const totalAngle = gear.rotation + (gear.crankAngleOffset || 0);
        const crankX = gear.x + Math.cos(totalAngle) * (gear.crankLength || 75);
        const crankY = gear.y + Math.sin(totalAngle) * (gear.crankLength || 75);
        const distToKnob = Math.hypot(worldPos.x - crankX, worldPos.y - crankY);

        if (distToKnob <= touchTolerance) {
          onSelectComponent(gear.id);
          const currentAngle = Math.atan2(worldPos.y - gear.y, worldPos.x - gear.x);
          dragStateRef.current = {
            type: 'crank',
            componentId: gear.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialRotation: gear.rotation,
            lastAngle: currentAngle,
          };
          return;
        }
      }
    }

    // 2. Check if touching Selected Gear's Top Rotation Handle Node
    const currentSelId = selectedIdRef.current;
    if (currentSelId) {
      const selGear = comps.find((c) => c.id === currentSelId && c.type === 'gear') as SpurGearComponent | undefined;
      if (selGear) {
        const handleR = selGear.outerRadius + 14;
        const nodeX = selGear.x + Math.sin(selGear.rotation) * handleR;
        const nodeY = selGear.y - Math.cos(selGear.rotation) * handleR;
        const distToNode = Math.hypot(worldPos.x - nodeX, worldPos.y - nodeY);

        if (distToNode <= touchTolerance + 4) {
          const currentAngle = Math.atan2(worldPos.y - selGear.y, worldPos.x - selGear.x);
          dragStateRef.current = {
            type: 'rotate',
            componentId: selGear.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialRotation: selGear.rotation,
            lastAngle: currentAngle,
          };
          return;
        }
      }
    }

    // 3. Check if touching components (Gears, Pulleys, Worms, Pistons, Bevels, Racks, Bearings, Shafts)
    for (let i = comps.length - 1; i >= 0; i--) {
      const c = comps[i];

      if (c.type === 'gear') {
        const gear = c as SpurGearComponent;
        const dist = Math.hypot(worldPos.x - gear.x, worldPos.y - gear.y);

        if (dist <= gear.outerRadius + (isTouch ? 12 : 6)) {
          onSelectComponent(gear.id);

          if (gear.id === currentSelId && dist > gear.pitchRadius * 0.7) {
            const currentAngle = Math.atan2(worldPos.y - gear.y, worldPos.x - gear.x);
            dragStateRef.current = {
              type: 'rotate',
              componentId: gear.id,
              startX: worldPos.x,
              startY: worldPos.y,
              initialRotation: gear.rotation,
              lastAngle: currentAngle,
            };
            return;
          }

          dragStateRef.current = {
            type: 'component',
            componentId: gear.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: gear.x,
            initialCompY: gear.y,
            hasMoved: false,
          };
          return;
        }
      } else if (c.type === 'pulley') {
        const pulley = c as PulleyComponent;
        const dist = Math.hypot(worldPos.x - pulley.x, worldPos.y - pulley.y);
        if (dist <= pulley.diameter / 2 + (isTouch ? 12 : 6)) {
          onSelectComponent(pulley.id);
          dragStateRef.current = {
            type: 'component',
            componentId: pulley.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: pulley.x,
            initialCompY: pulley.y,
          };
          return;
        }
      } else if (c.type === 'rack') {
        const rack = c as RackComponent;
        const halfW = rack.width / 2;
        if (
          worldPos.x >= rack.x - halfW &&
          worldPos.x <= rack.x + halfW &&
          worldPos.y >= rack.y &&
          worldPos.y <= rack.y + rack.height + 25
        ) {
          onSelectComponent(rack.id);
          dragStateRef.current = {
            type: 'rack',
            componentId: rack.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: rack.x,
            initialCompY: rack.y,
            initialRackPos: rack.linearPosition || 0,
          };
          return;
        }
      } else if (c.type === 'worm') {
        const worm = c as WormDriveComponent;
        const halfL = worm.length / 2;
        const halfD = worm.diameter / 2;
        if (
          worldPos.x >= worm.x - halfL &&
          worldPos.x <= worm.x + halfL &&
          worldPos.y >= worm.y - halfD &&
          worldPos.y <= worm.y + halfD
        ) {
          onSelectComponent(worm.id);
          dragStateRef.current = {
            type: 'component',
            componentId: worm.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: worm.x,
            initialCompY: worm.y,
          };
          return;
        }
      } else if (c.type === 'piston') {
        const piston = c as PistonLinkageComponent;
        const dist = Math.hypot(worldPos.x - piston.x, worldPos.y - piston.y);
        if (dist <= 150) {
          onSelectComponent(piston.id);
          dragStateRef.current = {
            type: 'component',
            componentId: piston.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: piston.x,
            initialCompY: piston.y,
          };
          return;
        }
      } else if (c.type === 'bevel') {
        const bevel = c as BevelGearComponent;
        const dist = Math.hypot(worldPos.x - bevel.x, worldPos.y - bevel.y);
        if (dist <= bevel.outerRadius + (isTouch ? 10 : 4)) {
          onSelectComponent(bevel.id);
          dragStateRef.current = {
            type: 'component',
            componentId: bevel.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: bevel.x,
            initialCompY: bevel.y,
          };
          return;
        }
      } else if (c.type === 'bearing') {
        const bearing = c as BearingComponent;
        const dist = Math.hypot(worldPos.x - bearing.x, worldPos.y - bearing.y);
        if (dist <= bearing.outerDiameter / 2 + (isTouch ? 10 : 0)) {
          onSelectComponent(bearing.id);
          dragStateRef.current = {
            type: 'component',
            componentId: bearing.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: bearing.x,
            initialCompY: bearing.y,
          };
          return;
        }
      } else if (c.type === 'shaft') {
        const shaft = c as ShaftComponent;
        const halfW = shaft.orientation === 'horizontal' ? shaft.length / 2 : shaft.diameter / 2;
        const halfH = shaft.orientation === 'horizontal' ? shaft.diameter / 2 : shaft.length / 2;
        if (
          worldPos.x >= shaft.x - halfW &&
          worldPos.x <= shaft.x + halfW &&
          worldPos.y >= shaft.y - halfH &&
          worldPos.y <= shaft.y + halfH
        ) {
          onSelectComponent(shaft.id);
          dragStateRef.current = {
            type: 'component',
            componentId: shaft.id,
            startX: worldPos.x,
            startY: worldPos.y,
            initialCompX: shaft.x,
            initialCompY: shaft.y,
          };
          return;
        }
      }
    }

    // Deselect if touching blank canvas
    onSelectComponent(null);

    // Canvas Pan
    dragStateRef.current = {
      type: 'pan',
      startX: screenX,
      startY: screenY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    activePointers.current.set(e.pointerId, { x: screenX, y: screenY });

    // Multi-touch Pinch to Zoom & Pan
    if (activePointers.current.size === 2 && pinchStartDist.current !== null) {
      const pts: { x: number; y: number }[] = Array.from(activePointers.current.values());
      const currentDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const zoomRatio = currentDist / pinchStartDist.current;
      const targetZoom = Math.min(4.0, Math.max(0.2, pinchStartZoom.current * zoomRatio));

      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;

      onUpdateViewport((prev) => ({
        ...prev,
        zoom: targetZoom,
        x: midX - (midX - prev.x) * (targetZoom / prev.zoom),
        y: midY - (midY - prev.y) * (targetZoom / prev.zoom),
      }));
      return;
    }

    const worldPos = screenToWorld(screenX, screenY);
    mouseWorldPosRef.current = worldPos;
    const drag = dragStateRef.current;

    if (!drag) {
      // Passive Hover Detection
      const comps = componentsRef.current;
      let hovered: string | null = null;
      let crankHovered: string | null = null;

      for (const c of comps) {
        if (c.type === 'gear') {
          const gear = c as SpurGearComponent;
          if (gear.hasCrank) {
            const totalAngle = gear.rotation + (gear.crankAngleOffset || 0);
            const crankX = gear.x + Math.cos(totalAngle) * (gear.crankLength || 75);
            const crankY = gear.y + Math.sin(totalAngle) * (gear.crankLength || 75);
            if (Math.hypot(worldPos.x - crankX, worldPos.y - crankY) <= 18) {
              crankHovered = gear.id;
              break;
            }
          }
          if (Math.hypot(worldPos.x - gear.x, worldPos.y - gear.y) <= gear.outerRadius) {
            hovered = gear.id;
          }
        } else if (c.type === 'pulley') {
          const p = c as PulleyComponent;
          if (Math.hypot(worldPos.x - p.x, worldPos.y - p.y) <= p.diameter / 2) {
            hovered = p.id;
          }
        }
      }
      setHoveredId(hovered);
      setHoveredCrankId(crankHovered);
      return;
    }

    // Active Pan Dragging
    if (drag.type === 'pan') {
      const dx = screenX - drag.startX;
      const dy = screenY - drag.startY;
      drag.startX = screenX;
      drag.startY = screenY;

      onUpdateViewport((prev) => ({
        ...prev,
        x: prev.x + dx,
        y: prev.y + dy,
      }));
      return;
    }

    // Crank Knob Dragging (Direct angular drive)
    if (drag.type === 'crank' && drag.componentId) {
      const comps = componentsRef.current;
      const gear = comps.find((c) => c.id === drag.componentId && c.type === 'gear') as SpurGearComponent | undefined;
      if (gear) {
        const currentAngle = Math.atan2(worldPos.y - gear.y, worldPos.x - gear.x);
        let deltaAngle = currentAngle - (drag.lastAngle ?? currentAngle);

        while (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
        while (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;

        drag.lastAngle = currentAngle;
        const newRotation = gear.rotation + deltaAngle;

        const updatedComps = comps.map((c) => (c.id === gear.id ? { ...c, rotation: newRotation } : c));
        componentsRef.current = solveKinematics(updatedComps, 0);
      }
      return;
    }

    // Direct Gear Rotation Handle Dragging
    if (drag.type === 'rotate' && drag.componentId) {
      const comps = componentsRef.current;
      const gear = comps.find((c) => c.id === drag.componentId && c.type === 'gear') as SpurGearComponent | undefined;
      if (gear) {
        const currentAngle = Math.atan2(worldPos.y - gear.y, worldPos.x - gear.x);
        let deltaAngle = currentAngle - (drag.lastAngle ?? currentAngle);

        while (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
        while (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;

        drag.lastAngle = currentAngle;
        const newRotation = gear.rotation + deltaAngle;

        const updatedComps = comps.map((c) => (c.id === gear.id ? { ...c, rotation: newRotation } : c));
        componentsRef.current = solveKinematics(updatedComps, 0);
      }
      return;
    }

    // Rack Dragging (Linear sliding with hard stroke limits)
    if (drag.type === 'rack' && drag.componentId) {
      const comps = componentsRef.current;
      const rack = comps.find((c) => c.id === drag.componentId && c.type === 'rack') as RackComponent | undefined;
      if (rack) {
        const dx = worldPos.x - drag.startX;
        const strokeLimit = rack.strokeLimit || 160;
        const initialPos = drag.initialRackPos || 0;
        const newPos = Math.max(-strokeLimit, Math.min(strokeLimit, initialPos + dx));
        const baseX = rack.baseX ?? drag.initialCompX ?? rack.x;

        const updatedComps = comps.map((c) =>
          c.id === rack.id
            ? {
                ...c,
                linearPosition: newPos,
                x: baseX + newPos,
              }
            : c
        );
        componentsRef.current = solveKinematics(updatedComps, 0);
      }
      return;
    }

    // Component Position Translation Dragging with Smart Mesh Snapping
    if (drag.type === 'component' && drag.componentId) {
      drag.hasMoved = true;
      const dx = worldPos.x - drag.startX;
      const dy = worldPos.y - drag.startY;

      let targetX = (drag.initialCompX ?? 0) + dx;
      let targetY = (drag.initialCompY ?? 0) + dy;

      const comps = componentsRef.current;
      const movingComp = comps.find((c) => c.id === drag.componentId);

      if (movingComp?.type === 'gear') {
        const movingGear = movingComp as SpurGearComponent;
        const otherGears = comps.filter((c) => c.id !== movingGear.id && c.type === 'gear') as SpurGearComponent[];

        // Check if close to pitch circle tangency for smart auto-snapping
        const snap = checkGearSnapping(movingGear, targetX, targetY, otherGears, 18);
        if (snap) {
          targetX = snap.snappedX;
          targetY = snap.snappedY;
          setSnapGuide({
            x: targetX,
            y: targetY,
            targetX: snap.targetGear.x,
            targetY: snap.targetGear.y,
          });
        } else {
          // Snap to 10mm grid
          targetX = snapToGrid(targetX, 10);
          targetY = snapToGrid(targetY, 10);
          setSnapGuide(null);
        }
      } else {
        targetX = snapToGrid(targetX, 10);
        targetY = snapToGrid(targetY, 10);
        setSnapGuide(null);
      }

      componentsRef.current = comps.map((c) => {
        if (c.id === drag.componentId) {
          if (c.type === 'rack') {
            return { ...c, x: targetX, y: targetY, baseX: targetX, baseY: targetY };
          }
          return { ...c, x: targetX, y: targetY };
        }
        return c;
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointers.current.delete(e.pointerId);

    if (activePointers.current.size < 2) {
      pinchStartDist.current = null;
    }

    if (dragStateRef.current) {
      // Commit latest coordinates to React state
      onUpdateComponents([...componentsRef.current]);
      dragStateRef.current = null;
    }

    setSnapGuide(null);
  };

  // Wheel Zoom (centered on cursor)
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const newZoom = Math.min(4.0, Math.max(0.2, viewportRef.current.zoom * zoomFactor));

    onUpdateViewport((prev) => ({
      ...prev,
      zoom: newZoom,
      x: cursorX - (cursorX - prev.x) * (newZoom / prev.zoom),
      y: cursorY - (cursorY - prev.y) * (newZoom / prev.zoom),
    }));
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none touch-none">
      <canvas
        ref={canvasRef}
        id="main-cad-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="w-full h-full cursor-crosshair block"
      />
    </div>
  );
};
