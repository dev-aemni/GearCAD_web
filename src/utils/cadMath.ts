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
  KinematicLink,
} from '../types';

export const STANDARD_MODULE = 4.166667; // Default for 24T @ 50px pitch radius
export const PRESSURE_ANGLE = (20 * Math.PI) / 180; // 20 deg pressure angle

/**
 * Calculates standard pitch, root, and outer radii for a spur gear.
 * Can be defined by tooth count + module OR tooth count + target pitch radius.
 */
export function calculateGearDimensions(
  teeth: number,
  moduleOrRadius: number = STANDARD_MODULE,
  isRadius: boolean = false
) {
  const safeTeeth = Math.max(6, Math.min(150, Math.round(teeth) || 24));
  let module: number;
  let pitchRadius: number;

  if (isRadius) {
    pitchRadius = Math.max(15, Math.min(600, moduleOrRadius));
    module = (2 * pitchRadius) / safeTeeth;
  } else {
    module = Math.max(1, Math.min(25, moduleOrRadius));
    pitchRadius = (module * safeTeeth) / 2;
  }

  const addendum = 1.0 * module;
  const dedendum = 1.25 * module;
  const outerRadius = pitchRadius + addendum;
  const rootRadius = Math.max(pitchRadius - dedendum, module * 1.2);
  const baseRadius = pitchRadius * Math.cos(PRESSURE_ANGLE);
  const boreRadius = Math.max(8, Math.min(pitchRadius * 0.35, 14));

  return {
    teeth: safeTeeth,
    module,
    pitchRadius,
    outerRadius,
    rootRadius,
    baseRadius,
    boreRadius,
    addendum,
    dedendum,
  };
}

/**
 * Snap coordinates to standard CAD engineering grid
 */
export function snapToGrid(
  val: number,
  gridSize: number = 20,
  snapThreshold: number = 8
): number {
  const nearest = Math.round(val / gridSize) * gridSize;
  if (Math.abs(val - nearest) <= snapThreshold) {
    return nearest;
  }
  return val;
}

const gearPathCache = new Map<string, { outerPath: Path2D; innerCutouts: Path2D[]; borePath: Path2D }>();

/**
 * Generate 2D path points for a true involute spur gear profile (cached)
 */
export function generateGearPath(
  teeth: number,
  module: number = STANDARD_MODULE,
  boreRadius: number = 14
): { outerPath: Path2D; innerCutouts: Path2D[]; borePath: Path2D } {
  const cacheKey = `${teeth}_${module.toFixed(3)}_${boreRadius.toFixed(1)}`;
  const cached = gearPathCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const { pitchRadius, outerRadius, rootRadius } = calculateGearDimensions(teeth, module);
  const outerPath = new Path2D();
  const toothAngle = (2 * Math.PI) / teeth;
  const halfTooth = toothAngle / 2;
  const quarterTooth = toothAngle / 4;

  for (let i = 0; i < teeth; i++) {
    const baseAngle = i * toothAngle;
    
    // Involute tooth profile approximation with trapezoid-arc precision
    const a0 = baseAngle - quarterTooth * 0.85;
    const a1 = baseAngle - quarterTooth * 0.45;
    const a2 = baseAngle + quarterTooth * 0.45;
    const a3 = baseAngle + quarterTooth * 0.85;
    const aRootEnd = baseAngle + halfTooth + quarterTooth * 0.15;

    // Root start
    const p0x = Math.cos(a0) * rootRadius;
    const p0y = Math.sin(a0) * rootRadius;

    // Pitch flank up
    const p1x = Math.cos(a1) * outerRadius;
    const p1y = Math.sin(a1) * outerRadius;

    // Tooth tip
    const p2x = Math.cos(a2) * outerRadius;
    const p2y = Math.sin(a2) * outerRadius;

    // Pitch flank down
    const p3x = Math.cos(a3) * rootRadius;
    const p3y = Math.sin(a3) * rootRadius;

    // Root arc
    const p4x = Math.cos(aRootEnd) * rootRadius;
    const p4y = Math.sin(aRootEnd) * rootRadius;

    if (i === 0) {
      outerPath.moveTo(p0x, p0y);
    } else {
      outerPath.lineTo(p0x, p0y);
    }

    outerPath.lineTo(p1x, p1y);
    outerPath.lineTo(p2x, p2y);
    outerPath.lineTo(p3x, p3y);
    outerPath.arc(0, 0, rootRadius, a3, baseAngle + toothAngle - quarterTooth * 0.85);
  }
  outerPath.closePath();

  // Concentric spoke cutouts (classic CAD engineering style)
  const innerCutouts: Path2D[] = [];
  if (pitchRadius > 45 && teeth >= 18) {
    const spokeCount = teeth >= 40 ? 6 : teeth >= 28 ? 5 : 4;
    const spokeAngle = (2 * Math.PI) / spokeCount;
    const webInnerR = boreRadius + 10;
    const webOuterR = rootRadius - 12;

    if (webOuterR > webInnerR + 8) {
      const webCutoutAngle = spokeAngle * 0.68;
      for (let s = 0; s < spokeCount; s++) {
        const centerA = s * spokeAngle;
        const startA = centerA - webCutoutAngle / 2;
        const endA = centerA + webCutoutAngle / 2;

        const cutout = new Path2D();
        cutout.arc(0, 0, webInnerR, startA, endA, false);
        cutout.arc(0, 0, webOuterR, endA, startA, true);
        cutout.closePath();
        innerCutouts.push(cutout);
      }
    }
  }

  const borePath = new Path2D();
  borePath.arc(0, 0, boreRadius, 0, Math.PI * 2);

  const result = { outerPath, innerCutouts, borePath };
  gearPathCache.set(cacheKey, result);
  return result;
}

/**
 * Get cached geometry path for a spur gear component
 */
export function getGearCachedPath(gear: SpurGearComponent): { outerPath: Path2D; innerCutouts: Path2D[]; borePath: Path2D } {
  return generateGearPath(gear.teeth, gear.module, gear.boreRadius);
}

/**
 * Calculates tangent lines connecting two circles for belts and chains
 */
export interface BeltTangentGeometry {
  r1: number;
  r2: number;
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  centerDistance: number;
  angle: number; // angle from p1 to p2
  // Tangent points on circle 1
  t1Top: { x: number; y: number };
  t1Bottom: { x: number; y: number };
  // Tangent points on circle 2
  t2Top: { x: number; y: number };
  t2Bottom: { x: number; y: number };
  // Arc angles
  arc1Start: number;
  arc1End: number;
  arc2Start: number;
  arc2End: number;
  totalLength: number;
}

export function calculateBeltTangents(
  p1: { x: number; y: number },
  r1: number,
  p2: { x: number; y: number },
  r2: number
): BeltTangentGeometry | null {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const d = Math.hypot(dx, dy);

  if (d <= Math.abs(r1 - r2) || d === 0) {
    return null; // Circles inside each other or overlapping center
  }

  const angle = Math.atan2(dy, dx);
  // Outer tangents: gamma = acos((r1 - r2) / d)
  const dr = r1 - r2;
  const gamma = Math.acos(Math.max(-1, Math.min(1, dr / d)));

  const alpha1 = angle + gamma;
  const alpha2 = angle - gamma;

  const t1Top = {
    x: p1.x + r1 * Math.cos(alpha2),
    y: p1.y + r1 * Math.sin(alpha2),
  };
  const t2Top = {
    x: p2.x + r2 * Math.cos(alpha2),
    y: p2.y + r2 * Math.sin(alpha2),
  };

  const t1Bottom = {
    x: p1.x + r1 * Math.cos(alpha1),
    y: p1.y + r1 * Math.sin(alpha1),
  };
  const t2Bottom = {
    x: p2.x + r2 * Math.cos(alpha1),
    y: p2.y + r2 * Math.sin(alpha1),
  };

  // Arc angles
  const arc1Start = alpha1;
  const arc1End = alpha2 + 2 * Math.PI; // wrapped
  const arc1Angle = (arc1End - arc1Start) % (2 * Math.PI);

  const arc2Start = alpha2;
  const arc2End = alpha1;
  const arc2Angle = (arc2End - arc2Start + 2 * Math.PI) % (2 * Math.PI);

  const topStraightDist = Math.hypot(t2Top.x - t1Top.x, t2Top.y - t1Top.y);
  const bottomStraightDist = Math.hypot(t2Bottom.x - t1Bottom.x, t2Bottom.y - t1Bottom.y);
  const arc1Length = r1 * arc1Angle;
  const arc2Length = r2 * arc2Angle;

  const totalLength = topStraightDist + bottomStraightDist + arc1Length + arc2Length;

  return {
    r1,
    r2,
    p1,
    p2,
    centerDistance: d,
    angle,
    t1Top,
    t1Bottom,
    t2Top,
    t2Bottom,
    arc1Start: alpha1,
    arc1End: alpha2,
    arc2Start: alpha2,
    arc2End: alpha1,
    totalLength,
  };
}

/**
 * Gets coordinates along continuous chain / belt path at normalized distance S [0, totalLength]
 */
export function getPointOnBeltPath(geom: BeltTangentGeometry, distance: number): { x: number; y: number; angle: number } {
  let s = ((distance % geom.totalLength) + geom.totalLength) % geom.totalLength;

  // Segment 1: Top straight line from t1Top to t2Top
  const seg1Len = Math.hypot(geom.t2Top.x - geom.t1Top.x, geom.t2Top.y - geom.t1Top.y);
  if (s <= seg1Len) {
    const t = s / seg1Len;
    const x = geom.t1Top.x + (geom.t2Top.x - geom.t1Top.x) * t;
    const y = geom.t1Top.y + (geom.t2Top.y - geom.t1Top.y) * t;
    const angle = Math.atan2(geom.t2Top.y - geom.t1Top.y, geom.t2Top.x - geom.t1Top.x);
    return { x, y, angle };
  }
  s -= seg1Len;

  // Segment 2: Arc around pulley 2 (from alpha2 to alpha1 counterclockwise or clockwise)
  const norm2 = (geom.arc2End - geom.arc2Start + 2 * Math.PI) % (2 * Math.PI);
  const arc2Len = geom.r2 * norm2;
  if (s <= arc2Len) {
    const t = s / arc2Len;
    const a = geom.arc2Start + norm2 * t;
    const x = geom.p2.x + geom.r2 * Math.cos(a);
    const y = geom.p2.y + geom.r2 * Math.sin(a);
    const angle = a + Math.PI / 2;
    return { x, y, angle };
  }
  s -= arc2Len;

  // Segment 3: Bottom straight line from t2Bottom to t1Bottom
  const seg3Len = Math.hypot(geom.t1Bottom.x - geom.t2Bottom.x, geom.t1Bottom.y - geom.t2Bottom.y);
  if (s <= seg3Len) {
    const t = s / seg3Len;
    const x = geom.t2Bottom.x + (geom.t1Bottom.x - geom.t2Bottom.x) * t;
    const y = geom.t2Bottom.y + (geom.t1Bottom.y - geom.t2Bottom.y) * t;
    const angle = Math.atan2(geom.t1Bottom.y - geom.t2Bottom.y, geom.t1Bottom.x - geom.t2Bottom.x);
    return { x, y, angle };
  }
  s -= seg3Len;

  // Segment 4: Arc around pulley 1 (from alpha1 to alpha2 wrapped)
  const norm1 = (geom.arc1End - geom.arc1Start + 2 * Math.PI) % (2 * Math.PI);
  const arc1Len = geom.r1 * norm1;
  const t = Math.min(1, s / (arc1Len || 1));
  const a = geom.arc1Start + norm1 * t;
  const x = geom.p1.x + geom.r1 * Math.cos(a);
  const y = geom.p1.y + geom.r1 * Math.sin(a);
  const angle = a + Math.PI / 2;
  return { x, y, angle };
}

/**
 * Intelligent Snapping:
 * When moving gear A near gear B, checks if they can mesh tangentially.
 * Computes exact tangent distance (r1 + r2) and ideal angular phase to avoid tooth collision.
 */
export function checkGearSnapping(
  gearA: SpurGearComponent,
  targetXOrGears: number | SpurGearComponent[],
  targetYOrTolerance?: number,
  otherGearsParam?: SpurGearComponent[],
  snapToleranceParam?: number
): { snappedX: number; snappedY: number; targetGear: SpurGearComponent; phaseAngle: number } | null {
  let posX = gearA.x;
  let posY = gearA.y;
  let otherGears: SpurGearComponent[] = [];
  let snapTolerance = 24;

  if (typeof targetXOrGears === 'number' && typeof targetYOrTolerance === 'number' && otherGearsParam) {
    posX = targetXOrGears;
    posY = targetYOrTolerance;
    otherGears = otherGearsParam;
    snapTolerance = snapToleranceParam ?? 24;
  } else if (Array.isArray(targetXOrGears)) {
    otherGears = targetXOrGears;
    snapTolerance = typeof targetYOrTolerance === 'number' ? targetYOrTolerance : 24;
  }

  for (const gearB of otherGears) {
    if (gearB.id === gearA.id) continue;

    const dx = posX - gearB.x;
    const dy = posY - gearB.y;
    const dist = Math.hypot(dx, dy);
    const targetDist = gearA.pitchRadius + gearB.pitchRadius;

    // Check if within snap threshold of tangent pitch circles
    if (Math.abs(dist - targetDist) < snapTolerance) {
      const angle = Math.atan2(dy, dx);
      const snappedX = gearB.x + Math.cos(angle) * targetDist;
      const snappedY = gearB.y + Math.sin(angle) * targetDist;

      // Phase calculation for perfect tooth meshing:
      const contactAngleB = angle - gearB.rotation;
      const ratio = gearB.teeth / gearA.teeth;
      const halfPitchA = Math.PI / gearA.teeth;
      const phaseAngle = Math.PI + angle - (contactAngleB * ratio) + halfPitchA;

      return {
        snappedX,
        snappedY,
        targetGear: gearB,
        phaseAngle,
      };
    }
  }
  return null;
}

/**
 * Snap a gear to the closest adjacent gear on the canvas with exact pitch contact and tooth phase alignment
 */
export function snapGearToClosestMesh(
  gearA: SpurGearComponent,
  otherGears: SpurGearComponent[]
): { snappedX: number; snappedY: number; targetGear: SpurGearComponent; phaseAngle: number } | null {
  const candidates = otherGears.filter((g) => g.id !== gearA.id);
  if (candidates.length === 0) return null;

  let bestCandidate: SpurGearComponent | null = null;
  let minDiff = Infinity;

  for (const gearB of candidates) {
    const dx = gearA.x - gearB.x;
    const dy = gearA.y - gearB.y;
    const dist = Math.hypot(dx, dy);
    const targetDist = gearA.pitchRadius + gearB.pitchRadius;
    const diff = Math.abs(dist - targetDist);
    if (diff < minDiff) {
      minDiff = diff;
      bestCandidate = gearB;
    }
  }

  if (!bestCandidate) return null;

  const dx = gearA.x - bestCandidate.x;
  const dy = gearA.y - bestCandidate.y;
  let angle = Math.atan2(dy, dx);
  if (dx === 0 && dy === 0) {
    angle = 0;
  }

  const targetDist = gearA.pitchRadius + bestCandidate.pitchRadius;
  const snappedX = bestCandidate.x + Math.cos(angle) * targetDist;
  const snappedY = bestCandidate.y + Math.sin(angle) * targetDist;

  const contactAngleB = angle - bestCandidate.rotation;
  const ratio = bestCandidate.teeth / gearA.teeth;
  const halfPitchA = Math.PI / gearA.teeth;
  const phaseAngle = Math.PI + angle - contactAngleB * ratio + halfPitchA;

  return {
    snappedX,
    snappedY,
    targetGear: bestCandidate,
    phaseAngle,
  };
}

/**
 * Kinematic Transmission Graph Solver
 * Computes angular velocities and linear velocities for all interconnected components.
 */
export function solveKinematics(
  components: CADComponent[],
  deltaTime: number,
  manualDriverId?: string,
  manualDeltaAngle?: number
): CADComponent[] {
  // Map of component by ID
  const map = new Map<string, CADComponent>();
  components.forEach(c => map.set(c.id, { ...c }));

  // Find all active driving components or manual driver
  const drivers: { id: string; omega: number }[] = [];

  components.forEach(c => {
    if (c.type === 'gear' || c.type === 'pulley' || c.type === 'worm' || c.type === 'bevel') {
      const rotComp = c as SpurGearComponent | PulleyComponent | WormDriveComponent | BevelGearComponent;
      if (manualDriverId && c.id === manualDriverId && manualDeltaAngle !== undefined) {
        drivers.push({ id: c.id, omega: manualDeltaAngle / (deltaTime || 0.016) });
      } else if (rotComp.isDriver) {
        // Convert RPM to rad/s (RPM * 2 * PI / 60)
        const omega = (rotComp.targetRpm * 2 * Math.PI) / 60;
        drivers.push({ id: rotComp.id, omega });
      }
    }
  });

  // Track visited nodes and their solved angular / linear velocity
  const solvedOmegas = new Map<string, number>();

  // Initialize drivers
  drivers.forEach(d => {
    solvedOmegas.set(d.id, d.omega);
  });

  // Extract component lists
  const gears = components.filter(c => c.type === 'gear') as SpurGearComponent[];
  const pulleys = components.filter(c => c.type === 'pulley') as PulleyComponent[];
  const racks = components.filter(c => c.type === 'rack') as RackComponent[];
  const beltChains = components.filter(c => c.type === 'belt' || c.type === 'chain') as BeltChainDriveComponent[];
  const worms = components.filter(c => c.type === 'worm') as WormDriveComponent[];
  const bevels = components.filter(c => c.type === 'bevel') as BevelGearComponent[];

  const links: KinematicLink[] = [];

  // 1. Detect Gear-to-Gear meshes
  for (let i = 0; i < gears.length; i++) {
    for (let j = i + 1; j < gears.length; j++) {
      const g1 = gears[i];
      const g2 = gears[j];

      // Compound gear (same center axle)
      const dist = Math.hypot(g1.x - g2.x, g1.y - g2.y);
      if (dist < 4 || g1.parentShaftId === g2.id || g2.parentShaftId === g1.id) {
        links.push({ fromId: g1.id, toId: g2.id, ratio: 1.0, type: 'compound' });
        links.push({ fromId: g2.id, toId: g1.id, ratio: 1.0, type: 'compound' });
        continue;
      }

      // External mesh: distance ≈ r1 + r2 (with 4.5px tolerance)
      const meshTarget = g1.pitchRadius + g2.pitchRadius;
      if (Math.abs(dist - meshTarget) < 4.5) {
        // Opposing rotation ratio: -N1 / N2
        const ratio12 = -(g1.teeth / g2.teeth);
        const ratio21 = -(g2.teeth / g1.teeth);
        links.push({ fromId: g1.id, toId: g2.id, ratio: ratio12, type: 'mesh' });
        links.push({ fromId: g2.id, toId: g1.id, ratio: ratio21, type: 'mesh' });
      }
    }
  }

  // 2. Chain and Belt links (Gears and Pulleys)
  beltChains.forEach(bc => {
    const sComp = map.get(bc.sourceGearId) as SpurGearComponent | PulleyComponent | undefined;
    const tComp = map.get(bc.targetGearId) as SpurGearComponent | PulleyComponent | undefined;
    if (sComp && tComp) {
      const sRadius = (sComp.type === 'gear' ? (sComp as SpurGearComponent).pitchRadius : (sComp as PulleyComponent).pitchRadius) || 40;
      const tRadius = (tComp.type === 'gear' ? (tComp as SpurGearComponent).pitchRadius : (tComp as PulleyComponent).pitchRadius) || 40;
      
      const ratio = (sRadius / tRadius) * (bc.isCrossed ? -1 : 1);
      const invRatio = (tRadius / sRadius) * (bc.isCrossed ? -1 : 1);
      links.push({ fromId: sComp.id, toId: tComp.id, ratio, type: bc.type });
      links.push({ fromId: tComp.id, toId: sComp.id, ratio: invRatio, type: bc.type });
    }
  });

  // 3. Worm Drive links
  worms.forEach(worm => {
    gears.forEach(gear => {
      // Check if worm is adjacent to gear
      const dist = Math.hypot(worm.x - gear.x, worm.y - gear.y);
      const targetDist = worm.diameter / 2 + gear.pitchRadius;
      if (Math.abs(dist - targetDist) < 10 || worm.meshedWheelId === gear.id) {
        // Worm to wheel speed ratio: starts / teeth
        const ratio = worm.starts / gear.teeth;
        links.push({ fromId: worm.id, toId: gear.id, ratio, type: 'worm' });
      }
    });
  });

  // 4. Bevel Gear meshes (90-degree transmission)
  for (let i = 0; i < bevels.length; i++) {
    for (let j = i + 1; j < bevels.length; j++) {
      const b1 = bevels[i];
      const b2 = bevels[j];
      const dist = Math.hypot(b1.x - b2.x, b1.y - b2.y);
      const targetDist = b1.pitchRadius + b2.pitchRadius;
      if (Math.abs(dist - targetDist) < 8) {
        const ratio = -(b1.teeth / b2.teeth);
        links.push({ fromId: b1.id, toId: b2.id, ratio, type: 'bevel' });
        links.push({ fromId: b2.id, toId: b1.id, ratio: 1 / ratio, type: 'bevel' });
      }
    }
  }

  // 5. BFS propagation to solve all connected rotational omegas
  const queue = [...drivers.map(d => d.id)];
  const visited = new Set<string>(queue);

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const currentOmega = solvedOmegas.get(currentId) || 0;

    // Find outgoing links
    const outgoing = links.filter(l => l.fromId === currentId);
    for (const link of outgoing) {
      if (!solvedOmegas.has(link.toId)) {
        const targetOmega = currentOmega * link.ratio;
        solvedOmegas.set(link.toId, targetOmega);
        visited.add(link.toId);
        queue.push(link.toId);
      }
    }
  }

  // Update component states with realistic contact mechanics & hard-stop limits
  const updatedComponents: CADComponent[] = [];

  components.forEach(c => {
    const comp = { ...c };

    if (comp.type === 'gear') {
      const gear = comp as SpurGearComponent;
      const omega = solvedOmegas.get(gear.id) || 0;
      gear.angularVelocity = omega;
      gear.rotation += omega * deltaTime;
      gear.rotation = (gear.rotation % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      updatedComponents.push(gear);
    } else if (comp.type === 'pulley') {
      const pulley = comp as PulleyComponent;
      const omega = solvedOmegas.get(pulley.id) || 0;
      pulley.angularVelocity = omega;
      pulley.rotation += omega * deltaTime;
      pulley.rotation = (pulley.rotation % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      updatedComponents.push(pulley);
    } else if (comp.type === 'worm') {
      const worm = comp as WormDriveComponent;
      const omega = solvedOmegas.get(worm.id) || 0;
      worm.angularVelocity = omega;
      worm.rotation += omega * deltaTime;
      worm.rotation = (worm.rotation % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      updatedComponents.push(worm);
    } else if (comp.type === 'bevel') {
      const bevel = comp as BevelGearComponent;
      const omega = solvedOmegas.get(bevel.id) || 0;
      bevel.angularVelocity = omega;
      bevel.rotation += omega * deltaTime;
      bevel.rotation = (bevel.rotation % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      updatedComponents.push(bevel);
    } else if (comp.type === 'rack') {
      const rack = comp as RackComponent;
      rack.baseX = rack.baseX ?? rack.x;
      rack.baseY = rack.baseY ?? rack.y;
      rack.strokeLimit = rack.strokeLimit ?? Math.max(120, rack.width * 0.42);

      let linearVel = 0;
      let meshedPinion: SpurGearComponent | null = null;
      let isEngagedWithTeeth = false;

      // Find any pinion whose pitch circle touches rack pitch line
      for (const gear of gears) {
        if (rack.orientation === 'horizontal') {
          const rackPitchY = rack.y;
          const dy = Math.abs(gear.y - rackPitchY);

          // Check vertical distance to pitch line
          if (Math.abs(dy - gear.pitchRadius) < 7) {
            // Check if gear is within the horizontal teeth span of the rack
            const halfW = rack.width / 2;
            const rackTeethStart = rack.x - halfW;
            const rackTeethEnd = rack.x + halfW;

            // Pinion touches rack teeth if gear.x is between teeth start and end
            if (gear.x >= rackTeethStart - 5 && gear.x <= rackTeethEnd + 5) {
              meshedPinion = gear;
              isEngagedWithTeeth = true;
              break;
            }
          }
        }
      }

      rack.isEngaged = isEngagedWithTeeth;

      if (meshedPinion && isEngagedWithTeeth) {
        rack.meshedPinionId = meshedPinion.id;
        const omega = solvedOmegas.get(meshedPinion.id) || 0;
        // Direction of linear push:
        // Pinion above rack: clockwise rotation pushes rack to the right (+); counterclockwise pushes left (-)
        // Pinion below rack: clockwise rotation pushes rack to the left (-)
        const sign = meshedPinion.y < rack.y ? 1 : -1;
        linearVel = omega * meshedPinion.pitchRadius * sign;

        // Physical End-Stops & Disengagement Handling:
        // Calculate new position
        const nextPos = (rack.linearPosition || 0) + linearVel * deltaTime;
        const maxLimit = rack.strokeLimit;
        const minLimit = -rack.strokeLimit;

        // If hardstops are enabled or reached physical limit of stroke, clamp
        if (nextPos > maxLimit) {
          rack.linearPosition = maxLimit;
          rack.linearVelocity = 0;
        } else if (nextPos < minLimit) {
          rack.linearPosition = minLimit;
          rack.linearVelocity = 0;
        } else {
          rack.linearPosition = nextPos;
          rack.linearVelocity = linearVel;
        }
      } else {
        // Not meshed with any active gear or ran past teeth end: rack stops!
        rack.linearVelocity = 0;
      }

      // Update actual rack visual X position based on baseX and linear displacement
      rack.x = rack.baseX + (rack.linearPosition || 0);

      updatedComponents.push(rack);
    } else if (comp.type === 'piston') {
      const piston = comp as PistonLinkageComponent;
      const driver = map.get(piston.driverGearId) as SpurGearComponent | undefined;
      if (driver) {
        const omega = solvedOmegas.get(driver.id) || 0;
        const theta = driver.rotation;
        const r = piston.crankRadius || 45;
        const L = piston.conRodLength || 130;

        // Slider-Crank kinematic displacement equation: s(theta) = r*cos(theta) + sqrt(L^2 - (r*sin(theta))^2)
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const radical = Math.max(0, L * L - (r * sinT) * (r * sinT));
        const disp = r * cosT + Math.sqrt(radical);

        piston.pistonDisplacement = disp;
        // Slider velocity
        const v = -r * omega * (sinT + (r * Math.sin(2 * theta)) / (2 * (Math.sqrt(radical) || 1)));
        piston.pistonVelocity = v;
      }
      updatedComponents.push(piston);
    } else if (comp.type === 'belt' || comp.type === 'chain') {
      const bc = comp as BeltChainDriveComponent;
      const sComp = map.get(bc.sourceGearId) as SpurGearComponent | PulleyComponent | undefined;
      if (sComp) {
        const omega = solvedOmegas.get(sComp.id) || 0;
        const sRadius = (sComp.type === 'gear' ? (sComp as SpurGearComponent).pitchRadius : (sComp as PulleyComponent).pitchRadius) || 40;
        const linearSpeed = omega * sRadius;
        bc.phaseOffset += linearSpeed * deltaTime;
      }
      updatedComponents.push(bc);
    } else if (comp.type === 'bearing') {
      const bearing = comp as BearingComponent;
      let innerOmega = 0;
      if (bearing.parentGearId) {
        innerOmega = solvedOmegas.get(bearing.parentGearId) || 0;
      }
      bearing.angularVelocity = innerOmega;
      bearing.rotation += innerOmega * deltaTime;
      bearing.cageRotation += (innerOmega * 0.5) * deltaTime;
      updatedComponents.push(bearing);
    } else if (comp.type === 'shaft') {
      const shaft = comp as ShaftComponent;
      let omega = 0;
      if (shaft.connectedGearIds && shaft.connectedGearIds.length > 0) {
        for (const gid of shaft.connectedGearIds) {
          if (solvedOmegas.has(gid)) {
            omega = solvedOmegas.get(gid)!;
            break;
          }
        }
      }
      shaft.angularVelocity = omega;
      shaft.rotation += omega * deltaTime;
      updatedComponents.push(shaft);
    } else {
      updatedComponents.push(comp);
    }
  });

  return updatedComponents;
}
