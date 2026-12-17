export type ComponentType = 
  | 'gear' 
  | 'shaft' 
  | 'belt' 
  | 'chain' 
  | 'rack' 
  | 'bearing' 
  | 'pulley' 
  | 'worm' 
  | 'piston' 
  | 'bevel';

export type MaterialType = 'Steel' | 'Plastic' | 'Brass' | 'Aluminum' | 'Dark Alloy' | 'Bronze' | 'Cast Iron';

export type DeviceMode = 'auto' | 'desktop' | 'mobile';

export type InteractionMode = 'select' | 'connect-belt' | 'connect-chain' | 'connect-piston';

export interface BaseComponent {
  id: string;
  name: string;
  type: ComponentType;
  x: number;
  y: number;
  rotation: number; // in radians
  angularVelocity: number; // rad/s
  material: MaterialType;
  color?: string; // custom tint hex if specified
  selected?: boolean;
}

export interface SpurGearComponent extends BaseComponent {
  type: 'gear';
  teeth: number; // Number of teeth (e.g., 12 to 120)
  module: number; // Module pitch in mm (default ~5)
  pitchRadius: number; // module * teeth / 2
  rootRadius: number; // pitchRadius - 1.25 * module
  outerRadius: number; // pitchRadius + 1.0 * module
  boreRadius: number; // Center axle hole radius
  hasSpokes: boolean; // Concentric structural cutouts
  spokeCount: number; // e.g., 5 or 6 spokes
  isDriver: boolean; // If true, acts as motor
  targetRpm: number; // RPM when driver (can be positive or negative)
  hasCrank: boolean; // If true, renders a manual crank handle attached to hub
  crankLength: number; // Length of crank arm
  crankAngleOffset: number; // Offset angle for crank relative to gear
  parentShaftId?: string; // If locked to another gear's axle (compound gear)
  isChainSprocket?: boolean; // Can act as sprocket for chain/belt
}

export interface PulleyComponent extends BaseComponent {
  type: 'pulley';
  diameter: number; // Outer diameter
  pitchRadius: number; // Effective pitch radius for belt
  grooveDepth: number;
  boreRadius: number;
  hasSpokes: boolean;
  spokeCount: number;
  isDriver: boolean;
  targetRpm: number;
  hasCrank: boolean;
  crankLength: number;
  crankAngleOffset: number;
}

export interface ShaftComponent extends BaseComponent {
  type: 'shaft';
  length: number;
  diameter: number;
  orientation: 'vertical' | 'horizontal';
  connectedGearIds: string[];
}

export interface BearingComponent extends BaseComponent {
  type: 'bearing';
  outerDiameter: number;
  innerDiameter: number;
  ballCount: number;
  ballRadius: number;
  cageRotation: number;
  parentGearId?: string;
}

export interface RackComponent extends BaseComponent {
  type: 'rack';
  teethCount: number;
  module: number; // Pitch matches mating gear
  width: number; // Total length of rack
  height: number; // Thickness of rack beam
  linearPosition: number; // Translation offset in mm relative to baseX
  linearVelocity: number; // Translation speed in mm/s
  orientation: 'horizontal' | 'vertical';
  meshedPinionId?: string;
  baseX?: number; // Initial resting coordinate
  baseY?: number;
  strokeLimit?: number; // Physical limit for linear guide (e.g. 180mm)
  hasEndStops?: boolean; // Hard mechanical limit stops
  isEngaged?: boolean; // Currently engaged with teeth of pinion
}

export interface BeltChainDriveComponent extends BaseComponent {
  type: 'belt' | 'chain';
  sourceGearId: string;
  targetGearId: string;
  linkPitch?: number; // For chain links
  beltWidth?: number;
  isCrossed?: boolean;
  phaseOffset: number; // Current continuous movement offset
  tension?: number; // 0.5 to 1.5
}

export interface WormDriveComponent extends BaseComponent {
  type: 'worm';
  leadPitch: number; // Pitch per turn
  length: number;
  diameter: number;
  starts: number; // Number of thread starts (e.g. 1 or 2)
  meshedWheelId?: string; // ID of gear meshed as worm wheel
  isDriver: boolean;
  targetRpm: number;
}

export interface PistonLinkageComponent extends BaseComponent {
  type: 'piston';
  driverGearId: string; // Connected crank gear ID
  crankRadius: number; // Distance from gear center to crankpin
  conRodLength: number; // Connecting rod length (e.g. 140mm)
  cylinderLength: number; // Piston cylinder bore length
  cylinderWidth: number; // Piston diameter
  orientationAngle: number; // 0 = horizontal cylinder (slides right), PI/2 = vertical
  pistonDisplacement: number; // Current slider position
  pistonVelocity: number;
}

export interface BevelGearComponent extends BaseComponent {
  type: 'bevel';
  teeth: number;
  module: number;
  pitchRadius: number;
  outerRadius: number;
  coneAngle: number; // in radians (typically 45 deg = PI/4 for 90 deg shaft)
  isDriver: boolean;
  targetRpm: number;
  meshedBevelId?: string;
}

export type CADComponent = 
  | SpurGearComponent 
  | ShaftComponent 
  | BearingComponent 
  | RackComponent 
  | BeltChainDriveComponent
  | PulleyComponent
  | WormDriveComponent
  | PistonLinkageComponent
  | BevelGearComponent;

export interface ViewportState {
  x: number; // pan x
  y: number; // pan y
  zoom: number; // zoom factor (e.g. 1.0 = 100%)
  isPanning: boolean;
  panMode: boolean; // if Hand tool is active
}

export interface SnapGuide {
  sourceGearId: string;
  targetGearId: string;
  snappedX: number;
  snappedY: number;
  targetPhaseAngle: number;
  contactX: number;
  contactY: number;
}

export interface KinematicLink {
  fromId: string;
  toId: string;
  ratio: number; // velocity multiplier (negative if opposing rotation)
  type: 'mesh' | 'compound' | 'belt' | 'chain' | 'rack' | 'worm' | 'piston' | 'bevel';
}
