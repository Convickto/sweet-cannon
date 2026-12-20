import { BALANCE } from './balance';
import { HERO_FIRE_MODES, STAGES } from './catalog';
import { CHAMBER_GEOMETRY } from './theme';
import type {
  CandyId,
  DifficultyMode,
  EnemyKind,
  FunnelKind,
  HeroControlMode,
  HeroFireModeId,
  StageDefinition,
  StageStarCriterion,
  StrawRoleId,
  WaveMutatorId,
} from './types';

export interface DamageInput {
  baseDamage: number;
  funnelBonusMult: number;
  docuraRank: number;
  docOverdriveRank?: number;
  isCrit: boolean;
  isShredded: boolean;
  isSpectral: boolean;
  candyId: CandyId;
}

export function computeProjectileDamage(input: DamageInput): number {
  const evolutionMult = 1 + input.docuraRank * 0.15;
  const overdriveMult =
    input.funnelBonusMult > 1.01 && (input.docOverdriveRank ?? 0) > 0
      ? 1 + (input.docOverdriveRank ?? 0) * 0.08
      : 1.0;
  const critMult = input.isCrit ? 1.8 : 1.0;
  const shredMult = input.isShredded ? 1.4 : 1.0;
  // Espinafre Espectral takes reduced damage from non-elemental straight candies unless elemental/special
  const spectralMult =
    input.isSpectral &&
    input.candyId !== 'azedinha' &&
    input.candyId !== 'estrela_acucar' &&
    input.candyId !== 'doce_leite' &&
    input.candyId !== 'suspiro_relampago' &&
    input.candyId !== 'macaron_prisma'
      ? 0.65
      : 1.0;

  return Math.max(
    1,
    Math.round(input.baseDamage * input.funnelBonusMult * evolutionMult * overdriveMult * critMult * shredMult * spectralMult)
  );
}

export function computeFunnelOutcome(
  kind: FunnelKind,
  currentCandy: CandyId,
  targetCandy?: CandyId
): { cloneCount: number; damageMult: number; resultingCandy: CandyId; label: string } {
  const cfg = BALANCE.FUNNELS[kind];
  if (kind === 'transmuter') {
    const order: CandyId[] = ['jujuba', 'chiclete', 'bala_goma', 'pirulito', 'chocolate_quente', 'doce_leite', 'azedinha'];
    const idx = order.indexOf(currentCandy);
    const nextCandy = order[(idx + 1) % order.length];
    return {
      cloneCount: cfg.multiplier,
      damageMult: cfg.bonusDamage,
      resultingCandy: nextCandy,
      label: cfg.label,
    };
  }
  if (kind === 'candy_swap') {
    const fallback: CandyId = currentCandy === 'pirulito' ? 'chocolate_quente' : 'pirulito';
    return {
      cloneCount: cfg.multiplier,
      damageMult: cfg.bonusDamage,
      resultingCandy: targetCandy ?? fallback,
      label: cfg.label,
    };
  }
  return {
    cloneCount: cfg.multiplier,
    damageMult: cfg.bonusDamage,
    resultingCandy: currentCandy,
    label: cfg.label,
  };
}

export function computeComboMultiplier(combo: number): number {
  if (combo <= 1) return 1.0;
  return Number((1 + Math.min(combo, 50) * 0.08).toFixed(2));
}

export function computeScoreGain(
  baseScore: number,
  combo: number,
  mode: DifficultyMode,
  heroControlMode?: HeroControlMode
): number {
  const comboMult = computeComboMultiplier(combo);
  const modeMult = BALANCE.DIFFICULTY[mode].scoreMult;
  const controlMult = heroControlMode === 'manual' ? BALANCE.HERO_MANUAL_SCORE_BONUS_MULT : 1.0;
  return Math.round(baseScore * comboMult * modeMult * controlMult);
}

export function circlesCollide(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rSum = ar + br;
  return dx * dx + dy * dy <= rSum * rSum;
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}

export interface EnemyHitboxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Aligns enemy collision bounds to the full vertical sprite silhouette (head/crown to feet)
 * while staying strictly inside each battle lane so neighboring lanes never false-collide.
 */
export function getEnemyHitboxRect(
  kind: EnemyKind,
  x: number,
  y: number,
  radius: number
): EnemyHitboxRect {
  switch (kind) {
    case 'brocolis': {
      const halfW = radius * 1.15;
      const topOffset = -radius * 2.6;
      const bottomOffset = radius * 1.45;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
    case 'jilo': {
      const halfW = radius * 1.1;
      const topOffset = -radius * 2.55;
      const bottomOffset = radius * 1.5;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
    case 'quiabo': {
      const halfW = radius * 1.08;
      const topOffset = -radius * 2.05;
      const bottomOffset = radius * 1.35;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
    case 'couve_bomba': {
      const halfW = radius * 1.08;
      const topOffset = -radius * 2.1;
      const bottomOffset = radius * 1.35;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
    case 'espinafre': {
      const halfW = radius * 1.08;
      const topOffset = -radius * 2.1;
      const bottomOffset = radius * 1.25;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
    case 'boss':
    default: {
      const halfW = radius * 1.08;
      const topOffset = -radius * 1.95;
      const bottomOffset = radius * 1.22;
      return {
        x: x - halfW,
        y: y + topOffset,
        w: halfW * 2,
        h: bottomOffset - topOffset,
      };
    }
  }
}

export function doesProjectileHitEnemy(
  px: number,
  py: number,
  pRadius: number,
  enemy: { kind: EnemyKind; x: number; y: number; radius: number }
): boolean {
  const rect = getEnemyHitboxRect(enemy.kind, enemy.x, enemy.y, enemy.radius);
  return circleIntersectsRect(px, py, pRadius, rect.x, rect.y, rect.w, rect.h);
}

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return BALANCE.XP_CURVE_BASE;
  return Math.round(BALANCE.XP_CURVE_BASE * Math.pow(BALANCE.XP_CURVE_GROWTH, level - 1));
}

export function computeStarsEarned(victory: boolean, heroHp: number, heroMaxHp: number): number {
  if (!victory) return 0;
  if (heroHp >= heroMaxHp) return 3;
  if (heroHp >= 2) return 2;
  return 1;
}

export function computeFunnelX(
  centerX: number,
  amplitude: number,
  phase: number,
  timeSec: number,
  speed: number,
  minX: number,
  maxX: number
): number {
  const raw = centerX + Math.sin(timeSec * speed + phase) * amplitude;
  return Math.max(minX, Math.min(maxX, raw));
}

export function evalQuadraticBezier(p0: number, p1: number, p2: number, t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const omt = 1 - clamped;
  return omt * omt * p0 + 2 * omt * clamped * p1 + clamped * clamped * p2;
}

export function computeActiveFunnelCount(worldId: number, waveIndex: number, worldMaxFunnels: number): number {
  if (worldId === 1 && waveIndex <= 2) return 1;
  return Math.max(1, worldMaxFunnels);
}

export type FormationKind = 'staggered_2' | 'pincer' | 'tank_escort' | 'wedge';

export interface FormationSlot {
  laneIndex: number;
  xOffset: number;
  role: 'front' | 'back' | 'flank';
}

export interface ActiveBridgeLaneLayout {
  index: number;
  centerY: number;
  top: number;
  h: number;
  themeIndex: number;
}

export function getStageLaneCount(stageOrCount?: Pick<StageDefinition, 'laneCount'> | number): 1 | 2 | 3 | 4 | 5 {
  const raw = typeof stageOrCount === 'number' ? stageOrCount : stageOrCount?.laneCount;
  if (raw === 1) return 1;
  if (raw === 2) return 2;
  if (raw === 4) return 4;
  if (raw === 5) return 5;
  return 3;
}

const LANE_YS_4: readonly number[] = [132, 221, 311, 400];
const LANE_YS_5: readonly number[] = [118, 192, 266, 340, 414];

export function getActiveLaneYs(laneCount: 1 | 2 | 3 | 4 | 5 = 3): readonly number[] {
  if (laneCount === 1) return [BALANCE.HERO_Y];
  if (laneCount === 2) return [177, 355];
  if (laneCount === 4) return LANE_YS_4;
  if (laneCount === 5) return LANE_YS_5;
  return BALANCE.LANE_YS;
}

export function getDefaultLaneIndex(laneCount: 1 | 2 | 3 | 4 | 5 = 3): number {
  if (laneCount === 5) return 2;
  if (laneCount === 3 || laneCount === 4) return 1;
  return 0;
}

export function getBridgeLaneLayouts(laneCount: 1 | 2 | 3 | 4 | 5 = 3): {
  lanes: ActiveBridgeLaneLayout[];
  dividerYs: number[];
} {
  if (laneCount === 1) {
    return {
      lanes: [{ index: 0, centerY: BALANCE.HERO_Y, top: 88, h: 356, themeIndex: 1 }],
      dividerYs: [],
    };
  }
  if (laneCount === 2) {
    return {
      lanes: [
        { index: 0, centerY: 177, top: 88, h: 178, themeIndex: 0 },
        { index: 1, centerY: 355, top: 266, h: 178, themeIndex: 2 },
      ],
      dividerYs: [266],
    };
  }
  if (laneCount === 4) {
    return {
      lanes: [
        { index: 0, centerY: LANE_YS_4[0], top: 88, h: 89, themeIndex: 0 },
        { index: 1, centerY: LANE_YS_4[1], top: 177, h: 89, themeIndex: 3 },
        { index: 2, centerY: LANE_YS_4[2], top: 266, h: 89, themeIndex: 1 },
        { index: 3, centerY: LANE_YS_4[3], top: 355, h: 89, themeIndex: 2 },
      ],
      dividerYs: [177, 266, 355],
    };
  }
  if (laneCount === 5) {
    return {
      lanes: [
        { index: 0, centerY: LANE_YS_5[0], top: 88, h: 67, themeIndex: 0 },
        { index: 1, centerY: LANE_YS_5[1], top: 155, h: 74, themeIndex: 3 },
        { index: 2, centerY: LANE_YS_5[2], top: 229, h: 74, themeIndex: 1 },
        { index: 3, centerY: LANE_YS_5[3], top: 303, h: 74, themeIndex: 2 },
        { index: 4, centerY: LANE_YS_5[4], top: 377, h: 67, themeIndex: 4 },
      ],
      dividerYs: [155, 229, 303, 377],
    };
  }
  return {
    lanes: [
      { index: 0, centerY: BALANCE.LANE_YS[0], top: 88, h: 119, themeIndex: 0 },
      { index: 1, centerY: BALANCE.LANE_YS[1], top: 207, h: 118, themeIndex: 1 },
      { index: 2, centerY: BALANCE.LANE_YS[2], top: 325, h: 119, themeIndex: 2 },
    ],
    dividerYs: [207, 325],
  };
}

export function computeBossCeasefireCooldowns(
  currentFireCooldown: number,
  currentBurstCooldown: number
): { fireCooldownSec: number; heroBurstCooldownSec: number } {
  return {
    fireCooldownSec: Math.max(currentFireCooldown, 0.55),
    heroBurstCooldownSec: Math.max(currentBurstCooldown, 1.0),
  };
}

export function buildEnemyFormation(kind: FormationKind, laneCount: 1 | 2 | 3 | 4 | 5 = 3): FormationSlot[] {
  let slots: FormationSlot[];
  switch (kind) {
    case 'staggered_2':
      slots = [
        { laneIndex: 0, xOffset: 0, role: 'front' },
        { laneIndex: 2, xOffset: 54, role: 'flank' },
      ];
      break;
    case 'pincer':
      slots = [
        { laneIndex: 0, xOffset: 0, role: 'flank' },
        { laneIndex: 2, xOffset: 10, role: 'flank' },
      ];
      break;
    case 'tank_escort':
      slots = [
        { laneIndex: 1, xOffset: 0, role: 'front' },
        { laneIndex: 1, xOffset: 66, role: 'back' },
      ];
      break;
    case 'wedge':
      slots = [
        { laneIndex: 1, xOffset: 0, role: 'front' },
        { laneIndex: 0, xOffset: 48, role: 'flank' },
        { laneIndex: 2, xOffset: 48, role: 'flank' },
      ];
      break;
  }

  if (laneCount === 1) {
    return slots.slice(0, 2).map((slot, idx) => ({
      laneIndex: 0,
      xOffset: slot.xOffset > 0 ? Math.max(slot.xOffset, idx * 62) : idx * 62,
      role: slot.role,
    }));
  }

  if (laneCount === 2) {
    if (kind === 'wedge') {
      return [
        { laneIndex: 0, xOffset: 0, role: 'front' },
        { laneIndex: 0, xOffset: 54, role: 'flank' },
        { laneIndex: 1, xOffset: 38, role: 'flank' },
      ];
    }
    return slots.map((slot) => ({
      laneIndex: slot.laneIndex >= 2 ? 1 : 0,
      xOffset: slot.xOffset,
      role: slot.role,
    }));
  }

  if (laneCount === 4) {
    if (kind === 'staggered_2') {
      return [
        { laneIndex: 0, xOffset: 0, role: 'front' },
        { laneIndex: 3, xOffset: 54, role: 'flank' },
      ];
    }
    if (kind === 'pincer') {
      return [
        { laneIndex: 0, xOffset: 0, role: 'flank' },
        { laneIndex: 3, xOffset: 10, role: 'flank' },
      ];
    }
    if (kind === 'tank_escort') {
      return [
        { laneIndex: 1, xOffset: 0, role: 'front' },
        { laneIndex: 2, xOffset: 62, role: 'back' },
      ];
    }
    return [
      { laneIndex: 1, xOffset: 0, role: 'front' },
      { laneIndex: 0, xOffset: 48, role: 'flank' },
      { laneIndex: 3, xOffset: 48, role: 'flank' },
    ];
  }

  if (laneCount === 5) {
    if (kind === 'staggered_2') {
      return [
        { laneIndex: 0, xOffset: 0, role: 'front' },
        { laneIndex: 4, xOffset: 54, role: 'flank' },
      ];
    }
    if (kind === 'pincer') {
      return [
        { laneIndex: 0, xOffset: 0, role: 'flank' },
        { laneIndex: 4, xOffset: 10, role: 'flank' },
      ];
    }
    if (kind === 'tank_escort') {
      return [
        { laneIndex: 2, xOffset: 0, role: 'front' },
        { laneIndex: 2, xOffset: 66, role: 'back' },
      ];
    }
    return [
      { laneIndex: 2, xOffset: 0, role: 'front' },
      { laneIndex: 0, xOffset: 48, role: 'flank' },
      { laneIndex: 4, xOffset: 48, role: 'flank' },
    ];
  }

  return slots;
}

export function computeEffectiveLongArcMult(baseMult: number = BALANCE.LONG_ARC_DAMAGE_MULT): number {
  return Math.max(0.5, Math.min(1, baseMult));
}

export interface Point2D {
  x: number;
  y: number;
}

export function evalPolylinePath(points: readonly Point2D[], t: number): Point2D {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1 || t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen <= 0) return points[points.length - 1];

  let targetDist = t * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const segLen = segLens[i];
    if (targetDist <= segLen || i === segLens.length - 1) {
      const localT = segLen > 0 ? Math.min(1, Math.max(0, targetDist / segLen)) : 1;
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * localT,
        y: points[i].y + (points[i + 1].y - points[i].y) * localT,
      };
    }
    targetDist -= segLen;
  }
  return points[points.length - 1];
}

export function computeLockMaxHp(side: 'left' | 'right', worldDifficulty: number): number {
  const base = side === 'right' ? 10 : 28;
  const step = side === 'right' ? 5 : 12;
  return base + Math.max(0, worldDifficulty - 1) * step;
}

export function computeCappedCloneBatch(currentShotClones: number, multiplier: number, maxClonesPerShot = 6): number {
  const safeMult = Math.max(1, multiplier);
  const remainingRoom = Math.max(1, Math.floor(maxClonesPerShot / Math.max(1, currentShotClones)));
  return Math.min(safeMult, remainingRoom);
}

export type ChamberCorridor = 'left' | 'center' | 'right';

export interface CorridorBoundSpec {
  minX: number;
  maxX: number;
  centerX: number;
  mouthXMin: number;
  mouthXMax: number;
  mouthYMin: number;
  mouthYMax: number;
  mouthWidth: number;
}

export const CORRIDOR_BOUNDS: Record<ChamberCorridor, CorridorBoundSpec> = {
  left: {
    minX: 60,
    maxX: 186,
    centerX: 122,
    mouthXMin: 98,
    mouthXMax: 146,
    mouthYMin: 506,
    mouthYMax: 526,
    mouthWidth: 84,
  },
  center: {
    minX: 222,
    maxX: 422,
    centerX: 322,
    mouthXMin: 274,
    mouthXMax: 370,
    mouthYMin: 500,
    mouthYMax: 520,
    mouthWidth: 118,
  },
  right: {
    minX: 458,
    maxX: 572,
    centerX: 515,
    mouthXMin: 490,
    mouthXMax: 540,
    mouthYMin: 508,
    mouthYMax: 528,
    mouthWidth: 90,
  },
};

export interface StrawRoleDef {
  id: StrawRoleId;
  corridor: ChamberCorridor;
  badge: string;
  title: string;
  summary: string;
  accentColor: string;
}

export const STRAW_ROLE_DEFS: Record<ChamberCorridor, StrawRoleDef> = {
  left: {
    id: 'fortress',
    corridor: 'left',
    badge: 'REPARO',
    title: 'Canudo Fortaleza',
    summary: 'Recarrega +1 HP do Castelo a cada 6 entregas (ou +15% dano com Castelo cheio)',
    accentColor: '#ff5ca8',
  },
  center: {
    id: 'express',
    corridor: 'center',
    badge: 'VELOZ',
    title: 'Canudo Expresso',
    summary: 'Rota mais rápida até a Heroína e reduz recarga de disparo',
    accentColor: '#45d9b8',
  },
  right: {
    id: 'alchemy',
    corridor: 'right',
    badge: 'BÔNUS',
    title: 'Canudo Alquímico',
    summary: 'Antecipa bônus de tiro na ponte e adiciona +12% de dano base',
    accentColor: '#ffb830',
  },
};

export interface StrawPathRoute {
  corridor: ChamberCorridor;
  role: StrawRoleId;
  mouthX: number;
  mouthY: number;
  mouthWidth: number;
  elbowY: number;
  travelDuration: number;
  isTurbo: boolean;
  damageBonusMult: number;
  points: Point2D[];
}

export function generateDynamicStrawRoutes(
  heroX: number,
  rng: () => number = Math.random
): Record<ChamberCorridor, StrawPathRoute> {
  const corridors: readonly ChamberCorridor[] = ['left', 'center', 'right'];
  const turboCorridor = corridors[Math.floor(rng() * corridors.length) % corridors.length];
  const baseElbows = [466, 476, 486];
  // Shuffle elbow heights so the 3 pipes visibly layer cleanly without overlapping horizontally
  for (let i = baseElbows.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = baseElbows[i];
    baseElbows[i] = baseElbows[j];
    baseElbows[j] = tmp;
  }

  const routes = {} as Record<ChamberCorridor, StrawPathRoute>;
  corridors.forEach((corridor, idx) => {
    const b = CORRIDOR_BOUNDS[corridor];
    const mouthX = Math.round(b.mouthXMin + rng() * (b.mouthXMax - b.mouthXMin));
    const mouthY = Math.round(b.mouthYMin + rng() * (b.mouthYMax - b.mouthYMin));
    const elbowY = baseElbows[idx];
    const isTurbo = corridor === turboCorridor;
    const role = STRAW_ROLE_DEFS[corridor].id;
    const baseDur = corridor === 'center' ? 0.42 : corridor === 'left' ? 0.56 : 0.68;
    const travelDuration = Number((isTurbo ? baseDur * 0.72 : baseDur).toFixed(2));
    const baseDmgBonus = corridor === 'right' ? 1.12 : 1.0;
    const damageBonusMult = isTurbo
      ? corridor === 'right'
        ? 1.25
        : 1.15
      : baseDmgBonus;
    routes[corridor] = {
      corridor,
      role,
      mouthX,
      mouthY,
      mouthWidth: b.mouthWidth,
      elbowY,
      travelDuration,
      isTurbo,
      damageBonusMult,
      points: [
        { x: mouthX, y: mouthY },
        { x: mouthX, y: elbowY },
        { x: heroX, y: elbowY },
        { x: heroX, y: BALANCE.BATTLE_LANE_BOTTOM - 6 },
      ],
    };
  });
  return routes;
}

export interface StrawDeliveryBonusResult {
  repairCharge: number;
  castleHealed: number;
  fullCastleBonusMult: number;
  burstCooldownTrimSec: number;
  fireModeSpawnTrimSec: number;
  bonusLabel: string | null;
}

export function computeStrawDeliveryBonus(input: {
  corridor: ChamberCorridor;
  isTurbo: boolean;
  castleHp: number;
  castleMaxHp: number;
  currentRepairCharge: number;
  repairTarget?: number;
}): StrawDeliveryBonusResult {
  const target = Math.max(1, input.repairTarget ?? 6);
  let repairCharge = input.currentRepairCharge;
  let castleHealed = 0;
  let fullCastleBonusMult = 1.0;
  let burstCooldownTrimSec = 0;
  let fireModeSpawnTrimSec = 0;
  let bonusLabel: string | null = null;

  if (input.corridor === 'left') {
    if (input.castleHp < input.castleMaxHp) {
      repairCharge += input.isTurbo ? 2 : 1;
      if (repairCharge >= target) {
        repairCharge -= target;
        castleHealed = 1;
        bonusLabel = '+1 Castelo!';
      }
    } else {
      fullCastleBonusMult = 1.15;
    }
  } else if (input.corridor === 'center') {
    burstCooldownTrimSec = input.isTurbo ? 0.09 : 0.06;
  } else if (input.corridor === 'right') {
    fireModeSpawnTrimSec = input.isTurbo ? 0.95 : 0.65;
  }

  return {
    repairCharge,
    castleHealed,
    fullCastleBonusMult,
    burstCooldownTrimSec,
    fireModeSpawnTrimSec,
    bonusLabel,
  };
}

export interface ChamberLockPlan {
  side: ChamberCorridor;
  hp: number;
  y: number;
  label: string;
}

export function generateDynamicLockPlan(
  worldDifficulty: number,
  waveIndex: number,
  rng: () => number = Math.random
): ChamberLockPlan[] {
  const diff = Math.max(1, worldDifficulty);
  const leftBase = computeLockMaxHp('left', diff);
  const rightBase = computeLockMaxHp('right', diff);
  const centerBase = Math.round((rightBase + 4) * 0.9);

  // Pick one of 4 balanced chamber formation patterns; at least 1 corridor is always open!
  const roll = rng();
  const yJitter = () => Math.round((rng() - 0.5) * 12);

  if ((diff === 1 && waveIndex <= 1) || roll < 0.34) {
    // Classic center open (guaranteed on 1-1 wave 1 for clean onboarding), left heavy vault, right quick shortcut
    return [
      { side: 'left', hp: leftBase, y: 706 + yJitter(), label: 'Cofre' },
      { side: 'center', hp: 0, y: 712, label: '' },
      { side: 'right', hp: rightBase, y: 716 + yJitter(), label: 'Quebre!' },
    ];
  }
  if (roll < 0.64) {
    // Flipped: center open, right vault, left quick shortcut
    return [
      { side: 'left', hp: rightBase, y: 714 + yJitter(), label: 'Quebre!' },
      { side: 'center', hp: 0, y: 712, label: '' },
      { side: 'right', hp: leftBase, y: 706 + yJitter(), label: 'Cofre' },
    ];
  }
  if (roll < 0.84) {
    // Right corridor open immediately; center has light wafer lock!
    return [
      { side: 'left', hp: Math.max(14, leftBase - 4), y: 706 + yJitter(), label: 'Cofre' },
      { side: 'center', hp: centerBase, y: 714 + yJitter(), label: 'Quebre!' },
      { side: 'right', hp: 0, y: 716, label: '' },
    ];
  }
  // Left express open immediately; center and right have locks
  return [
    { side: 'left', hp: 0, y: 706, label: '' },
    { side: 'center', hp: centerBase, y: 714 + yJitter(), label: 'Quebre!' },
    { side: 'right', hp: rightBase + 2, y: 716 + yJitter(), label: 'Atalho' },
  ];
}

export interface DynamicGatePlan {
  corridor: ChamberCorridor;
  kind: FunnelKind;
  targetCandy?: CandyId;
  centerX: number;
  y: number;
  width: number;
  amplitude: number;
  speed: number;
  phase: number;
  verticalOsc: boolean;
  maxLife: number;
}

const SWAP_CANDY_POOL: readonly CandyId[] = [
  'chiclete',
  'bala_goma',
  'pirulito',
  'chocolate_quente',
  'doce_leite',
  'azedinha',
];

function pickDynamicGateKind(
  worldId: number,
  waveIndex: number,
  isCenter: boolean,
  rng: () => number
): FunnelKind {
  const pool: FunnelKind[] = ['x2', 'x3', 'golden', 'candy_swap', 'transmuter'];
  if (worldId >= 2 || waveIndex >= 2) pool.push('x4');
  if (worldId >= 2 || waveIndex >= 3) pool.push('legendary');
  if (isCenter) pool.push('x2', 'candy_swap', 'x3');
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export interface ExistingGateYInfo {
  corridor: ChamberCorridor;
  y: number;
}

export function generateDynamicGateCandidate(
  corridor: ChamberCorridor,
  worldId: number,
  waveIndex: number,
  speedMult: number,
  worldVerticalMove: boolean,
  minYBound: number,
  maxYBound: number,
  existingGates: readonly ExistingGateYInfo[],
  equippedCandy: CandyId,
  rng: () => number = Math.random
): DynamicGatePlan | null {
  const b = CORRIDOR_BOUNDS[corridor];
  const safeMinY = Math.max(548, minYBound);
  const safeMaxY = Math.min(686, maxYBound);
  if (safeMaxY - safeMinY < 24) return null;

  const sameCorridorYs = existingGates.filter((g) => g.corridor === corridor).map((g) => g.y);

  // Pick a random Y that keeps >= 34px separation from existing gates in this corridor
  let chosenY: number | null = null;
  for (let attempt = 0; attempt < 22; attempt++) {
    const candidateY = Math.round(safeMinY + rng() * (safeMaxY - safeMinY));
    const tooClose = sameCorridorYs.some((ey) => Math.abs(ey - candidateY) < 34);
    if (!tooClose) {
      chosenY = candidateY;
      break;
    }
  }
  if (chosenY === null) return null;

  const kind = pickDynamicGateKind(worldId, waveIndex, corridor === 'center', rng);
  let targetCandy: CandyId | undefined;
  if (kind === 'candy_swap') {
    const candidates = SWAP_CANDY_POOL.filter((c) => c !== equippedCandy);
    const pickPool = candidates.length > 0 ? candidates : SWAP_CANDY_POOL;
    targetCandy = pickPool[Math.floor(rng() * pickPool.length) % pickPool.length];
  }

  const corrSpan = b.maxX - b.minX;
  const isWideStatic = corridor !== 'center' && rng() < 0.38;
  const width = isWideStatic
    ? Math.round(Math.min(corrSpan - 10, 88 + rng() * 26))
    : Math.round(66 + rng() * 14);

  const maxAllowedAmp = Math.max(0, Math.floor((corrSpan - width) / 2) - 2);
  const amplitude = isWideStatic || maxAllowedAmp < 14
    ? 0
    : Math.round(Math.min(maxAllowedAmp, (corridor === 'center' ? 42 : 20) + rng() * 34));

  const minCenterX = b.minX + width / 2 + amplitude;
  const maxCenterX = b.maxX - width / 2 - amplitude;
  const centerX = maxCenterX > minCenterX
    ? Math.round(minCenterX + rng() * (maxCenterX - minCenterX))
    : Math.round((b.minX + b.maxX) / 2);

  const dir = rng() < 0.5 ? 1 : -1;
  const speed = amplitude > 0 ? Number(((0.95 + rng() * 0.78) * dir * speedMult).toFixed(2)) : 0;
  const phase = Number((rng() * Math.PI * 2).toFixed(2));
  const verticalOsc = worldVerticalMove || (amplitude > 0 && rng() < 0.25);
  const maxLife = Number((9.5 + rng() * 6.5).toFixed(1));

  return {
    corridor,
    kind,
    targetCandy,
    centerX,
    y: chosenY,
    width,
    amplitude,
    speed,
    phase,
    verticalOsc,
    maxLife,
  };
}

export function generateDynamicChamberGates(
  worldId: number,
  waveIndex: number,
  speedMult: number,
  worldVerticalMove: boolean,
  strawRoutes: Record<ChamberCorridor, StrawPathRoute>,
  locks: readonly ChamberLockPlan[],
  equippedCandy: CandyId,
  rng: () => number = Math.random,
  labyrinth?: ChamberLabyrinthPlan
): DynamicGatePlan[] {
  const targetCounts: Record<ChamberCorridor, number> = {
    left: 3,
    center: computeActiveFunnelCount(worldId, waveIndex, 2) + (rng() < 0.45 ? 1 : 0),
    right: 3,
  };

  const results: DynamicGatePlan[] = [];
  const corridors: readonly ChamberCorridor[] = ['left', 'center', 'right'];
  for (const corridor of corridors) {
    const lock = locks.find((l) => l.side === corridor);
    const maxY = lock && lock.hp > 0 ? lock.y - 34 : 686;
    const minY = strawRoutes[corridor].mouthY + 34;
    const count = targetCounts[corridor];
    for (let i = 0; i < count; i++) {
      let gate = generateDynamicGateCandidate(
        corridor,
        worldId,
        waveIndex,
        speedMult,
        worldVerticalMove,
        minY,
        maxY,
        results,
        equippedCandy,
        rng
      );
      if (gate && labyrinth) {
        // High-reward chamber pocket bias: upgrade top gate in the labyrinth's highValueCorridor
        if (corridor === labyrinth.highValueCorridor && i === 0 && gate.y < 616) {
          const highPool: FunnelKind[] = ['x4', 'legendary', 'golden', 'x3'];
          gate.kind = highPool[Math.floor(rng() * highPool.length) % highPool.length];
        }
        // Avoid spawning or oscillating a gate directly over a solid labyrinth baffle
        const hitsBaffle = (gy: number) =>
          labyrinth.baffles.some((bf) =>
            segmentIntersectsExpandedBox(
              bf.x1,
              bf.y1,
              bf.x2,
              bf.y2,
              gate!.centerX,
              gy,
              gate!.width / 2 + gate!.amplitude + 10,
              22
            )
          );
        if (hitsBaffle(gate.y)) {
          const sameCorrYs = results.filter((g) => g.corridor === corridor).map((g) => g.y);
          for (const offset of [-32, 32, -50, 50, -70, 70, -90, 90]) {
            const shifted = Math.round(gate.y + offset);
            const spacingOk = sameCorrYs.every((ey) => Math.abs(ey - shifted) >= 34);
            if (shifted >= minY && shifted <= maxY && spacingOk && !hitsBaffle(shifted)) {
              gate.y = shifted;
              break;
            }
          }
          if (hitsBaffle(gate.y)) {
            gate.amplitude = 0;
          }
        }
      }
      if (gate && (!labyrinth || !labyrinth.baffles.some((bf) => segmentIntersectsExpandedBox(bf.x1, bf.y1, bf.x2, bf.y2, gate!.centerX, gate!.y, gate!.width / 2 + gate!.amplitude + 10, 24)))) {
        results.push(gate);
      }
    }
  }
  return results;
}

export interface GateSnapshot {
  active: boolean;
  corridor: ChamberCorridor;
  kind: FunnelKind;
  targetCandy?: CandyId;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LockSnapshot {
  active: boolean;
  side: ChamberCorridor;
  hp: number;
  maxHp: number;
  y: number;
  height: number;
}

export interface BumperSnapshot {
  active: boolean;
  x: number;
  y: number;
  radius: number;
}

export interface CorridorAdvantage {
  corridor: ChamberCorridor;
  label: string;
  potentialMultiplier: number;
  potentialDamageMult: number;
  locked: boolean;
  lockHp: number;
  bumperRisk: boolean;
  isBest: boolean;
  score: number;
}

export interface CannonAimForecast {
  corridor: ChamberCorridor;
  multiplier: number;
  damageMult: number;
  hitKind: 'multiplier' | 'lock' | 'bumper' | 'direct';
  hitY: number;
  label: string;
  tier: 'best' | 'good' | 'neutral' | 'warning';
}

export function computeCorridorAdvantages(
  gates: readonly GateSnapshot[],
  locks: readonly LockSnapshot[],
  bumpers: readonly BumperSnapshot[],
  currentCandy: CandyId
): CorridorAdvantage[] {
  const corridors: readonly { id: ChamberCorridor; label: string }[] = [
    { id: 'left', label: 'Esquerda' },
    { id: 'center', label: 'Centro' },
    { id: 'right', label: 'Direita' },
  ];

  const hasActiveCenterBumper = bumpers.some((b) => b.active);

  const results: CorridorAdvantage[] = corridors.map(({ id, label }) => {
    const lock = locks.find((l) => l.side === id);
    const locked = Boolean(lock && lock.active && lock.hp > 0);
    const lockHp = locked && lock ? lock.hp : 0;

    // Sort corridor gates bottom-to-top (descending y) to mirror rising candy order
    const corridorGates = gates
      .filter((g) => g.active && g.corridor === id)
      .sort((a, b) => b.y - a.y);

    let clones = 1;
    let dmgMult = 1.0;
    let candy = currentCandy;
    for (const g of corridorGates) {
      const outcome = computeFunnelOutcome(g.kind, candy, g.targetCandy);
      const batch = computeCappedCloneBatch(clones, outcome.cloneCount, 6);
      clones *= batch;
      dmgMult = Math.min(1.65, dmgMult * outcome.damageMult);
      candy = outcome.resultingCandy;
    }

    const bumperRisk = id === 'center' && hasActiveCenterBumper;
    const effectivePower = clones * dmgMult * (bumperRisk ? 0.85 : 1.0);
    const score = locked ? effectivePower * 0.05 - lockHp * 0.01 : effectivePower;

    return {
      corridor: id,
      label,
      potentialMultiplier: clones,
      potentialDamageMult: Number(dmgMult.toFixed(2)),
      locked,
      lockHp,
      bumperRisk,
      isBest: false,
      score,
    };
  });

  // Prefer the best open corridor; fall back to highest overall score if all locked
  const openCandidates = results.filter((r) => !r.locked);
  const pool = openCandidates.length > 0 ? openCandidates : results;
  let best = pool[0];
  for (const item of pool) {
    if (item.score > best.score) {
      best = item;
    }
  }
  best.isBest = true;

  return results;
}

export function computeCannonAimForecast(
  cannonX: number,
  leftWallX: number,
  rightWallX: number,
  wallWidth: number,
  gates: readonly GateSnapshot[],
  locks: readonly LockSnapshot[],
  bumpers: readonly BumperSnapshot[],
  currentCandy: CandyId,
  advantages?: readonly CorridorAdvantage[],
  collectorYs?: Record<ChamberCorridor, number>
): CannonAimForecast {
  const corridor: ChamberCorridor =
    cannonX < leftWallX ? 'left' : cannonX > rightWallX + wallWidth ? 'right' : 'center';
  const defaultCollectorY = CHAMBER_GEOMETRY.DEFAULT_MOUTH_Y[corridor];
  const collectorY = collectorYs?.[corridor] ?? defaultCollectorY;

  const lock = locks.find((l) => l.side === corridor);

  if (lock && lock.active && lock.hp > 0) {
    return {
      corridor,
      multiplier: 1,
      damageMult: 1,
      hitKind: 'lock',
      hitY: lock.y + lock.height,
      label: `🔒 ${lock.hp}`,
      tier: 'warning',
    };
  }

  // Evaluate obstacles bottom-to-top along straight upward path at cannonX
  interface ObstacleEvent {
    y: number;
    kind: 'gate' | 'bumper';
    gate?: GateSnapshot;
    bumper?: BumperSnapshot;
  }

  const events: ObstacleEvent[] = [];
  for (const g of gates) {
    if (!g.active || g.corridor !== corridor) continue;
    if (Math.abs(cannonX - g.x) <= g.width / 2 + 5) {
      events.push({ y: g.y, kind: 'gate', gate: g });
    }
  }
  if (corridor === 'center') {
    for (const b of bumpers) {
      if (!b.active) continue;
      if (Math.abs(cannonX - b.x) <= b.radius + 7) {
        events.push({ y: b.y, kind: 'bumper', bumper: b });
      }
    }
  }

  // Rising candy travels from higher y (cannon) down to lower y (straw)
  events.sort((a, b) => b.y - a.y);

  let clones = 1;
  let dmgMult = 1.0;
  let candy = currentCandy;
  let firstHitY = collectorY;
  let hitMultiplierGate = false;

  for (const ev of events) {
    if (ev.kind === 'bumper' && ev.bumper) {
      return {
        corridor,
        multiplier: clones,
        damageMult: Number((dmgMult * computeEffectiveLongArcMult()).toFixed(2)),
        hitKind: 'bumper',
        hitY: firstHitY === collectorY ? ev.bumper.y + ev.bumper.radius : firstHitY,
        label: '⚠ Desvio ×0.7',
        tier: 'warning',
      };
    }
    if (ev.kind === 'gate' && ev.gate) {
      if (!hitMultiplierGate) {
        firstHitY = ev.gate.y + ev.gate.height / 2;
        hitMultiplierGate = true;
      }
      const outcome = computeFunnelOutcome(ev.gate.kind, candy, ev.gate.targetCandy);
      const batch = computeCappedCloneBatch(clones, outcome.cloneCount, 6);
      clones *= batch;
      dmgMult = Math.min(CHAMBER_GEOMETRY.MAX_FUNNEL_DAMAGE_MULT, dmgMult * outcome.damageMult);
      candy = outcome.resultingCandy;
    }
  }

  if (hitMultiplierGate) {
    const corrAdv = advantages?.find((a) => a.corridor === corridor);
    const tier: CannonAimForecast['tier'] =
      clones >= 3 || (corrAdv?.isBest && clones >= 2) ? 'best' : 'good';
    const dmgSuffix = dmgMult > 1.05 ? ` · ×${dmgMult.toFixed(1)}` : '';
    const candyTag = candy !== currentCandy ? ' ★Doce' : '';
    return {
      corridor,
      multiplier: clones,
      damageMult: Number(dmgMult.toFixed(2)),
      hitKind: 'multiplier',
      hitY: firstHitY,
      label: `×${clones}${dmgSuffix}${candyTag}`,
      tier,
    };
  }

  return {
    corridor,
    multiplier: 1,
    damageMult: 1,
    hitKind: 'direct',
    hitY: collectorY,
    label: 'Direto ×1',
    tier: 'neutral',
  };
}

export interface HeroSalvoInput {
  mode: HeroFireModeId;
  enemiesPresent: boolean;
  reserveCount: number;
  spreadIndex?: number;
  spreadCount?: number;
  fromFunnel?: boolean;
  isRicochetCandy?: boolean;
  jitterSeed?: number;
  manualOverride?: boolean;
}

export interface HeroSalvoPlan {
  fireCount: number;
  intervalSec: number;
  damageBonusMult: number;
  speedMult: number;
  angles: number[];
  xOffsets: number[];
  heroAnimStyle: 'light' | 'heavy' | 'special';
}

export function computeHeroFireSalvo(input: HeroSalvoInput): HeroSalvoPlan {
  const cfg = HERO_FIRE_MODES[input.mode] ?? HERO_FIRE_MODES.cadenciado;
  if ((!input.enemiesPresent && !input.manualOverride) || input.reserveCount <= 0) {
    return {
      fireCount: 0,
      intervalSec: cfg.intervalSec,
      damageBonusMult: cfg.damageBonusMult,
      speedMult: cfg.speedMult,
      angles: [],
      xOffsets: [],
      heroAnimStyle: 'light',
    };
  }

  const fireCount = Math.min(input.reserveCount, Math.max(1, cfg.burstCount));
  const angles: number[] = [];
  const xOffsets: number[] = [];

  if (input.mode === 'cone') {
    for (let i = 0; i < fireCount; i++) {
      const norm = fireCount === 1 ? 0 : i / (fireCount - 1) - 0.5; // -0.5 .. +0.5
      angles.push(norm * cfg.spreadRad);
      xOffsets.push(0);
    }
    return {
      fireCount,
      intervalSec: cfg.intervalSec,
      damageBonusMult: cfg.damageBonusMult,
      speedMult: cfg.speedMult,
      angles,
      xOffsets,
      heroAnimStyle: fireCount >= 2 ? 'special' : 'light',
    };
  }

  if (input.mode === 'concentrado') {
    // Tight line volley staggered slightly forward so all candies punch the exact same lane line
    const lineBonus = fireCount >= 3 ? cfg.damageBonusMult : 1 + (fireCount - 1) * 0.08;
    for (let i = 0; i < fireCount; i++) {
      const norm = fireCount === 1 ? 0 : i / (fireCount - 1) - 0.5;
      angles.push(norm * cfg.spreadRad);
      xOffsets.push(-i * 11);
    }
    return {
      fireCount,
      intervalSec: cfg.intervalSec,
      damageBonusMult: Number(lineBonus.toFixed(2)),
      speedMult: cfg.speedMult,
      angles,
      xOffsets,
      heroAnimStyle: 'heavy',
    };
  }

  if (input.mode === 'metralhadora') {
    const jitter = ((input.jitterSeed ?? 0.5) - 0.5) * cfg.spreadRad;
    angles.push(jitter);
    xOffsets.push(0);
    return {
      fireCount: 1,
      intervalSec: cfg.intervalSec,
      damageBonusMult: cfg.damageBonusMult,
      speedMult: cfg.speedMult,
      angles,
      xOffsets,
      heroAnimStyle: 'light',
    };
  }

  if (input.mode === 'furia_doce') {
    for (let i = 0; i < fireCount; i++) {
      const norm = fireCount === 1 ? 0 : i / (fireCount - 1) - 0.5;
      angles.push(norm * cfg.spreadRad);
      xOffsets.push(0);
    }
    return {
      fireCount,
      intervalSec: cfg.intervalSec,
      damageBonusMult: cfg.damageBonusMult,
      speedMult: cfg.speedMult,
      angles,
      xOffsets,
      heroAnimStyle: 'special',
    };
  }

  // Default: 'cadenciado'
  let angle = 0;
  if (input.fromFunnel && (input.spreadCount ?? 1) > 1) {
    const norm = (input.spreadIndex ?? 0) / ((input.spreadCount ?? 2) - 1) - 0.5;
    angle = norm * 0.34;
  } else if (input.isRicochetCandy) {
    angle = ((input.jitterSeed ?? 0.5) - 0.5) * 0.32;
  }
  angles.push(angle);
  xOffsets.push(0);
  return {
    fireCount: 1,
    intervalSec: cfg.intervalSec,
    damageBonusMult: cfg.damageBonusMult,
    speedMult: cfg.speedMult,
    angles,
    xOffsets,
    heroAnimStyle: 'light',
  };
}

export function nearestLaneIndex(y: number, laneYs: readonly number[] = BALANCE.LANE_YS): number {
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < laneYs.length; i++) {
    const d = Math.abs(y - laneYs[i]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function stepHeroLane(
  currentY: number,
  currentManualLane: number | null,
  direction: -1 | 1,
  laneYs: readonly number[] = BALANCE.LANE_YS
): number {
  const baseLane =
    currentManualLane !== null
      ? Math.max(0, Math.min(laneYs.length - 1, currentManualLane))
      : nearestLaneIndex(currentY, laneYs);
  return Math.max(0, Math.min(laneYs.length - 1, baseLane + direction));
}

export function pickLaneFromLogicalY(logicalY: number, laneYs: readonly number[] = BALANCE.LANE_YS): number {
  return nearestLaneIndex(logicalY, laneYs);
}

export function computeBossVolleyLanes(heroLaneIndex: number, laneCount = BALANCE.LANE_YS.length): number[] {
  const safeHero = Math.max(0, Math.min(laneCount - 1, heroLaneIndex));
  if (laneCount <= 2) return [safeHero];
  // Leave exactly one safe lane open to reward manual hero dodging
  const secondLane = safeHero === 0 ? 1 : safeHero === laneCount - 1 ? laneCount - 2 : 0;
  return [safeHero, secondLane].sort((a, b) => a - b);
}

export interface LaneTaintInput {
  currentFrontX: number;
  heroSafeX: number;
  spawnX: number;
  enemyXsInLane: readonly number[];
  purifyImpulsePx: number;
  recoverySpeedPxPerSec: number;
  dt: number;
}

export function updateLaneTaintFront(input: LaneTaintInput): number {
  const { currentFrontX, heroSafeX, spawnX, enemyXsInLane, purifyImpulsePx, recoverySpeedPxPerSec, dt } = input;
  let next = Math.max(heroSafeX, Math.min(spawnX, currentFrontX));

  if (purifyImpulsePx > 0) {
    next = Math.min(spawnX, next + purifyImpulsePx);
  }

  if (enemyXsInLane.length > 0) {
    let leftmost = spawnX;
    for (const ex of enemyXsInLane) {
      if (ex < leftmost) leftmost = ex;
    }
    const enemyFeetX = Math.max(heroSafeX, Math.min(spawnX, leftmost - 4));
    if (enemyFeetX < next) {
      // Veggies trample clean candy into bitter green as they march left
      next = enemyFeetX;
    } else if (next < enemyFeetX) {
      // Partial sweet recovery behind eliminated vanguard up to the next veggie
      next = Math.min(enemyFeetX, next + recoverySpeedPxPerSec * 0.55 * dt);
    }
  } else if (next < spawnX) {
    // Lane is clear: sweet frosting regrows all the way back to the portal
    next = Math.min(spawnX, next + recoverySpeedPxPerSec * dt);
  }

  return Math.max(heroSafeX, Math.min(spawnX, next));
}

export function getStageById(stageId: string): StageDefinition {
  return STAGES.find((s) => s.id === stageId) ?? STAGES[0];
}

export function getStageByWorldAndIndex(worldId: number, stageInWorld = 1): StageDefinition {
  return (
    STAGES.find((s) => s.worldId === worldId && s.stageInWorld === stageInWorld) ??
    STAGES.find((s) => s.worldId === worldId) ??
    STAGES[0]
  );
}

export function getNextStage(stageId: string): StageDefinition | null {
  const current = getStageById(stageId);
  return STAGES.find((s) => s.order === current.order + 1) ?? null;
}

export function computeBridgePurityPct(
  laneTaintFrontXs: readonly number[],
  heroSafeX: number,
  spawnX: number,
  laneCount: 1 | 2 | 3 | 4 | 5 = 3
): number {
  const count = Math.max(1, Math.min(laneTaintFrontXs.length, laneCount));
  const span = Math.max(1, spawnX - heroSafeX);
  let sumNorm = 0;
  for (let i = 0; i < count; i++) {
    const front = Math.max(heroSafeX, Math.min(spawnX, laneTaintFrontXs[i] ?? spawnX));
    sumNorm += (front - heroSafeX) / span;
  }
  return Math.max(0, Math.min(100, Math.round((sumNorm / count) * 100)));
}

export function computeOvenChargeGain(funnelMultiplier: number, isKillBonus = false): number {
  if (isKillBonus) {
    return 2.4;
  }
  return Number((2.2 * Math.max(1, funnelMultiplier)).toFixed(2));
}

export function computeStageStarsEarned(
  victory: boolean,
  heroHp: number,
  heroMaxHp: number,
  castleHp: number,
  castleMaxHp: number
): number {
  if (!victory) return 0;
  const heroPerfect = heroHp >= heroMaxHp;
  const castleHealthy = castleHp >= Math.ceil(castleMaxHp * 0.75);
  const castleOk = castleHp >= Math.ceil(castleMaxHp * 0.45);
  if (heroPerfect && castleHealthy) return 3;
  if (heroHp >= Math.max(2, heroMaxHp - 1) && castleOk) return 2;
  return 1;
}

export function pickStageEnemyKind(
  stageEnemyKinds: readonly EnemyKind[],
  role: 'front' | 'back' | 'flank',
  rng: () => number = Math.random
): EnemyKind {
  const allowed = stageEnemyKinds.filter((k) => k !== 'boss');
  if (allowed.length === 0) return 'brocolis';

  const pick = (pool: EnemyKind[]): EnemyKind => pool[Math.floor(rng() * pool.length) % pool.length];

  if (role === 'front') {
    const frontPool = allowed.filter((k) => k === 'brocolis' || k === 'espinafre');
    return frontPool.length > 0 ? pick(frontPool) : pick(allowed);
  }
  if (role === 'back') {
    const backPool = allowed.filter((k) => k === 'jilo' || k === 'quiabo' || k === 'espinafre');
    return backPool.length > 0 ? pick(backPool) : pick(allowed);
  }
  const flankPool = allowed.filter((k) => k !== 'brocolis');
  return flankPool.length > 0 ? pick(flankPool) : pick(allowed);
}

// ==================== LABYRINTH PATHS, AIM BOUNCE, STORAGE & MANUAL CONTROLS ====================

export type LabyrinthPatternId = 's_curve_vault' | 'cross_bank' | 'twin_maze' | 'pinball_detour';

export interface ChamberWallSegment {
  wall: 'left' | 'right';
  y1: number;
  y2: number;
}

export interface ChamberBaffle {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  radius: number;
  kind: 'wafer_ramp' | 'caramel_shelf' | 'spring_pad';
  restitution: number;
}

export interface ChamberLabyrinthPlan {
  pattern: LabyrinthPatternId;
  title: string;
  wallSegments: ChamberWallSegment[];
  baffles: ChamberBaffle[];
  highValueCorridor: ChamberCorridor;
}

function segmentIntersectsExpandedBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number
): boolean {
  const minBx = cx - halfW;
  const maxBx = cx + halfW;
  const minBy = cy - halfH;
  const maxBy = cy + halfH;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= minBx && px <= maxBx && py >= minBy && py <= maxBy) {
      return true;
    }
  }
  return false;
}

export function closestPointOnSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { x: number; y: number; dist: number; nx: number; ny: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0;
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  const offX = px - cx;
  const offY = py - cy;
  const dist = Math.hypot(offX, offY);
  if (dist > 0.0001) {
    return { x: cx, y: cy, dist, nx: offX / dist, ny: offY / dist };
  }
  // Fallback normal perpendicular to segment pointing roughly downward toward approaching rising candy
  const segLen = Math.sqrt(lenSq) || 1;
  let nx = -dy / segLen;
  let ny = dx / segLen;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: cx, y: cy, dist: 0, nx, ny };
}

export function reflectVelocityOverNormal(
  vx: number,
  vy: number,
  nx: number,
  ny: number,
  restitution = 1.0
): { vx: number; vy: number } {
  const dot = vx * nx + vy * ny;
  if (dot >= 0) {
    return { vx, vy };
  }
  return {
    vx: (vx - 2 * dot * nx) * restitution,
    vy: (vy - 2 * dot * ny) * restitution,
  };
}

export function generateChamberLabyrinth(
  worldId: number,
  waveIndex: number,
  rng: () => number = Math.random
): ChamberLabyrinthPlan {
  const patterns: readonly LabyrinthPatternId[] = [
    's_curve_vault',
    'cross_bank',
    'twin_maze',
    'pinball_detour',
  ];
  const idx = (worldId + waveIndex + Math.floor(rng() * patterns.length)) % patterns.length;
  const pattern = patterns[idx];

  switch (pattern) {
    case 's_curve_vault':
      return {
        pattern,
        title: 'Curva do Tesouro',
        highValueCorridor: 'left',
        // Left wall opens a wide crossover gap (596..650) for banked shots from Center
        wallSegments: [
          { wall: 'left', y1: 516, y2: 596 },
          { wall: 'left', y1: 650, y2: 746 },
          { wall: 'right', y1: 516, y2: 746 },
        ],
        baffles: [
          // Steep caramel bank ramp that shoots straight-up center-left shots leftwards through the gap!
          { id: 'sc_bank', x1: 276, y1: 682, x2: 242, y2: 636, radius: 7, kind: 'wafer_ramp', restitution: 1.05 },
          // Angled mid chicane shelf forcing center shots around the right opening
          { id: 'sc_shelf', x1: 256, y1: 598, x2: 378, y2: 574, radius: 7, kind: 'caramel_shelf', restitution: 0.92 },
          // Right corridor chicane deflector nudging shots inward toward top gates
          { id: 'sc_right_pad', x1: 544, y1: 658, x2: 516, y2: 612, radius: 7, kind: 'spring_pad', restitution: 1.15 },
        ],
      };

    case 'cross_bank':
      return {
        pattern,
        title: 'Desvio Cruzado',
        highValueCorridor: 'right',
        // Both walls have strategic crossover windows so players can bank into locked side corridors!
        wallSegments: [
          { wall: 'left', y1: 516, y2: 584 },
          { wall: 'left', y1: 638, y2: 746 },
          { wall: 'right', y1: 516, y2: 606 },
          { wall: 'right', y1: 660, y2: 746 },
        ],
        baffles: [
          // Steep twin V-ramps directing angled ricochets toward left or right crossover gaps
          { id: 'cb_left_bank', x1: 292, y1: 668, x2: 262, y2: 626, radius: 7, kind: 'wafer_ramp', restitution: 1.06 },
          { id: 'cb_right_bank', x1: 354, y1: 682, x2: 386, y2: 640, radius: 7, kind: 'spring_pad', restitution: 1.16 },
          // Upper protective wafer bar over center-top jackpot
          { id: 'cb_top_shelf', x1: 282, y1: 572, x2: 368, y2: 554, radius: 7, kind: 'caramel_shelf', restitution: 0.92 },
        ],
      };

    case 'twin_maze':
      return {
        pattern,
        title: 'Labirinto Wafer',
        highValueCorridor: 'center',
        wallSegments: [
          { wall: 'left', y1: 516, y2: 610 },
          { wall: 'left', y1: 662, y2: 746 },
          { wall: 'right', y1: 516, y2: 582 },
          { wall: 'right', y1: 636, y2: 746 },
        ],
        baffles: [
          // Double S-bend wafer shelves inside Center chamber
          { id: 'tm_s1', x1: 222, y1: 666, x2: 344, y2: 644, radius: 7, kind: 'caramel_shelf', restitution: 0.92 },
          { id: 'tm_s2', x1: 422, y1: 598, x2: 300, y2: 574, radius: 7, kind: 'caramel_shelf', restitution: 0.92 },
          // Side corridor angled bank pads positioned cleanly near the divider gap
          { id: 'tm_left_pad', x1: 158, y1: 664, x2: 184, y2: 630, radius: 7, kind: 'spring_pad', restitution: 1.14 },
          { id: 'tm_right_pad', x1: 484, y1: 644, x2: 458, y2: 610, radius: 7, kind: 'wafer_ramp', restitution: 1.04 },
        ],
      };

    case 'pinball_detour':
    default:
      return {
        pattern: 'pinball_detour',
        title: 'Pinball Caramelo',
        highValueCorridor: 'center',
        wallSegments: [
          { wall: 'left', y1: 516, y2: 578 },
          { wall: 'left', y1: 634, y2: 746 },
          { wall: 'right', y1: 516, y2: 578 },
          { wall: 'right', y1: 634, y2: 746 },
        ],
        baffles: [
          // Central wafer shield guarding upper-center multipliers (requires banking around left/right edges!)
          { id: 'pd_dome_l', x1: 274, y1: 630, x2: 322, y2: 614, radius: 7, kind: 'caramel_shelf', restitution: 0.94 },
          { id: 'pd_dome_r', x1: 370, y1: 630, x2: 322, y2: 614, radius: 7, kind: 'caramel_shelf', restitution: 0.94 },
          // Flanking steep spring pads that arc shots behind the central dome!
          { id: 'pd_spr_l', x1: 222, y1: 676, x2: 256, y2: 636, radius: 7, kind: 'spring_pad', restitution: 1.18 },
          { id: 'pd_spr_r', x1: 422, y1: 676, x2: 388, y2: 636, radius: 7, kind: 'spring_pad', restitution: 1.18 },
        ],
      };
  }
}

export interface AimPathTraceResult {
  pathPoints: Point2D[];
  forecast: CannonAimForecast;
}

export function traceCannonAimPath(
  cannonX: number,
  leftWallX: number,
  rightWallX: number,
  wallWidth: number,
  gates: readonly GateSnapshot[],
  locks: readonly LockSnapshot[],
  bumpers: readonly BumperSnapshot[],
  labyrinth: ChamberLabyrinthPlan | null,
  currentCandy: CandyId,
  advantages?: readonly CorridorAdvantage[],
  collectorYs?: Record<ChamberCorridor, number>
): AimPathTraceResult {
  const startCorridor: ChamberCorridor =
    cannonX < leftWallX ? 'left' : cannonX > rightWallX + wallWidth ? 'right' : 'center';
  const startY = BALANCE.CANNON_Y - 34;

  // Check immediate lock block in starting corridor before labyrinth deflection
  const startLock = locks.find((l) => l.side === startCorridor);
  if (startLock && startLock.active && startLock.hp > 0) {
    return {
      pathPoints: [
        { x: cannonX, y: startY },
        { x: cannonX, y: startLock.y + startLock.height },
      ],
      forecast: {
        corridor: startCorridor,
        multiplier: 1,
        damageMult: 1,
        hitKind: 'lock',
        hitY: startLock.y + startLock.height,
        label: `🔒 ${startLock.hp}`,
        tier: 'warning',
      },
    };
  }

  // Step-simulate upward candy trajectory including labyrinth baffle bounces & wall crossover gaps
  let px = cannonX;
  let py = startY;
  let vx = 0;
  let vy = -315;
  let corridor: ChamberCorridor = startCorridor;
  const pathPoints: Point2D[] = [{ x: px, y: py }];
  const dt = 0.016;
  const radius = 8;
  const hitGateSet = new Set<number>();
  let clones = 1;
  let dmgMult = 1.0;
  let candy = currentCandy;
  let hitMultiplierGate = false;
  let firstHitY = collectorYs?.[corridor] ?? 514;
  let bounced = false;
  let cooldownId = '';

  for (let step = 0; step < 150; step++) {
    vy += (-315 - vy) * Math.min(1, dt * 4.4);
    vx *= Math.exp(-0.9 * dt);
    px += vx * dt;
    py += vy * dt;

    // Chamber outer boundaries
    if (px < CHAMBER_GEOMETRY.OUTER_LEFT_X) {
      px = CHAMBER_GEOMETRY.OUTER_LEFT_X;
      vx = Math.abs(vx) * 0.85;
      pathPoints.push({ x: px, y: py });
    } else if (px > CHAMBER_GEOMETRY.OUTER_RIGHT_X) {
      px = CHAMBER_GEOMETRY.OUTER_RIGHT_X;
      vx = -Math.abs(vx) * 0.85;
      pathPoints.push({ x: px, y: py });
    }

    // Wall segments (allowing passage through crossover windows)
    if (labyrinth && py < CHAMBER_GEOMETRY.CHAMBER_BOTTOM_Y && py > CHAMBER_GEOMETRY.CHAMBER_TOP_Y) {
      for (const seg of labyrinth.wallSegments) {
        const wx = seg.wall === 'left' ? leftWallX : rightWallX;
        if (py + radius >= seg.y1 && py - radius <= seg.y2) {
          if (px + radius > wx && px - radius < wx + wallWidth) {
            if (px < wx + wallWidth / 2) {
              px = wx - radius;
              vx = -Math.abs(vx || 60) * 0.88;
            } else {
              px = wx + wallWidth + radius;
              vx = Math.abs(vx || 60) * 0.88;
            }
            pathPoints.push({ x: px, y: py });
          }
        }
      }
      corridor = px < leftWallX ? 'left' : px > rightWallX + wallWidth ? 'right' : 'center';

      // Baffles
      for (const bf of labyrinth.baffles) {
        if (cooldownId === bf.id) continue;
        const hit = closestPointOnSegment(px, py, bf.x1, bf.y1, bf.x2, bf.y2);
        const minDist = radius + bf.radius;
        if (hit.dist < minDist) {
          px = hit.x + hit.nx * (minDist + 1);
          py = hit.y + hit.ny * (minDist + 1);
          const refl = reflectVelocityOverNormal(vx, vy, hit.nx, hit.ny, bf.restitution);
          vx = refl.vx;
          vy = refl.vy;
          // Nudge away from dead horizontal stall
          if (Math.abs(vx) < 28 && vy > -40) {
            vx += (px >= 322 ? -1 : 1) * 115;
          }
          bounced = true;
          cooldownId = bf.id;
          pathPoints.push({ x: px, y: py });
          break;
        }
      }
      if (step % 4 === 0) cooldownId = '';
    } else {
      corridor = px < leftWallX ? 'left' : px > rightWallX + wallWidth ? 'right' : 'center';
    }

    // Check active lock inside crossed corridor
    const corrLock = locks.find((l) => l.side === corridor);
    if (corrLock && corrLock.active && corrLock.hp > 0 && py <= corrLock.y + corrLock.height && py >= corrLock.y - 6) {
      pathPoints.push({ x: px, y: corrLock.y + corrLock.height });
      return {
        pathPoints,
        forecast: {
          corridor,
          multiplier: clones,
          damageMult: Number(dmgMult.toFixed(2)),
          hitKind: 'lock',
          hitY: corrLock.y + corrLock.height,
          label: `🔒 ${corrLock.hp}`,
          tier: 'warning',
        },
      };
    }

    // Check bumpers
    if (corridor === 'center') {
      for (const b of bumpers) {
        if (!b.active) continue;
        if (circlesCollide(px, py, radius, b.x, b.y, b.radius)) {
          pathPoints.push({ x: px, y: b.y + b.radius });
          return {
            pathPoints,
            forecast: {
              corridor,
              multiplier: clones,
              damageMult: Number((dmgMult * computeEffectiveLongArcMult()).toFixed(2)),
              hitKind: 'bumper',
              hitY: hitMultiplierGate ? firstHitY : b.y + b.radius,
              label: '⚠ Desvio ×0.7',
              tier: 'warning',
            },
          };
        }
      }
    }

    // Check gates
    for (let gi = 0; gi < gates.length; gi++) {
      if (hitGateSet.has(gi)) continue;
      const g = gates[gi];
      if (!g.active || g.corridor !== corridor) continue;
      if (circleIntersectsRect(px, py, radius, g.x - g.width / 2, g.y - g.height / 2, g.width, g.height)) {
        hitGateSet.add(gi);
        if (!hitMultiplierGate) {
          firstHitY = g.y + g.height / 2;
          hitMultiplierGate = true;
        }
        const outcome = computeFunnelOutcome(g.kind, candy, g.targetCandy);
        const batch = computeCappedCloneBatch(clones, outcome.cloneCount, 6);
        clones *= batch;
        dmgMult = Math.min(CHAMBER_GEOMETRY.MAX_FUNNEL_DAMAGE_MULT, dmgMult * outcome.damageMult);
        candy = outcome.resultingCandy;
      }
    }

    const mouthY = collectorYs?.[corridor] ?? CHAMBER_GEOMETRY.DEFAULT_MOUTH_Y[corridor];
    if (py <= mouthY) {
      pathPoints.push({ x: px, y: mouthY });
      break;
    }
  }

  if (hitMultiplierGate) {
    const corrAdv = advantages?.find((a) => a.corridor === corridor);
    const tier: CannonAimForecast['tier'] =
      clones >= 3 || (corrAdv?.isBest && clones >= 2) ? 'best' : 'good';
    const dmgSuffix = dmgMult > 1.05 ? ` · ×${dmgMult.toFixed(1)}` : '';
    const candyTag = candy !== currentCandy ? ' ★Doce' : '';
    const bounceTag = bounced ? ' ↱' : '';
    return {
      pathPoints,
      forecast: {
        corridor,
        multiplier: clones,
        damageMult: Number(dmgMult.toFixed(2)),
        hitKind: 'multiplier',
        hitY: firstHitY,
        label: `×${clones}${dmgSuffix}${candyTag}${bounceTag}`,
        tier,
      },
    };
  }

  const endMouthY = collectorYs?.[corridor] ?? 514;
  if (pathPoints[pathPoints.length - 1].y > endMouthY + 4) {
    pathPoints.push({ x: px, y: endMouthY });
  }
  return {
    pathPoints,
    forecast: {
      corridor,
      multiplier: 1,
      damageMult: 1,
      hitKind: 'direct',
      hitY: endMouthY,
      label: bounced ? '↱ Desvio ×1' : 'Direto ×1',
      tier: 'neutral',
    },
  };
}

export interface StorageCapacities {
  cannonMax: number;
  heroMax: number;
  manualChargeRateMult: number;
}

export function computeStorageCapacities(evolutionRanks: Record<string, number>): StorageCapacities {
  const storageRank = Math.max(0, evolutionRanks['ast_storage'] ?? 0);
  const magRank = Math.max(0, evolutionRanks['doc_magazine'] ?? 0);
  return {
    cannonMax: BALANCE.BASE_CANNON_RESERVE_MAX + storageRank * 3 + magRank * 2,
    heroMax: BALANCE.BASE_HERO_RESERVE_MAX + storageRank * 10 + magRank * 5,
    manualChargeRateMult: Number((1 + magRank * 0.12).toFixed(2)),
  };
}

export function advanceCannonManualCharge(
  reserveCount: number,
  chargeProgress: number,
  reserveMax: number,
  cooldownSec: number,
  chargeRateMult: number,
  dt: number
): { reserveCount: number; chargeProgress: number } {
  if (reserveCount >= reserveMax) {
    return { reserveCount: reserveMax, chargeProgress: 0 };
  }
  const safeCooldown = Math.max(0.15, cooldownSec);
  let nextReserve = reserveCount;
  let nextProg = chargeProgress + (dt / safeCooldown) * Math.max(0.5, chargeRateMult);
  while (nextProg >= 1 && nextReserve < reserveMax) {
    nextProg -= 1;
    nextReserve += 1;
  }
  if (nextReserve >= reserveMax) {
    nextProg = 0;
  }
  return {
    reserveCount: nextReserve,
    chargeProgress: Number(nextProg.toFixed(4)),
  };
}

export function stepHeroManualReturnTimer(
  currentManualLane: number | null,
  timerSec: number,
  dt: number
): { heroManualLane: number | null; timerSec: number } {
  if (currentManualLane === null) {
    return { heroManualLane: null, timerSec: 0 };
  }
  const nextTimer = Math.max(0, timerSec - dt);
  if (nextTimer <= 0) {
    return { heroManualLane: null, timerSec: 0 };
  }
  return { heroManualLane: currentManualLane, timerSec: nextTimer };
}

export const HERO_CONTROL_MODE_ORDER: readonly HeroControlMode[] = ['auto', 'assisted', 'manual'];

export function cycleHeroControlMode(current: HeroControlMode): HeroControlMode {
  const idx = HERO_CONTROL_MODE_ORDER.indexOf(current);
  return HERO_CONTROL_MODE_ORDER[(idx + 1) % HERO_CONTROL_MODE_ORDER.length];
}

export function shouldHeroAutoFire(mode: HeroControlMode): boolean {
  return mode !== 'manual';
}

export const ULTIMATE_TEMP_MAX = 100;
export const ULTIMATE_TEMP_PASSIVE_PER_SEC = 1.2;
export const ULTIMATE_TEMP_WAVE_CLEAR = 18;
export const ULTIMATE_TEMP_PERFECT_WAVE_BONUS = 14;
export const ULTIMATE_TEMP_LOCK_BREAK = 12;
export const ULTIMATE_TEMP_BOSS_SHELL_BREAK = 20;
export const ULTIMATE_TEMP_ELITE_SHELL_BREAK = 6;

export function addUltimateTemperature(current: number, delta: number): number {
  if (!Number.isFinite(delta) || delta <= 0) return Math.max(0, Math.min(ULTIMATE_TEMP_MAX, current));
  return Math.max(0, Math.min(ULTIMATE_TEMP_MAX, current + delta));
}

export function computeWaveClearTempGain(tookDamageInWave: boolean): number {
  return ULTIMATE_TEMP_WAVE_CLEAR + (tookDamageInWave ? 0 : ULTIMATE_TEMP_PERFECT_WAVE_BONUS);
}

export function getUltimateThermometerRect(
  heroX: number,
  battleLeft: number
): { x: number; topY: number; bottomY: number; width: number; bulbCy: number; bulbRadius: number } {
  const railX = heroX - 24;
  const castleFrontX = railX - 6;
  const keepLeft = Math.max(battleLeft + 2, castleFrontX - 44);
  const keepW = Math.max(30, castleFrontX - keepLeft);
  const x = Math.round(keepLeft + keepW * 0.5);
  const topY = BALANCE.BATTLE_LANE_TOP + 46;
  const bulbCy = BALANCE.BATTLE_LANE_BOTTOM - 52;
  return {
    x,
    topY,
    bottomY: bulbCy - 10,
    width: 10,
    bulbCy,
    bulbRadius: 10.5,
  };
}

export function getUltimateCrestPos(heroX: number, battleLeft: number): { x: number; y: number } {
  const railX = heroX - 24;
  const castleFrontX = railX - 6;
  const keepLeft = Math.max(battleLeft + 2, castleFrontX - 44);
  const keepW = Math.max(30, castleFrontX - keepLeft);
  return {
    x: Math.round(keepLeft + keepW * 0.5),
    y: BALANCE.BATTLE_LANE_TOP + 24,
  };
}

export function isUltimateCrestTap(
  logicalX: number,
  logicalY: number,
  heroX: number,
  battleLeft: number
): boolean {
  const crest = getUltimateCrestPos(heroX, battleLeft);
  if (Math.hypot(logicalX - crest.x, logicalY - crest.y) <= 30) {
    return true;
  }
  const thermo = getUltimateThermometerRect(heroX, battleLeft);
  return (
    Math.abs(logicalX - thermo.x) <= 24 &&
    logicalY >= thermo.topY - 12 &&
    logicalY <= thermo.bulbCy + thermo.bulbRadius + 8
  );
}

export function isHeroDirectTap(
  logicalX: number,
  logicalY: number,
  heroX: number,
  heroY: number
): boolean {
  return Math.hypot(logicalX - heroX, logicalY - heroY) <= 44;
}

export const TWO_FINGER_DRAG_THRESHOLD_PX = 28;
export const TWO_FINGER_TAP_MAX_MOVE_PX = 18;

export function classifyTwoFingerMove(
  startX: number,
  startY: number,
  curX: number,
  curY: number,
  alreadyTriggered: boolean
): 'cannon_toggle' | 'none' {
  if (alreadyTriggered) return 'none';
  if (Math.hypot(curX - startX, curY - startY) >= TWO_FINGER_DRAG_THRESHOLD_PX) {
    return 'cannon_toggle';
  }
  return 'none';
}

export function classifyTwoFingerRelease(
  maxMovePx: number,
  alreadyTriggered: boolean,
  ultimateAvailable: boolean
): 'ultimate' | 'none' {
  if (alreadyTriggered || !ultimateAvailable) return 'none';
  if (maxMovePx <= TWO_FINGER_TAP_MAX_MOVE_PX) {
    return 'ultimate';
  }
  return 'none';
}

export interface LaneHazardTimings {
  telegraphSec: number;
  eruptingSec: number;
  totalSec: number;
}

export function computeLaneHazardTimings(mode: DifficultyMode): LaneHazardTimings {
  const cfg = BALANCE.DIFFICULTY[mode] ?? BALANCE.DIFFICULTY.sweet;
  const telegraphSec = cfg.hazardTelegraphSec;
  const eruptingSec = cfg.hazardEruptingSec;
  return {
    telegraphSec,
    eruptingSec,
    totalSec: Number((telegraphSec + eruptingSec).toFixed(2)),
  };
}

export function computeAssistedReturnDelaySec(mode: DifficultyMode): number {
  return (BALANCE.DIFFICULTY[mode] ?? BALANCE.DIFFICULTY.sweet).heroManualReturnDelaySec;
}

export function getLaneSpacing(laneYs: readonly number[]): number {
  if (laneYs.length < 2) {
    return BALANCE.LANE_YS.length >= 2 ? Math.abs(BALANCE.LANE_YS[1] - BALANCE.LANE_YS[0]) : 118;
  }
  let total = 0;
  for (let i = 1; i < laneYs.length; i++) {
    total += Math.abs(laneYs[i] - laneYs[i - 1]);
  }
  return total / (laneYs.length - 1);
}

export function computeLaneJumpThreshold(laneYs: readonly number[]): number {
  return Math.max(18, getLaneSpacing(laneYs) * 0.35);
}

export function computeLaneJumpDurationSec(deltaY: number, laneYs: readonly number[]): number {
  const spacing = Math.max(1, getLaneSpacing(laneYs));
  const lanesCrossed = Math.max(1, Math.abs(deltaY) / spacing);
  return Math.min(1.05, Number((0.32 + lanesCrossed * 0.17).toFixed(3)));
}

export function isHeroAirborne(jumpTimerSec: number, jumpProgress: number): boolean {
  return jumpTimerSec > 0 && jumpProgress < 0.92;
}

export function canThreatHitHero(input: {
  heroAirborne: boolean;
  heroLaneIndex: number;
  threatLaneIndex: number;
  heroHurtTimerSec?: number;
}): boolean {
  if (input.heroAirborne) return false;
  if ((input.heroHurtTimerSec ?? 0) > 0) return false;
  return input.heroLaneIndex === input.threatLaneIndex;
}

/**
 * 2.5D angled isometric projection for the top battle bridge.
 * All simulation physics/collisions stay in flat logical (x, y) coordinates;
 * rendering projects via battleToScreen and pointer input inverts via screenToBattle.
 */
export const BATTLE_ISO = {
  /** Logical X pivot where slope vertical offset is zero. */
  anchorX: 310,
  /** Screen Y of the middle lane (BALANCE.HERO_Y) at anchorX. */
  anchorY: 278,
  /** Horizontal shear per logical Y px from HERO_Y (back lanes shift left, front lanes shift right). */
  skewX: 0.28,
  /** Vertical slope per logical X px from anchorX (negative = rises from left castle up to right portal). */
  slope: -0.165,
  /** Vertical foreshortening factor for the flat road plane (leaves room for 3D cliff faces). */
  yScale: 0.68,
} as const;

export interface IsoLaneTerraceMetrics {
  /** Center-to-center vertical distance between adjacent terraces on screen. */
  pitch: number;
  /** Half-height of the walkable flat road deck centered around each lane Y. */
  deckHalfH: number;
  /** Visible vertical height of the 3D earthen/wafer cliff face below each lane's front edge. */
  cliffH: number;
}

export function getIsoLaneTerraceMetrics(laneCount: number): IsoLaneTerraceMetrics {
  const clampedCount = getStageLaneCount(Math.max(1, Math.min(5, Math.round(laneCount))));
  const laneYs = getActiveLaneYs(clampedCount);
  const spacing = getLaneSpacing(laneYs);
  const pitch = spacing * BATTLE_ISO.yScale;
  if (clampedCount <= 1) {
    return {
      pitch,
      deckHalfH: 52,
      cliffH: 34,
    };
  }
  const deckHalfRatio = clampedCount >= 5 ? 0.37 : clampedCount === 4 ? 0.36 : 0.35;
  const deckHalfH = pitch * deckHalfRatio;
  const cliffH = pitch - deckHalfH * 2;
  return { pitch, deckHalfH, cliffH };
}

export function battleToScreen(x: number, y: number): { x: number; y: number } {
  const dy = y - BALANCE.HERO_Y;
  const clampedSlopeX = Math.max(-140, Math.min(760, x)) - BATTLE_ISO.anchorX;
  return {
    x: x + dy * BATTLE_ISO.skewX,
    y: BATTLE_ISO.anchorY + dy * BATTLE_ISO.yScale + clampedSlopeX * BATTLE_ISO.slope,
  };
}

export function screenToBattle(sx: number, sy: number): { x: number; y: number } {
  const clampedSlopeX = Math.max(-140, Math.min(760, sx)) - BATTLE_ISO.anchorX;
  const det = BATTLE_ISO.yScale - BATTLE_ISO.skewX * BATTLE_ISO.slope;
  const dy = (sy - BATTLE_ISO.anchorY - clampedSlopeX * BATTLE_ISO.slope) / det;
  const y = BALANCE.HERO_Y + dy;
  const x = sx - dy * BATTLE_ISO.skewX;
  return { x, y };
}

export type DamageNumberTier = 'normal' | 'shell' | 'extra' | 'crit' | 'crit_extra';

export interface DamageNumberStyle {
  tier: DamageNumberTier;
  baseScale: number;
  lifeSec: number;
  topColor: string;
  bottomColor: string;
  suffix: string;
  drawOrder: number;
}

export function classifyDamageNumberKind(input: {
  isCrit: boolean;
  isExtra?: boolean;
  isShell?: boolean;
}): DamageNumberTier {
  if (input.isCrit && input.isExtra) return 'crit_extra';
  if (input.isCrit) return 'crit';
  if (input.isExtra) return 'extra';
  if (input.isShell) return 'shell';
  return 'normal';
}

export function computeDamageNumberStyle(tier: DamageNumberTier): DamageNumberStyle {
  switch (tier) {
    case 'crit_extra':
      return {
        tier,
        baseScale: 1.72,
        lifeSec: 0.92,
        topColor: '#fff7b8',
        bottomColor: '#ff479b',
        suffix: '!!',
        drawOrder: 4,
      };
    case 'crit':
      return {
        tier,
        baseScale: 1.52,
        lifeSec: 0.84,
        topColor: '#fff9c4',
        bottomColor: '#ff9d1a',
        suffix: '!',
        drawOrder: 3,
      };
    case 'extra':
      return {
        tier,
        baseScale: 1.28,
        lifeSec: 0.72,
        topColor: '#ffd1f2',
        bottomColor: '#ff4f9a',
        suffix: '+',
        drawOrder: 2,
      };
    case 'shell':
      return {
        tier,
        baseScale: 1.02,
        lifeSec: 0.56,
        topColor: '#e0f2fe',
        bottomColor: '#60a5fa',
        suffix: '',
        drawOrder: 0,
      };
    case 'normal':
    default:
      return {
        tier: 'normal',
        baseScale: 1.15,
        lifeSec: 0.62,
        topColor: '#ffffff',
        bottomColor: '#f3e8ee',
        suffix: '',
        drawOrder: 1,
      };
  }
}

export function computeDamageNumberVelocity(
  tier: DamageNumberTier,
  fanIndex: number,
  jitter = 0.5
): { vx: number; vy: number; gravity: number; drag: number; rot: number; vRot: number } {
  // Deterministic alternating fan pattern inspired by Brawl Stars / Hades / Brotato
  // Guarantees rapid hits scatter cleanly across distinct angles instead of stacking.
  const fanSlots = [-1.0, 1.0, -0.52, 0.52, -0.82, 0.82, -0.22, 0.22];
  const slot = fanSlots[Math.abs(fanIndex) % fanSlots.length] ?? 0;
  const clampedJitter = Math.max(0, Math.min(1, jitter)) - 0.5;
  const angleSpread = slot + clampedJitter * 0.22;

  const isBig = tier === 'crit' || tier === 'crit_extra';
  const speedX = isBig ? 96 : tier === 'extra' ? 112 : tier === 'shell' ? 128 : 88;
  const speedY = isBig ? -215 : tier === 'extra' ? -190 : tier === 'shell' ? -155 : -168;
  const gravity = isBig ? 340 : tier === 'shell' ? 420 : 390;
  const drag = isBig ? 2.4 : 2.9;

  const vx = angleSpread * speedX;
  const vy = speedY - (1 - Math.min(1, Math.abs(angleSpread))) * 26;
  const rot = Math.max(-0.22, Math.min(0.22, angleSpread * (isBig ? 0.2 : 0.14)));
  const vRot = -rot * 1.15;

  return { vx, vy, gravity, drag, rot, vRot };
}

export function computeFloatingTextRenderState(
  kind: 'callout' | DamageNumberTier,
  ageNorm: number
): { scaleMult: number; alpha: number } {
  const t = Math.max(0, Math.min(1, ageNorm));
  if (kind === 'callout') {
    const pop = t < 0.14 ? 0.78 + (t / 0.14) * 0.3 : t < 0.28 ? 1.08 - ((t - 0.14) / 0.14) * 0.08 : 1.0;
    const alpha = t > 0.68 ? Math.max(0, 1 - (t - 0.68) / 0.32) : 1;
    return { scaleMult: pop, alpha };
  }

  const peak =
    kind === 'crit_extra' ? 1.62 : kind === 'crit' ? 1.48 : kind === 'extra' ? 1.32 : kind === 'shell' ? 1.14 : 1.24;
  let scaleMult = 1;
  if (t < 0.1) {
    // Explosive overshoot pop-in on frame 1..4
    const p = t / 0.1;
    scaleMult = 0.55 + (peak - 0.55) * (1 - (1 - p) * (1 - p));
  } else if (t < 0.24) {
    // Settle crisply onto readable size
    const p = (t - 0.1) / 0.14;
    scaleMult = peak - (peak - 1.0) * p;
  } else if (t > 0.72) {
    // Subtle shrink on exit fade
    scaleMult = 1.0 - ((t - 0.72) / 0.28) * 0.16;
  }

  // Stay 100% opaque for most of the flight so numbers stay crystal clear
  const alpha = t > 0.66 ? Math.max(0, 1 - (t - 0.66) / 0.34) : 1;
  return { scaleMult, alpha };
}

export function resolveHeroTrackingState(input: {
  mode: HeroControlMode;
  heroY: number;
  currentManualLane: number | null;
  returnTimerSec: number;
  holdingLaneInput: boolean;
  dt: number;
  laneYs?: readonly number[];
  returnDelaySec?: number;
}): { heroManualLane: number | null; returnTimerSec: number; trackAutoTarget: boolean } {
  const laneYs = input.laneYs && input.laneYs.length > 0 ? input.laneYs : BALANCE.LANE_YS;
  const maxLane = laneYs.length - 1;
  const resetDelay = input.returnDelaySec ?? BALANCE.HERO_MANUAL_RETURN_DELAY_SEC;
  if (input.mode === 'auto') {
    return { heroManualLane: null, returnTimerSec: 0, trackAutoTarget: true };
  }
  if (input.mode === 'manual') {
    const lockedLane =
      input.currentManualLane !== null
        ? Math.max(0, Math.min(maxLane, input.currentManualLane))
        : nearestLaneIndex(input.heroY, laneYs);
    return { heroManualLane: lockedLane, returnTimerSec: 0, trackAutoTarget: false };
  }
  // 'assisted'
  if (input.currentManualLane === null) {
    return { heroManualLane: null, returnTimerSec: 0, trackAutoTarget: true };
  }
  if (input.holdingLaneInput) {
    return {
      heroManualLane: Math.max(0, Math.min(maxLane, input.currentManualLane)),
      returnTimerSec: resetDelay,
      trackAutoTarget: false,
    };
  }
  const stepped = stepHeroManualReturnTimer(input.currentManualLane, input.returnTimerSec, input.dt);
  return {
    heroManualLane: stepped.heroManualLane !== null ? Math.max(0, Math.min(maxLane, stepped.heroManualLane)) : null,
    returnTimerSec: stepped.timerSec,
    trackAutoTarget: stepped.heroManualLane === null,
  };
}

export function getDifficultyLabel(mode: DifficultyMode): string {
  return BALANCE.DIFFICULTY[mode]?.label ?? 'Doce (Inicial)';
}

export function computeFireModeBonusDuration(evolutionRanks: Record<string, number>): number {
  const rank = Math.max(0, evolutionRanks['ast_bonus_dur'] ?? 0);
  return Number((BALANCE.FIRE_MODE_BONUS_BASE_SEC + rank * BALANCE.FIRE_MODE_BONUS_PER_RANK_SEC).toFixed(1));
}

export function stepFireModeBonusTimer(
  activeMode: HeroFireModeId,
  remainingSec: number,
  dt: number
): { activeMode: HeroFireModeId; remainingSec: number } {
  if (activeMode === 'cadenciado') {
    return { activeMode: 'cadenciado', remainingSec: 0 };
  }
  const next = Math.max(0, remainingSec - dt);
  if (next <= 0) {
    return { activeMode: 'cadenciado', remainingSec: 0 };
  }
  return { activeMode, remainingSec: next };
}

export function computeMaxSimultaneousLaneHazards(
  requestedMax: number,
  laneCount = BALANCE.LANE_YS.length
): number {
  if (laneCount <= 1 || requestedMax <= 0) return 0;
  return Math.min(requestedMax, laneCount - 1);
}

export function pickHazardLanes(
  heroLaneIndex: number,
  count: number,
  laneCount = BALANCE.LANE_YS.length,
  rng: () => number = Math.random
): number[] {
  const safeCount = Math.max(0, Math.min(Math.max(1, laneCount - 1), count));
  if (safeCount === 0 || laneCount <= 1) return [];
  const heroLane = Math.max(0, Math.min(laneCount - 1, heroLaneIndex));
  const picked = [heroLane];
  const others: number[] = [];
  for (let i = 0; i < laneCount; i++) {
    if (i !== heroLane) others.push(i);
  }
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = others[i];
    others[i] = others[j];
    others[j] = tmp;
  }
  while (picked.length < safeCount && others.length > 0) {
    picked.push(others.shift()!);
  }
  return picked.sort((a, b) => a - b);
}

export function pickHopTargetLane(
  currentLane: number,
  laneCount = BALANCE.LANE_YS.length,
  rng: () => number = Math.random
): number {
  if (laneCount <= 1) return 0;
  const safeLane = Math.max(0, Math.min(laneCount - 1, currentLane));
  if (safeLane === 0) return 1;
  if (safeLane === laneCount - 1) return laneCount - 2;
  return rng() < 0.5 ? safeLane - 1 : safeLane + 1;
}

export function shouldTriggerMidBridgeLaneHop(input: {
  kind: EnemyKind;
  worldId: number;
  x: number;
  heroX: number;
  spawnX: number;
  hasHopped: boolean;
  hopTelegraphTimer: number;
}): boolean {
  if (input.hasHopped || input.hopTelegraphTimer > 0) return false;
  const eligible =
    (input.kind === 'quiabo' && input.worldId >= 2) ||
    (input.kind === 'espinafre' && input.worldId >= 4);
  if (!eligible) return false;
  const minX = input.heroX + 125;
  const maxX = input.heroX + (input.spawnX - input.heroX) * 0.62;
  return input.x >= minX && input.x <= maxX;
}

export function pickWaveMutator(
  mode: DifficultyMode,
  worldId: number,
  waveIndex: number,
  rng: () => number = Math.random
): WaveMutatorId {
  if (mode === 'sweet' && worldId < 6) {
    return waveIndex >= 3 && rng() < 0.35 ? 'bonus_shower' : 'normal';
  }
  if (mode === 'bitter' && waveIndex <= 1 && worldId <= 2) {
    return 'normal';
  }
  const pool: WaveMutatorId[] =
    mode === 'nightmare' || worldId >= 6
      ? ['turbo_march', 'iron_rind', 'acid_rain', 'bonus_shower']
      : ['normal', 'turbo_march', 'iron_rind', 'acid_rain', 'bonus_shower'];
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function getWaveMutatorLabel(mutator: WaveMutatorId): string {
  switch (mutator) {
    case 'turbo_march':
      return 'Clima: Marcha Turbo';
    case 'iron_rind':
      return 'Clima: Casca Blindada';
    case 'acid_rain':
      return 'Clima: Chuva Ácida';
    case 'bonus_shower':
      return 'Clima: Chuva de Bônus!';
    default:
      return '';
  }
}

export interface CanvasBackingSizeInput {
  cssWidth: number;
  cssHeight: number;
  devicePixelRatio: number;
  isSoftwareRenderer: boolean;
}

export interface CanvasBackingSizeResult {
  width: number;
  height: number;
  backingScale: number;
}

export function computeCanvasBackingSize(input: CanvasBackingSizeInput): CanvasBackingSizeResult {
  const w = Math.max(1, Math.floor(input.cssWidth));
  const h = Math.max(1, Math.floor(input.cssHeight));
  const rawDpr =
    Number.isFinite(input.devicePixelRatio) && input.devicePixelRatio > 0 ? input.devicePixelRatio : 1;

  const targetDpr = input.isSoftwareRenderer
    ? Math.min(1.25, Math.max(1, rawDpr))
    : Math.min(2.0, Math.max(1.5, rawDpr));

  const maxPixels = input.isSoftwareRenderer ? 700_000 : 4_200_000;
  const maxDim = input.isSoftwareRenderer ? 1100 : 3840;

  let backingScale = targetDpr;
  const pixelBudgetScale = Math.sqrt(maxPixels / (w * h));
  if (backingScale > pixelBudgetScale) {
    backingScale = Math.max(0.5, pixelBudgetScale);
  }
  const maxDimScale = Math.min(maxDim / w, maxDim / h);
  if (backingScale > maxDimScale) {
    backingScale = Math.max(0.5, maxDimScale);
  }

  return {
    width: Math.max(1, Math.round(w * backingScale)),
    height: Math.max(1, Math.round(h * backingScale)),
    backingScale: Number(backingScale.toFixed(4)),
  };
}

// ==================== PROGRESSION, SCALING, 3-STAR CRITERIA & ECONOMY ====================

export interface StageEnemyScaling {
  worldHpMult: number;
  stageHpMult: number;
  hpMult: number;
  speedMult: number;
  bossHpMult: number;
  spawnFloorSec: number;
}

export function computeStageEnemyScaling(
  worldDifficulty: number,
  stageInWorld: number,
  mode: DifficultyMode
): StageEnemyScaling {
  const safeWorld = Math.max(1, worldDifficulty);
  const safeStage = Math.max(1, stageInWorld);
  const diffCfg = BALANCE.DIFFICULTY[mode];
  const worldHpMult = Number((1 + (safeWorld - 1) * 0.24).toFixed(3));
  const stageHpMult = Number((1 + (safeStage - 1) * 0.08).toFixed(3));
  const hpMult = Number((worldHpMult * stageHpMult * diffCfg.enemyHpMult).toFixed(3));
  const speedMult = Number(
    (diffCfg.enemySpeedMult * (1 + (safeWorld - 1) * 0.075) * (1 + (safeStage - 1) * 0.03)).toFixed(3)
  );
  const bossHpMult = Number((diffCfg.enemyHpMult * (1 + (safeStage - 1) * 0.05)).toFixed(3));
  const rawFloor = (3.25 - safeWorld * 0.18 - (safeStage - 1) * 0.06) / diffCfg.spawnRateMult;
  const spawnFloorSec = Number(Math.max(1.42, rawFloor).toFixed(3));

  return {
    worldHpMult,
    stageHpMult,
    hpMult,
    speedMult,
    bossHpMult,
    spawnFloorSec,
  };
}

export interface StageStarTargets {
  targetScore: number;
  minCastlePct: number;
  targetFunnelHits: number;
  minPurityPct: number;
  star2Label: string;
  star3Label: string;
}

export function getStageStarTargets(stageId: string, mode: DifficultyMode): StageStarTargets {
  const stage = getStageById(stageId);
  const scoreMult = BALANCE.DIFFICULTY[mode].scoreMult;
  const rawScore = (900 + stage.order * 240 + (stage.isBossStage ? 750 : 0)) * scoreMult;
  const targetScore = Math.round(rawScore / 50) * 50;
  const minCastlePct = 75;
  const targetFunnelHits = Math.min(
    22,
    4 + Math.floor(stage.worldId * 1.5) + stage.stageInWorld + (stage.objectiveKind === 'charge_oven' ? 3 : 0)
  );
  const minPurityPct = 98;

  let star3Label = 'Herói intacto e Castelo >= 80%';
  if (stage.objectiveKind === 'purify_bridge') {
    star3Label = `Ponte >= ${minPurityPct}% limpa e Castelo >= ${minCastlePct}%`;
  } else if (stage.objectiveKind === 'seal_portal') {
    star3Label = `Selar usando >= ${targetFunnelHits} funis e Castelo >= ${minCastlePct}%`;
  } else if (stage.objectiveKind === 'charge_oven') {
    star3Label = `Carregar com >= ${targetFunnelHits} funis e Castelo >= ${minCastlePct}%`;
  } else if (stage.objectiveKind === 'defeat_boss') {
    star3Label = `Derrotar Chefe com Herói intacto e Castelo >= ${minCastlePct}%`;
  }

  return {
    targetScore,
    minCastlePct,
    targetFunnelHits,
    minPurityPct,
    star2Label: `Marcar ${targetScore.toLocaleString('pt-BR')} pts OU Castelo >= ${minCastlePct}%`,
    star3Label,
  };
}

export interface EvaluateStageStarsInput {
  stageId: string;
  mode: DifficultyMode;
  victory: boolean;
  score: number;
  heroHp: number;
  heroMaxHp: number;
  castleHp: number;
  castleMaxHp: number;
  funnelHits: number;
  bridgePurityPct: number;
}

export function evaluateStageStars(input: EvaluateStageStarsInput): {
  starsEarned: number;
  criteria: StageStarCriterion[];
} {
  const stage = getStageById(input.stageId);
  const targets = getStageStarTargets(input.stageId, input.mode);
  const castlePct = input.castleMaxHp > 0 ? Math.round((input.castleHp / input.castleMaxHp) * 100) : 0;

  const star1Met = input.victory;
  const star2Met = input.victory && (input.score >= targets.targetScore || castlePct >= targets.minCastlePct);

  let star3Met = false;
  let star3Progress = '';
  if (stage.objectiveKind === 'purify_bridge') {
    star3Met = input.victory && input.bridgePurityPct >= targets.minPurityPct && castlePct >= targets.minCastlePct;
    star3Progress = `Ponte ${input.bridgePurityPct}% · Castelo ${castlePct}%`;
  } else if (stage.objectiveKind === 'seal_portal' || stage.objectiveKind === 'charge_oven') {
    star3Met = input.victory && input.funnelHits >= targets.targetFunnelHits && castlePct >= targets.minCastlePct;
    star3Progress = `Funis ${input.funnelHits}/${targets.targetFunnelHits} · Castelo ${castlePct}%`;
  } else if (stage.objectiveKind === 'defeat_boss') {
    star3Met = input.victory && input.heroHp >= input.heroMaxHp && castlePct >= targets.minCastlePct;
    star3Progress = `Herói ${input.heroHp}/${input.heroMaxHp} · Castelo ${castlePct}%`;
  } else {
    star3Met = input.victory && input.heroHp >= input.heroMaxHp && castlePct >= 80;
    star3Progress = `Herói ${input.heroHp}/${input.heroMaxHp} · Castelo ${castlePct}%`;
  }

  // Ensure monotonic progression (if Star 3 is earned, Star 2 & 1 are guaranteed)
  const effectiveStar2 = star2Met || star3Met;
  const criteria: StageStarCriterion[] = [
    {
      star: 1,
      title: 'Missão Cumprida',
      description: `Concluir: ${stage.objectiveTitle}`,
      met: star1Met,
      progressLabel: star1Met ? 'Concluída' : 'Incompleta',
    },
    {
      star: 2,
      title: 'Ritmo de Mestre',
      description: targets.star2Label,
      met: effectiveStar2,
      progressLabel: `${input.score} pts · Castelo ${castlePct}%`,
    },
    {
      star: 3,
      title: 'Maestria da Fase',
      description: targets.star3Label,
      met: star3Met,
      progressLabel: star3Progress,
    },
  ];

  const starsEarned = !star1Met ? 0 : star3Met ? 3 : effectiveStar2 ? 2 : 1;
  return { starsEarned, criteria };
}

export interface RunRewardsInput {
  stageId: string;
  mode: DifficultyMode;
  victory: boolean;
  score: number;
  enemiesKilled: number;
  funnelHits: number;
  progressRatio: number;
  crystalLuckRank: number;
  isFirstClearOnMode: boolean;
}

export interface RunRewardsResult {
  xpEarned: number;
  coinsEarned: number;
  crystalsEarned: number;
  firstClearBonusCoins: number;
  firstClearBonusCrystals: number;
  afkGuardTriggered: boolean;
}

export function computeRunRewards(input: RunRewardsInput): RunRewardsResult {
  const stage = getStageById(input.stageId);
  const diffCfg = BALANCE.DIFFICULTY[input.mode];
  const coinDiffMult = 1 + (diffCfg.rewardMult - 1) * 0.48;
  const xpDiffMult = 1 + (diffCfg.rewardMult - 1) * 0.4;
  const clampedProg = Math.max(0, Math.min(1, input.progressRatio));

  if (!input.victory) {
    const activeParticipation = input.enemiesKilled >= 2 || input.funnelHits >= 2 || clampedProg >= 0.15;
    if (!activeParticipation) {
      return {
        xpEarned: 0,
        coinsEarned: 0,
        crystalsEarned: 0,
        firstClearBonusCoins: 0,
        firstClearBonusCrystals: 0,
        afkGuardTriggered: true,
      };
    }
    const progFactor = 0.35 + clampedProg * 0.65;
    const coinsEarned = Math.max(
      6,
      Math.round(
        (8 + stage.worldId * 4 + Math.min(60, input.enemiesKilled) * 1.4 + Math.min(30, input.funnelHits) * 1.2) *
          progFactor *
          coinDiffMult
      )
    );
    const xpEarned = Math.max(
      10,
      Math.round((14 + stage.worldId * 6 + input.score * 0.012) * progFactor * xpDiffMult)
    );
    return {
      xpEarned,
      coinsEarned,
      crystalsEarned: 0,
      firstClearBonusCoins: 0,
      firstClearBonusCrystals: 0,
      afkGuardTriggered: false,
    };
  }

  const stageWeight = stage.worldId + stage.stageInWorld * 0.22;
  const combatCoins = Math.min(220, input.enemiesKilled * 2.8) + Math.min(90, input.funnelHits * 2.5);
  const clearBaseCoins = 36 * stageWeight + stage.rewardCoinsBonus * 0.45;
  const baseCoins = Math.round((clearBaseCoins + combatCoins) * coinDiffMult);
  const firstClearBonusCoins = input.isFirstClearOnMode ? Math.round(baseCoins * 0.4) : 0;
  const coinsEarned = baseCoins + firstClearBonusCoins;

  const targets = getStageStarTargets(stage.id, input.mode);
  const scoreEfficiencyBonus = Math.min(0.35, (input.score / Math.max(1, targets.targetScore)) * 0.18);
  const xpEarned = Math.round(
    (55 * stageWeight + input.score * 0.022) * xpDiffMult * (1 + scoreEfficiencyBonus)
  );

  const repeatCrystals =
    (stage.isBossStage ? (input.mode === 'nightmare' || input.mode === 'acidic' ? 2 : 1) : 0) +
    (!stage.isBossStage && (input.mode === 'acidic' || input.mode === 'nightmare') ? 1 : 0);
  const firstClearBonusCrystals = input.isFirstClearOnMode
    ? input.mode === 'nightmare' && stage.isBossStage
      ? 2
      : input.mode !== 'sweet' || stage.isBossStage
        ? 1
        : 0
    : 0;
  const luckyCrystals =
    stage.isBossStage || input.mode !== 'sweet' ? Math.max(0, input.crystalLuckRank) : 0;

  const crystalsEarned = repeatCrystals + firstClearBonusCrystals + luckyCrystals;

  return {
    xpEarned,
    coinsEarned,
    crystalsEarned,
    firstClearBonusCoins,
    firstClearBonusCrystals,
    afkGuardTriggered: false,
  };
}

