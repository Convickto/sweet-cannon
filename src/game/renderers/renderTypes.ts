import type { EnemySpriteBank } from '../enemySprites';
import type { HeroSpriteSheet } from '../heroSprites';
import type { ChamberCorridor, ChamberLabyrinthPlan, StrawPathRoute } from '../rules';
import type {
  CandyId,
  DialogueSpeakerId,
  EnemyKind,
  FunnelKind,
  GameScreenState,
  HeroControlMode,
  HeroFireModeId,
  OnboardingStepId,
  SkinId,
  StageDefinition,
  WaveMutatorId,
  WorldDefinition,
} from '../types';

export interface BattleSpeechRenderView {
  speaker: DialogueSpeakerId;
  text: string;
  isDarkTone: boolean;
}

export interface AmmoFeedView {
  active: boolean;
  stage: 'rising' | 'pipe_straw' | 'long_arc';
  corridor: ChamberCorridor;
  x: number;
  y: number;
  vx: number;
  vy: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  t: number;
  duration: number;
  candyId: CandyId;
  damageMult: number;
  radius: number;
  minGateY: number;
  shotClones: number;
  spreadIndex: number;
  spreadCount: number;
  fromMultiplier: boolean;
  splitBoostTimer: number;
  baffleCooldownId: string;
  baffleCooldownTimer: number;
  feedAge: number;
}

export interface ProjectileView {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  candyId: CandyId;
  damageMult: number;
  pierceLeft: number;
  bouncesLeft: number;
  age: number;
  squashX: number;
  squashY: number;
}

export interface EnemyView {
  active: boolean;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  shellHp: number;
  maxShellHp: number;
  age: number;
  hitFlash: number;
  shredTimer: number;
  telegraphTimer: number;
  attackCooldown: number;
  recoilTimer: number;
  phasePopTimer: number;
  dying: boolean;
  deathTimer: number;
  spectralAlpha: number;
  bossPattern: number;
  damageToHero: number;
  isElite: boolean;
  blinked: boolean;
  hopTelegraphTimer: number;
  hopTargetLane: number;
  hasHopped: boolean;
}

export interface FireModePickupView {
  active: boolean;
  modeId: HeroFireModeId;
  x: number;
  y: number;
  vx: number;
  bobPhase: number;
  life: number;
  maxLife: number;
  radius: number;
}

export interface LaneHazardView {
  active: boolean;
  laneIndex: number;
  state: 'telegraph' | 'erupting';
  timer: number;
  maxTimer: number;
  hitHero: boolean;
}

export interface VitaminShotView {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  reflected: boolean;
}

export interface ParticleView {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  shape: 'circle' | 'rect' | 'star';
  rot: number;
  vRot: number;
}

export type FloatingTextKind = 'callout' | 'normal' | 'shell' | 'extra' | 'crit' | 'crit_extra';

export interface FloatingTextView {
  active: boolean;
  kind: FloatingTextKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  rot: number;
  vRot: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  secondaryColor: string;
  scale: number;
}

export interface SyrupPuddleView {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  life: number;
  tickTimer: number;
  color: string;
}

export interface CandyGateView {
  active: boolean;
  corridor: ChamberCorridor;
  kind: FunnelKind;
  targetCandy?: CandyId;
  x: number;
  y: number;
  baseY: number;
  centerX: number;
  amplitude: number;
  phase: number;
  speed: number;
  width: number;
  height: number;
  shakeTimer: number;
  rainbowTimer: number;
  verticalOsc: boolean;
  life: number;
  maxLife: number;
  spawnTimer: number;
}

export interface CandyLockView {
  active: boolean;
  side: ChamberCorridor;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  hitTimer: number;
  label: string;
}

export interface BitterBumperView {
  active: boolean;
  x: number;
  y: number;
  baseX: number;
  amplitude: number;
  speed: number;
  phase: number;
  radius: number;
  hitTimer: number;
}

export interface GateRippleView {
  active: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SplitArcView {
  active: boolean;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface BgCandyView {
  x: number;
  y: number;
  vy: number;
  vx: number;
  rot: number;
  vRot: number;
  radius: number;
  color: string;
  candyId: CandyId;
}

export interface SceneRenderView {
  simTime: number;
  screenState: GameScreenState;
  world: WorldDefinition;
  stage: StageDefinition;
  skyCacheCanvas: HTMLCanvasElement | null;
  battleLeft: number;
  battleRight: number;
  heroX: number;
  enemySpawnX: number;
  dangerLineX: number;
  laneTaintFrontX: readonly number[];
  heroManualLane: number | null;
  heroTargetY: number;
  heroManualReturnTimer: number;
  heroManualReturnMaxSec: number;
  castleHp: number;
  castleMaxHp: number;
  ovenCharge: number;
  ultimateUnlocked: boolean;
  ultimateTempNorm: number;
  ultimateReady: boolean;
  portalHitFlash: number;
  portalHp: number;
  portalMaxHp: number;
  colorblindMode: boolean;
  reduceMotion: boolean;
  waveMutator: WaveMutatorId;
  bgCandies: readonly BgCandyView[];
  candySprites: ReadonlyMap<string, HTMLCanvasElement>;
  enemies: readonly EnemyView[];
}

export interface ChamberRenderView {
  simTime: number;
  worldId: number;
  heroX: number;
  cannonX: number;
  equippedCandy: CandyId;
  colorblindMode: boolean;
  reduceMotion: boolean;
  breakHintTimer: number;
  labyrinth: ChamberLabyrinthPlan;
  baffleHitTimers: ReadonlyMap<string, number>;
  strawRoutes: Record<ChamberCorridor, StrawPathRoute>;
  strawPulse: Record<ChamberCorridor, number>;
  gates: readonly CandyGateView[];
  locks: readonly CandyLockView[];
  bumpers: readonly BitterBumperView[];
  gateRipples: readonly GateRippleView[];
  splitArcs: readonly SplitArcView[];
  candySprites: ReadonlyMap<string, HTMLCanvasElement>;
}

export interface CannonAndHeroRenderView {
  simTime: number;
  screenState: GameScreenState;
  battleLeft: number;
  battleRight: number;
  logicalViewHeight: number;
  heroX: number;
  heroY: number;
  heroVy: number;
  heroMovePhase: number;
  heroJumpDir: -1 | 0 | 1;
  heroJumpProgress: number;
  heroHp: number;
  heroTilt: number;
  heroSquashX: number;
  heroSquashY: number;
  heroRecoil: number;
  heroHurtTimer: number;
  heroHurtDuration: number;
  heroHurtKnockback: number;
  heroShotTimer: number;
  heroShotDuration: number;
  heroShotStyle: 'light' | 'heavy' | 'special';
  heroBlinkTimer: number;
  heroMuzzleFlash: number;
  heroCallout: string;
  heroCalloutTimer: number;
  heroAmmoQueueLength: number;
  activeFireMode: HeroFireModeId;
  bonusCelebrateTimer: number;
  hasActiveEnemiesOnScreen: boolean;
  heroSpriteSheet: HeroSpriteSheet;
  cannonX: number;
  cannonRecoil: number;
  cannonSquash: number;
  fireCooldown: number;
  muzzleFlash: number;
  cannonAmmoReserve: number;
  cannonChargeProgress: number;
  equippedCandy: CandyId;
  equippedSkin: SkinId;
  colorblindMode: boolean;
  autoFire: boolean;
  heroControlMode?: HeroControlMode;
  evolutionRanks: Record<string, number>;
  candySprites: ReadonlyMap<string, HTMLCanvasElement>;
}

export interface CombatRenderView {
  simTime: number;
  worldId: number;
  laneCount: 1 | 2 | 3 | 4 | 5;
  heroX: number;
  heroY: number;
  heroManualLane: number | null;
  enemySpawnX: number;
  colorblindMode: boolean;
  reduceMotion: boolean;
  waveMutator: WaveMutatorId;
  ammoFeeds: readonly AmmoFeedView[];
  projectiles: readonly ProjectileView[];
  puddles: readonly SyrupPuddleView[];
  enemies: readonly EnemyView[];
  fireModePickups: readonly FireModePickupView[];
  laneHazards: readonly LaneHazardView[];
  vitamins: readonly VitaminShotView[];
  particles: readonly ParticleView[];
  floatingTexts: readonly FloatingTextView[];
  candySprites: ReadonlyMap<string, HTMLCanvasElement>;
  enemySprites: EnemySpriteBank;
}

export interface OnboardingGuideRenderView {
  step: Exclude<OnboardingStepId, 'done'>;
  simTime: number;
  reduceMotion: boolean;
  battleLeft: number;
  battleRight: number;
  heroX: number;
  heroY: number;
  cannonX: number;
  laneCount: 1 | 2 | 3 | 4 | 5;
  heroControlMode: HeroControlMode;
  ultimateReady: boolean;
  strawMouthX: number;
  strawMouthY: number;
}
