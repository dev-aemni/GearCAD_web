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
} from '../types';
import { calculateGearDimensions } from './cadMath';

export interface CADPreset {
  id: string;
  name: string;
  description: string;
  components: CADComponent[];
}

/**
 * Creates the exact primary mechanical assembly from the reference CAD screenshot
 */
export function createDefaultDrivetrainPreset(): CADComponent[] {
  // Center coordinates of main assembly
  const centerX = 650;
  const centerY = 480;

  // 1. Left Sprocket (16 Teeth)
  const leftSprocketX = 170;
  const leftSprocketY = 480;
  const gLeftDims = calculateGearDimensions(16, 5);
  const leftSprocket: SpurGearComponent = {
    id: 'gear-left-sprocket',
    name: 'Sprocket A (16T)',
    type: 'gear',
    x: leftSprocketX,
    y: leftSprocketY,
    teeth: 16,
    module: 5,
    ...gLeftDims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 60,
    crankAngleOffset: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
    isChainSprocket: true,
  };

  // Bearing on Left Sprocket
  const bearingLeft: BearingComponent = {
    id: 'bearing-left',
    name: 'Hub Bearing 608',
    type: 'bearing',
    x: leftSprocketX,
    y: leftSprocketY,
    outerDiameter: 34,
    innerDiameter: 16,
    ballCount: 7,
    ballRadius: 3.5,
    cageRotation: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
    parentGearId: 'gear-left-sprocket',
  };

  // 2. Middle Compound Gear Assembly
  // Large outer gear (48 Teeth) with classic spoke cutouts
  const gMidLargeDims = calculateGearDimensions(48, 5);
  const midLargeGear: SpurGearComponent = {
    id: 'gear-mid-large',
    name: 'Main Bull Gear (48T)',
    type: 'gear',
    x: centerX,
    y: centerY,
    teeth: 48,
    module: 5,
    ...gMidLargeDims,
    hasSpokes: true,
    spokeCount: 5,
    isDriver: true,
    targetRpm: 15,
    hasCrank: true,
    crankLength: 130,
    crankAngleOffset: -1.15, // matches screenshot arm angle
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  // Concentric middle sprocket (24 Teeth)
  const gMidSmallDims = calculateGearDimensions(24, 5);
  const midSmallGear: SpurGearComponent = {
    id: 'gear-mid-small',
    name: 'Cluster Sprocket (24T)',
    type: 'gear',
    x: centerX,
    y: centerY,
    teeth: 24,
    module: 5,
    ...gMidSmallDims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 80,
    crankAngleOffset: 0,
    parentShaftId: 'gear-mid-large', // locked together
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
    isChainSprocket: true,
  };

  // Central Hub Bearing
  const bearingCenter: BearingComponent = {
    id: 'bearing-center',
    name: 'Double Row Bearing',
    type: 'bearing',
    x: centerX,
    y: centerY,
    outerDiameter: 52,
    innerDiameter: 25,
    ballCount: 10,
    ballRadius: 4.5,
    cageRotation: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
    parentGearId: 'gear-mid-large',
  };

  // 3. Roller Chain wrapping between Left Sprocket and Middle Sprocket
  const rollerChain: BeltChainDriveComponent = {
    id: 'chain-drive-1',
    name: 'Roller Chain ANSI #40',
    type: 'chain',
    x: 0,
    y: 0,
    rotation: 0,
    angularVelocity: 0,
    material: 'Dark Alloy',
    sourceGearId: 'gear-mid-small',
    targetGearId: 'gear-left-sprocket',
    linkPitch: 12,
    phaseOffset: 0,
  };

  // 4. Rack & Pinion Assembly (Right Side)
  // Pinion gear (18 Teeth, pitch radius 45)
  const pinionX = 815; // 650 + 120 (bull) + 45 (pinion) = 815 -> exact tangent mesh with Bull Gear!
  const pinionY = 480;
  const gPinionDims = calculateGearDimensions(18, 5);
  const pinionGear: SpurGearComponent = {
    id: 'gear-pinion',
    name: 'Pinion Gear (18T)',
    type: 'gear',
    x: pinionX,
    y: pinionY,
    teeth: 18,
    module: 5,
    ...gPinionDims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 50,
    crankAngleOffset: 0,
    material: 'Brass',
    rotation: Math.PI / 18,
    angularVelocity: 0,
  };

  // Linear Rack situated right below pinion at y = 480 + 45 = 525 (exact pitch line contact)
  const rackComp: RackComponent = {
    id: 'rack-linear-1',
    name: 'Heavy Duty Linear Rack M5',
    type: 'rack',
    x: pinionX,
    y: 525,
    baseX: pinionX,
    baseY: 525,
    teethCount: 40,
    module: 5,
    width: 400,
    height: 22,
    linearPosition: 0,
    linearVelocity: 0,
    strokeLimit: 160,
    hasEndStops: true,
    isEngaged: true,
    orientation: 'horizontal',
    meshedPinionId: 'gear-pinion',
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  // Shaft on Pinion
  const shaftVertical: ShaftComponent = {
    id: 'shaft-vertical-1',
    name: 'Pinion Support Shaft Ø16',
    type: 'shaft',
    x: pinionX,
    y: pinionY,
    length: 220,
    diameter: 16,
    orientation: 'vertical',
    connectedGearIds: ['gear-pinion'],
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  return [
    leftSprocket,
    bearingLeft,
    midLargeGear,
    midSmallGear,
    bearingCenter,
    rollerChain,
    rackComp,
    pinionGear,
    shaftVertical,
  ];
}

/**
 * Piston Crank-Slider Engine Mechanism Preset
 */
export function createPistonEnginePreset(): CADComponent[] {
  const crankX = 400;
  const crankY = 460;
  const gCrankDims = calculateGearDimensions(28, 5);

  const crankGear: SpurGearComponent = {
    id: 'gear-crank-drive',
    name: 'Crankshaft Flywheel (28T)',
    type: 'gear',
    x: crankX,
    y: crankY,
    teeth: 28,
    module: 5,
    ...gCrankDims,
    hasSpokes: true,
    spokeCount: 6,
    isDriver: true,
    targetRpm: 35,
    hasCrank: true,
    crankLength: 90,
    crankAngleOffset: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  const piston: PistonLinkageComponent = {
    id: 'piston-linkage-1',
    name: 'Reciprocating Piston & Con-Rod',
    type: 'piston',
    x: crankX,
    y: crankY,
    driverGearId: 'gear-crank-drive',
    crankRadius: 55,
    conRodLength: 170,
    cylinderLength: 130,
    cylinderWidth: 48,
    orientationAngle: 0, // Horizontal cylinder to the right
    pistonDisplacement: 225,
    pistonVelocity: 0,
    material: 'Aluminum',
    rotation: 0,
    angularVelocity: 0,
  };

  return [crankGear, piston];
}

/**
 * Worm & Wheel High-Torque Gearbox Preset
 */
export function createWormGearPreset(): CADComponent[] {
  const wormX = 420;
  const wormY = 380;

  const worm: WormDriveComponent = {
    id: 'worm-screw-1',
    name: 'Hardened Worm Screw (2-Start)',
    type: 'worm',
    x: wormX,
    y: wormY,
    leadPitch: 12,
    length: 180,
    diameter: 44,
    starts: 2,
    isDriver: true,
    targetRpm: 60,
    meshedWheelId: 'gear-worm-wheel',
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  const wheelTeeth = 36;
  const wheelDims = calculateGearDimensions(wheelTeeth, 5);
  const wheel: SpurGearComponent = {
    id: 'gear-worm-wheel',
    name: 'Bronze Worm Wheel (36T)',
    type: 'gear',
    x: wormX,
    y: wormY + 22 + wheelDims.pitchRadius, // tangent contact
    teeth: wheelTeeth,
    module: 5,
    ...wheelDims,
    hasSpokes: true,
    spokeCount: 5,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 70,
    crankAngleOffset: 0,
    material: 'Brass',
    rotation: 0,
    angularVelocity: 0,
  };

  return [worm, wheel];
}

/**
 * 90-Degree Bevel Gear Transmission Preset
 */
export function createBevelPreset(): CADComponent[] {
  const b1: BevelGearComponent = {
    id: 'bevel-drive-1',
    name: 'Input Bevel Gear (24T)',
    type: 'bevel',
    x: 450,
    y: 450,
    teeth: 24,
    module: 5,
    pitchRadius: 60,
    outerRadius: 65,
    coneAngle: Math.PI / 4,
    isDriver: true,
    targetRpm: 25,
    meshedBevelId: 'bevel-driven-2',
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  const b2: BevelGearComponent = {
    id: 'bevel-driven-2',
    name: 'Output Bevel Gear (24T - 90°)',
    type: 'bevel',
    x: 450 + 120,
    y: 450,
    teeth: 24,
    module: 5,
    pitchRadius: 60,
    outerRadius: 65,
    coneAngle: Math.PI / 4,
    isDriver: false,
    targetRpm: 0,
    material: 'Bronze',
    rotation: 0,
    angularVelocity: 0,
  };

  return [b1, b2];
}

/**
 * Multi-Speed V-Belt & Pulley Transmission
 */
export function createBeltDrivePreset(): CADComponent[] {
  const p1: PulleyComponent = {
    id: 'pulley-drive-motor',
    name: 'Motor Sheave Pulley (Ø90)',
    type: 'pulley',
    x: 320,
    y: 460,
    diameter: 90,
    pitchRadius: 45,
    grooveDepth: 8,
    boreRadius: 12,
    hasSpokes: true,
    spokeCount: 4,
    isDriver: true,
    targetRpm: 45,
    hasCrank: true,
    crankLength: 85,
    crankAngleOffset: 0,
    material: 'Aluminum',
    rotation: 0,
    angularVelocity: 0,
  };

  const p2: PulleyComponent = {
    id: 'pulley-driven-spindle',
    name: 'Spindle Pulley (Ø180)',
    type: 'pulley',
    x: 780,
    y: 460,
    diameter: 180,
    pitchRadius: 90,
    grooveDepth: 10,
    boreRadius: 18,
    hasSpokes: true,
    spokeCount: 6,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 60,
    crankAngleOffset: 0,
    material: 'Cast Iron',
    rotation: 0,
    angularVelocity: 0,
  };

  const belt: BeltChainDriveComponent = {
    id: 'belt-drive-poly-v',
    name: 'High-Torque V-Belt',
    type: 'belt',
    x: 0,
    y: 0,
    rotation: 0,
    angularVelocity: 0,
    material: 'Dark Alloy',
    sourceGearId: 'pulley-drive-motor',
    targetGearId: 'pulley-driven-spindle',
    beltWidth: 16,
    phaseOffset: 0,
  };

  return [p1, p2, belt];
}

/**
 * Planetary Epicyclic Gearbox Preset
 */
export function createPlanetaryPreset(): CADComponent[] {
  const cx = 600;
  const cy = 450;
  const module = 4;
  const sunTeeth = 20;
  const planetTeeth = 16;
  const sunDims = calculateGearDimensions(sunTeeth, module);
  const planetDims = calculateGearDimensions(planetTeeth, module);

  const sunGear: SpurGearComponent = {
    id: 'sun-gear',
    name: 'Sun Gear (20T)',
    type: 'gear',
    x: cx,
    y: cy,
    teeth: sunTeeth,
    module,
    ...sunDims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: true,
    targetRpm: 20,
    hasCrank: true,
    crankLength: 90,
    crankAngleOffset: 0,
    material: 'Brass',
    rotation: 0,
    angularVelocity: 0,
  };

  const orbitRadius = sunDims.pitchRadius + planetDims.pitchRadius;
  const planets: CADComponent[] = [];

  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3;
    const px = cx + Math.cos(angle) * orbitRadius;
    const py = cy + Math.sin(angle) * orbitRadius;

    const pGear: SpurGearComponent = {
      id: `planet-gear-${i + 1}`,
      name: `Planet Gear ${i + 1} (16T)`,
      type: 'gear',
      x: px,
      y: py,
      teeth: planetTeeth,
      module,
      ...planetDims,
      hasSpokes: false,
      spokeCount: 4,
      isDriver: false,
      targetRpm: 0,
      hasCrank: false,
      crankLength: 40,
      crankAngleOffset: 0,
      material: 'Steel',
      rotation: 0,
      angularVelocity: 0,
    };
    planets.push(pGear);
  }

  return [sunGear, ...planets];
}

/**
 * Compound 3-Stage Speed Reducer (High Torque Train)
 */
export function createSpeedReducerPreset(): CADComponent[] {
  const startX = 250;
  const startY = 450;
  const module = 5;

  const g1Dims = calculateGearDimensions(12, module);
  const g2Dims = calculateGearDimensions(48, module);
  const g3Dims = calculateGearDimensions(14, module);
  const g4Dims = calculateGearDimensions(56, module);

  const d12 = g1Dims.pitchRadius + g2Dims.pitchRadius;
  const d34 = g3Dims.pitchRadius + g4Dims.pitchRadius;

  const g1: SpurGearComponent = {
    id: 'gear-in-12t',
    name: 'Motor Input Pinion (12T)',
    type: 'gear',
    x: startX,
    y: startY,
    teeth: 12,
    module,
    ...g1Dims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: true,
    targetRpm: 40,
    hasCrank: true,
    crankLength: 70,
    crankAngleOffset: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  const g2: SpurGearComponent = {
    id: 'gear-stage1-48t',
    name: 'Stage 1 Wheel (48T)',
    type: 'gear',
    x: startX + d12,
    y: startY,
    teeth: 48,
    module,
    ...g2Dims,
    hasSpokes: true,
    spokeCount: 5,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 60,
    crankAngleOffset: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  const g3: SpurGearComponent = {
    id: 'gear-stage2-14t',
    name: 'Stage 2 Pinion (14T)',
    type: 'gear',
    x: startX + d12,
    y: startY,
    teeth: 14,
    module,
    ...g3Dims,
    hasSpokes: false,
    spokeCount: 4,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 60,
    crankAngleOffset: 0,
    parentShaftId: 'gear-stage1-48t',
    material: 'Brass',
    rotation: 0,
    angularVelocity: 0,
  };

  const g4: SpurGearComponent = {
    id: 'gear-out-56t',
    name: 'Output Bull Gear (56T)',
    type: 'gear',
    x: startX + d12 + d34,
    y: startY,
    teeth: 56,
    module,
    ...g4Dims,
    hasSpokes: true,
    spokeCount: 6,
    isDriver: false,
    targetRpm: 0,
    hasCrank: false,
    crankLength: 80,
    crankAngleOffset: 0,
    material: 'Steel',
    rotation: 0,
    angularVelocity: 0,
  };

  return [g1, g2, g3, g4];
}

export const PRESETS: CADPreset[] = [
  {
    id: 'default-drivetrain',
    name: 'Full CAD Drivetrain & Kinematics',
    description: 'Bicycle chain transmission, compound bull gear with crank, ball bearings, stroke-bounded rack & pinion.',
    components: createDefaultDrivetrainPreset(),
  },
  {
    id: 'piston-engine',
    name: 'Reciprocating Piston Crank-Slider',
    description: 'Crankshaft flywheel driving a crosshead connecting rod and reciprocating piston inside cylinder block.',
    components: createPistonEnginePreset(),
  },
  {
    id: 'worm-gearbox',
    name: 'High-Reduction Worm & Wheel Drive',
    description: 'Self-locking dual-start steel worm screw meshed with a 36-tooth phosphor bronze wheel.',
    components: createWormGearPreset(),
  },
  {
    id: 'speed-reducer',
    name: 'Compound 2-Stage Gearbox Reducer',
    description: 'High reduction compound gear train: 12T → 48T & 14T → 56T with 16:1 total torque ratio.',
    components: createSpeedReducerPreset(),
  },
  {
    id: 'belt-transmission',
    name: 'Industrial V-Belt & Pulley Drive',
    description: 'Drive motor sheave coupled via endless rubber V-belt to heavy machine spindle pulley.',
    components: createBeltDrivePreset(),
  },
  {
    id: 'bevel-drive',
    name: '90° Right-Angle Bevel Transmission',
    description: 'Mated 45-degree conical bevel gears for right-angle rotational shaft power redirection.',
    components: createBevelPreset(),
  },
  {
    id: 'planetary-gearbox',
    name: 'Planetary Epicyclic Mechanism',
    description: 'Central sun gear driving 3 orbiting planet gears in precision radial synchronization.',
    components: createPlanetaryPreset(),
  },
];
