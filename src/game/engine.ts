import { audioEngine } from './audio';
import { BALANCE } from './balance';
import { drawCandyVector } from './candyVectors';
import { CANDIES, COLLECTIBLE_FIRE_MODE_IDS, ENEMIES, HERO_FIRE_MODES, STAGES, WORLDS } from './catalog';
import { EnemySpriteBank } from './enemySprites';
import { gameBus } from './eventBus';
import { HeroSpriteSheet } from './heroSprites';
import {
  advanceOnboardingState,
  createOnboardingState,
  getOnboardingCue,
  pickContextualTip,
  shouldPauseBattleForTip,
  type OnboardingEvent,
  type OnboardingState,
} from './onboarding';
import {
  renderCannonPlatform,
  renderChibiHero,
  renderConfectionerCannon,
} from './renderers/cannonAndHeroRenderer';
import {
  renderBitterBumpers,
  renderCandyChamber,
  renderGates,
  renderGiantSodaStraws,
  renderLocks,
  renderSplitEffects,
  renderStrategicAimAndCounters,
} from './renderers/chamberRenderer';
import {
  renderAmmoFeeds,
  renderEnemies,
  renderFireModePickups,
  renderFloatingTexts,
  renderLaneHazards,
  renderParticles,
  renderProjectiles,
  renderPuddles,
  renderVitamins,
} from './renderers/combatRenderer';
import type {
  AmmoFeedView as AmmoFeed,
  BattleSpeechRenderView,
  BgCandyView as BgCandy,
  BitterBumperView as BitterBumper,
  CandyGateView as CandyGate,
  CandyLockView as CandyLock,
  CannonAndHeroRenderView,
  ChamberRenderView,
  CombatRenderView,
  EnemyView as Enemy,
  FireModePickupView as FireModePickup,
  FloatingTextView as FloatingText,
  GateRippleView as GateRipple,
  LaneHazardView as LaneHazard,
  ParticleView as Particle,
  ProjectileView as Projectile,
  SceneRenderView,
  SplitArcView as SplitArc,
  SyrupPuddleView as SyrupPuddle,
  VitaminShotView as VitaminShot,
} from './renderers/renderTypes';
import {
  renderBattleSpeechBubble,
  renderBgCandies,
  renderDangerLine,
  renderOnboardingVisualGuide,
  renderParallaxBackground,
  renderTopBattleBridge,
} from './renderers/sceneRenderer';
import {
  advanceCannonManualCharge,
  buildEnemyFormation,
  canThreatHitHero,
  circleIntersectsRect,
  circlesCollide,
  classifyDamageNumberKind,
  classifyTwoFingerMove,
  classifyTwoFingerRelease,
  closestPointOnSegment,
  addUltimateTemperature,
  computeAssistedReturnDelaySec,
  computeBossCeasefireCooldowns,
  computeBossVolleyLanes,
  computeBridgePurityPct,
  computeCanvasBackingSize,
  computeCappedCloneBatch,
  computeDamageNumberStyle,
  computeDamageNumberVelocity,
  computeEffectiveLongArcMult,
  computeFireModeBonusDuration,
  computeFunnelOutcome,
  computeFunnelX,
  computeHeroFireSalvo,
  computeLaneHazardTimings,
  computeLaneJumpDurationSec,
  computeLaneJumpThreshold,
  computeMaxSimultaneousLaneHazards,
  computeOvenChargeGain,
  computeProjectileDamage,
  computeRunRewards,
  computeScoreGain,
  computeStageEnemyScaling,
  computeStorageCapacities,
  computeStrawDeliveryBonus,
  computeWaveClearTempGain,
  CORRIDOR_BOUNDS,
  cycleHeroControlMode,
  doesProjectileHitEnemy,
  evaluateStageStars,
  evalPolylinePath,
  evalQuadraticBezier,
  generateChamberLabyrinth,
  generateDynamicChamberGates,
  generateDynamicGateCandidate,
  generateDynamicLockPlan,
  generateDynamicStrawRoutes,
  getActiveLaneYs,
  getDefaultLaneIndex,
  getNextStage,
  getStageById,
  getStageByWorldAndIndex,
  getStageLaneCount,
  getWaveMutatorLabel,
  isHeroAirborne,
  isHeroDirectTap,
  isUltimateCrestTap,
  nearestLaneIndex,
  pickHazardLanes,
  pickHopTargetLane,
  pickLaneFromLogicalY,
  pickStageEnemyKind,
  pickWaveMutator,
  reflectVelocityOverNormal,
  resolveHeroTrackingState,
  screenToBattle,
  shouldHeroAutoFire,
  shouldTriggerMidBridgeLaneHop,
  stepFireModeBonusTimer,
  stepHeroLane,
  ULTIMATE_TEMP_BOSS_SHELL_BREAK,
  ULTIMATE_TEMP_ELITE_SHELL_BREAK,
  ULTIMATE_TEMP_LOCK_BREAK,
  ULTIMATE_TEMP_MAX,
  ULTIMATE_TEMP_PASSIVE_PER_SEC,
  updateLaneTaintFront,
  type ChamberCorridor,
  type ChamberLabyrinthPlan,
  type FormationKind,
  type StrawPathRoute,
} from './rules';
import {
  getBossIntroDialogue,
  getBossPhaseDialogue,
  getRunEndDialogue,
  getStageStartDialogue,
  getWaveShiftDialogue,
} from './story';
import { CHAMBER_GEOMETRY } from './theme';
import type {
  CandyId,
  DifficultyMode,
  EnemyKind,
  GameScreenState,
  HeroControlMode,
  HeroFireModeId,
  MechanicTipDef,
  MechanicTipId,
  RunEndSummary,
  RunHudSnapshot,
  SaveProgressData,
  StageDefinition,
  WaveMutatorId,
  WorldDefinition,
} from './types';

interface QueuedHeroShot {
  candyId: CandyId;
  damageMult: number;
  fromFunnel: boolean;
  spreadIndex: number;
  spreadCount: number;
}

export class SweetCannonEngine {
  private strawRoutes: Record<ChamberCorridor, StrawPathRoute> = generateDynamicStrawRoutes(BALANCE.HERO_X);
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveProgressData;

  private screenState: GameScreenState = 'boot';
  private stage: StageDefinition = STAGES[0];
  private world: WorldDefinition = WORLDS[0];
  private mode: DifficultyMode = 'sweet';

  private rafId: number | null = null;
  private timeoutId: number | null = null;
  private dirtyStaticFrame = true;
  private lastTimestamp = 0;
  private accumulator = 0;
  private simTime = 0;
  private idleTime = 0;

  // Performance & adaptive resolution
  private renderScale = 1.0;
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private lastHudEmit = 0;
  private lastHudKey = '';
  private logicalViewWidth: number = BALANCE.LOGICAL_WIDTH;
  private logicalViewHeight: number = BALANCE.LOGICAL_HEIGHT;
  private isSoftwareRenderer = false;

  // Offscreen caches & sprite loader
  private skyCacheCanvas: HTMLCanvasElement | null = null;
  private skyCacheKey = '';
  private candySprites = new Map<string, HTMLCanvasElement>();
  private heroSpriteSheet = new HeroSpriteSheet();
  private enemySprites = new EnemySpriteBank();

  // Juice & Camera
  private hitstopTimer = 0;
  private slowMoTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private flashAlpha = 0;
  private flashColor = '#ffffff';
  private chromaticTimer = 0;
  private zoomPulseTimer = 0;
  private muzzleFlash = 0;
  private heroMuzzleFlash = 0;
  private strawPulse: Record<ChamberCorridor, number> = { left: 0, center: 0, right: 0 };

  private labyrinth: ChamberLabyrinthPlan = generateChamberLabyrinth(1, 1);
  private baffleHitTimers = new Map<string, number>();

  // Cannon (bottom feeder)
  private cannonX = 320;
  private cannonVx = 0;
  private cannonRecoil = 0;
  private cannonSquash = 1;
  private fireCooldown = 0;
  private cannonAmmoReserve = 0;
  private cannonChargeProgress = 0;
  private cannonSalvoRemaining = 0;
  private cannonSalvoCooldown = 0;

  // Hero (top-left multi-lane defender)
  private heroHp = 3;
  private heroMaxHp = 3;
  private heroY: number = BALANCE.HERO_Y;
  private heroVy = 0;
  private heroMovePhase = 0;
  private heroJumpDir: -1 | 0 | 1 = 0;
  private heroJumpTimer = 0;
  private heroJumpDuration = 0.44;
  private heroJumpCooldown = 0;
  private heroJumpStartY: number = BALANCE.HERO_Y;
  private heroJumpEndY: number = BALANCE.HERO_Y;
  private heroJumpProgress = 0;
  private heroTargetY: number = BALANCE.HERO_Y;
  private heroManualLane: number | null = null;
  private heroManualReturnTimer = 0;
  private heroTilt = 0;
  private heroSquashX = 1;
  private heroSquashY = 1;
  private heroBlinkTimer = 2.2;
  private heroHurtTimer = 0;
  private heroHurtDuration = 0.58;
  private heroHurtKnockback = 0;
  private heroRegenTimer = 0;
  private heroRecoil = 0;
  private heroShotTimer = 0;
  private heroShotDuration = 0.24;
  private heroShotStyle: 'light' | 'heavy' | 'special' = 'light';
  private heroBurstCooldown = 0;
  private heroManualFireHeld = false;
  private heroManualShotQueued = false;
  private heroAmmoQueue: QueuedHeroShot[] = [];
  private onboardingState: OnboardingState = createOnboardingState('1-1', false);
  private onboardingCannonAimMovedPx = 0;
  private activeTip: MechanicTipDef | null = null;
  private activeTipTimer = 0;
  private lastEmittedOnboardingKey = '';
  private battleSpeech: BattleSpeechRenderView | null = null;
  private activeFireMode: HeroFireModeId = 'cadenciado';
  private fireModeTimer = 0;
  private fireModeMaxTimer = 0;
  private bonusCelebrateTimer = 0;
  private fireModeSpawnTimer = 6.5;
  private currentWaveMutator: WaveMutatorId = 'normal';
  private hazardSpawnTimer = 0;
  private heroCallout = '';
  private heroCalloutTimer = 0;
  private dangerNoticeTimer = 0;
  private wasInDanger = false;
  private breakHintTimer = 2.2;
  private laneTaintFrontX: number[] = [
    BALANCE.ENEMY_SPAWN_X,
    BALANCE.ENEMY_SPAWN_X,
    BALANCE.ENEMY_SPAWN_X,
    BALANCE.ENEMY_SPAWN_X,
    BALANCE.ENEMY_SPAWN_X,
  ];
  private lanePurifyPulse: number[] = [0, 0, 0, 0, 0];

  // Run progress
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private waveIndex = 1;
  private waveSquadsRemaining = 0;
  private spawnTimer = 0;
  private bossSpawned = false;
  private bossDefeated = false;
  private candiesFired = 0;
  private candiesHit = 0;
  private funnelHits = 0;
  private funnelStreak = 0;
  private bestFunnelStreakInRun = 0;
  private enemiesKilled = 0;
  private broccoliKillsInRun = 0;
  private fireModeBonusesCollectedInRun = 0;
  private usedManualCannonInRun = false;
  private heroHitsTakenInRun = 0;
  private ultimateUsed = false;
  private ultimateTemp = 0;
  private waveTookDamage = false;
  private lastFunnelLabel: string | null = null;
  private lastFunnelTimestamp = -10;
  // Stage objective & Castle Defense state
  private activeCandySlot: 1 | 2 = 1;
  private castleRepairProgress = 0;
  private castleHp = 6;
  private castleMaxHp = 6;
  private portalHp = 0;
  private portalMaxHp = 0;
  private portalHitFlash = 0;
  private ovenCharge = 0;
  private defeatReason: 'hero' | 'castle' | undefined = undefined;
  private endDelayTimer = 0;
  private pendingVictory: boolean | null = null;
  private bossPhaseTriggered = 1;
  private storyPaused = false;
  private modalPaused = false;

  // Input & Swipe Gestures
  private keysDown = new Set<string>();
  private pointerHeroBridgeActive = false;
  private pointerTargetX: number | null = null;
  private gestureActive = false;
  private gesturePointerId: number | null = null;
  private gestureStartX = 0;
  private gestureStartY = 0;
  private gestureAnchorY = 0;
  private gestureMovedPx = 0;
  private gestureMode: 'undecided' | 'cannon' | 'hero_swipe' = 'undecided';
  private activeTouchPointers = new Map<number, { clientX: number; clientY: number }>();
  private twoFingerGestureActive = false;
  private twoFingerTriggered = false;
  private twoFingerStartCentroidX = 0;
  private twoFingerStartCentroidY = 0;
  private twoFingerMaxMove = 0;
  private pointerHeroTapPending = false;
  private pointerHeroTapId: number | null = null;
  private pointerHeroTapStartX = 0;
  private pointerHeroTapStartY = 0;

  // Zero-GC Pools
  private ammoFeeds: AmmoFeed[] = [];
  private projectiles: Projectile[] = [];
  private enemies: Enemy[] = [];
  private vitamins: VitaminShot[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private puddles: SyrupPuddle[] = [];
  private gates: CandyGate[] = [];
  private locks: CandyLock[] = [];
  private bumpers: BitterBumper[] = [];
  private gateRipples: GateRipple[] = [];
  private splitArcs: SplitArc[] = [];
  private bgCandies: BgCandy[] = [];
  private fireModePickups: FireModePickup[] = [];
  private laneHazards: LaneHazard[] = [];

  private ammoCursor = 0;
  private particleCursor = 0;
  private projectileCursor = 0;
  private textCursor = 0;
  private damageFanCursor = 0;
  private puddleCursor = 0;
  private rippleCursor = 0;
  private splitArcCursor = 0;
  private laneXsCache: number[][] = [[], [], [], [], []];
  private existingGatesScratch: { corridor: ChamberCorridor; y: number }[] = [];

  private resizeObserver: ResizeObserver | null = null;
  private onRunEndCallback: (summary: RunEndSummary, broccoliKills: number, bestFunnelStreak: number) => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: SaveProgressData,
    onRunEnd: (summary: RunEndSummary, broccoliKills: number, bestFunnelStreak: number) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.save = initialSave;
    this.onRunEndCallback = onRunEnd;

    this.isSoftwareRenderer = SweetCannonEngine.detectSoftwareRenderer();
    document.body.dataset.state = this.screenState;
    this.initPools();
    this.bakeCandySprites();
    this.bindInputListeners();
    this.resizeCanvas();
    this.initBgCandies();

    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }

    this.startLoop();
  }

  private static detectSoftwareRenderer(): boolean {
    if (typeof document === 'undefined') return false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return false;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return false;
    }
  }

  private bakeCandySprites(): void {
    if (typeof document === 'undefined') return;
    const spriteSize = 144;
    for (const candy of Object.values(CANDIES)) {
      for (const cb of [false, true]) {
        const key = `${candy.id}_${cb ? 'cb' : 'std'}`;
        const c = document.createElement('canvas');
        c.width = spriteSize;
        c.height = spriteSize;
        const g = c.getContext('2d');
        if (!g) continue;
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = 'high';
        drawCandyVector(g, candy.id, spriteSize, cb);
        this.candySprites.set(key, c);
      }
    }
  }

  private ensureSkyCache(): void {
    if (typeof document === 'undefined') return;
    const key = `${this.world.id}_${Math.round(this.logicalViewWidth)}_${Math.round(this.logicalViewHeight)}`;
    if (this.skyCacheCanvas && this.skyCacheKey === key) return;
    const w = Math.max(BALANCE.LOGICAL_WIDTH, Math.ceil(this.logicalViewWidth));
    const h = Math.max(BALANCE.LOGICAL_HEIGHT, Math.ceil(this.logicalViewHeight));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    if (!g) return;
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, this.world.skyTop);
    grad.addColorStop(0.68, this.world.skyBottom);
    grad.addColorStop(1, this.world.groundColor);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    this.skyCacheCanvas = c;
    this.skyCacheKey = key;
  }

  private initPools(): void {
    for (let i = 0; i < BALANCE.MAX_AMMO_FEEDS; i++) {
      this.ammoFeeds.push({
        active: false,
        stage: 'rising',
        corridor: 'center',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        t: 0,
        duration: 0.4,
        candyId: 'jujuba',
        damageMult: 1,
        radius: 8,
        minGateY: 9999,
        shotClones: 1,
        spreadIndex: 0,
        spreadCount: 1,
        fromMultiplier: false,
        splitBoostTimer: 0,
        baffleCooldownId: '',
        baffleCooldownTimer: 0,
        feedAge: 0,
      });
    }
    for (let i = 0; i < BALANCE.MAX_PROJECTILES; i++) {
      this.projectiles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 8,
        candyId: 'jujuba',
        damageMult: 1,
        pierceLeft: 1,
        bouncesLeft: 0,
        age: 0,
        squashX: 1,
        squashY: 1,
      });
    }
    for (let i = 0; i < BALANCE.MAX_ENEMIES; i++) {
      this.enemies.push({
        active: false,
        kind: 'brocolis',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 17,
        hp: 50,
        maxHp: 50,
        shellHp: 0,
        maxShellHp: 0,
        age: 0,
        hitFlash: 0,
        shredTimer: 0,
        telegraphTimer: 0,
        attackCooldown: 0,
        recoilTimer: 0,
        phasePopTimer: 0,
        dying: false,
        deathTimer: 0,
        spectralAlpha: 1,
        bossPattern: 0,
        damageToHero: 1,
        isElite: false,
        blinked: false,
        hopTelegraphTimer: 0,
        hopTargetLane: 0,
        hasHopped: false,
      });
    }
    for (let i = 0; i < 6; i++) {
      this.fireModePickups.push({
        active: false,
        modeId: 'cone',
        x: 0,
        y: 0,
        vx: -48,
        bobPhase: 0,
        life: 0,
        maxLife: 12,
        radius: 17,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.laneHazards.push({
        active: false,
        laneIndex: i,
        state: 'telegraph',
        timer: 0,
        maxTimer: 1.5,
        hitHero: false,
      });
    }
    for (let i = 0; i < 48; i++) {
      this.vitamins.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, radius: 6, reflected: false });
    }
    for (let i = 0; i < BALANCE.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3.5,
        life: 0,
        maxLife: 1,
        color: '#fff',
        gravity: 200,
        shape: 'circle',
        rot: 0,
        vRot: 0,
      });
    }
    for (let i = 0; i < BALANCE.MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts.push({
        active: false,
        kind: 'callout',
        x: 0,
        y: 0,
        startX: 0,
        startY: 0,
        ctrlX: 0,
        ctrlY: 0,
        endX: 0,
        endY: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        drag: 0,
        rot: 0,
        vRot: 0,
        life: 0,
        maxLife: 0.45,
        text: '',
        color: '#fff',
        secondaryColor: '#fff',
        scale: 1,
      });
    }
    for (let i = 0; i < BALANCE.MAX_PUDDLES; i++) {
      this.puddles.push({ active: false, x: 0, y: 0, radius: 32, life: 0, tickTimer: 0, color: '#7c452b' });
    }
    // Up to 12 dynamic gates across Left, Center, Right corridors
    for (let i = 0; i < 12; i++) {
      this.gates.push({
        active: false,
        corridor: 'center',
        kind: 'x2',
        targetCandy: undefined,
        x: 320,
        y: 550,
        baseY: 550,
        centerX: 320,
        amplitude: 0,
        phase: 0,
        speed: 0,
        width: 56,
        height: 22,
        shakeTimer: 0,
        rainbowTimer: 0,
        verticalOsc: false,
        life: 12,
        maxLife: 12,
        spawnTimer: 0,
      });
    }
    this.locks = [
      {
        active: true,
        side: 'left',
        x: CHAMBER_GEOMETRY.LOCK_LEFT_X,
        y: 644,
        width: CHAMBER_GEOMETRY.LEFT_WALL_X - CHAMBER_GEOMETRY.LOCK_LEFT_X,
        height: 28,
        hp: 28,
        maxHp: 28,
        hitTimer: 0,
        label: 'Cofre',
      },
      {
        active: false,
        side: 'center',
        x: CHAMBER_GEOMETRY.LEFT_WALL_X + CHAMBER_GEOMETRY.WALL_W,
        y: 652,
        width: CHAMBER_GEOMETRY.RIGHT_WALL_X - (CHAMBER_GEOMETRY.LEFT_WALL_X + CHAMBER_GEOMETRY.WALL_W),
        height: 28,
        hp: 0,
        maxHp: 0,
        hitTimer: 0,
        label: '',
      },
      {
        active: true,
        side: 'right',
        x: CHAMBER_GEOMETRY.RIGHT_WALL_X + CHAMBER_GEOMETRY.WALL_W,
        y: 658,
        width: CHAMBER_GEOMETRY.LOCK_RIGHT_END_X - (CHAMBER_GEOMETRY.RIGHT_WALL_X + CHAMBER_GEOMETRY.WALL_W),
        height: 28,
        hp: 10,
        maxHp: 10,
        hitTimer: 0,
        label: 'Quebre!',
      },
    ];
    for (let i = 0; i < 4; i++) {
      this.bumpers.push({
        active: false,
        x: 320,
        y: 640,
        baseX: 320,
        amplitude: 78,
        speed: 1.2,
        phase: i * 1.9,
        radius: 15,
        hitTimer: 0,
      });
    }
    for (let i = 0; i < 24; i++) {
      this.gateRipples.push({
        active: false,
        x: 0,
        y: 0,
        width: 56,
        height: 20,
        color: '#ffd63b',
        life: 0,
        maxLife: 0.34,
      });
    }
    for (let i = 0; i < 48; i++) {
      this.splitArcs.push({
        active: false,
        startX: 0,
        startY: 0,
        endX: 0,
        endY: 0,
        color: '#ffffff',
        life: 0,
        maxLife: 0.34,
      });
    }
  }

  private initBgCandies(): void {
    const candyIds = Object.keys(CANDIES) as CandyId[];
    this.bgCandies = [];
    const spanW = Math.max(BALANCE.LOGICAL_WIDTH, this.logicalViewWidth);
    for (let i = 0; i < 24; i++) {
      const candyId = candyIds[i % candyIds.length];
      this.bgCandies.push({
        x: Math.random() * spanW,
        y: Math.random() * BALANCE.LOGICAL_HEIGHT,
        vy: 26 + Math.random() * 38,
        vx: (Math.random() - 0.5) * 20,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 1.4,
        radius: 11 + Math.random() * 6,
        color: CANDIES[candyId].color,
        candyId,
      });
    }
  }

  updateSave(save: SaveProgressData): void {
    const prevAutoFire = this.save.settings.autoFire;
    const prevHeroMode = this.getHeroControlMode();
    this.save = save;
    if (!save.secondaryCandy || !CANDIES[save.secondaryCandy] || save.secondaryCandy === save.equippedCandy) {
      this.activeCandySlot = 1;
    }
    const nextHeroMode = this.getHeroControlMode();
    this.dirtyStaticFrame = true;
    audioEngine.applySettings(save.settings);

    let hudDirty = false;
    if (prevAutoFire !== save.settings.autoFire) {
      if (save.settings.autoFire && this.cannonAmmoReserve > 0) {
        this.cannonSalvoRemaining += this.cannonAmmoReserve;
        this.cannonAmmoReserve = 0;
        this.cannonChargeProgress = 0;
      } else if (!save.settings.autoFire && this.cannonAmmoReserve === 0 && this.fireCooldown <= 0.25) {
        this.cannonAmmoReserve = 1;
        this.cannonChargeProgress = 0;
      }
      if (this.screenState === 'playing') {
        this.applyOnboardingEvent({ type: 'cannon_mode_changed' });
      }
      hudDirty = true;
    }

    if (prevHeroMode !== nextHeroMode) {
      if (nextHeroMode === 'auto') {
        this.heroManualLane = null;
        this.heroManualReturnTimer = 0;
        this.heroManualFireHeld = false;
        this.heroManualShotQueued = false;
      } else if (nextHeroMode === 'manual') {
        this.heroManualLane =
          this.heroManualLane ?? nearestLaneIndex(this.heroY, this.getActiveLaneYs());
        this.heroManualReturnTimer = 0;
        this.heroManualFireHeld = false;
        this.heroManualShotQueued = false;
        this.triggerMechanicTip('hero_manual');
      } else {
        this.heroManualFireHeld = false;
        this.heroManualShotQueued = false;
        if (this.heroManualLane !== null) {
          this.heroManualReturnTimer = computeAssistedReturnDelaySec(this.mode);
        }
      }
      if (this.screenState === 'playing') {
        this.applyOnboardingEvent({ type: 'hero_mode_changed' });
      }
      hudDirty = true;
    }

    if (hudDirty && this.screenState === 'playing') {
      this.emitHudSnapshot(true);
    }
  }

  private getActiveCandyId(): CandyId {
    if (
      this.activeCandySlot === 2 &&
      this.save.secondaryCandy &&
      CANDIES[this.save.secondaryCandy]
    ) {
      return this.save.secondaryCandy;
    }
    return CANDIES[this.save.equippedCandy] ? this.save.equippedCandy : 'jujuba';
  }

  private getSecondaryCandyId(): CandyId | null {
    const sec = this.save.secondaryCandy;
    if (!sec || !CANDIES[sec] || sec === this.save.equippedCandy) return null;
    return this.activeCandySlot === 2 ? this.save.equippedCandy : sec;
  }

  public swapActiveCandySlot(): void {
    const sec = this.save.secondaryCandy;
    if (!sec || !CANDIES[sec] || sec === this.save.equippedCandy) return;
    this.activeCandySlot = this.activeCandySlot === 1 ? 2 : 1;
    const activeCandy = CANDIES[this.getActiveCandyId()];
    audioEngine.playFunnelChime(1);
    this.spawnFloatingText(
      this.cannonX,
      BALANCE.CANNON_Y - 46,
      `${activeCandy.name.split(' ')[0]}!`,
      activeCandy.color,
      1.0
    );
    this.dirtyStaticFrame = true;
    if (this.screenState === 'playing') {
      this.emitHudSnapshot(true);
    }
  }

  private getHeroControlMode(): HeroControlMode {
    return this.save.settings.heroControlMode ?? 'assisted';
  }

  private getLaneCount(): 1 | 2 | 3 | 4 | 5 {
    return getStageLaneCount(this.stage);
  }

  private getActiveLaneYs(): readonly number[] {
    return getActiveLaneYs(this.getLaneCount());
  }

  private isTipBattlePaused(): boolean {
    return shouldPauseBattleForTip(this.onboardingState, this.activeTip);
  }

  private applyOnboardingEvent(event: OnboardingEvent): void {
    const prevStep = this.onboardingState.step;
    const next = advanceOnboardingState(this.onboardingState, event, {
      laneCount: this.getLaneCount(),
      ultimateReady: this.isUltimateAvailable(),
    });
    const changed =
      next.active !== this.onboardingState.active ||
      next.step !== this.onboardingState.step ||
      next.completedNow;
    this.onboardingState = next;
    if (prevStep !== next.step && next.step === 'watch_straws') {
      const anyAmmoRising = this.ammoFeeds.some((a) => a.active);
      if (!anyAmmoRising && this.pendingVictory === null) {
        this.fireCannonShotNow(0.45);
      }
    }
    if (changed || next.completedNow) {
      this.emitOnboardingUpdate(next.completedNow);
    }
  }

  private triggerMechanicTip(tipId: MechanicTipId): void {
    if (this.screenState !== 'playing' || this.onboardingState.active) return;
    const tip = pickContextualTip(tipId, this.save.seenTips);
    if (!tip) return;
    if (this.activeTip?.id === tip.id) return;
    if (tipId === 'hero_manual' && this.heroAmmoQueue.length === 0) {
      const activeCandy = this.getActiveCandyId();
      this.heroAmmoQueue.push(
        { candyId: activeCandy, damageMult: 1, fromFunnel: false, spreadIndex: 0, spreadCount: 1 },
        { candyId: activeCandy, damageMult: 1, fromFunnel: false, spreadIndex: 0, spreadCount: 1 }
      );
    }
    this.activeTip = tip;
    this.activeTipTimer = tip.actionRequired ? 0 : 5.5;
    this.emitOnboardingUpdate(false, tipId);
  }

  private emitOnboardingUpdate(completedNow = false, seenTipId?: MechanicTipId): void {
    const ultimateReady = this.isUltimateAvailable();
    const cue = getOnboardingCue(this.onboardingState, this.getHeroControlMode(), ultimateReady);
    const pausedForTip = this.isTipBattlePaused();
    const key = `${cue?.step ?? 'none'}_${this.getHeroControlMode()}_${ultimateReady}_${pausedForTip}_${this.activeTip?.id ?? 'none'}_${completedNow}_${seenTipId ?? ''}`;
    if (!completedNow && !seenTipId && key === this.lastEmittedOnboardingKey) return;
    this.lastEmittedOnboardingKey = key;
    this.dirtyStaticFrame = true;
    gameBus.emit('onboarding:update', {
      cue,
      tip: this.activeTip,
      pausedForTip,
      completedNow,
      seenTipId,
    });
  }

  dismissOnboarding(): void {
    this.applyOnboardingEvent({ type: 'dismiss' });
  }

  dismissMechanicTip(): void {
    if (!this.activeTip) return;
    this.activeTip = null;
    this.activeTipTimer = 0;
    this.emitOnboardingUpdate(false);
  }

  setBattleSpeech(speech: BattleSpeechRenderView | null): void {
    const same =
      this.battleSpeech?.speaker === speech?.speaker &&
      this.battleSpeech?.text === speech?.text &&
      this.battleSpeech?.isDarkTone === speech?.isDarkTone;
    if (same) return;
    this.battleSpeech = speech;
    this.dirtyStaticFrame = true;
  }

  setState(state: GameScreenState): void {
    const prev = this.screenState;
    this.screenState = state;
    this.dirtyStaticFrame = true;
    document.body.dataset.state = state;
    if (state === 'title') {
      audioEngine.setMusicIntensity(1);
    } else if (state === 'playing') {
      const resumingFromPause = prev === 'paused';
      audioEngine.setMusicIntensity(this.bossSpawned ? 3 : 2, {
        restart: !resumingFromPause && this.bossSpawned,
      });
      audioEngine.startMusic();
    } else if (state === 'paused') {
      this.clearHeldInputs();
      audioEngine.pauseMusic();
    } else if (state === 'gameover') {
      this.clearHeldInputs();
      audioEngine.setMusicIntensity(1);
    }
    if (prev !== state) {
      gameBus.emit('state:changed', state);
      requestAnimationFrame(() => this.resizeCanvas());
    }
  }

  setStoryPaused(paused: boolean): void {
    this.storyPaused = paused;
    this.dirtyStaticFrame = true;
    if (paused) {
      this.clearHeldInputs();
    }
  }

  setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
    this.dirtyStaticFrame = true;
    if (paused) {
      this.clearHeldInputs();
    }
  }

  private storyDialoguesEnabled(): boolean {
    return this.save.settings.storyDialogues !== false;
  }

  startRun(
    stageOrWorld: string | number,
    mode: DifficultyMode,
    options?: { skipStartDialogue?: boolean }
  ): void {
    this.stage =
      typeof stageOrWorld === 'string'
        ? getStageById(stageOrWorld)
        : getStageByWorldAndIndex(stageOrWorld, 1);
    this.world = WORLDS.find((w) => w.id === this.stage.worldId) ?? WORLDS[0];
    this.mode = mode;
    this.skyCacheKey = '';

    for (const a of this.ammoFeeds) a.active = false;
    for (const p of this.projectiles) p.active = false;
    for (const e of this.enemies) e.active = false;
    for (const v of this.vitamins) v.active = false;
    for (const pt of this.particles) pt.active = false;
    for (const ft of this.floatingTexts) ft.active = false;
    for (const pd of this.puddles) pd.active = false;
    for (const r of this.gateRipples) r.active = false;
    for (const sa of this.splitArcs) sa.active = false;
    for (const pk of this.fireModePickups) pk.active = false;
    for (const hz of this.laneHazards) hz.active = false;
    this.heroAmmoQueue.length = 0;

    const gorShieldRank = this.save.evolutionRanks['gor_shield'] ?? 0;
    const boostShield = this.save.activeBoosts.includes('start_shield') ? 1 : 0;
    const laneCount = this.getLaneCount();
    const activeLaneYs = this.getActiveLaneYs();
    const defaultLaneIdx = getDefaultLaneIndex(laneCount);
    const startHeroY = activeLaneYs[defaultLaneIdx] ?? activeLaneYs[0] ?? BALANCE.HERO_Y;
    this.heroMaxHp = BALANCE.BASE_HERO_HP + gorShieldRank + boostShield;
    this.heroHp = this.heroMaxHp;
    this.heroY = startHeroY;
    this.heroVy = 0;
    this.heroMovePhase = 0;
    this.heroJumpDir = 0;
    this.heroJumpTimer = 0;
    this.heroJumpDuration = 0.44;
    this.heroJumpCooldown = 0;
    this.heroJumpStartY = startHeroY;
    this.heroJumpEndY = startHeroY;
    this.heroJumpProgress = 0;
    this.heroTargetY = startHeroY;
    const initHeroMode = this.getHeroControlMode();
    this.heroManualLane = initHeroMode === 'manual' ? defaultLaneIdx : null;
    this.heroManualReturnTimer = 0;
    this.heroTilt = 0;
    this.heroSquashX = 1;
    this.heroSquashY = 1;
    this.heroHurtTimer = 0;
    this.heroHurtKnockback = 0;
    this.heroRegenTimer = 0;
    this.heroRecoil = 0;
    this.heroShotTimer = 0;
    this.heroShotStyle = 'light';
    this.heroBurstCooldown = 0;
    this.heroManualFireHeld = false;
    this.heroManualShotQueued = false;
    this.onboardingState = createOnboardingState(this.stage.id, !this.save.onboardingCompleted, {
      laneCount: this.getLaneCount(),
      ultimateReady: this.save.unlockedCandies.includes('estrela_acucar'),
    });
    this.onboardingCannonAimMovedPx = 0;
    this.activeTip = null;
    this.activeTipTimer = 0;
    this.lastEmittedOnboardingKey = '';
    this.battleSpeech = null;
    this.emitOnboardingUpdate(false);
    this.activeFireMode = 'cadenciado';
    this.fireModeTimer = 0;
    this.fireModeMaxTimer = 0;
    this.bonusCelebrateTimer = 0;
    this.fireModeSpawnTimer = 6.5;
    if (this.save.activeBoosts.includes('start_fire_mode')) {
      const startMode =
        COLLECTIBLE_FIRE_MODE_IDS[Math.floor(Math.random() * COLLECTIBLE_FIRE_MODE_IDS.length)] ?? 'cone';
      const dur = computeFireModeBonusDuration(this.save.evolutionRanks);
      this.activeFireMode = startMode;
      this.fireModeTimer = dur;
      this.fireModeMaxTimer = dur;
      this.bonusCelebrateTimer = 0.55;
    }
    this.currentWaveMutator = pickWaveMutator(this.mode, this.world.id, 1);
    const hazardCfgInterval = BALANCE.DIFFICULTY[this.mode].hazardIntervalSec;
    this.hazardSpawnTimer = hazardCfgInterval > 0 ? Math.max(4.5, hazardCfgInterval * 0.75) : 0;
    this.heroCallout = '';
    this.heroCalloutTimer = 0;
    this.dangerNoticeTimer = 0;
    this.wasInDanger = false;
    this.heroHitsTakenInRun = 0;
    this.breakHintTimer = 3.5;

    const spawnX = this.getEnemySpawnX();
    const heroSafeX = this.getHeroX() + 34;
    if (this.stage.objectiveKind === 'purify_bridge') {
      const startFront = heroSafeX + (spawnX - heroSafeX) * 0.42;
      this.laneTaintFrontX = [startFront, startFront, startFront, startFront, startFront];
    } else {
      this.laneTaintFrontX = [spawnX, spawnX, spawnX, spawnX, spawnX];
    }
    this.lanePurifyPulse = [0, 0, 0, 0, 0];

    const stageScaling = computeStageEnemyScaling(this.world.difficulty, this.stage.stageInWorld, this.mode);
    const gorCastleRank = this.save.evolutionRanks['gor_castle_wall'] ?? 0;
    const sentinelCastleBonus = this.save.equippedSpecialization === 'spec_sentinel' ? 1 : 0;
    this.activeCandySlot = 1;
    this.castleRepairProgress = 0;
    this.castleMaxHp = this.stage.castleMaxHp + gorCastleRank * 2 + sentinelCastleBonus;
    this.castleHp = this.castleMaxHp;
    this.portalMaxHp =
      this.stage.objectiveKind === 'seal_portal'
        ? Math.round(this.stage.objectiveTarget * stageScaling.bossHpMult)
        : 0;
    this.portalHp = this.portalMaxHp;
    this.portalHitFlash = 0;
    this.ovenCharge = 0;
    this.defeatReason = undefined;

    this.cannonX = 321;
    this.cannonVx = 0;
    this.cannonRecoil = 0;
    this.cannonSquash = 1;
    this.fireCooldown = 0;
    this.cannonAmmoReserve = this.save.settings.autoFire ? 0 : 2;
    this.cannonChargeProgress = 0;
    this.cannonSalvoRemaining = 0;
    this.cannonSalvoCooldown = 0;
    this.strawPulse = { left: 0, center: 0, right: 0 };
    this.baffleHitTimers.clear();

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.waveIndex = 1;
    this.waveSquadsRemaining = 2 + Math.ceil((this.world.difficulty + this.stage.stageInWorld) * 0.65);
    this.spawnTimer = 0.35;
    this.bossSpawned = false;
    this.bossDefeated = false;
    this.candiesFired = 0;
    this.candiesHit = 0;
    this.funnelHits = 0;
    this.funnelStreak = 0;
    this.bestFunnelStreakInRun = 0;
    this.enemiesKilled = 0;
    this.broccoliKillsInRun = 0;
    this.fireModeBonusesCollectedInRun = 0;
    this.usedManualCannonInRun = false;
    this.ultimateUsed = false;
    this.ultimateTemp = 0;
    this.waveTookDamage = false;
    this.lastFunnelLabel = null;
    this.lastFunnelTimestamp = -10;
    this.pendingVictory = null;
    this.endDelayTimer = 0;
    this.simTime = 0;
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.chromaticTimer = 0;
    this.flashAlpha = 0;

    // Generate fresh dynamic straw routes, chamber labyrinth & lock formation for this run
    this.strawRoutes = generateDynamicStrawRoutes(this.getHeroX());
    this.labyrinth = generateChamberLabyrinth(this.world.id, this.waveIndex);
    const lockPlans = generateDynamicLockPlan(this.world.difficulty, this.waveIndex);
    let anyLockActive = false;
    for (const lk of this.locks) {
      const plan = lockPlans.find((p) => p.side === lk.side);
      if (plan && plan.hp > 0) {
        lk.active = true;
        lk.y = plan.y;
        lk.hp = plan.hp;
        lk.maxHp = plan.hp;
        lk.hitTimer = 0;
        lk.label = plan.label;
        anyLockActive = true;
      } else {
        lk.active = false;
        lk.hp = 0;
        lk.maxHp = 0;
        lk.hitTimer = 0;
        lk.label = '';
      }
    }
    this.heroCallout = '';
    this.heroCalloutTimer = 0;
    this.breakHintTimer = anyLockActive ? 3.5 : 0;

    this.setupChamberGatesAndBumpers();
    this.clearHeldInputs();
    this.bossPhaseTriggered = 1;
    this.storyPaused = false;
    this.setState('playing');
    this.emitOnboardingUpdate(false);
    if (!this.onboardingState.active) {
      if (this.isUltimateAvailable() && !this.save.seenTips?.ultimate_ready) {
        this.triggerMechanicTip('ultimate_ready');
      } else if (this.getLaneCount() > 1 && !this.save.seenTips?.lane_switch) {
        this.triggerMechanicTip('lane_switch');
      }
    }
    this.emitHudSnapshot(true);

    if (this.storyDialoguesEnabled() && !options?.skipStartDialogue) {
      this.setStoryPaused(true);
      gameBus.emit('story:dialogue', getStageStartDialogue(this.stage.id));
    }
  }

  private setupChamberGatesAndBumpers(): void {
    const astFunnelRank = this.save.evolutionRanks['ast_funnel'] ?? 0;
    const slowFactor = Math.max(0.64, 1 - astFunnelRank * 0.12);
    const speedMult = this.world.funnelSpeedMultiplier * slowFactor;

    for (const g of this.gates) g.active = false;

    const lockPlans = this.locks.map((lk) => ({
      side: lk.side,
      hp: lk.active ? lk.hp : 0,
      y: lk.y,
      label: lk.label,
    }));

    const plans = generateDynamicChamberGates(
      this.world.id,
      this.waveIndex,
      speedMult,
      this.stage.verticalPlatformsMove,
      this.strawRoutes,
      lockPlans,
      this.getActiveCandyId(),
      Math.random,
      this.labyrinth
    );

    for (let i = 0; i < plans.length && i < this.gates.length; i++) {
      const plan = plans[i];
      const g = this.gates[i];
      const b = CORRIDOR_BOUNDS[plan.corridor];
      g.active = true;
      g.corridor = plan.corridor;
      g.kind = plan.kind;
      g.targetCandy = plan.targetCandy;
      g.centerX = plan.centerX;
      g.baseY = plan.y;
      g.y = plan.y;
      g.width = plan.width;
      g.height = 28;
      g.amplitude = plan.amplitude;
      g.speed = plan.speed;
      g.phase = plan.phase;
      g.x =
        plan.amplitude > 0
          ? computeFunnelX(
              plan.centerX,
              plan.amplitude,
              plan.phase,
              this.simTime,
              plan.speed,
              b.minX + plan.width / 2,
              b.maxX - plan.width / 2
            )
          : plan.centerX;
      g.shakeTimer = 0;
      g.rainbowTimer = 0;
      g.verticalOsc = plan.verticalOsc;
      g.life = plan.maxLife;
      g.maxLife = plan.maxLife;
      g.spawnTimer = 0.35;
    }

    // Dynamic mid-air bitter shields inside center channel from Wave 3+ / World 2+
    const centerLock = this.locks.find((l) => l.side === 'center');
    const centerLockActive = Boolean(centerLock && centerLock.active && centerLock.hp > 0);
    const bumperCount = this.world.id === 1 ? (this.waveIndex >= 3 ? 1 : 0) : centerLockActive ? 1 : 2;
    const minBumperY = this.strawRoutes.center.mouthY + 36;
    const maxBumperY = centerLockActive && centerLock ? centerLock.y - 34 : 692;

    for (let i = 0; i < this.bumpers.length; i++) {
      const b = this.bumpers[i];
      if (i < bumperCount && maxBumperY - minBumperY >= 32) {
        b.active = true;
        b.baseX = CORRIDOR_BOUNDS.center.centerX + Math.round((Math.random() - 0.5) * 18);
        const slotY = i === 0 ? maxBumperY - Math.round(Math.random() * 24) : minBumperY + Math.round(Math.random() * 26);
        b.y = Math.max(minBumperY, Math.min(maxBumperY, slotY));
        b.amplitude = Math.round(52 + Math.random() * 26);
        b.speed = (0.9 + i * 0.28) * (Math.random() < 0.5 ? 1 : -1) * (1 + (this.world.difficulty - 1) * 0.1);
        b.phase = Number((Math.random() * Math.PI * 2).toFixed(2));
        b.radius = 15;
        b.x = computeFunnelX(b.baseX, b.amplitude, b.phase, this.simTime, b.speed, 240, 402);
        b.hitTimer = 0;
      } else {
        b.active = false;
      }
    }
  }

  private isUltimateAvailable(): boolean {
    return (
      this.screenState === 'playing' &&
      this.save.unlockedCandies.includes('estrela_acucar') &&
      this.ultimateTemp >= ULTIMATE_TEMP_MAX
    );
  }

  private chargeUltimateTemp(amount: number, label?: string, x?: number, y?: number): void {
    if (this.screenState !== 'playing' || !this.save.unlockedCandies.includes('estrela_acucar')) return;
    if (amount <= 0) return;
    const prev = this.ultimateTemp;
    const next = addUltimateTemperature(prev, amount);
    this.ultimateTemp = next;

    if (label && x !== undefined && y !== undefined) {
      this.spawnFloatingText(x, y, label, '#ffd63b', 1.05);
    }

    if (prev < ULTIMATE_TEMP_MAX && next >= ULTIMATE_TEMP_MAX) {
      audioEngine.playUnlock();
      const castleX = Math.max(this.getBattleLeft() + 24, this.getHeroX() - 52);
      this.spawnParticles(castleX, BALANCE.BATTLE_LANE_TOP + 24, '#ffd63b', 16, 150, 'star');
      this.spawnFloatingText(castleX + 26, BALANCE.BATTLE_LANE_TOP + 20, 'TEMP. MÁXIMA! ★', '#ffd63b', 1.2);
      if (!this.onboardingState.active && !this.save.seenTips?.ultimate_ready) {
        this.triggerMechanicTip('ultimate_ready');
      }
    }
  }

  private cycleHeroControlModeByGesture(): void {
    if (this.screenState !== 'playing') return;
    const nextMode = cycleHeroControlMode(this.getHeroControlMode());
    audioEngine.unlock();
    audioEngine.playUiToggle(nextMode !== 'auto');
    const label =
      nextMode === 'auto'
        ? 'Heroína: Auto'
        : nextMode === 'assisted'
          ? 'Heroína: Assistido'
          : 'Heroína: Manual (+12%)';
    this.heroCallout = label;
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    this.heroSquashX = 1.14;
    this.heroSquashY = 0.88;
    const burstColor =
      nextMode === 'manual' ? '#ffd63b' : nextMode === 'assisted' ? '#ff4f9a' : '#45d9b8';
    this.spawnParticles(this.getHeroX(), this.heroY, burstColor, 10, 125, 'star');
    gameBus.emit('settings:patch', { heroControlMode: nextMode });
  }

  private toggleCannonAutoFireByGesture(): void {
    if (this.screenState !== 'playing') return;
    const nextAuto = !this.save.settings.autoFire;
    audioEngine.unlock();
    audioEngine.playUiToggle(nextAuto);
    this.cannonSquash = 1.18;
    const label = nextAuto ? 'Canhão: Auto' : 'Canhão: Manual';
    this.spawnParticles(
      this.cannonX,
      BALANCE.CANNON_Y - 12,
      nextAuto ? '#ff5ca8' : '#38bdf8',
      10,
      125,
      'star'
    );
    this.spawnFloatingText(
      this.cannonX,
      BALANCE.CANNON_Y - 46,
      label,
      nextAuto ? '#ff85b3' : '#38bdf8',
      1.05
    );
    gameBus.emit('settings:patch', { autoFire: nextAuto });
  }

  triggerUltimate(): void {
    if (!this.isUltimateAvailable()) return;

    this.ultimateUsed = true;
    this.ultimateTemp = 0;
    this.heroShotStyle = 'special';
    this.heroShotDuration = 0.36;
    this.heroShotTimer = 0.36;
    this.heroRecoil = 1.2;
    this.heroSquashX = 0.85;
    this.heroSquashY = 1.18;
    this.heroMuzzleFlash = 1.25;
    this.heroCallout = 'Chuva de Estrelas!';
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    this.triggerShake(5, 0.2);
    this.triggerFlash('#ffe66d', 0.35);
    audioEngine.playComboMilestone();

    const activeLaneYs = this.getActiveLaneYs();
    for (let i = 0; i < 9; i++) {
      const laneY = activeLaneYs[i % activeLaneYs.length] ?? BALANCE.HERO_Y;
      const spreadY = (i - 4) * 5;
      this.spawnHeroBattleProjectile(
        this.getHeroX() + 22,
        laneY,
        CANDIES.estrela_acucar.speed * this.getArenaSpeedScale(),
        spreadY * 2.2,
        'estrela_acucar',
        1.25
      );
    }

    this.applyOnboardingEvent({ type: 'ultimate_triggered' });
    if (this.activeTip?.id === 'ultimate_ready') {
      this.dismissMechanicTip();
    }
  }

  triggerManualFireBurst(): void {
    if (this.screenState !== 'playing' || this.pendingVictory !== null) return;
    audioEngine.unlock();
    this.idleTime = 0;
    if (!this.save.settings.autoFire) {
      this.usedManualCannonInRun = true;
    }
    if (this.cannonAmmoReserve > 0) {
      this.cannonSalvoRemaining += this.cannonAmmoReserve;
      this.cannonAmmoReserve = 0;
      this.cannonChargeProgress = 0;
      this.cannonSalvoCooldown = 0;
      this.emitHudSnapshot(true);
    } else if (this.fireCooldown <= 0) {
      this.cannonSalvoRemaining = Math.max(1, this.cannonSalvoRemaining);
      this.cannonSalvoCooldown = 0;
    }
  }

  triggerHeroManualShot(): void {
    if (this.screenState !== 'playing' || this.pendingVictory !== null) return;
    if (this.getHeroControlMode() !== 'manual') return;
    audioEngine.unlock();
    this.idleTime = 0;
    this.usedManualCannonInRun = true;
    this.heroManualShotQueued = true;
    // Allow rapid clicking/tapping to fire faster bursts down to the tap floor
    if (this.heroBurstCooldown > BALANCE.HERO_MANUAL_TAP_COOLDOWN_SEC) {
      this.heroBurstCooldown = BALANCE.HERO_MANUAL_TAP_COOLDOWN_SEC;
    }
    if (this.activeTip?.id === 'hero_manual') {
      this.dismissMechanicTip();
    }
  }

  setHeroManualFireHeld(held: boolean): void {
    this.heroManualFireHeld = held && this.getHeroControlMode() === 'manual';
    if (this.heroManualFireHeld) {
      this.triggerHeroManualShot();
    }
  }

  stepHeroLane(direction: -1 | 1): void {
    if (this.screenState !== 'playing') return;
    if (this.getLaneCount() <= 1) return;
    if (this.getHeroControlMode() === 'auto') {
      const waitingLaneTip =
        (this.onboardingState.active && this.onboardingState.step === 'move_hero') ||
        this.activeTip?.id === 'lane_switch';
      if (waitingLaneTip) {
        gameBus.emit('settings:patch', { heroControlMode: 'assisted' });
      } else {
        this.heroCallout = 'Auto ativo';
        this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
        return;
      }
    }
    const laneYs = this.getActiveLaneYs();
    const nextLane = stepHeroLane(this.heroY, this.heroManualLane, direction, laneYs);
    this.setHeroLane(nextLane);
  }

  setHeroLane(laneIndex: number | null): void {
    if (this.screenState !== 'playing') return;
    let mode = this.getHeroControlMode();
    if (mode === 'auto') {
      const waitingLaneTip =
        (this.onboardingState.active && this.onboardingState.step === 'move_hero') ||
        this.activeTip?.id === 'lane_switch';
      if (waitingLaneTip) {
        mode = 'assisted';
        gameBus.emit('settings:patch', { heroControlMode: 'assisted' });
      } else {
        this.heroCallout = 'Auto ativo';
        this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
        return;
      }
    }
    this.idleTime = 0;
    const laneYs = this.getActiveLaneYs();
    const clamped =
      laneIndex === null
        ? mode === 'manual'
          ? nearestLaneIndex(this.heroY, laneYs)
          : null
        : Math.max(0, Math.min(laneYs.length - 1, Math.round(laneIndex)));
    const changed = clamped !== this.heroManualLane;
    this.heroManualLane = clamped;
    const returnDelaySec = computeAssistedReturnDelaySec(this.mode);
    this.heroManualReturnTimer =
      mode === 'assisted' && clamped !== null ? returnDelaySec : 0;
    if (changed) {
      this.heroSquashX = 0.9;
      this.heroSquashY = 1.12;
      if (clamped !== null) {
        this.applyOnboardingEvent({ type: 'hero_lane_changed' });
        if (this.activeTip?.id === 'lane_switch') {
          this.dismissMechanicTip();
        }
        const targetLaneY = laneYs[clamped] ?? laneYs[0] ?? BALANCE.HERO_Y;
        const deltaY = targetLaneY - this.heroY;
        if (Math.abs(deltaY) >= computeLaneJumpThreshold(laneYs)) {
          this.heroJumpDir = deltaY < 0 ? -1 : 1;
          this.heroJumpStartY = this.heroY;
          this.heroJumpEndY = targetLaneY;
          this.heroJumpDuration = computeLaneJumpDurationSec(deltaY, laneYs);
          this.heroJumpTimer = this.heroJumpDuration;
          this.heroJumpProgress = 0;
          this.heroJumpCooldown = 0.14;
        }
      }
    }
    this.emitHudSnapshot(true);
  }

  private getBattleLeft(): number {
    return -((this.logicalViewWidth - BALANCE.LOGICAL_WIDTH) / 2);
  }

  private getBattleRight(): number {
    return this.logicalViewWidth - (this.logicalViewWidth - BALANCE.LOGICAL_WIDTH) / 2;
  }

  private getHeroX(): number {
    return Math.round(this.getBattleLeft() + BALANCE.HERO_X);
  }

  private getEnemySpawnX(): number {
    return Math.round(this.getBattleRight() - (BALANCE.LOGICAL_WIDTH - BALANCE.ENEMY_SPAWN_X));
  }

  private getDangerLineX(): number {
    return this.getHeroX() + (BALANCE.DANGER_LINE_X - BALANCE.HERO_X);
  }

  private getArenaSpeedScale(): number {
    const ratio = Math.max(1, (this.getBattleRight() - this.getBattleLeft()) / BALANCE.LOGICAL_WIDTH);
    return 1 + (ratio - 1) * 0.4;
  }

  private syncStrawRoutesToHeroX(): void {
    const hx = this.getHeroX();
    for (const key of ['left', 'center', 'right'] as const) {
      const pts = this.strawRoutes[key]?.points;
      if (pts && pts.length >= 4) {
        pts[2].x = hx;
        pts[3].x = hx;
      }
    }
  }

  private getLogicalFrame(): { viewTop: number; viewHeight: number } {
    if (this.screenState === 'title' || this.screenState === 'boot') {
      return { viewTop: 0, viewHeight: BALANCE.LOGICAL_HEIGHT };
    }
    return { viewTop: 74, viewHeight: 784 };
  }

  private resizeCanvas(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));

    const { viewHeight } = this.getLogicalFrame();
    const baseScale = Math.min(w / BALANCE.LOGICAL_WIDTH, h / viewHeight);
    this.logicalViewWidth = Math.max(BALANCE.LOGICAL_WIDTH, w / baseScale);
    this.logicalViewHeight = Math.max(viewHeight, h / baseScale);
    this.syncStrawRoutesToHeroX();
    const spawnX = this.getEnemySpawnX();
    const heroSafeX = this.getHeroX() + 34;
    for (let i = 0; i < this.laneTaintFrontX.length; i++) {
      this.laneTaintFrontX[i] =
        this.screenState === 'playing'
          ? Math.max(heroSafeX, Math.min(spawnX, this.laneTaintFrontX[i]))
          : spawnX;
    }

    const { width: targetW, height: targetH } = computeCanvasBackingSize({
      cssWidth: w,
      cssHeight: h,
      devicePixelRatio: window.devicePixelRatio || 1,
      isSoftwareRenderer: this.isSoftwareRenderer,
    });
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.skyCacheKey = '';
      this.dirtyStaticFrame = true;
    }
    if (this.bgCandies.length > 0) {
      this.renderFrame();
    }
  }

  private screenToRawLogicalX(clientX: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const normX = (clientX - rect.left) / Math.max(1, rect.width);
    const worldX = normX * this.logicalViewWidth;
    const laneOffsetX = (this.logicalViewWidth - BALANCE.LOGICAL_WIDTH) / 2;
    return worldX - laneOffsetX;
  }

  private screenToLogicalX(clientX: number): number {
    const laneX = this.screenToRawLogicalX(clientX);
    return Math.max(BALANCE.CANNON_MIN_X, Math.min(BALANCE.CANNON_MAX_X, laneX));
  }

  private screenToLogicalY(clientY: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const normY = (clientY - rect.top) / Math.max(1, rect.height);
    const worldY = normY * this.logicalViewHeight;
    const { viewTop, viewHeight } = this.getLogicalFrame();
    const laneOffsetY = (this.logicalViewHeight - viewHeight) * 0.45 - viewTop;
    return worldY - laneOffsetY;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screenState !== 'playing' || this.storyPaused) return;
    this.idleTime = 0;
    this.keysDown.add(e.code);

    if (e.code === 'KeyW' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (!e.repeat) {
        this.stepHeroLane(-1);
      }
      return;
    }

    if (e.code === 'KeyS' || e.code === 'ArrowDown') {
      e.preventDefault();
      if (!e.repeat) {
        this.stepHeroLane(1);
      }
      return;
    }

    if (e.code === 'KeyC' && !e.repeat) {
      if (this.getHeroControlMode() === 'assisted') {
        this.setHeroLane(null);
      }
      return;
    }

    if (e.code === this.save.settings.keyFire || e.code === 'Space') {
      const heroManual = this.getHeroControlMode() === 'manual';
      const cannonManual = !this.save.settings.autoFire;
      if (heroManual || cannonManual) {
        e.preventDefault();
        if (!e.repeat) {
          if (heroManual) this.triggerHeroManualShot();
          if (cannonManual) this.triggerManualFireBurst();
        }
      }
      return;
    }

    if (e.code === 'Tab') {
      e.preventDefault();
      if (!e.repeat) {
        this.swapActiveCandySlot();
      }
      return;
    }

    if (e.code === this.save.settings.keyUltimate || e.code === 'KeyQ') {
      this.triggerUltimate();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private getTouchCentroid(): { x: number; y: number } | null {
    if (this.activeTouchPointers.size < 2) return null;
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    for (const pt of this.activeTouchPointers.values()) {
      sumX += pt.clientX;
      sumY += pt.clientY;
      count += 1;
      if (count === 2) break;
    }
    return count === 2 ? { x: sumX / 2, y: sumY / 2 } : null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.screenState !== 'playing' || this.storyPaused) return;
    audioEngine.unlock();
    this.idleTime = 0;

    if (e.pointerType !== 'mouse') {
      this.activeTouchPointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
      if (this.activeTouchPointers.size >= 2) {
        this.pointerHeroTapPending = false;
        this.pointerHeroTapId = null;
        this.pointerHeroBridgeActive = false;
        this.gestureActive = false;
        this.gesturePointerId = null;
        this.gestureMode = 'undecided';
        this.setHeroManualFireHeld(false);
        const centroid = this.getTouchCentroid();
        if (centroid && !this.twoFingerGestureActive) {
          this.twoFingerGestureActive = true;
          this.twoFingerTriggered = false;
          this.twoFingerStartCentroidX = centroid.x;
          this.twoFingerStartCentroidY = centroid.y;
          this.twoFingerMaxMove = 0;
        }
        return;
      }
    }

    const rawX = this.screenToRawLogicalX(e.clientX);
    const logicalY = this.screenToLogicalY(e.clientY);
    const heroX = this.getHeroX();

    if (this.isUltimateAvailable() && isUltimateCrestTap(rawX, logicalY, heroX, this.getBattleLeft())) {
      this.triggerUltimate();
      return;
    }

    const battlePt = screenToBattle(rawX, logicalY);
    const heroPt = isHeroDirectTap(battlePt.x, battlePt.y, heroX, this.heroY);
    const onIsoBridge =
      battlePt.y >= BALANCE.BATTLE_LANE_TOP - 28 && battlePt.y <= BALANCE.BATTLE_LANE_BOTTOM + 18;
    if (onIsoBridge || (logicalY >= BALANCE.BATTLE_LANE_TOP - 22 && logicalY <= BALANCE.BATTLE_LANE_BOTTOM + 18 && battlePt.y <= BALANCE.BATTLE_LANE_BOTTOM + 36)) {
      if (heroPt) {
        this.pointerHeroTapPending = true;
        this.pointerHeroTapId = e.pointerId;
        this.pointerHeroTapStartX = e.clientX;
        this.pointerHeroTapStartY = e.clientY;
        return;
      }

      const mode = this.getHeroControlMode();
      const waitingLaneTip =
        (this.onboardingState.active && this.onboardingState.step === 'move_hero') ||
        this.activeTip?.id === 'lane_switch';
      if (mode === 'auto' && !waitingLaneTip) {
        this.heroCallout = 'Toque na Jujuba p/ trocar modo!';
        this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
        return;
      }
      const laneYs = this.getActiveLaneYs();
      const clickedLane = pickLaneFromLogicalY(battlePt.y, laneYs);
      const currentLane = this.heroManualLane ?? nearestLaneIndex(this.heroY, laneYs);
      this.pointerHeroBridgeActive = true;
      if (mode === 'manual' && clickedLane === currentLane) {
        this.setHeroManualFireHeld(true);
      } else {
        this.setHeroLane(clickedLane);
      }
      return;
    }

    this.gestureActive = true;
    this.gesturePointerId = e.pointerId;
    this.gestureStartX = e.clientX;
    this.gestureStartY = e.clientY;
    this.gestureAnchorY = e.clientY;
    this.gestureMovedPx = 0;
    this.gestureMode = 'undecided';
    if (this.save.settings.autoFire) {
      this.pointerTargetX = this.screenToLogicalX(e.clientX);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.screenState !== 'playing' || this.storyPaused) return;
    if (e.pointerType !== 'mouse' && this.activeTouchPointers.has(e.pointerId)) {
      this.activeTouchPointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
      if (this.twoFingerGestureActive) {
        if (this.activeTouchPointers.size >= 2) {
          const centroid = this.getTouchCentroid();
          if (centroid) {
            const dist = Math.hypot(
              centroid.x - this.twoFingerStartCentroidX,
              centroid.y - this.twoFingerStartCentroidY
            );
            this.twoFingerMaxMove = Math.max(this.twoFingerMaxMove, dist);
            const action = classifyTwoFingerMove(
              this.twoFingerStartCentroidX,
              this.twoFingerStartCentroidY,
              centroid.x,
              centroid.y,
              this.twoFingerTriggered
            );
            if (action === 'cannon_toggle') {
              this.twoFingerTriggered = true;
              this.toggleCannonAutoFireByGesture();
            }
          }
        }
        return;
      }
    }

    if (this.pointerHeroTapPending && (this.pointerHeroTapId === null || e.pointerId === this.pointerHeroTapId)) {
      const moved = Math.hypot(e.clientX - this.pointerHeroTapStartX, e.clientY - this.pointerHeroTapStartY);
      if (moved > 14) {
        this.pointerHeroTapPending = false;
        this.pointerHeroTapId = null;
        if (this.getHeroControlMode() !== 'auto') {
          this.pointerHeroBridgeActive = true;
          const battlePt = screenToBattle(this.screenToRawLogicalX(e.clientX), this.screenToLogicalY(e.clientY));
          this.setHeroLane(pickLaneFromLogicalY(battlePt.y, this.getActiveLaneYs()));
        }
      }
      return;
    }

    if (this.pointerHeroBridgeActive) {
      this.idleTime = 0;
      const battlePt = screenToBattle(this.screenToRawLogicalX(e.clientX), this.screenToLogicalY(e.clientY));
      this.setHeroLane(pickLaneFromLogicalY(battlePt.y, this.getActiveLaneYs()));
      return;
    }

    if (this.gestureActive && (this.gesturePointerId === null || e.pointerId === this.gesturePointerId)) {
      this.idleTime = 0;
      const dxTotal = e.clientX - this.gestureStartX;
      const dyTotal = e.clientY - this.gestureStartY;
      this.gestureMovedPx = Math.max(this.gestureMovedPx, Math.hypot(dxTotal, dyTotal));

      if (this.gestureMode === 'undecided') {
        if (Math.abs(dyTotal) >= 24 && Math.abs(dyTotal) > Math.abs(dxTotal) * 1.25) {
          this.gestureMode = 'hero_swipe';
        } else if (Math.abs(dxTotal) >= 12) {
          this.gestureMode = 'cannon';
          this.pointerTargetX = this.screenToLogicalX(e.clientX);
        }
      }

      if (this.gestureMode === 'hero_swipe') {
        const dyAnchor = e.clientY - this.gestureAnchorY;
        if (Math.abs(dyAnchor) >= 28) {
          this.stepHeroLane(dyAnchor < 0 ? -1 : 1);
          this.gestureAnchorY = e.clientY;
        }
        return;
      }

      if (this.gestureMode === 'cannon') {
        this.pointerTargetX = this.screenToLogicalX(e.clientX);
        return;
      }
    }

    if (e.pointerType === 'mouse' && !this.gestureActive) {
      this.idleTime = 0;
      this.pointerTargetX = this.screenToLogicalX(e.clientX);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activeTouchPointers.delete(e.pointerId);

    if (this.twoFingerGestureActive) {
      if (e.type !== 'pointercancel') {
        const releaseAction = classifyTwoFingerRelease(
          this.twoFingerMaxMove,
          this.twoFingerTriggered,
          this.isUltimateAvailable()
        );
        if (releaseAction === 'ultimate') {
          this.twoFingerTriggered = true;
          this.triggerUltimate();
        }
      }
      if (this.activeTouchPointers.size === 0) {
        this.twoFingerGestureActive = false;
        this.twoFingerTriggered = false;
        this.twoFingerMaxMove = 0;
      }
      this.pointerHeroBridgeActive = false;
      this.setHeroManualFireHeld(false);
      this.gestureActive = false;
      this.gesturePointerId = null;
      this.gestureMode = 'undecided';
      return;
    }

    if (this.pointerHeroTapPending && (this.pointerHeroTapId === null || e.pointerId === this.pointerHeroTapId)) {
      this.pointerHeroTapPending = false;
      this.pointerHeroTapId = null;
      if (e.type !== 'pointercancel') {
        this.cycleHeroControlModeByGesture();
      }
      return;
    }

    if (this.gestureActive && (this.gesturePointerId === null || e.pointerId === this.gesturePointerId)) {
      const wasTap = this.gestureMode !== 'hero_swipe' && this.gestureMovedPx < 16 && e.type !== 'pointercancel';
      if (wasTap) {
        this.pointerTargetX = this.screenToLogicalX(e.clientX);
        if (!this.save.settings.autoFire) {
          this.triggerManualFireBurst();
        }
      }
    }

    this.pointerHeroBridgeActive = false;
    this.setHeroManualFireHeld(false);
    this.gestureActive = false;
    this.gesturePointerId = null;
    this.gestureMode = 'undecided';
  };

  private clearHeldInputs = (): void => {
    this.keysDown.clear();
    this.activeTouchPointers.clear();
    this.twoFingerGestureActive = false;
    this.twoFingerTriggered = false;
    this.twoFingerMaxMove = 0;
    this.pointerHeroTapPending = false;
    this.pointerHeroTapId = null;
    this.pointerHeroBridgeActive = false;
    this.heroManualFireHeld = false;
    this.heroManualShotQueued = false;
    this.pointerTargetX = null;
    this.gestureActive = false;
    this.gesturePointerId = null;
    this.gestureMode = 'undecided';
  };

  private handleWindowResize = (): void => {
    this.resizeCanvas();
  };

  private bindInputListeners(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clearHeldInputs);
    window.addEventListener('resize', this.handleWindowResize);
    document.addEventListener('visibilitychange', this.clearHeldInputs);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clearHeldInputs);
    window.removeEventListener('resize', this.handleWindowResize);
    document.removeEventListener('visibilitychange', this.clearHeldInputs);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    audioEngine.stopMusic();
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), BALANCE.MAX_FRAME_DT);

      if (rawDt > 0) {
        const instantFps = Math.min(144, 1 / rawDt);
        this.fpsSamples.push(instantFps);
        if (this.fpsSamples.length > 30) {
          this.fpsSamples.shift();
          const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
          this.currentFps = Math.round(avg);
          this.renderScale = avg < BALANCE.FPS_LOW_THRESHOLD ? 0.75 : 1.0;
        }
      }

      this.updateFrame(dt);
      const isStaticModal =
        this.screenState === 'paused' ||
        this.screenState === 'gameover' ||
        this.storyPaused ||
        this.modalPaused;
      if (!isStaticModal || this.dirtyStaticFrame) {
        this.renderFrame();
        this.dirtyStaticFrame = false;
      }

      if (isStaticModal) {
        this.timeoutId = window.setTimeout(() => {
          this.rafId = requestAnimationFrame(tick);
        }, 120);
      } else if (this.isSoftwareRenderer) {
        this.timeoutId = window.setTimeout(() => {
          this.rafId = requestAnimationFrame(tick);
        }, 28);
      } else {
        this.rafId = requestAnimationFrame(tick);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updateFrame(dt: number): void {
    this.updateBgCandies(dt);

    if (this.heroBlinkTimer > 0) {
      this.heroBlinkTimer -= dt;
    } else {
      this.heroBlinkTimer = 2.4 + Math.random() * 2.5;
    }

    if (this.screenState !== 'playing' || this.storyPaused) {
      this.simTime += dt * 0.45;
      return;
    }

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);
    if (this.chromaticTimer > 0) this.chromaticTimer = Math.max(0, this.chromaticTimer - dt);
    if (this.zoomPulseTimer > 0) this.zoomPulseTimer = Math.max(0, this.zoomPulseTimer - dt);
    if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt * 6.5);
    if (this.heroMuzzleFlash > 0) this.heroMuzzleFlash = Math.max(0, this.heroMuzzleFlash - dt * 7);
    if (this.heroHurtTimer > 0) this.heroHurtTimer = Math.max(0, this.heroHurtTimer - dt);
    if (this.heroShotTimer > 0) this.heroShotTimer = Math.max(0, this.heroShotTimer - dt);
    if (this.bonusCelebrateTimer > 0) this.bonusCelebrateTimer = Math.max(0, this.bonusCelebrateTimer - dt);
    if (this.heroCalloutTimer > 0) {
      this.heroCalloutTimer = Math.max(0, this.heroCalloutTimer - dt);
      if (this.heroCalloutTimer <= 0) this.heroCallout = '';
    }
    if (this.dangerNoticeTimer > 0) this.dangerNoticeTimer = Math.max(0, this.dangerNoticeTimer - dt);
    if (this.breakHintTimer > 0) this.breakHintTimer = Math.max(0, this.breakHintTimer - dt);
    if (this.portalHitFlash > 0) this.portalHitFlash = Math.max(0, this.portalHitFlash - dt);
    for (const k of ['left', 'center', 'right'] as const) {
      if (this.strawPulse[k] > 0) this.strawPulse[k] = Math.max(0, this.strawPulse[k] - dt * 2.4);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
      timeScale = 0.3;
    }

    this.accumulator += dt * timeScale;
    let steps = 0;
    while (this.accumulator >= BALANCE.FIXED_DT && steps < 4) {
      this.fixedStep(BALANCE.FIXED_DT);
      this.accumulator -= BALANCE.FIXED_DT;
      steps += 1;
    }

    this.emitHudSnapshot(false);
  }

  private updateBgCandies(dt: number): void {
    const spanW = Math.max(BALANCE.LOGICAL_WIDTH, this.logicalViewWidth);
    const spanH = Math.max(BALANCE.LOGICAL_HEIGHT, this.logicalViewHeight);
    for (const c of this.bgCandies) {
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.rot += c.vRot * dt;
      if (c.y > spanH + 28) {
        c.y = -28;
        c.x = Math.random() * spanW;
      }
      if (c.x < -28) c.x = spanW + 28;
      if (c.x > spanW + 28) c.x = -28;
    }
  }

  private fixedStep(dt: number): void {
    this.simTime += dt;
    this.idleTime += dt;

    if (this.pendingVictory !== null) {
      this.endDelayTimer -= dt;
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.endDelayTimer <= 0) {
        const win = this.pendingVictory;
        this.pendingVictory = null;
        this.finalizeRun(win);
      }
      return;
    }

    const tipPaused = this.isTipBattlePaused();

    if (!tipPaused) {
      const dangerNow = this.enemies.some((e) => e.active && !e.dying && e.x <= this.getDangerLineX());
      if (dangerNow && !this.wasInDanger) {
        this.dangerNoticeTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
      }
      this.wasInDanger = dangerNow;

      const regenRank = this.save.evolutionRanks['gor_regen'] ?? 0;
      if (regenRank > 0 && this.heroHp < this.heroMaxHp) {
        this.heroRegenTimer += dt;
        const threshold = regenRank >= 2 ? 25 : 35;
        if (this.heroRegenTimer >= threshold) {
          this.heroRegenTimer = 0;
          this.heroHp += 1;
          this.spawnFloatingText(this.getHeroX(), this.heroY - 32, '+1 ♥', '#ff82b8', 1.1);
        }
      }

      this.chargeUltimateTemp(ULTIMATE_TEMP_PASSIVE_PER_SEC * dt);
    }

    if (this.onboardingState.active) {
      this.applyOnboardingEvent({ type: 'tick', dt });
    }
    if (this.activeTipTimer > 0) {
      this.activeTipTimer = Math.max(0, this.activeTipTimer - dt);
      if (this.activeTipTimer <= 0 && this.activeTip) {
        this.activeTip = null;
        this.emitOnboardingUpdate(false);
      }
    }

    if (!tipPaused) {
      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
        }
      }

      const prevMode = this.activeFireMode;
      const steppedMode = stepFireModeBonusTimer(this.activeFireMode, this.fireModeTimer, dt);
      this.activeFireMode = steppedMode.activeMode;
      this.fireModeTimer = steppedMode.remainingSec;
      if (prevMode !== 'cadenciado' && this.activeFireMode === 'cadenciado') {
        this.fireModeMaxTimer = 0;
        this.spawnFloatingText(this.getHeroX() + 18, this.heroY - 34, 'Modo Cadenciado', '#ffe0ed', 0.9);
      }
    }

    this.updateCannon(dt);
    this.updateGatesLocksBumpers(dt);
    this.updateAmmoFeeds(dt);
    this.updateHeroTracking(dt);
    if (!tipPaused || this.activeTip?.id === 'hero_manual') {
      this.updateHeroBurst(dt);
    }
    if (!tipPaused) {
      this.updateFireModePickups(dt);
      this.updateLaneHazards(dt);
      this.updateWavesAndSpawns(dt);
    }
    this.updateProjectiles(dt);
    if (!tipPaused) {
      this.updatePuddles(dt);
      this.updateEnemies(dt);
      this.updateLaneTaints(dt);
      this.updateVitamins(dt);
    }
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
  }

  private updateLaneTaints(dt: number): void {
    const heroSafeX = this.getHeroX() + 34;
    const spawnX = this.getEnemySpawnX();
    const lanes = this.laneXsCache;
    const laneYs = this.getActiveLaneYs();
    const laneCount = this.getLaneCount();
    for (let i = 0; i < lanes.length; i++) {
      lanes[i].length = 0;
    }
    for (const e of this.enemies) {
      if (!e.active || e.dying) continue;
      const laneIdx = nearestLaneIndex(e.y, laneYs);
      lanes[laneIdx]?.push(e.x);
    }
    const finalSweepReady =
      this.waveIndex >= this.stage.wavesCount &&
      this.waveSquadsRemaining === 0 &&
      !this.hasActiveEnemiesOnScreen();
    const baseRecovery =
      this.stage.objectiveKind === 'purify_bridge'
        ? finalSweepReady
          ? 210
          : 24
        : 155;
    const recoverySpeed = baseRecovery * this.getArenaSpeedScale();
    for (let i = 0; i < laneCount; i++) {
      this.laneTaintFrontX[i] = updateLaneTaintFront({
        currentFrontX: this.laneTaintFrontX[i] ?? spawnX,
        heroSafeX,
        spawnX,
        enemyXsInLane: lanes[i] ?? [],
        purifyImpulsePx: this.lanePurifyPulse[i] ?? 0,
        recoverySpeedPxPerSec: recoverySpeed,
        dt,
      });
      this.lanePurifyPulse[i] = 0;
    }
    for (let i = laneCount; i < this.laneTaintFrontX.length; i++) {
      this.laneTaintFrontX[i] = spawnX;
      this.lanePurifyPulse[i] = 0;
    }

    if (
      this.stage.objectiveKind === 'purify_bridge' &&
      this.pendingVictory === null &&
      this.waveIndex >= this.stage.wavesCount &&
      this.waveSquadsRemaining === 0 &&
      !this.hasActiveEnemiesOnScreen() &&
      this.getBridgePurityPct() >= 96
    ) {
      this.laneTaintFrontX = [spawnX, spawnX, spawnX, spawnX, spawnX];
      this.triggerStageVictory('Ponte purificada!');
    }
  }

  private getBridgePurityPct(): number {
    return computeBridgePurityPct(
      this.laneTaintFrontX,
      this.getHeroX() + 34,
      this.getEnemySpawnX(),
      this.getLaneCount()
    );
  }

  private triggerStageVictory(callout: string): void {
    if (this.pendingVictory !== null) return;
    this.hitstopTimer = BALANCE.HITSTOP_BOSS_KILL_SEC * 0.7;
    this.triggerFlash('#ffd63b', 0.45);
    this.triggerShake(5, 0.25);
    audioEngine.playBossDeath();
    this.heroCallout = callout;
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    this.pendingVictory = true;
    this.endDelayTimer = 0.8;
  }

  private addOvenCharge(gain: number, fxX: number, fxY: number): void {
    if (this.stage.objectiveKind !== 'charge_oven' || this.pendingVictory !== null) return;
    this.ovenCharge = Math.min(100, Number((this.ovenCharge + gain).toFixed(1)));
    this.spawnFloatingText(fxX, fxY, `+${Math.round(gain)}% Forno`, '#ffd63b', 0.9);
    if (this.ovenCharge >= 100) {
      this.ovenCharge = 100;
      for (const e of this.enemies) {
        if (e.active && !e.dying) {
          this.killEnemy(e, true);
        }
      }
      this.spawnParticles(BALANCE.LOGICAL_WIDTH / 2, BALANCE.HERO_Y, '#ffd63b', 28, 280, 'star');
      this.triggerStageVictory('Forno Real 100%!');
    }
  }

  private isHeroAirborne(): boolean {
    return isHeroAirborne(this.heroJumpTimer, this.heroJumpProgress);
  }

  private updateHeroTracking(dt: number): void {
    const laneCount = this.getLaneCount();
    const activeLaneYs = this.getActiveLaneYs();
    const defaultHeroY = activeLaneYs[getDefaultLaneIndex(laneCount)] ?? activeLaneYs[0] ?? BALANCE.HERO_Y;
    const prevManualLane = this.heroManualLane;
    const tracked = resolveHeroTrackingState({
      mode: this.getHeroControlMode(),
      heroY: this.heroY,
      currentManualLane: this.heroManualLane,
      returnTimerSec: this.heroManualReturnTimer,
      holdingLaneInput: this.pointerHeroBridgeActive || this.gestureMode === 'hero_swipe',
      dt,
      laneYs: activeLaneYs,
      returnDelaySec: computeAssistedReturnDelaySec(this.mode),
    });
    this.heroManualLane = tracked.heroManualLane;
    this.heroManualReturnTimer = tracked.returnTimerSec;
    if (prevManualLane !== null && this.heroManualLane === null) {
      this.emitHudSnapshot(true);
    }

    const isManual = this.heroManualLane !== null;
    if (!tracked.trackAutoTarget && isManual) {
      this.heroTargetY = activeLaneYs[this.heroManualLane!] ?? defaultHeroY;
    } else {
      let closest: Enemy | null = null;
      let closestX = Infinity;
      for (const e of this.enemies) {
        if (!e.active || e.dying) continue;
        if (e.x < closestX) {
          closestX = e.x;
          closest = e;
        }
      }
      this.heroTargetY = closest ? closest.y : defaultHeroY;
    }

    const jumpThreshold = computeLaneJumpThreshold(activeLaneYs);
    const diff = this.heroTargetY - this.heroY;
    if (Math.abs(diff) >= jumpThreshold && this.heroJumpTimer <= 0 && this.heroJumpCooldown <= 0) {
      this.heroJumpDir = diff < 0 ? -1 : 1;
      this.heroJumpStartY = this.heroY;
      this.heroJumpEndY = this.heroTargetY;
      this.heroJumpDuration = computeLaneJumpDurationSec(diff, activeLaneYs);
      this.heroJumpTimer = this.heroJumpDuration;
      this.heroJumpProgress = 0;
      this.heroJumpCooldown = 0.22;
    }

    const stiffness = isManual ? BALANCE.HERO_MANUAL_SPRING_STIFFNESS : BALANCE.HERO_SPRING_STIFFNESS;
    const damping = isManual ? BALANCE.HERO_MANUAL_SPRING_DAMPING : BALANCE.HERO_SPRING_DAMPING;
    const maxSpeed = isManual ? BALANCE.HERO_MANUAL_MAX_SPEED : BALANCE.HERO_MAX_SPEED;
    // Smooth critically-damped spring tracking across lanes
    const accel = diff * stiffness - this.heroVy * damping;
    this.heroVy += accel * dt;
    this.heroVy = Math.max(-maxSpeed, Math.min(maxSpeed, this.heroVy));
    this.heroY += this.heroVy * dt;
    const minLaneY = activeLaneYs[0] ?? BALANCE.LANE_YS[0];
    const maxLaneY = activeLaneYs[activeLaneYs.length - 1] ?? BALANCE.LANE_YS[2];
    if (this.heroY < minLaneY) {
      this.heroY = minLaneY;
      this.heroVy = Math.max(0, this.heroVy);
    } else if (this.heroY > maxLaneY) {
      this.heroY = maxLaneY;
      this.heroVy = Math.min(0, this.heroVy);
    }

    if (this.heroJumpTimer > 0) {
      const liveDiff = this.heroTargetY - this.heroY;
      if (Math.abs(liveDiff) >= jumpThreshold && Math.sign(liveDiff) !== this.heroJumpDir) {
        this.heroJumpDir = liveDiff < 0 ? -1 : 1;
        this.heroJumpStartY = this.heroY;
        this.heroJumpEndY = this.heroTargetY;
        this.heroJumpDuration = computeLaneJumpDurationSec(liveDiff, activeLaneYs);
        this.heroJumpTimer = this.heroJumpDuration;
        this.heroJumpProgress = 0;
      } else if (Math.sign(liveDiff) === this.heroJumpDir) {
        this.heroJumpEndY = this.heroTargetY;
      }

      this.heroJumpTimer = Math.max(0, this.heroJumpTimer - dt);
      const totalDist = Math.abs(this.heroJumpEndY - this.heroJumpStartY);
      const traveled =
        this.heroJumpDir < 0
          ? this.heroJumpStartY - this.heroY
          : this.heroY - this.heroJumpStartY;
      const distRatio = totalDist > 1 ? Math.max(0, Math.min(1, traveled / totalDist)) : 1;
      const timeRatio =
        this.heroJumpDuration > 0 ? 1 - this.heroJumpTimer / this.heroJumpDuration : 1;
      const remainingToTarget = Math.abs(this.heroJumpEndY - this.heroY);

      if (distRatio < 0.84 && remainingToTarget > 18) {
        // Stay in takeoff/airborne frames (cols 0..3) while physically crossing lanes
        this.heroJumpProgress = Math.max(Math.min(0.18, timeRatio * 1.4), distRatio * 0.78);
        if (
          this.heroJumpTimer < 0.08 &&
          Math.sign(liveDiff) === this.heroJumpDir &&
          Math.abs(this.heroVy) > 35
        ) {
          this.heroJumpTimer = 0.08;
        }
      } else {
        // Touchdown on destination lane: snap crisply into landing squash & recovery (cols 4..5)
        if (this.heroJumpTimer > 0.14) {
          this.heroJumpTimer = 0.14;
        }
        const landRatio = 1 - this.heroJumpTimer / 0.14;
        this.heroJumpProgress = Math.max(this.heroJumpProgress, 0.72 + landRatio * 0.28);
      }

      if (this.heroJumpTimer === 0) {
        this.heroJumpDir = 0;
        this.heroJumpProgress = 0;
      }
    }
    if (this.heroJumpCooldown > 0) {
      this.heroJumpCooldown = Math.max(0, this.heroJumpCooldown - dt);
    }

    const speed = Math.abs(this.heroVy);
    if (speed > 155) {
      this.heroMovePhase = (this.heroMovePhase + dt * (7.5 + speed * 0.016)) % 6;
    } else if (speed > 18) {
      this.heroMovePhase = (this.heroMovePhase + dt * (5.5 + speed * 0.024)) % 6;
    } else {
      this.heroMovePhase = 0;
    }

    // Smoothly spring hero squash/stretch, knockback, and tilt toward rest/motion lean
    this.heroSquashX += (1 - this.heroSquashX) * Math.min(1, dt * 11);
    this.heroSquashY += (1 - this.heroSquashY) * Math.min(1, dt * 11);
    this.heroHurtKnockback *= Math.exp(-8.5 * dt);

    const maxTilt = this.heroJumpTimer > 0 ? 0.05 : 0.16;
    let targetTilt = Math.max(-maxTilt, Math.min(maxTilt, this.heroVy * 0.0011));
    if (this.heroHurtTimer > 0) {
      const hurtNorm = this.heroHurtTimer / this.heroHurtDuration;
      targetTilt -= Math.sin(hurtNorm * Math.PI * 2.5) * 0.24 * hurtNorm;
    } else if (this.heroShotTimer > 0 && this.heroJumpTimer <= 0) {
      const shotNorm = this.heroShotTimer / this.heroShotDuration;
      if (this.heroShotStyle === 'heavy') {
        targetTilt -= Math.sin(shotNorm * Math.PI) * 0.16;
      } else if (this.heroShotStyle === 'special') {
        targetTilt += Math.sin(shotNorm * Math.PI) * 0.12;
      } else {
        targetTilt += Math.sin(shotNorm * Math.PI) * 0.07;
      }
    }
    this.heroTilt += (targetTilt - this.heroTilt) * Math.min(1, dt * 14);
  }

  private updateCannon(dt: number): void {
    let moveDir = 0;
    const leftPressed = this.keysDown.has(this.save.settings.keyLeft) || this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft');
    const rightPressed = this.keysDown.has(this.save.settings.keyRight) || this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight');

    if (leftPressed) moveDir -= 1;
    if (rightPressed) moveDir += 1;

    if (moveDir !== 0) {
      this.pointerTargetX = null;
      this.cannonVx += moveDir * BALANCE.CANNON_ACCEL * dt;
    } else if (this.pointerTargetX !== null) {
      const diff = this.pointerTargetX - this.cannonX;
      if (Math.abs(diff) > 2) {
        this.cannonVx += Math.sign(diff) * Math.min(Math.abs(diff) * 24, BALANCE.CANNON_ACCEL) * dt;
      } else {
        this.cannonVx *= Math.max(0, 1 - BALANCE.CANNON_FRICTION * dt);
      }
    } else {
      this.cannonVx *= Math.max(0, 1 - BALANCE.CANNON_FRICTION * dt);
    }

    const prevCannonX = this.cannonX;
    this.cannonVx = Math.max(-BALANCE.CANNON_MAX_SPEED, Math.min(BALANCE.CANNON_MAX_SPEED, this.cannonVx));
    this.cannonX += this.cannonVx * dt;
    if (this.cannonX < BALANCE.CANNON_MIN_X) {
      this.cannonX = BALANCE.CANNON_MIN_X;
      this.cannonVx = 0;
    }
    if (this.cannonX > BALANCE.CANNON_MAX_X) {
      this.cannonX = BALANCE.CANNON_MAX_X;
      this.cannonVx = 0;
    }

    const waitingCannonAim =
      this.onboardingState.active && this.onboardingState.step === 'aim_cannon';
    if (waitingCannonAim && (moveDir !== 0 || this.pointerTargetX !== null)) {
      this.onboardingCannonAimMovedPx += Math.abs(this.cannonX - prevCannonX);
      if (this.onboardingCannonAimMovedPx >= 22) {
        this.applyOnboardingEvent({ type: 'cannon_aimed' });
      }
    }

    this.cannonRecoil = Math.max(0, this.cannonRecoil - BALANCE.CANNON_RECOIL_DECAY * dt);
    this.cannonSquash += (1 - this.cannonSquash) * Math.min(1, dt * 13);
    this.heroRecoil = Math.max(0, this.heroRecoil - 7.5 * dt);

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }
    if (this.cannonSalvoCooldown > 0) {
      this.cannonSalvoCooldown = Math.max(0, this.cannonSalvoCooldown - dt);
    }

    const candy = CANDIES[this.getActiveCandyId()] ?? CANDIES.jujuba;
    const cadenceRank = this.save.evolutionRanks['doc_cadence'] ?? 0;
    const cooldown = candy.cooldownSec * Math.pow(0.92, cadenceRank);
    const caps = computeStorageCapacities(this.save.evolutionRanks);

    if (this.cannonSalvoRemaining > 0 && this.pendingVictory === null) {
      if (this.cannonSalvoCooldown <= 0) {
        this.fireCannonShotNow(BALANCE.CANNON_MANUAL_SALVO_INTERVAL_SEC);
        this.cannonSalvoRemaining -= 1;
        this.cannonSalvoCooldown = BALANCE.CANNON_MANUAL_SALVO_INTERVAL_SEC;
      }
      return;
    }

    if (this.save.settings.autoFire) {
      if (!waitingCannonAim) {
        this.tryFireCannon();
      }
    } else if (this.pendingVictory === null) {
      const charged = advanceCannonManualCharge(
        this.cannonAmmoReserve,
        this.cannonChargeProgress,
        caps.cannonMax,
        cooldown,
        caps.manualChargeRateMult,
        dt
      );
      this.cannonAmmoReserve = charged.reserveCount;
      this.cannonChargeProgress = charged.chargeProgress;

      // Holding keyFire/Space in manual mode releases shots continuously once accumulated
      const manualKeyHeld = this.keysDown.has(this.save.settings.keyFire) || this.keysDown.has('Space');
      if (manualKeyHeld && this.cannonAmmoReserve > 0) {
        this.triggerManualFireBurst();
      }
    }
  }

  private tryFireCannon(): void {
    if (this.fireCooldown > 0 || this.pendingVictory !== null) return;
    const candy = CANDIES[this.getActiveCandyId()] ?? CANDIES.jujuba;
    const cadenceRank = this.save.evolutionRanks['doc_cadence'] ?? 0;
    const cooldown = candy.cooldownSec * Math.pow(0.92, cadenceRank);
    this.fireCannonShotNow(cooldown);
  }

  private fireCannonShotNow(nextCooldownSec: number): void {
    if (this.pendingVictory !== null) return;
    const candy = CANDIES[this.getActiveCandyId()] ?? CANDIES.jujuba;
    this.fireCooldown = nextCooldownSec;

    const corridor: 'left' | 'center' | 'right' =
      this.cannonX < CHAMBER_GEOMETRY.LEFT_WALL_X
        ? 'left'
        : this.cannonX > CHAMBER_GEOMETRY.RIGHT_WALL_X + CHAMBER_GEOMETRY.WALL_W
          ? 'right'
          : 'center';

    this.spawnAmmoFeed(
      'rising',
      corridor,
      this.cannonX,
      BALANCE.CANNON_Y - 22,
      this.cannonVx * 0.025,
      -315,
      candy.id,
      1.0,
      9999,
      1,
      0,
      1,
      false
    );

    this.candiesFired += 1;
    this.cannonRecoil = 1;
    this.cannonSquash = 1.18;
    this.muzzleFlash = 1;
    audioEngine.playShoot(candy.id);
    this.spawnParticles(this.cannonX, BALANCE.CANNON_Y - 30, candy.rimColor, 2, 72, 'circle');
  }

  private spawnAmmoFeed(
    stage: 'rising' | 'pipe_straw' | 'long_arc',
    corridor: 'left' | 'center' | 'right',
    x: number,
    y: number,
    vx: number,
    vy: number,
    candyId: CandyId,
    damageMult: number,
    minGateY: number,
    shotClones: number,
    spreadIndex: number,
    spreadCount: number,
    fromMultiplier: boolean
  ): void {
    const def = CANDIES[candyId];
    for (let attempt = 0; attempt < this.ammoFeeds.length; attempt++) {
      const idx = (this.ammoCursor + attempt) % this.ammoFeeds.length;
      const a = this.ammoFeeds[idx];
      if (!a.active) {
        this.ammoCursor = (idx + 1) % this.ammoFeeds.length;
        a.active = true;
        a.stage = stage;
        a.corridor = corridor;
        a.x = x;
        a.y = y;
        a.vx = vx;
        a.vy = vy;
        a.startX = x;
        a.startY = y;
        a.t = 0;
        a.candyId = candyId;
        a.damageMult = damageMult;
        a.radius = def.radius;
        a.minGateY = minGateY;
        a.shotClones = shotClones;
        a.spreadIndex = spreadIndex;
        a.spreadCount = spreadCount;
        a.fromMultiplier = fromMultiplier;
        a.splitBoostTimer = fromMultiplier ? 0.28 : 0;
        a.baffleCooldownId = '';
        a.baffleCooldownTimer = 0;
        a.feedAge = 0;

        if (stage === 'pipe_straw') {
          a.duration = this.strawRoutes[corridor].travelDuration;
          a.ctrlX = x;
          a.ctrlY = y;
        } else if (stage === 'long_arc') {
          a.duration = BALANCE.AMMO_LONG_DURATION_SEC;
          a.ctrlX = x >= 320 ? 585 : 510;
          a.ctrlY = 450;
        } else {
          a.duration = 1;
          a.ctrlX = x;
          a.ctrlY = y;
        }
        return;
      }
    }
  }

  private updateAmmoFeeds(dt: number): void {
    const magnetRank = (this.save.evolutionRanks['ast_magnet'] ?? 0) + (this.save.activeBoosts.includes('funnel_magnet') ? 1 : 0);

    for (const a of this.ammoFeeds) {
      if (!a.active) continue;

      if (a.splitBoostTimer > 0) {
        a.splitBoostTimer = Math.max(0, a.splitBoostTimer - dt);
      }
      if (a.baffleCooldownTimer > 0) {
        a.baffleCooldownTimer = Math.max(0, a.baffleCooldownTimer - dt);
        if (a.baffleCooldownTimer <= 0) {
          a.baffleCooldownId = '';
        }
      }

      if (a.stage === 'rising') {
        a.feedAge += dt;
        if (a.feedAge >= 6.5) {
          a.stage = 'long_arc';
          a.startX = a.x;
          a.startY = a.y;
          a.t = 0;
          a.duration = BALANCE.AMMO_LONG_DURATION_SEC;
          a.damageMult = computeEffectiveLongArcMult();
          a.fromMultiplier = false;
          a.ctrlX = a.x >= 320 ? 585 : 510;
          a.ctrlY = 450;
          continue;
        }

        if (magnetRank > 0) {
          for (const g of this.gates) {
            if (!g.active || g.corridor !== a.corridor || g.y >= a.minGateY) continue;
            const dy = a.y - g.y;
            if (dy > 0 && dy < 95 && Math.abs(a.x - g.x) < 82) {
              a.vx += Math.sign(g.x - a.x) * magnetRank * 145 * dt;
            }
          }
        }

        // Upward syrup buoyancy restores upward climb after curving around baffles, while damping fan-outs quickly
        a.vy += (-315 - a.vy) * Math.min(1, dt * 4.4);
        a.vx *= Math.exp((a.splitBoostTimer > 0 ? -4.4 : -0.95) * dt);
        a.x += a.vx * dt;
        a.y += a.vy * dt;

        // Chamber outer walls & labyrinth wall segments with crossover windows!
        if (a.y < CHAMBER_GEOMETRY.CHAMBER_BOTTOM_Y) {
          if (a.x < CHAMBER_GEOMETRY.OUTER_LEFT_X) {
            a.x = CHAMBER_GEOMETRY.OUTER_LEFT_X;
            a.vx = Math.abs(a.vx) * 0.85;
          } else if (a.x > CHAMBER_GEOMETRY.OUTER_RIGHT_X) {
            a.x = CHAMBER_GEOMETRY.OUTER_RIGHT_X;
            a.vx = -Math.abs(a.vx) * 0.85;
          }

          for (const seg of this.labyrinth.wallSegments) {
            const wx = seg.wall === 'left' ? CHAMBER_GEOMETRY.LEFT_WALL_X : CHAMBER_GEOMETRY.RIGHT_WALL_X;
            if (a.y + a.radius >= seg.y1 && a.y - a.radius <= seg.y2) {
              if (a.x + a.radius > wx && a.x - a.radius < wx + CHAMBER_GEOMETRY.WALL_W) {
                if (a.x < wx + CHAMBER_GEOMETRY.WALL_W / 2) {
                  a.x = wx - a.radius;
                  a.vx = -Math.max(54, Math.abs(a.vx) * 0.86);
                } else {
                  a.x = wx + CHAMBER_GEOMETRY.WALL_W + a.radius;
                  a.vx = Math.max(54, Math.abs(a.vx) * 0.86);
                }
              }
            }
          }

          a.corridor =
            a.x < CHAMBER_GEOMETRY.LEFT_WALL_X
              ? 'left'
              : a.x > CHAMBER_GEOMETRY.RIGHT_WALL_X + CHAMBER_GEOMETRY.WALL_W
                ? 'right'
                : 'center';

          // Labyrinth Baffles (wafer ramps, caramel shelves, spring pads)
          for (const bf of this.labyrinth.baffles) {
            if (a.baffleCooldownId === bf.id && a.baffleCooldownTimer > 0) continue;
            const hit = closestPointOnSegment(a.x, a.y, bf.x1, bf.y1, bf.x2, bf.y2);
            const minDist = a.radius + bf.radius;
            if (hit.dist < minDist) {
              a.x = hit.x + hit.nx * (minDist + 1);
              a.y = hit.y + hit.ny * (minDist + 1);
              const refl = reflectVelocityOverNormal(a.vx, a.vy, hit.nx, hit.ny, bf.restitution);
              a.vx = refl.vx;
              a.vy = refl.vy;
              if (Math.abs(a.vx) < 28 && a.vy > -40) {
                a.vx += (a.x >= 322 ? -1 : 1) * 115;
              }
              a.baffleCooldownId = bf.id;
              a.baffleCooldownTimer = 0.085;
              this.baffleHitTimers.set(bf.id, 0.16);
              this.spawnParticles(
                hit.x,
                hit.y,
                bf.kind === 'spring_pad' ? '#38bdf8' : '#ffd166',
                2,
                75,
                'star'
              );
              break;
            }
          }
        } else {
          a.x = Math.max(40, Math.min(BALANCE.LOGICAL_WIDTH - 40, a.x));
          a.corridor =
            a.x < CHAMBER_GEOMETRY.LEFT_WALL_X
              ? 'left'
              : a.x > CHAMBER_GEOMETRY.RIGHT_WALL_X + CHAMBER_GEOMETRY.WALL_W
                ? 'right'
                : 'center';
        }

        // 1. Check Candy Lock Barriers ("Break this" locks at bottom of corridors)
        let hitLock = false;
        for (const lk of this.locks) {
          if (!lk.active || lk.hp <= 0) continue;
          if (circleIntersectsRect(a.x, a.y, a.radius, lk.x, lk.y, lk.width, lk.height)) {
            this.handleAmmoHitLock(a, lk);
            hitLock = true;
            break;
          }
        }
        if (hitLock) continue;

        // 2. Check Bitter Shields in Center Channel
        let deflected = false;
        if (a.corridor === 'center') {
          for (const b of this.bumpers) {
            if (!b.active) continue;
            if (circlesCollide(a.x, a.y, a.radius, b.x, b.y, b.radius)) {
              b.hitTimer = 0.2;
              a.stage = 'long_arc';
              a.startX = a.x;
              a.startY = a.y;
              a.t = 0;
              a.duration = BALANCE.AMMO_LONG_DURATION_SEC;
              a.damageMult = computeEffectiveLongArcMult();
              a.fromMultiplier = false;
              a.ctrlX = a.x >= 320 ? 585 : 510;
              a.ctrlY = 450;
              this.spawnParticles(b.x, b.y, '#84cc16', 4, 95, 'circle');
              this.triggerMechanicTip('bitter_bumper');
              deflected = true;
              break;
            }
          }
        }
        if (deflected) continue;

        // 3. Check Candy Multiplier Gates strictly above previous gate hit
        for (let gi = 0; gi < this.gates.length; gi++) {
          const g = this.gates[gi];
          if (!g.active || g.corridor !== a.corridor || g.y >= a.minGateY - 6) continue;
          if (circleIntersectsRect(a.x, a.y, a.radius, g.x - g.width / 2, g.y - g.height / 2, g.width, g.height)) {
            this.handleAmmoHitGate(a, g);
            break;
          }
        }

        // 4. Enter Dynamic Soda Straw Funnel Mouth at top of corridor!
        const route = this.strawRoutes[a.corridor];
        if (a.active && a.stage === 'rising' && a.y <= route.mouthY) {
          a.stage = 'pipe_straw';
          a.t = 0;
          a.duration = route.travelDuration;
          this.strawPulse[a.corridor] = 1;
        }
      } else if (a.stage === 'pipe_straw') {
        const route = this.strawRoutes[a.corridor];
        a.t += dt / a.duration;
        if (a.t >= 1) {
          a.active = false;
          const strawBonus = computeStrawDeliveryBonus({
            corridor: a.corridor,
            isTurbo: route.isTurbo,
            castleHp: this.castleHp,
            castleMaxHp: this.castleMaxHp,
            currentRepairCharge: this.castleRepairProgress,
            repairTarget: 6,
          });
          this.castleRepairProgress = strawBonus.repairCharge;
          if (strawBonus.castleHealed > 0) {
            this.castleHp = Math.min(this.castleMaxHp, this.castleHp + strawBonus.castleHealed);
            audioEngine.playUnlock();
            this.spawnParticles(this.getHeroX() - 12, this.heroY - 10, '#45d9b8', 10, 130, 'star');
            this.spawnFloatingText(
              this.getHeroX() + 18,
              this.heroY - 34,
              strawBonus.bonusLabel ?? '+1 Castelo!',
              '#45d9b8',
              1.12
            );
          }
          if (strawBonus.burstCooldownTrimSec > 0) {
            this.heroBurstCooldown = Math.max(0, this.heroBurstCooldown - strawBonus.burstCooldownTrimSec);
          }
          if (strawBonus.fireModeSpawnTrimSec > 0) {
            this.fireModeSpawnTimer = Math.max(0.25, this.fireModeSpawnTimer - strawBonus.fireModeSpawnTrimSec);
          }
          this.deliverAmmoToHero(
            a.candyId,
            a.damageMult * route.damageBonusMult * strawBonus.fullCastleBonusMult,
            a.fromMultiplier,
            a.spreadIndex,
            a.spreadCount
          );
          continue;
        }
        const pt = evalPolylinePath(route.points, a.t);
        a.x = pt.x;
        a.y = pt.y;
      } else {
        a.t += dt / a.duration;
        if (a.t >= 1) {
          a.active = false;
          this.deliverAmmoToHero(
            a.candyId,
            a.damageMult,
            false,
            0,
            1
          );
          continue;
        }
        a.x = evalQuadraticBezier(a.startX, a.ctrlX, this.getHeroX(), a.t);
        a.y = evalQuadraticBezier(a.startY, a.ctrlY, this.heroY, a.t);
      }
    }
  }

  private handleAmmoHitLock(a: AmmoFeed, lk: CandyLock): void {
    a.active = false;
    lk.hitTimer = 0.14;
    this.breakHintTimer = 0;

    const def = CANDIES[a.candyId];
    const lockDmg = def.damage >= 22 ? 2 : 1;
    lk.hp = Math.max(0, lk.hp - lockDmg);

    audioEngine.playEnemyHit(false);
    this.spawnParticles(a.x, lk.y + lk.height, lk.side === 'right' ? '#ffd63b' : '#ff85b3', 5, 110, 'rect');
    this.spawnFloatingText(a.x, lk.y + lk.height + 10, `-${lockDmg}`, '#ffd63b', 0.95);

    if (lk.hp <= 0) {
      lk.active = false;
      this.triggerShake(4.2, 0.16);
      this.triggerFlash('#ffe066', 0.18);
      audioEngine.playUnlock();
      const cx = lk.x + lk.width / 2;
      this.spawnParticles(cx, lk.y + 12, '#ffd63b', 18, 220, 'star');
      this.spawnFloatingText(cx, lk.y - 10, 'ABERTO!', '#45d9b8', 1.3);
      this.chargeUltimateTemp(ULTIMATE_TEMP_LOCK_BREAK, `+${ULTIMATE_TEMP_LOCK_BREAK}°`, cx, lk.y - 30);
      this.heroCallout =
        lk.side === 'left'
          ? 'Cofre liberado!'
          : lk.side === 'center'
            ? 'Canal central aberto!'
            : 'Canudo aberto!';
      this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    }
  }

  private spawnGateRipple(x: number, y: number, width: number, height: number, color: string): void {
    const idx = this.rippleCursor % this.gateRipples.length;
    this.rippleCursor = (idx + 1) % this.gateRipples.length;
    const r = this.gateRipples[idx];
    r.active = true;
    r.x = x;
    r.y = y;
    r.width = width;
    r.height = height;
    r.color = color;
    r.maxLife = 0.34;
    r.life = r.maxLife;
  }

  private spawnSplitArc(startX: number, startY: number, endX: number, endY: number, color: string): void {
    const idx = this.splitArcCursor % this.splitArcs.length;
    this.splitArcCursor = (idx + 1) % this.splitArcs.length;
    const sa = this.splitArcs[idx];
    sa.active = true;
    sa.startX = startX;
    sa.startY = startY;
    sa.endX = endX;
    sa.endY = endY;
    sa.color = color;
    sa.maxLife = 0.34;
    sa.life = sa.maxLife;
  }

  private handleAmmoHitGate(a: AmmoFeed, g: CandyGate): void {
    const outcome = computeFunnelOutcome(g.kind, a.candyId, g.targetCandy);
    const gateColor =
      outcome.resultingCandy !== a.candyId
        ? CANDIES[outcome.resultingCandy].color
        : BALANCE.FUNNELS[g.kind].color;
    g.shakeTimer = 0.16;
    g.rainbowTimer = 0.24;
    this.funnelHits += 1;
    this.funnelStreak += 1;
    this.bestFunnelStreakInRun = Math.max(this.bestFunnelStreakInRun, this.funnelStreak);
    this.lastFunnelLabel = outcome.label;
    this.lastFunnelTimestamp = this.simTime;

    audioEngine.playFunnelChime(outcome.cloneCount);
    const popLabel =
      outcome.resultingCandy !== a.candyId
        ? `×${outcome.cloneCount} ${CANDIES[outcome.resultingCandy].name.split(' ')[0]}`
        : outcome.label;
    this.spawnFloatingText(g.x, g.y - 18, popLabel, gateColor, 1.08);
    this.spawnGateRipple(g.x, g.y, g.width, g.height, gateColor);
    this.spawnParticles(g.x, g.y, gateColor, 4, 95, 'star');
    gameBus.emit('funnel:hit', { kind: g.kind, multiplier: outcome.cloneCount, label: outcome.label });
    this.applyOnboardingEvent({ type: 'funnel_hit' });
    if (g.kind === 'candy_swap') {
      this.triggerMechanicTip('candy_swap');
    }

    if (this.stage.objectiveKind === 'charge_oven') {
      this.addOvenCharge(computeOvenChargeGain(outcome.cloneCount, false), g.x, g.y - 34);
    } else if (this.stage.objectiveKind === 'purify_bridge') {
      const heroLane = this.heroManualLane ?? nearestLaneIndex(this.heroY, this.getActiveLaneYs());
      this.lanePurifyPulse[heroLane] += 16 * outcome.cloneCount;
    }

    const batchCount = computeCappedCloneBatch(a.shotClones, outcome.cloneCount, 6);
    const nextShotClones = a.shotClones * batchCount;
    const nextDmgMult = Math.min(1.65, a.damageMult * outcome.damageMult);

    const bounds = CORRIDOR_BOUNDS[a.corridor];
    const minX = bounds.minX + 2;
    const maxX = bounds.maxX - 2;

    a.active = false;
    for (let i = 0; i < batchCount; i++) {
      const fanNorm = batchCount === 1 ? 0 : (i / (batchCount - 1) - 0.5) * 2; // -1 .. +1
      const targetStartX = Math.max(minX, Math.min(maxX, a.x + fanNorm * 16));
      const targetStartY = g.y - 16 - (i % 2) * 10;
      const fanVx = fanNorm * 125;
      const spreadIdx = nextShotClones <= 1 ? 0 : (a.spreadIndex * batchCount + i) % nextShotClones;
      this.spawnSplitArc(a.x, g.y, targetStartX + fanVx * 0.14, targetStartY - 18, gateColor);
      this.spawnAmmoFeed(
        'rising',
        a.corridor,
        targetStartX,
        targetStartY,
        fanVx,
        -305,
        outcome.resultingCandy,
        nextDmgMult,
        g.y,
        nextShotClones,
        spreadIdx,
        nextShotClones,
        true
      );
    }
  }

  private hasActiveEnemiesOnScreen(): boolean {
    const rightBound = this.getBattleRight() + 12;
    for (const e of this.enemies) {
      if (e.active && !e.dying && e.x <= rightBound) {
        return true;
      }
    }
    return false;
  }

  private deliverAmmoToHero(
    candyId: CandyId,
    damageMult: number,
    fromFunnel: boolean,
    spreadIndex: number,
    spreadCount: number
  ): void {
    const { heroMax } = computeStorageCapacities(this.save.evolutionRanks);
    if (this.heroAmmoQueue.length < heroMax) {
      this.heroAmmoQueue.push({ candyId, damageMult, fromFunnel, spreadIndex, spreadCount });
      this.applyOnboardingEvent({ type: 'ammo_delivered' });
    }
  }

  private updateHeroBurst(dt: number): void {
    if (this.heroBurstCooldown > 0) {
      this.heroBurstCooldown = Math.max(0, this.heroBurstCooldown - dt);
    }
    if (this.heroAmmoQueue.length === 0 || this.heroBurstCooldown > 0 || this.pendingVictory !== null) return;

    const heroMode = this.getHeroControlMode();
    const isManualHero = !shouldHeroAutoFire(heroMode);
    const keyHeld =
      isManualHero &&
      (this.keysDown.has(this.save.settings.keyFire) || this.keysDown.has('Space'));
    const manualFireRequested =
      isManualHero && (this.heroManualShotQueued || this.heroManualFireHeld || keyHeld);
    if (isManualHero && !manualFireRequested) return;

    const enemiesPresent = this.hasActiveEnemiesOnScreen();
    const head = this.heroAmmoQueue[0];
    const headDef = CANDIES[head.candyId];
    const salvo = computeHeroFireSalvo({
      mode: this.activeFireMode,
      enemiesPresent,
      reserveCount: this.heroAmmoQueue.length,
      spreadIndex: head.spreadIndex,
      spreadCount: head.spreadCount,
      fromFunnel: head.fromFunnel,
      isRicochetCandy: headDef.pattern === 'ricochet',
      jitterSeed: Math.random(),
      manualOverride: manualFireRequested,
    });

    if (salvo.fireCount <= 0) {
      return;
    }

    const manualDamageBonus = isManualHero ? BALANCE.HERO_MANUAL_DAMAGE_BONUS_MULT : 1.0;
    const assistedInterceptBonus =
      heroMode === 'assisted' && this.heroManualLane !== null
        ? BALANCE.HERO_ASSISTED_INTERCEPT_BONUS_MULT
        : 1.0;
    const combinedModeDamageBonus = manualDamageBonus * assistedInterceptBonus;
    this.heroManualShotQueued = false;

    let firstShot: QueuedHeroShot | null = null;
    for (let i = 0; i < salvo.fireCount; i++) {
      const shot = this.heroAmmoQueue.shift();
      if (!shot) break;
      if (!firstShot) firstShot = shot;

      const def = CANDIES[shot.candyId];
      const angle = salvo.angles[i] ?? 0;
      const xOffset = salvo.xOffsets[i] ?? 0;
      const speed = def.speed * salvo.speedMult * this.getArenaSpeedScale();
      const vx = speed * Math.cos(angle);
      const vy = speed * Math.sin(angle);

      this.spawnHeroBattleProjectile(
        this.getHeroX() + 20 + xOffset,
        this.heroY,
        vx,
        vy,
        shot.candyId,
        shot.damageMult * salvo.damageBonusMult * combinedModeDamageBonus
      );
    }

    if (!firstShot) return;

    const isRapid = this.activeFireMode === 'metralhadora' || this.activeFireMode === 'furia_doce';
    // Tailor chibi hero shot animation style to the fired candy archetype + firing mode
    if (
      salvo.heroAnimStyle === 'special' ||
      firstShot.candyId === 'doce_leite' ||
      firstShot.candyId === 'estrela_acucar' ||
      firstShot.candyId === 'macaron_prisma'
    ) {
      this.heroShotStyle = 'special';
      this.heroShotDuration = 0.28;
      this.heroRecoil = 0.95;
      this.heroSquashX = 0.90;
      this.heroSquashY = 1.13;
    } else if (salvo.heroAnimStyle === 'heavy' || firstShot.candyId === 'bala_goma' || firstShot.candyId === 'pirulito' || firstShot.candyId === 'chocolate_quente') {
      this.heroShotStyle = 'heavy';
      this.heroShotDuration = 0.26;
      this.heroRecoil = 1.28;
      this.heroSquashX = 0.85;
      this.heroSquashY = 1.16;
    } else {
      this.heroShotStyle = 'light';
      this.heroShotDuration = isRapid ? 0.09 : 0.18;
      this.heroRecoil = isRapid ? 0.42 : 0.65;
      this.heroSquashX = isRapid ? 1.07 : 1.10;
      this.heroSquashY = isRapid ? 0.94 : 0.92;
    }
    const cadenceSpecMult = this.save.equippedSpecialization === 'spec_gunslinger' ? 0.86 : 1.0;
    this.heroShotTimer = this.heroShotDuration;
    this.heroBurstCooldown = salvo.intervalSec * cadenceSpecMult;
    this.heroMuzzleFlash = 1;
  }

  private spawnHeroBattleProjectile(
    x: number,
    y: number,
    vx: number,
    vy: number,
    candyId: CandyId,
    damageMult: number
  ): void {
    const def = CANDIES[candyId];
    for (let attempt = 0; attempt < this.projectiles.length; attempt++) {
      const idx = (this.projectileCursor + attempt) % this.projectiles.length;
      const p = this.projectiles[idx];
      if (!p.active) {
        this.projectileCursor = (idx + 1) % this.projectiles.length;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = vx;
        p.vy = vy;
        p.radius = def.radius;
        p.candyId = candyId;
        p.damageMult = damageMult;
        p.pierceLeft = def.pierce;
        p.bouncesLeft = def.bounces;
        p.age = 0;
        p.squashX = 1.25;
        p.squashY = 0.78;
        return;
      }
    }
  }

  private updateGatesLocksBumpers(dt: number): void {
    const astFunnelRank = this.save.evolutionRanks['ast_funnel'] ?? 0;
    const slowFactor = Math.max(0.64, 1 - astFunnelRank * 0.12);
    const speedMult = this.world.funnelSpeedMultiplier * slowFactor;

    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      if (!g.active) continue;
      const bounds = CORRIDOR_BOUNDS[g.corridor];
      const lock = this.locks.find((l) => l.side === g.corridor);
      const maxY = lock && lock.active && lock.hp > 0 ? lock.y - 34 : 686;
      const minY = this.strawRoutes[g.corridor].mouthY + 34;

      if (g.amplitude > 0) {
        g.x = computeFunnelX(
          g.centerX,
          g.amplitude,
          g.phase,
          this.simTime,
          g.speed,
          bounds.minX + g.width / 2,
          bounds.maxX - g.width / 2
        );
      }
      if (g.verticalOsc) {
        g.y = Math.max(minY, Math.min(maxY, g.baseY + Math.sin(this.simTime * 1.25 + g.phase) * 16));
      }
      if (g.shakeTimer > 0) g.shakeTimer = Math.max(0, g.shakeTimer - dt);
      if (g.rainbowTimer > 0) g.rainbowTimer = Math.max(0, g.rainbowTimer - dt);
      if (g.spawnTimer > 0) g.spawnTimer = Math.max(0, g.spawnTimer - dt);

      g.life -= dt;
      if (g.life <= 0) {
        const existing = this.existingGatesScratch;
        existing.length = 0;
        for (let idx = 0; idx < this.gates.length; idx++) {
          const other = this.gates[idx];
          if (idx !== i && other.active) {
            existing.push({ corridor: other.corridor, y: other.baseY });
          }
        }
        const corrOrder: ChamberCorridor[] =
          g.corridor === 'left'
            ? ['left', 'center', 'right']
            : g.corridor === 'right'
              ? ['right', 'center', 'left']
              : ['center', 'left', 'right'];

        let replaced = false;
        for (const tryCorr of corrOrder) {
          const corrLock = this.locks.find((l) => l.side === tryCorr);
          const corrMaxY = corrLock && corrLock.active && corrLock.hp > 0 ? corrLock.y - 34 : 686;
          const corrMinY = this.strawRoutes[tryCorr].mouthY + 34;
          const plan = generateDynamicGateCandidate(
            tryCorr,
            this.world.id,
            this.waveIndex,
            speedMult,
            this.stage.verticalPlatformsMove,
            corrMinY,
            corrMaxY,
            existing,
            this.getActiveCandyId()
          );
          if (plan) {
            this.spawnParticles(g.x, g.y, BALANCE.FUNNELS[g.kind].color, 4, 80, 'star');
            const newBounds = CORRIDOR_BOUNDS[plan.corridor];
            g.corridor = plan.corridor;
            g.kind = plan.kind;
            g.targetCandy = plan.targetCandy;
            g.centerX = plan.centerX;
            g.baseY = plan.y;
            g.y = plan.y;
            g.width = plan.width;
            g.amplitude = plan.amplitude;
            g.speed = plan.speed;
            g.phase = plan.phase;
            g.x =
              plan.amplitude > 0
                ? computeFunnelX(
                    plan.centerX,
                    plan.amplitude,
                    plan.phase,
                    this.simTime,
                    plan.speed,
                    newBounds.minX + plan.width / 2,
                    newBounds.maxX - plan.width / 2
                  )
                : plan.centerX;
            g.verticalOsc = plan.verticalOsc;
            g.life = plan.maxLife;
            g.maxLife = plan.maxLife;
            g.spawnTimer = 0.35;
            g.shakeTimer = 0;
            g.rainbowTimer = 0.14;
            this.spawnParticles(g.x, g.y, BALANCE.FUNNELS[g.kind].color, 5, 95, 'star');
            replaced = true;
            break;
          }
        }
        if (!replaced) {
          g.life = 2.5;
        }
      }
    }

    for (const lk of this.locks) {
      if (lk.hitTimer > 0) lk.hitTimer = Math.max(0, lk.hitTimer - dt);
    }

    for (const b of this.bumpers) {
      if (!b.active) continue;
      b.x = computeFunnelX(b.baseX, b.amplitude, b.phase, this.simTime, b.speed, 240, 402);
      if (b.hitTimer > 0) b.hitTimer = Math.max(0, b.hitTimer - dt);
    }

    for (const r of this.gateRipples) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) r.active = false;
    }
    for (const sa of this.splitArcs) {
      if (!sa.active) continue;
      sa.life -= dt;
      if (sa.life <= 0) sa.active = false;
    }

    for (const [bfId, t] of this.baffleHitTimers.entries()) {
      const next = t - dt;
      if (next <= 0) {
        this.baffleHitTimers.delete(bfId);
      } else {
        this.baffleHitTimers.set(bfId, next);
      }
    }
  }

  private updateWavesAndSpawns(dt: number): void {
    if (this.bossDefeated || this.pendingVictory !== null) return;

    let activeEnemiesCount = 0;
    for (const e of this.enemies) {
      if (e.active && !e.dying) activeEnemiesCount += 1;
    }

    if (this.waveSquadsRemaining > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWaveSquad();
        this.waveSquadsRemaining -= 1;
        const scaling = computeStageEnemyScaling(this.world.difficulty, this.stage.stageInWorld, this.mode);
        this.spawnTimer = scaling.spawnFloorSec * (this.getLaneCount() === 1 ? 1.15 : 1.0);
      }
    } else if (activeEnemiesCount === 0) {
      if (this.waveIndex < this.stage.wavesCount) {
        this.waveIndex += 1;
        this.waveSquadsRemaining = 2 + Math.ceil((this.world.difficulty + this.waveIndex) * 0.65);
        this.spawnTimer = 1.45;
        this.strawRoutes = generateDynamicStrawRoutes(this.getHeroX());
        this.labyrinth = generateChamberLabyrinth(this.world.id, this.waveIndex);
        this.setupChamberGatesAndBumpers();
        this.currentWaveMutator = pickWaveMutator(this.mode, this.world.id, this.waveIndex);
        const mutLabel = getWaveMutatorLabel(this.currentWaveMutator);
        const clearTempGain = computeWaveClearTempGain(this.waveTookDamage);
        const wasPerfectWave = !this.waveTookDamage;
        this.waveTookDamage = false;
        this.chargeUltimateTemp(
          clearTempGain,
          wasPerfectWave ? `ONDA PERFEITA! +${clearTempGain}°` : `+${clearTempGain}°`,
          BALANCE.LOGICAL_WIDTH / 2,
          158
        );
        this.spawnFloatingText(BALANCE.LOGICAL_WIDTH / 2, 108, `Onda ${this.waveIndex}!`, '#ff5ca8', 1.25);
        if (mutLabel) {
          this.spawnFloatingText(BALANCE.LOGICAL_WIDTH / 2, 134, mutLabel, '#ffd63b', 1.0);
        }
        if (this.storyDialoguesEnabled()) {
          const waveSeq = getWaveShiftDialogue(
            this.stage.id,
            this.waveIndex,
            this.currentWaveMutator,
            this.world.id
          );
          if (waveSeq) {
            gameBus.emit('story:dialogue', waveSeq);
          }
        }
      } else if (this.stage.isBossStage || this.stage.objectiveKind === 'defeat_boss') {
        if (!this.bossSpawned) {
          this.spawnBoss();
        }
      } else if (this.stage.objectiveKind === 'protect_castle') {
        this.triggerStageVictory('Castelo protegido!');
      } else if (this.stage.objectiveKind === 'purify_bridge') {
        if (this.getBridgePurityPct() >= 96) {
          const sx = this.getEnemySpawnX();
          this.laneTaintFrontX = [sx, sx, sx, sx, sx];
          this.triggerStageVictory('Ponte purificada!');
        }
      } else if (this.stage.objectiveKind === 'seal_portal' || this.stage.objectiveKind === 'charge_oven') {
        // Keep sending pressure waves while Portal HP > 0 or Oven Charge < 100%
        this.waveSquadsRemaining = 2;
        this.spawnTimer = 1.5;
      }
    }
  }

  private pickFormationForWave(): FormationKind {
    const options: FormationKind[] = ['staggered_2'];
    if (this.waveIndex >= 2 || this.world.id >= 2) options.push('pincer');
    if (this.waveIndex >= 3 || this.world.id >= 2) options.push('tank_escort');
    if (this.waveIndex >= 4 || this.world.id >= 3) options.push('wedge');
    return options[Math.floor(Math.random() * options.length)];
  }

  private pickEnemyKindForRole(role: 'front' | 'back' | 'flank'): EnemyKind {
    return pickStageEnemyKind(this.stage.enemyKinds, role);
  }

  private spawnWaveSquad(): void {
    const laneCount = this.getLaneCount();
    const laneYs = this.getActiveLaneYs();
    const formation = this.pickFormationForWave();
    const slots = buildEnemyFormation(formation, laneCount);
    const flip = laneCount > 1 && Math.random() < 0.5;
    for (const slot of slots) {
      const laneIdx = flip ? laneCount - 1 - slot.laneIndex : slot.laneIndex;
      const laneY = laneYs[laneIdx] ?? laneYs[0] ?? BALANCE.HERO_Y;
      const kind = this.pickEnemyKindForRole(slot.role);
      this.spawnEnemy(kind, this.getEnemySpawnX() + slot.xOffset, laneY);
    }
  }

  private spawnEnemy(kind: EnemyKind, x: number, y: number): void {
    const def = ENEMIES[kind];
    const diffCfg = BALANCE.DIFFICULTY[this.mode];
    const scaling = computeStageEnemyScaling(this.world.difficulty, this.stage.stageInWorld, this.mode);
    const waveSpeedFactor = this.world.id === 1 && this.waveIndex === 1 ? 0.88 : 1.0;
    const turboMult = this.currentWaveMutator === 'turbo_march' ? 1.18 : 1.0;
    const eliteChance = Math.min(0.65, diffCfg.eliteChance + (this.world.id >= 6 ? 0.1 : 0));
    const allowElites = !(this.stage.id === '1-1' && this.mode === 'sweet');
    const isElite =
      allowElites &&
      (this.waveIndex >= 2 || this.world.id >= 2 || this.mode !== 'sweet') &&
      Math.random() < eliteChance;
    const hpMult = isElite ? 1.42 : 1.0;
    const shellBaseRatio = isElite ? 0.35 : this.currentWaveMutator === 'iron_rind' ? 0.25 : 0;
    const laneYs = this.getActiveLaneYs();

    for (const e of this.enemies) {
      if (!e.active) {
        e.active = true;
        e.kind = kind;
        e.x = x;
        e.y = y;
        e.vx = def.speed * scaling.speedMult * turboMult * waveSpeedFactor * this.getArenaSpeedScale();
        e.vy = 0;
        e.radius = isElite ? Math.round(def.radius * 1.12) : def.radius;
        e.maxHp = Math.round(def.hp * scaling.hpMult * hpMult);
        e.hp = e.maxHp;
        e.maxShellHp = shellBaseRatio > 0 ? Math.max(8, Math.round(e.maxHp * shellBaseRatio)) : 0;
        e.shellHp = e.maxShellHp;
        e.age = Math.random() * 4;
        e.hitFlash = 0;
        e.shredTimer = 0;
        e.telegraphTimer = 0;
        e.attackCooldown = (2.4 + Math.random() * 1.4) * diffCfg.jiloCooldownMult;
        e.recoilTimer = 0;
        e.phasePopTimer = 0;
        e.dying = false;
        e.deathTimer = 0;
        e.spectralAlpha = 1;
        e.bossPattern = 0;
        e.damageToHero = kind === 'couve_bomba' ? 2 : 1;
        e.isElite = isElite;
        e.blinked = false;
        e.hopTelegraphTimer = 0;
        e.hopTargetLane = nearestLaneIndex(y, laneYs);
        e.hasHopped = false;
        if (kind === 'jilo') {
          this.triggerMechanicTip('jilo_sniper');
        }
        return;
      }
    }
  }

  private clearHeroBarrageForBoss(): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.active = false;
      this.spawnParticles(p.x, p.y, '#ffd1e6', 2, 70, 'star');
    }
    for (const a of this.ammoFeeds) {
      a.active = false;
    }
    this.heroAmmoQueue.length = 0;
    this.cannonSalvoRemaining = 0;
    this.cannonSalvoCooldown = 0;
    this.heroManualShotQueued = false;
    this.heroManualFireHeld = false;
    this.heroShotTimer = 0;
    this.heroMuzzleFlash = 0;
    this.muzzleFlash = 0;
    const ceasefire = computeBossCeasefireCooldowns(this.fireCooldown, this.heroBurstCooldown);
    this.fireCooldown = ceasefire.fireCooldownSec;
    this.heroBurstCooldown = ceasefire.heroBurstCooldownSec;
  }

  private spawnBoss(): void {
    this.bossSpawned = true;
    this.bossPhaseTriggered = 1;
    this.clearHeroBarrageForBoss();
    audioEngine.setMusicIntensity(3, { restart: true });
    const scaling = computeStageEnemyScaling(this.world.difficulty, this.stage.stageInWorld, this.mode);
    this.heroCallout = `${this.world.bossName}!`;
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    this.spawnFloatingText(this.getBattleRight() - 190, 84, this.world.bossName, '#ffd63b', 1.3);
    if (this.storyDialoguesEnabled()) {
      this.setStoryPaused(true);
      gameBus.emit('story:dialogue', getBossIntroDialogue(this.world.id));
    }

    const laneCount = this.getLaneCount();
    const laneYs = this.getActiveLaneYs();
    const bossStartLane = getDefaultLaneIndex(laneCount);
    const bossStartY = laneYs[bossStartLane] ?? laneYs[0] ?? BALANCE.HERO_Y;

    let slot = this.enemies.find((candidate) => !candidate.active);
    if (!slot) {
      slot = this.enemies.find((candidate) => candidate.dying) ?? this.enemies[0];
    }
    if (!slot) return;

    slot.active = true;
    slot.kind = 'boss';
    slot.x = this.getBattleRight() - 85;
    slot.y = bossStartY;
    slot.vx = 52 * this.getArenaSpeedScale();
    slot.vy = laneCount > 1 ? 48 : 0;
    slot.radius = ENEMIES.boss.radius;
    slot.maxHp = Math.round(this.world.bossMaxHp * scaling.bossHpMult);
    slot.hp = slot.maxHp;
    slot.maxShellHp = Math.round(this.world.bossShellArmor * scaling.bossHpMult);
    slot.shellHp = slot.maxShellHp;
    slot.age = 0;
    slot.hitFlash = 0;
    slot.shredTimer = 0;
    slot.telegraphTimer = 0;
    slot.attackCooldown = 2.2;
    slot.recoilTimer = 0;
    slot.phasePopTimer = 0.36;
    slot.dying = false;
    slot.deathTimer = 0;
    slot.spectralAlpha = 1;
    slot.bossPattern = 0;
    slot.damageToHero = 1;
    slot.isElite = true;
    slot.blinked = false;
    slot.hopTelegraphTimer = 0;
    slot.hopTargetLane = bossStartLane;
    slot.hasHopped = false;
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.age += dt;
      p.squashX += (1 - p.squashX) * Math.min(1, dt * 14);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 14);

      const def = CANDIES[p.candyId];

      if (def.pattern === 'sine') {
        p.vy = Math.cos(p.age * 11) * 145;
      } else if (def.pattern === 'homing') {
        const target = this.findNearestEnemy(p.x, p.y);
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          const homingSpeed = def.speed * this.getArenaSpeedScale();
          const desiredVx = (dx / dist) * homingSpeed;
          const desiredVy = (dy / dist) * homingSpeed;
          p.vx += (desiredVx - p.vx) * Math.min(1, dt * 8);
          p.vy += (desiredVy - p.vy) * Math.min(1, dt * 8);
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y - p.radius < BALANCE.BATTLE_LANE_TOP + 4) {
        if (p.bouncesLeft > 0) {
          p.y = BALANCE.BATTLE_LANE_TOP + 4 + p.radius;
          p.vy = Math.abs(p.vy) || 210;
          p.bouncesLeft -= 1;
          p.squashX = 0.78;
          p.squashY = 1.25;
        } else {
          p.y = BALANCE.BATTLE_LANE_TOP + 4 + p.radius;
          p.vy = 0;
        }
      } else if (p.y + p.radius > BALANCE.BATTLE_LANE_BOTTOM - 14) {
        if (p.bouncesLeft > 0) {
          p.y = BALANCE.BATTLE_LANE_BOTTOM - 14 - p.radius;
          p.vy = -Math.abs(p.vy) || -210;
          p.bouncesLeft -= 1;
          p.squashX = 0.78;
          p.squashY = 1.25;
        } else {
          p.y = BALANCE.BATTLE_LANE_BOTTOM - 14 - p.radius;
          p.vy = 0;
        }
      }

      if (
        this.stage.objectiveKind === 'seal_portal' &&
        this.portalHp > 0 &&
        p.x >= this.getEnemySpawnX() - 4
      ) {
        const docuraRank = this.save.evolutionRanks['doc_power'] ?? 0;
        const docOverdriveRank = this.save.evolutionRanks['doc_overdrive'] ?? 0;
        const critRank = this.save.evolutionRanks['doc_crit'] ?? 0;
        const isCrit = Math.random() < critRank * 0.12;
        const portalDmg = computeProjectileDamage({
          baseDamage: def.damage,
          funnelBonusMult: p.damageMult,
          docuraRank,
          docOverdriveRank,
          isCrit,
          isShredded: false,
          isSpectral: false,
          candyId: p.candyId,
        });
        this.portalHp = Math.max(0, this.portalHp - portalDmg);
        this.portalHitFlash = 0.14;
        this.candiesHit += 1;
        this.score += Math.round(portalDmg * 2.5);
        p.active = false;
        audioEngine.playEnemyHit(isCrit);
        this.spawnParticles(this.getEnemySpawnX() + 6, p.y, '#a3e635', 5, 130, 'star');
        this.spawnDamageNumber(this.getEnemySpawnX() - 12, p.y - 12, portalDmg, {
          isCrit,
          isExtra: p.damageMult > 1.05,
        });
        if (this.portalHp <= 0 && this.pendingVictory === null) {
          this.spawnParticles(this.getEnemySpawnX() + 10, BALANCE.HERO_Y, '#ffd63b', 28, 280, 'star');
          this.triggerStageVictory('Portal selado!');
        }
        continue;
      }

      if (p.x > this.getBattleRight() + 30 || p.x < this.getBattleLeft() - 30) {
        p.active = false;
        continue;
      }

      for (const pk of this.fireModePickups) {
        if (!pk.active) continue;
        if (circlesCollide(p.x, p.y, p.radius, pk.x, pk.y, pk.radius + 4)) {
          this.collectFireModePickup(pk);
          break;
        }
      }

      for (const e of this.enemies) {
        if (!e.active || e.dying) continue;
        if (doesProjectileHitEnemy(p.x, p.y, p.radius, e)) {
          this.handleProjectileHitEnemy(p, e);
          if (!p.active) break;
        }
      }
    }
  }

  private handleProjectileHitEnemy(p: Projectile, e: Enemy): void {
    const def = CANDIES[p.candyId];
    const docuraRank = this.save.evolutionRanks['doc_power'] ?? 0;
    const docOverdriveRank = this.save.evolutionRanks['doc_overdrive'] ?? 0;
    const critRank = this.save.evolutionRanks['doc_crit'] ?? 0;
    const spec = this.save.equippedSpecialization;
    const critChance = critRank * 0.12 + (spec === 'spec_gunslinger' ? 0.1 : 0);
    const isCrit = Math.random() < critChance;

    if (def.armorShredSec > 0) {
      e.shredTimer = Math.max(e.shredTimer, def.armorShredSec);
    }

    const rawBase = computeProjectileDamage({
      baseDamage: def.damage,
      funnelBonusMult: p.damageMult,
      docuraRank,
      docOverdriveRank,
      isCrit,
      isShredded: e.shredTimer > 0,
      isSpectral: e.kind === 'espinafre',
      candyId: p.candyId,
    });
    const specDmgMult =
      spec === 'spec_alchemist' && p.damageMult > 1.01
        ? 1.2
        : spec === 'spec_sentinel' && (e.kind === 'brocolis' || e.kind === 'boss')
          ? 1.16
          : 1.0;
    const rawDamage = Math.max(1, Math.round(rawBase * specDmgMult));

    const isExtra = p.damageMult > 1.05 || e.shredTimer > 0 || specDmgMult > 1.01;
    this.applyDamageToEnemy(e, rawDamage, isCrit, p.x, p.y, isExtra);
    this.candiesHit += 1;

    if (def.splashRadius > 0) {
      this.spawnParticles(p.x, p.y, def.color, 7, 150, 'circle');
      for (const other of this.enemies) {
        if (!other.active || other.dying || other === e) continue;
        if (doesProjectileHitEnemy(p.x, p.y, def.splashRadius, other)) {
          this.applyDamageToEnemy(other, Math.round(rawDamage * 0.6), false, p.x, p.y, true);
        }
      }
    }

    if (def.puddleDuration > 0) {
      this.spawnPuddle(p.x, p.y + 10, def.splashRadius || 32, def.puddleDuration, def.color);
    }

    p.pierceLeft -= 1;
    p.squashX = 1.45;
    p.squashY = 0.65;
    if (p.pierceLeft <= 0) {
      p.active = false;
    }
  }

  private applyDamageToEnemy(
    e: Enemy,
    amount: number,
    isCrit: boolean,
    hitX: number,
    hitY: number,
    isExtra = false
  ): void {
    const hitShell = e.shellHp > 0;
    let finalDmg = amount;
    if (hitShell) {
      const shellAbsorb = Math.min(e.shellHp, Math.round(amount * 0.72));
      e.shellHp -= shellAbsorb;
      finalDmg = Math.max(1, Math.round(amount * 0.52));
      if (e.shellHp <= 0) {
        const tempGain = e.kind === 'boss' ? ULTIMATE_TEMP_BOSS_SHELL_BREAK : ULTIMATE_TEMP_ELITE_SHELL_BREAK;
        this.chargeUltimateTemp(tempGain, e.kind === 'boss' ? `CASCA QUEBRADA! +${tempGain}°` : `+${tempGain}°`, e.x, e.y - 28);
      }
    }

    e.hp -= finalDmg;
    e.hitFlash = 0.13;
    if (e.kind !== 'boss' && e.kind !== 'brocolis') {
      e.x = Math.min(this.getEnemySpawnX(), e.x + 1.5);
    }

    this.spawnDamageNumber(hitX, hitY - 12, finalDmg, {
      isCrit,
      isExtra,
      isShell: hitShell,
    });

    if (isCrit) {
      this.hitstopTimer = Math.max(this.hitstopTimer, BALANCE.HITSTOP_CRIT_SEC);
      this.triggerShake(3.2, 0.1);
    }
    audioEngine.playEnemyHit(isCrit);
    this.spawnParticles(hitX, hitY, ENEMIES[e.kind].accentColor, isCrit ? 7 : 3, 120, 'circle');

    if (e.hp <= 0 && !e.dying) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: Enemy, skipOvenGain = false): void {
    e.dying = true;
    e.deathTimer = 0.26;
    this.enemiesKilled += 1;
    if (e.kind === 'brocolis') this.broccoliKillsInRun += 1;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = BALANCE.COMBO_DECAY_SEC;

    if (this.combo > 0 && this.combo % 10 === 0) {
      this.zoomPulseTimer = 0.35;
      audioEngine.playComboMilestone();
      gameBus.emit('combo:milestone', { combo: this.combo });
      this.spawnFloatingText(BALANCE.LOGICAL_WIDTH / 2, 84, `COMBO ${this.combo}×!`, '#ffd63b', 1.25);
    }

    const baseScore = e.kind === 'boss' ? this.world.difficulty * 1500 : ENEMIES[e.kind].scoreValue;
    this.score += computeScoreGain(baseScore, this.combo, this.mode, this.getHeroControlMode());

    audioEngine.playEnemyKill();
    const laneYs = this.getActiveLaneYs();
    const laneIdx = nearestLaneIndex(e.y, laneYs);
    this.lanePurifyPulse[laneIdx] += 76 * this.getArenaSpeedScale();
    const frontierX = Math.max(this.getHeroX() + 34, this.laneTaintFrontX[laneIdx]);
    this.spawnParticles(frontierX, laneYs[laneIdx] ?? e.y, '#ff85b3', 4, 110, 'star');
    this.spawnParticles(e.x, e.y, '#7bd959', 10, 180, 'circle');
    this.spawnParticles(e.x, e.y, '#ff7bc3', 5, 200, 'rect');

    if (this.stage.objectiveKind === 'charge_oven' && !skipOvenGain) {
      this.addOvenCharge(computeOvenChargeGain(1, true), e.x, e.y - 18);
    }

    const dropChance = e.isElite ? 0.34 : this.currentWaveMutator === 'bonus_shower' ? 0.24 : 0.08;
    if (e.kind !== 'boss' && Math.random() < dropChance) {
      this.spawnFireModePickup(e.x, e.y);
    }

    if (e.kind === 'boss') {
      this.bossDefeated = true;
      this.hitstopTimer = BALANCE.HITSTOP_BOSS_KILL_SEC;
      this.slowMoTimer = 0.35;
      this.chromaticTimer = 0.45;
      this.triggerFlash('#ffffff', 0.85);
      this.triggerShake(6, 0.3);
      audioEngine.playBossDeath();
      this.spawnParticles(e.x, e.y, '#ffd63b', 30, 300, 'star');
      this.heroCallout = 'Doce vitória!';
      this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
      this.pendingVictory = true;
      this.endDelayTimer = 0.85;
    } else {
      this.triggerShake(1.8, 0.08);
    }
  }

  private spawnPuddle(x: number, y: number, radius: number, life: number, color: string): void {
    const idx = this.puddleCursor % this.puddles.length;
    this.puddleCursor = (idx + 1) % this.puddles.length;
    const pd = this.puddles[idx];
    pd.active = true;
    pd.x = x;
    pd.y = Math.max(BALANCE.BATTLE_LANE_TOP + 20, Math.min(BALANCE.BATTLE_LANE_BOTTOM - 20, y));
    pd.radius = radius;
    pd.life = life;
    pd.tickTimer = 0.25;
    pd.color = color;
  }

  private updatePuddles(dt: number): void {
    for (const pd of this.puddles) {
      if (!pd.active) continue;
      pd.life -= dt;
      if (pd.life <= 0) {
        pd.active = false;
        continue;
      }
      pd.tickTimer -= dt;
      if (pd.tickTimer <= 0) {
        pd.tickTimer = 0.35;
        for (const e of this.enemies) {
          if (!e.active || e.dying) continue;
          if (doesProjectileHitEnemy(pd.x, pd.y, pd.radius, e)) {
            this.applyDamageToEnemy(e, 9, false, e.x, e.y, true);
          }
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const laneCount = this.getLaneCount();
    const laneYs = this.getActiveLaneYs();
    for (const e of this.enemies) {
      if (!e.active) continue;

      if (e.dying) {
        e.deathTimer -= dt;
        e.x += 30 * dt;
        if (e.deathTimer <= 0) e.active = false;
        continue;
      }

      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.shredTimer > 0) e.shredTimer = Math.max(0, e.shredTimer - dt);
      if (e.recoilTimer > 0) e.recoilTimer = Math.max(0, e.recoilTimer - dt);
      if (e.phasePopTimer > 0) e.phasePopTimer = Math.max(0, e.phasePopTimer - dt);

      if (e.kind === 'boss') {
        this.updateBoss(e, dt);
        continue;
      }

      let speedMult = 1.0;

      if (e.hopTelegraphTimer > 0) {
        e.hopTelegraphTimer -= dt;
        speedMult *= 0.72;
        e.vy = 0;
        if (e.hopTelegraphTimer <= 0) {
          e.hopTelegraphTimer = 0;
          e.hasHopped = true;
          e.y = laneYs[e.hopTargetLane] ?? e.y;
          e.vy = 0;
          this.spawnParticles(e.x, e.y, '#2dd4bf', 8, 120, 'star');
        }
      } else {
        if (
          laneCount > 1 &&
          !e.hasHopped &&
          shouldTriggerMidBridgeLaneHop({
            kind: e.kind,
            worldId: this.world.id,
            x: e.x,
            heroX: this.getHeroX(),
            spawnX: this.getEnemySpawnX(),
            hasHopped: e.hasHopped,
            hopTelegraphTimer: e.hopTelegraphTimer,
          })
        ) {
          e.hopTargetLane = pickHopTargetLane(nearestLaneIndex(e.y, laneYs), laneCount);
          e.hopTelegraphTimer = 0.78;
          this.spawnParticles(e.x, e.y, '#2dd4bf', 4, 80, 'star');
        }

        if (e.kind === 'quiabo') {
          e.vy = e.hopTelegraphTimer > 0 ? 0 : Math.sin(e.age * 3.8) * 76;
        } else if (e.kind === 'jilo') {
          if (e.x < this.getBattleRight() - 150) {
            e.vx = 0;
            e.attackCooldown -= dt;
            if (e.attackCooldown <= 0.65 && e.attackCooldown > 0) {
              e.telegraphTimer = e.attackCooldown;
            }
            if (e.attackCooldown <= 0) {
              e.attackCooldown = 2.6 * BALANCE.DIFFICULTY[this.mode].jiloCooldownMult;
              e.telegraphTimer = 0;
              e.recoilTimer = 0.22;
              this.spawnVitamin(e.x - e.radius * 1.15, e.y + 1, this.getHeroX(), this.heroY);
              if (e.isElite) {
                this.spawnVitamin(e.x - e.radius * 1.15, e.y - 11, this.getHeroX(), this.heroY - 24);
              }
            }
          }
        } else if (e.kind === 'couve_bomba') {
          if (e.x < this.getHeroX() + 288) {
            e.telegraphTimer = 0.5;
            speedMult = 1.55;
          }
        } else if (e.kind === 'espinafre') {
          e.spectralAlpha = 0.45 + 0.55 * Math.abs(Math.sin(e.age * 2.5));
          if (
            laneCount > 1 &&
            e.isElite &&
            !e.blinked &&
            !e.hasHopped &&
            e.hopTelegraphTimer <= 0 &&
            e.x < (this.getHeroX() + this.getEnemySpawnX()) * 0.52
          ) {
            e.blinked = true;
            e.hopTargetLane = pickHopTargetLane(nearestLaneIndex(e.y, laneYs), laneCount);
            e.hopTelegraphTimer = 0.65;
            this.spawnParticles(e.x, e.y, '#2dd4bf', 5, 95, 'star');
          }
        }
      }

      e.x -= e.vx * speedMult * dt;
      e.y += e.vy * dt;
      e.y = Math.max(BALANCE.BATTLE_LANE_TOP + 20, Math.min(BALANCE.BATTLE_LANE_BOTTOM - 20, e.y));

      const heroX = this.getHeroX();
      const heroLaneIdx = nearestLaneIndex(this.heroY, laneYs);
      const enemyLaneIdx = nearestLaneIndex(e.y, laneYs);
      if (
        e.x - e.radius <= heroX + 20 &&
        Math.abs(e.y - this.heroY) <= 28 &&
        canThreatHitHero({
          heroAirborne: this.isHeroAirborne(),
          heroLaneIndex: heroLaneIdx,
          threatLaneIndex: enemyLaneIdx,
        })
      ) {
        e.active = false;
        this.damageHero(e.damageToHero);
      } else if (e.x - e.radius <= heroX - 18) {
        e.active = false;
        this.damageCastle(e.damageToHero);
      }
    }
  }

  private spawnFireModePickup(spawnX?: number, spawnY?: number): void {
    const existingCount = this.fireModePickups.filter((pk) => pk.active).length;
    if (existingCount >= 2) return;

    const pool = COLLECTIBLE_FIRE_MODE_IDS.filter((id) => id !== this.activeFireMode);
    const chosenPool = pool.length > 0 ? pool : COLLECTIBLE_FIRE_MODE_IDS;
    const modeId = chosenPool[Math.floor(Math.random() * chosenPool.length)] ?? 'cone';
    const laneYs = this.getActiveLaneYs();
    const laneY = laneYs[Math.floor(Math.random() * laneYs.length)] ?? laneYs[0] ?? BALANCE.HERO_Y;
    const startX =
      typeof spawnX === 'number'
        ? Math.max(this.getHeroX() + 110, Math.min(this.getEnemySpawnX() - 28, spawnX))
        : this.getEnemySpawnX() - 48;
    const startY = typeof spawnY === 'number' ? spawnY : laneY;

    for (const pk of this.fireModePickups) {
      if (!pk.active) {
        pk.active = true;
        pk.modeId = modeId;
        pk.x = startX;
        pk.y = Math.max(BALANCE.BATTLE_LANE_TOP + 28, Math.min(BALANCE.BATTLE_LANE_BOTTOM - 28, startY));
        pk.vx = -48 * this.getArenaSpeedScale();
        pk.bobPhase = Math.random() * Math.PI * 2;
        pk.maxLife = 12.5;
        pk.life = pk.maxLife;
        pk.radius = 17;
        return;
      }
    }
  }

  private collectFireModePickup(pk: FireModePickup): void {
    pk.active = false;
    this.fireModeBonusesCollectedInRun += 1;
    const modeDef = HERO_FIRE_MODES[pk.modeId] ?? HERO_FIRE_MODES.cone;
    const specDurBonus = this.save.equippedSpecialization === 'spec_alchemist' ? 2.0 : 0;
    const baseDur = computeFireModeBonusDuration(this.save.evolutionRanks) + specDurBonus;
    if (this.activeFireMode === pk.modeId && this.fireModeTimer > 0) {
      this.fireModeTimer = Math.min(baseDur * 1.6, this.fireModeTimer + baseDur * 0.65);
      this.fireModeMaxTimer = Math.max(this.fireModeMaxTimer, this.fireModeTimer);
    } else {
      this.activeFireMode = pk.modeId;
      this.fireModeTimer = baseDur;
      this.fireModeMaxTimer = baseDur;
    }
    this.bonusCelebrateTimer = 0.68;
    this.heroCallout = `${modeDef.shortLabel}!`;
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    audioEngine.playUnlock();
    this.spawnParticles(pk.x, pk.y, modeDef.accentColor, 14, 180, 'star');
    this.spawnFloatingText(pk.x, pk.y - 18, `BÔNUS: ${modeDef.shortLabel.toUpperCase()}!`, modeDef.accentColor, 1.18);
    this.emitHudSnapshot(true);
  }

  private updateFireModePickups(dt: number): void {
    if (this.pendingVictory !== null) return;
    this.fireModeSpawnTimer -= dt;
    if (this.fireModeSpawnTimer <= 0) {
      this.spawnFireModePickup();
      const isShower = this.currentWaveMutator === 'bonus_shower';
      this.fireModeSpawnTimer = isShower ? 5.8 + Math.random() * 1.8 : 10.5 + Math.random() * 2.5;
    }

    const heroX = this.getHeroX();
    const minX = heroX - 18;
    for (const pk of this.fireModePickups) {
      if (!pk.active) continue;
      pk.life -= dt;
      pk.bobPhase += dt * 3.8;
      pk.x += pk.vx * dt;
      if (pk.life <= 0 || pk.x < minX) {
        pk.active = false;
        continue;
      }
      if (circlesCollide(pk.x, pk.y, pk.radius + 6, heroX, this.heroY, 24)) {
        this.collectFireModePickup(pk);
      }
    }
  }

  private updateLaneHazards(dt: number): void {
    const laneCount = this.getLaneCount();
    const laneYs = this.getActiveLaneYs();
    const diffCfg = BALANCE.DIFFICULTY[this.mode];
    const hazardTimings = computeLaneHazardTimings(this.mode);
    const baseInterval = diffCfg.hazardIntervalSec > 0 ? diffCfg.hazardIntervalSec : this.world.id >= 6 ? 11.5 : 0;
    const requestedMaxHazards =
      diffCfg.maxSimultaneousHazards > 0
        ? diffCfg.maxSimultaneousHazards
        : this.world.id >= 6
          ? 1
          : 0;
    const maxHazards = computeMaxSimultaneousLaneHazards(requestedMaxHazards, laneCount);

    if (baseInterval > 0 && maxHazards > 0 && this.pendingVictory === null) {
      this.hazardSpawnTimer -= dt;
      if (this.hazardSpawnTimer <= 0) {
        const activeCount = this.laneHazards.filter((h) => h.active).length;
        if (activeCount < maxHazards) {
          const heroLane = this.heroManualLane ?? nearestLaneIndex(this.heroY, laneYs);
          const lanes = pickHazardLanes(heroLane, maxHazards - activeCount, laneCount);
          for (const li of lanes) {
            const slot = this.laneHazards[li];
            if (slot && !slot.active) {
              slot.active = true;
              slot.laneIndex = li;
              slot.state = 'telegraph';
              slot.maxTimer = hazardTimings.telegraphSec;
              slot.timer = slot.maxTimer;
              slot.hitHero = false;
            }
          }
        }
        const acidMult = this.currentWaveMutator === 'acid_rain' ? 0.65 : 1.0;
        this.hazardSpawnTimer = baseInterval * acidMult;
      }
    }

    const heroLane = nearestLaneIndex(this.heroY, laneYs);
    const heroAirborne = this.isHeroAirborne();
    for (const hz of this.laneHazards) {
      if (!hz.active) continue;
      hz.timer -= dt;
      if (hz.state === 'telegraph') {
        if (hz.timer <= 0) {
          hz.state = 'erupting';
          hz.maxTimer = hazardTimings.eruptingSec;
          hz.timer = hz.maxTimer;
          const laneY = laneYs[hz.laneIndex] ?? laneYs[0] ?? BALANCE.HERO_Y;
          this.spawnParticles(this.getHeroX() + 42, laneY, '#a3e635', 10, 140, 'star');
        }
      } else {
        if (
          !hz.hitHero &&
          canThreatHitHero({
            heroAirborne,
            heroLaneIndex: heroLane,
            threatLaneIndex: hz.laneIndex,
            heroHurtTimerSec: this.heroHurtTimer,
          })
        ) {
          hz.hitHero = true;
          this.damageHero(1);
        }
        if (hz.timer <= 0) {
          hz.active = false;
        }
      }
    }
  }

  private updateBoss(e: Enemy, dt: number): void {
    const laneCount = this.getLaneCount();
    const laneYs = this.getActiveLaneYs();
    const hpRatio = e.hp / e.maxHp;
    const phase = hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3;
    if (phase > this.bossPhaseTriggered && (phase === 2 || phase === 3)) {
      this.bossPhaseTriggered = phase;
      e.phasePopTimer = 0.38;
      this.spawnParticles(e.x, e.y, '#ffd63b', 14, 180, 'star');
      if (this.storyDialoguesEnabled()) {
        gameBus.emit('story:dialogue', getBossPhaseDialogue(this.world.id, phase));
      }
    }
    const bossWorld = this.world.id;
    const worldPaceMult = bossWorld === 3 ? 1.18 : bossWorld >= 5 ? 1.12 : 1.0;
    const speedScale = (phase === 3 ? 1.45 : phase === 2 ? 1.22 : 1.0) * worldPaceMult;

    // World 5 Imperador Brócolis: once below 55% HP, regenerates a partial armored bark shield
    if (bossWorld === 5 && hpRatio <= 0.55 && !e.blinked) {
      e.blinked = true;
      e.shellHp = Math.max(e.shellHp, Math.round(e.maxShellHp * 0.45));
      this.spawnFloatingText(e.x, e.y - 42, 'CASCA IMPERIAL!', '#ffd63b', 1.1);
      this.spawnParticles(e.x, e.y, '#ffd63b', 14, 180, 'star');
    }

    e.x += e.vx * dt * speedScale;
    e.y += e.vy * dt * speedScale;

    const minBossX = this.getBattleRight() - 195;
    const maxBossX = this.getBattleRight() - 55;
    if (e.x < minBossX) {
      e.x = minBossX;
      e.vx = Math.abs(e.vx);
    }
    if (e.x > maxBossX) {
      e.x = maxBossX;
      e.vx = -Math.abs(e.vx);
    }
    const minBossY = laneYs[0] ?? BALANCE.HERO_Y;
    const maxBossY = laneYs[laneYs.length - 1] ?? minBossY;
    if (e.y < minBossY) {
      e.y = minBossY;
      e.vy = laneCount > 1 ? Math.abs(e.vy) : 0;
    }
    if (e.y > maxBossY) {
      e.y = maxBossY;
      e.vy = laneCount > 1 ? -Math.abs(e.vy) : 0;
    }

    e.attackCooldown -= dt;
    if (e.attackCooldown <= 1.1 && e.attackCooldown > 0) {
      e.telegraphTimer = e.attackCooldown;
    }
    if (e.attackCooldown <= 0) {
      e.telegraphTimer = 0;
      e.recoilTimer = 0.22;
      const baseCd = phase === 3 ? 2.35 : 3.05;
      const worldCdMult = bossWorld === 3 ? 0.85 : bossWorld === 6 ? 0.9 : 1.0;
      e.attackCooldown = baseCd * worldCdMult * BALANCE.DIFFICULTY[this.mode].bossCooldownMult;
      e.bossPattern = (e.bossPattern + 1) % 3;

      const heroX = this.getHeroX();
      const heroLane = this.heroManualLane ?? nearestLaneIndex(this.heroY, laneYs);

      if (bossWorld === 4 && laneCount > 1) {
        // World 4 Espectro Espinafre blinks cleanly to a flanking lane before striking
        const nextLane = (nearestLaneIndex(e.y, laneYs) + 1 + Math.floor(Math.random() * (laneCount - 1))) % laneCount;
        e.y = laneYs[nextLane] ?? e.y;
        this.spawnParticles(e.x, e.y, '#69f0dc', 10, 140, 'star');
      }

      if (e.bossPattern === 0) {
        for (const laneIdx of computeBossVolleyLanes(heroLane, laneCount)) {
          const laneY = laneYs[laneIdx] ?? laneYs[0] ?? BALANCE.HERO_Y;
          this.spawnVitamin(e.x - 38, laneY, heroX, laneY);
        }
      } else if (e.bossPattern === 1) {
        const topLaneY = laneYs[0] ?? BALANCE.HERO_Y;
        const bottomLaneY = laneYs[laneYs.length - 1] ?? topLaneY;
        const secondX = laneCount === 1 ? e.x - 10 : e.x - 36;
        if (bossWorld === 2) {
          this.spawnEnemy('couve_bomba', e.x - 40, topLaneY);
          this.spawnEnemy('quiabo', secondX, bottomLaneY);
        } else if (bossWorld === 3) {
          this.spawnEnemy('jilo', e.x - 40, topLaneY);
          this.spawnEnemy('quiabo', secondX, bottomLaneY);
        } else if (bossWorld === 4) {
          this.spawnEnemy('espinafre', e.x - 40, topLaneY);
          this.spawnEnemy('jilo', secondX, bottomLaneY);
        } else if (bossWorld === 5) {
          this.spawnEnemy('brocolis', e.x - 40, topLaneY);
          this.spawnEnemy('couve_bomba', secondX, bottomLaneY);
        } else if (bossWorld === 6) {
          this.spawnEnemy('espinafre', e.x - 40, topLaneY);
          this.spawnEnemy('couve_bomba', secondX, bottomLaneY);
          const hazardSlot = laneCount > 1 ? this.laneHazards.find((h) => !h.active) : undefined;
          if (hazardSlot) {
            const pickLanes = pickHazardLanes(heroLane, 1, laneCount);
            if (pickLanes.length > 0) {
              const hazardTimings = computeLaneHazardTimings(this.mode);
              hazardSlot.active = true;
              hazardSlot.laneIndex = pickLanes[0] ?? heroLane;
              hazardSlot.state = 'telegraph';
              hazardSlot.maxTimer = hazardTimings.telegraphSec;
              hazardSlot.timer = hazardSlot.maxTimer;
              hazardSlot.hitHero = false;
            }
          }
        } else {
          this.spawnEnemy('quiabo', e.x - 40, topLaneY);
          this.spawnEnemy('brocolis', secondX, bottomLaneY);
        }
      } else {
        if (bossWorld >= 3) {
          this.spawnVitamin(e.x - 26, e.y - 16, heroX, this.heroY - 38);
          this.spawnVitamin(e.x - 26, e.y, heroX, this.heroY);
          this.spawnVitamin(e.x - 26, e.y + 16, heroX, this.heroY + 38);
        } else {
          this.spawnVitamin(e.x - 26, e.y - 12, heroX, this.heroY);
          this.spawnVitamin(e.x - 26, e.y + 12, heroX, this.heroY);
        }
      }
    }
  }

  private spawnVitamin(x: number, y: number, targetX: number, targetY: number): void {
    const dx = targetX - x;
    const dy = targetY - y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = (205 + this.world.difficulty * 16) * this.getArenaSpeedScale();
    for (const v of this.vitamins) {
      if (!v.active) {
        v.active = true;
        v.x = x;
        v.y = y;
        v.vx = (dx / dist) * speed;
        v.vy = (dy / dist) * speed;
        v.radius = 6;
        v.reflected = false;
        return;
      }
    }
  }

  private updateVitamins(dt: number): void {
    const vitResistRank = this.save.evolutionRanks['gor_vitamin'] ?? 0;
    const reflectChance = vitResistRank >= 2 ? 0.6 : vitResistRank === 1 ? 0.35 : 0;
    const heroX = this.getHeroX();
    const minX = this.getBattleLeft() - 20;
    const maxX = this.getBattleRight() + 20;
    const laneYs = this.getActiveLaneYs();
    const heroLaneIdx = nearestLaneIndex(this.heroY, laneYs);
    const heroAirborne = this.isHeroAirborne();

    for (const v of this.vitamins) {
      if (!v.active) continue;
      v.x += v.vx * dt;
      v.y += v.vy * dt;

      if (v.x < minX || v.x > maxX || v.y < 0 || v.y > BALANCE.LOGICAL_HEIGHT) {
        v.active = false;
        continue;
      }

      if (v.reflected) {
        for (const e of this.enemies) {
          if (!e.active || e.dying) continue;
          if (doesProjectileHitEnemy(v.x, v.y, v.radius + 2, e)) {
            v.active = false;
            const dmg = 26 + this.world.difficulty * 8;
            this.applyDamageToEnemy(e, dmg, true, v.x, v.y, true);
            break;
          }
        }
        continue;
      }

      if (
        circlesCollide(v.x, v.y, v.radius, heroX, this.heroY, 20) &&
        canThreatHitHero({
          heroAirborne,
          heroLaneIndex: heroLaneIdx,
          threatLaneIndex: nearestLaneIndex(v.y, laneYs),
        })
      ) {
        if (reflectChance > 0 && Math.random() < reflectChance) {
          v.reflected = true;
          v.x = heroX + 24;
          v.vx = Math.abs(v.vx) * 1.45 + 110;
          v.vy = -v.vy * 0.35;
          this.spawnFloatingText(heroX + 18, this.heroY - 22, 'REBATEU!', '#67e8d6', 0.98);
          this.spawnParticles(heroX + 18, this.heroY, '#67e8d6', 8, 140, 'star');
          audioEngine.playEnemyHit(false);
        } else {
          v.active = false;
          this.damageHero(1);
        }
      }
    }
  }

  private damageHero(amount = 1): void {
    if (this.pendingVictory !== null) return;
    this.heroHitsTakenInRun += 1;
    this.waveTookDamage = true;
    this.heroHp = Math.max(0, this.heroHp - amount);
    this.heroHurtDuration = 0.58;
    this.heroHurtTimer = this.heroHurtDuration;
    this.heroHurtKnockback = 12;
    this.heroSquashX = 1.24;
    this.heroSquashY = 0.78;
    this.heroRegenTimer = 0;
    this.funnelStreak = 0;
    this.combo = 0;
    this.heroCallout = amount >= 2 ? 'Bomba!!' : 'Ai!';
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;

    this.triggerShake(4.5, 0.16);
    this.triggerFlash('#ff2a55', 0.30);
    audioEngine.playHeroHurt();
    this.spawnParticles(this.getHeroX(), this.heroY, '#ff4d6d', 8, 150, 'circle');

    if (this.heroHp <= 0) {
      this.defeatReason = 'hero';
      this.pendingVictory = false;
      this.endDelayTimer = 0.55;
    }
  }

  private damageCastle(amount = 1): void {
    if (this.pendingVictory !== null) return;
    this.castleHp = Math.max(0, this.castleHp - amount);
    this.waveTookDamage = true;
    this.combo = 0;
    this.heroCallout = 'Castelo atingido!';
    this.heroCalloutTimer = BALANCE.MESSAGE_AUTOHIDE_SEC;
    this.triggerShake(4.8, 0.18);
    this.triggerFlash('#fb7185', 0.28);
    audioEngine.playHeroHurt();
    const castleX = this.getHeroX() - 34;
    this.spawnParticles(castleX, this.heroY, '#ffd63b', 8, 140, 'rect');
    this.spawnFloatingText(castleX + 12, BALANCE.BATTLE_LANE_TOP + 26, `-${amount} Castelo!`, '#fb7185', 1.1);

    if (this.castleHp <= 0) {
      this.defeatReason = 'castle';
      this.pendingVictory = false;
      this.endDelayTimer = 0.6;
    }
  }

  private findNearestEnemy(x: number, y: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (!e.active || e.dying) continue;
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number,
    shape: 'circle' | 'rect' | 'star'
  ): void {
    if (this.save.settings.reduceMotion) count = Math.min(count, 2);
    if (this.currentFps < BALANCE.FPS_LOW_THRESHOLD) count = Math.ceil(count * 0.5);
    if (count <= 0) return;

    const baseAng = Math.random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor % this.particles.length;
      this.particleCursor = (idx + 1) % this.particles.length;
      const pt = this.particles[idx];
      // Even angular sector spacing + small ring offset so particles never clump on top of each other
      const ang = baseAng + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.32;
      const ringRadius = 6 + (i % 3) * 4;
      const spd = speed * (0.55 + Math.random() * 0.5);
      pt.active = true;
      pt.x = x + Math.cos(ang) * ringRadius;
      pt.y = y + Math.sin(ang) * ringRadius;
      pt.vx = Math.cos(ang) * spd;
      pt.vy = Math.sin(ang) * spd - 24;
      pt.size = 2.2 + Math.random() * 2.1;
      pt.maxLife = 0.28 + Math.random() * 0.22;
      pt.life = pt.maxLife;
      pt.color = color;
      pt.gravity = 190;
      pt.shape = shape;
      pt.rot = ang;
      pt.vRot = (Math.random() - 0.5) * 8;
    }
  }

  private updateParticles(dt: number): void {
    const drag = Math.exp(-3.4 * dt);
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vx *= drag;
      pt.vy = pt.vy * drag + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1): void {
    const idx = this.textCursor % this.floatingTexts.length;
    this.textCursor = (idx + 1) % this.floatingTexts.length;
    const ft = this.floatingTexts[idx];
    ft.active = true;
    ft.kind = 'callout';
    ft.startX = x;
    ft.startY = y;
    ft.ctrlX = x + (Math.random() - 0.5) * 24;
    ft.ctrlY = y - 24;
    ft.endX = x + (Math.random() - 0.5) * 14;
    ft.endY = y - 38;
    ft.x = x;
    ft.y = y;
    ft.vx = 0;
    ft.vy = 0;
    ft.gravity = 0;
    ft.drag = 0;
    ft.rot = 0;
    ft.vRot = 0;
    ft.maxLife = 0.52;
    ft.life = ft.maxLife;
    ft.text = text;
    ft.color = color;
    ft.secondaryColor = color;
    ft.scale = scale;
  }

  private spawnDamageNumber(
    x: number,
    y: number,
    amount: number,
    opts: { isCrit: boolean; isExtra?: boolean; isShell?: boolean; suffixOverride?: string }
  ): void {
    const idx = this.textCursor % this.floatingTexts.length;
    this.textCursor = (idx + 1) % this.floatingTexts.length;
    const ft = this.floatingTexts[idx];
    const tier = classifyDamageNumberKind(opts);
    const style = computeDamageNumberStyle(tier);
    const vel = computeDamageNumberVelocity(tier, this.damageFanCursor++, Math.random());
    const spawnX = x + (Math.random() - 0.5) * 14;
    const spawnY = y + (Math.random() - 0.5) * 8;

    ft.active = true;
    ft.kind = tier;
    ft.x = spawnX;
    ft.y = spawnY;
    ft.startX = spawnX;
    ft.startY = spawnY;
    ft.ctrlX = spawnX;
    ft.ctrlY = spawnY;
    ft.endX = spawnX;
    ft.endY = spawnY;
    ft.vx = vel.vx;
    ft.vy = vel.vy;
    ft.gravity = vel.gravity;
    ft.drag = vel.drag;
    ft.rot = vel.rot;
    ft.vRot = vel.vRot;
    ft.maxLife = style.lifeSec;
    ft.life = style.lifeSec;
    ft.text = `${amount}${opts.suffixOverride ?? style.suffix}`;
    ft.color = style.topColor;
    ft.secondaryColor = style.bottomColor;
    ft.scale = style.baseScale;
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      if (!ft.active) continue;
      ft.life -= dt;
      if (ft.life <= 0) {
        ft.active = false;
        continue;
      }
      if (ft.kind === 'callout') {
        const t = 1 - ft.life / ft.maxLife;
        const omt = 1 - t;
        ft.x = omt * omt * ft.startX + 2 * omt * t * ft.ctrlX + t * t * ft.endX;
        ft.y = omt * omt * ft.startY + 2 * omt * t * ft.ctrlY + t * t * ft.endY;
      } else {
        const damp = Math.exp(-ft.drag * dt);
        ft.vx *= damp;
        ft.vy += ft.gravity * dt;
        ft.x += ft.vx * dt;
        ft.y += ft.vy * dt;
        ft.rot += ft.vRot * dt;
      }
    }
  }

  private triggerShake(intensity: number, duration: number): void {
    if (this.save.settings.reduceMotion) return;
    this.shakeIntensity = Math.min(BALANCE.SHAKE_MAX_PX, Math.max(this.shakeIntensity, intensity));
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private triggerFlash(color: string, alpha: number): void {
    if (this.save.settings.reduceMotion) return;
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  private getObjectiveProgressInfo(): { progress: number; target: number; label: string } {
    switch (this.stage.objectiveKind) {
      case 'purify_bridge': {
        const purity = this.getBridgePurityPct();
        return { progress: purity, target: 100, label: `Ponte ${purity}%` };
      }
      case 'seal_portal': {
        const damaged = Math.max(0, this.portalMaxHp - this.portalHp);
        const target = Math.max(1, this.portalMaxHp);
        return {
          progress: damaged,
          target,
          label: `Portal ${Math.max(0, this.portalHp)}/${this.portalMaxHp}`,
        };
      }
      case 'charge_oven': {
        const pct = Math.min(100, Math.round(this.ovenCharge));
        return { progress: pct, target: 100, label: `Forno ${pct}%` };
      }
      case 'defeat_boss': {
        const boss = this.enemies.find((e) => e.active && e.kind === 'boss');
        if (boss) {
          const done = Math.max(0, boss.maxHp - boss.hp);
          const hpPct = Math.max(0, Math.round((boss.hp / Math.max(1, boss.maxHp)) * 100));
          return { progress: done, target: boss.maxHp, label: `${this.world.bossName}: ${hpPct}%` };
        }
        return {
          progress: this.bossDefeated ? this.stage.wavesCount : Math.max(0, this.waveIndex - 1),
          target: this.stage.wavesCount,
          label: `Ondas ${this.waveIndex}/${this.stage.wavesCount}`,
        };
      }
      case 'protect_castle':
      default: {
        const done = this.pendingVictory === true ? this.stage.wavesCount : Math.max(0, this.waveIndex - 1);
        return {
          progress: done,
          target: this.stage.wavesCount,
          label: `Onda ${this.waveIndex}/${this.stage.wavesCount}`,
        };
      }
    }
  }

  private finalizeRun(victory: boolean): void {
    const boss = this.enemies.find((e) => e.active && e.kind === 'boss');
    const objInfo = this.getObjectiveProgressInfo();
    const bossHpRemainingPct = victory
      ? 0
      : boss
        ? Math.round((boss.hp / boss.maxHp) * 100)
        : this.stage.objectiveKind === 'seal_portal' && this.portalMaxHp > 0
          ? Math.round((this.portalHp / this.portalMaxHp) * 100)
          : this.stage.objectiveKind === 'charge_oven'
            ? Math.max(0, 100 - Math.round(this.ovenCharge))
            : this.stage.objectiveKind === 'purify_bridge'
              ? Math.max(0, 100 - this.getBridgePurityPct())
              : Math.max(0, Math.round(((this.stage.wavesCount - this.waveIndex + 1) / Math.max(1, this.stage.wavesCount)) * 100));

    const accuracyPct = this.candiesFired > 0 ? Math.min(100, Math.round((this.candiesHit / this.candiesFired) * 100)) : 0;
    const purityPct = this.getBridgePurityPct();
    const starEval = evaluateStageStars({
      stageId: this.stage.id,
      mode: this.mode,
      victory,
      score: this.score,
      heroHp: this.heroHp,
      heroMaxHp: this.heroMaxHp,
      castleHp: this.castleHp,
      castleMaxHp: this.castleMaxHp,
      funnelHits: this.funnelHits,
      bridgePurityPct: purityPct,
    });

    const diffKey = `${this.stage.id}:${this.mode}`;
    const isFirstClearOnMode = victory && (this.save.stageDifficultyStars?.[diffKey] ?? 0) === 0;
    const progressRatio = objInfo.target > 0 ? Math.min(1, objInfo.progress / objInfo.target) : 0;
    const rewards = computeRunRewards({
      stageId: this.stage.id,
      mode: this.mode,
      victory,
      score: this.score,
      enemiesKilled: this.enemiesKilled,
      funnelHits: this.funnelHits,
      progressRatio,
      crystalLuckRank: this.save.evolutionRanks['ast_crystal_luck'] ?? 0,
      isFirstClearOnMode,
    });

    const prevBest = this.save.stageBestScores[this.stage.id] ?? 0;
    const nextStage = victory ? getNextStage(this.stage.id) : null;
    const unlockedNewStage =
      victory && nextStage && this.stage.order >= (this.save.highestStageOrderUnlocked ?? 1);

    const summary: RunEndSummary = {
      victory,
      worldId: this.world.id,
      worldName: this.world.name,
      stageId: this.stage.id,
      stageName: this.stage.name,
      objectiveKind: this.stage.objectiveKind,
      objectiveTitle: this.stage.objectiveTitle,
      objectiveCompleted: victory,
      objectiveProgressLabel: victory ? 'Concluído!' : objInfo.label,
      castleHpRemaining: this.castleHp,
      castleMaxHp: this.castleMaxHp,
      defeatReason: victory ? undefined : this.defeatReason ?? 'hero',
      mode: this.mode,
      score: this.score,
      bestScore: Math.max(prevBest, this.score),
      starsEarned: starEval.starsEarned,
      starCriteria: starEval.criteria,
      maxCombo: this.maxCombo,
      accuracyPct,
      candiesFired: this.candiesFired,
      funnelHits: this.funnelHits,
      enemiesKilled: this.enemiesKilled,
      fireModeBonusesCollectedInRun: this.fireModeBonusesCollectedInRun,
      usedManualCannonInRun: this.usedManualCannonInRun,
      heroControlMode: this.getHeroControlMode(),
      heroHitsTakenInRun: this.heroHitsTakenInRun,
      elapsedSec: Math.round(this.simTime),
      xpEarned: rewards.xpEarned,
      coinsEarned: rewards.coinsEarned,
      crystalsEarned: rewards.crystalsEarned,
      firstClearBonusCoins: rewards.firstClearBonusCoins,
      firstClearBonusCrystals: rewards.firstClearBonusCrystals,
      afkGuardTriggered: rewards.afkGuardTriggered,
      heroHpRemaining: this.heroHp,
      bossHpRemainingPct,
      newlyUnlockedCandies: [],
      newlyUnlockedWorld:
        unlockedNewStage && nextStage && nextStage.worldId > this.world.id ? nextStage.worldId : null,
      newlyUnlockedStageId: unlockedNewStage && nextStage ? nextStage.id : null,
      leveledUp: false,
      newLevel: this.save.level,
    };

    this.setStoryPaused(false);
    this.setState('gameover');
    this.onRunEndCallback(summary, this.broccoliKillsInRun, this.bestFunnelStreakInRun);
    if (this.storyDialoguesEnabled()) {
      gameBus.emit(
        'story:dialogue',
        getRunEndDialogue({
          victory,
          stageId: this.stage.id,
          worldId: this.world.id,
          bossSpawned: this.bossSpawned,
          bossDefeated: this.bossDefeated,
          defeatReason: this.defeatReason,
        })
      );
    }
    gameBus.emit('run:ended', summary);
  }

  private emitHudSnapshot(force: boolean): void {
    if (!force && this.simTime - this.lastHudEmit < 0.12) return;

    const boss = this.enemies.find((e) => e.active && e.kind === 'boss');
    const objInfo = this.getObjectiveProgressInfo();
    const purity = this.getBridgePurityPct();
    const dangerWarning = this.dangerNoticeTimer > 0;
    const labelActive = this.simTime - this.lastFunnelTimestamp < BALANCE.MESSAGE_AUTOHIDE_SEC ? this.lastFunnelLabel : null;
    const enemiesPresent = this.hasActiveEnemiesOnScreen();
    const reserveCount = this.heroAmmoQueue.length;
    const caps = computeStorageCapacities(this.save.evolutionRanks);
    const autoFire = this.save.settings.autoFire;
    const heroControlMode = this.getHeroControlMode();
    const laneCount = this.getLaneCount();
    const heroLaneIndex = this.heroManualLane ?? nearestLaneIndex(this.heroY, this.getActiveLaneYs());
    const activeFireMode = this.activeFireMode;
    const fireModeRemainingSec =
      activeFireMode === 'cadenciado' ? 0 : Number(this.fireModeTimer.toFixed(1));
    const fireModeMaxSec =
      activeFireMode === 'cadenciado' ? 0 : Number(this.fireModeMaxTimer.toFixed(1));
    const fireModeTenths = Math.round(fireModeRemainingSec * 10);
    const returnTenths = Math.round(this.heroManualReturnTimer * 10);
    const turboStrawCorridor: ChamberCorridor =
      this.strawRoutes.left.isTurbo
        ? 'left'
        : this.strawRoutes.right.isTurbo
          ? 'right'
          : 'center';
    const activeCandyId = this.getActiveCandyId();
    const secondaryCandyId = this.getSecondaryCandyId();
    const activeCandySlot = this.activeCandySlot;
    const ultimateUnlocked = this.save.unlockedCandies.includes('estrela_acucar');
    const ultimateTempNorm = Math.max(0, Math.min(1, this.ultimateTemp / ULTIMATE_TEMP_MAX));
    const key = `${this.stage.id}_${laneCount}_${this.score}_${this.combo}_${this.heroHp}_${this.castleHp}_${this.castleRepairProgress}_${objInfo.label}_${this.waveIndex}_${boss ? boss.hp : 0}_${dangerWarning}_${labelActive}_${this.ultimateUsed}_${Math.round(this.ultimateTemp)}_${ultimateUnlocked}_${reserveCount}_${caps.heroMax}_${heroControlMode}_${heroLaneIndex}_${this.heroManualLane}_${returnTenths}_${activeFireMode}_${fireModeTenths}_${this.currentWaveMutator}_${enemiesPresent}_${autoFire}_${this.cannonAmmoReserve}_${caps.cannonMax}_${Math.round(this.cannonChargeProgress * 10)}_${activeCandyId}_${activeCandySlot}_${turboStrawCorridor}`;
    if (!force && key === this.lastHudKey) return;

    this.lastHudEmit = this.simTime;
    this.lastHudKey = key;

    const activeCandyDef = CANDIES[activeCandyId] ?? CANDIES.jujuba;

    const snap: RunHudSnapshot = {
      worldId: this.world.id,
      worldName: this.world.name,
      stageId: this.stage.id,
      stageName: this.stage.name,
      objectiveKind: this.stage.objectiveKind,
      objectiveTitle: this.stage.objectiveTitle,
      objectiveProgress: objInfo.progress,
      objectiveTarget: objInfo.target,
      objectiveProgressLabel: objInfo.label,
      castleHp: this.castleHp,
      castleMaxHp: this.castleMaxHp,
      bridgePurityPct: purity,
      mode: this.mode,
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboTimerNorm: this.combo > 0 ? Math.max(0, this.comboTimer / BALANCE.COMBO_DECAY_SEC) : 0,
      autoFire,
      cannonReserveCount: this.cannonAmmoReserve,
      cannonReserveMax: caps.cannonMax,
      cannonChargeNorm: this.cannonChargeProgress,
      heroHp: this.heroHp,
      heroMaxHp: this.heroMaxHp,
      heroReserveCount: reserveCount,
      heroReserveMax: caps.heroMax,
      heroControlMode,
      laneCount,
      heroLaneIndex,
      heroManualLane: this.heroManualLane,
      heroManualReturnSec: Number(this.heroManualReturnTimer.toFixed(1)),
      heroManualReturnMaxSec: computeAssistedReturnDelaySec(this.mode),
      activeFireMode,
      fireModeRemainingSec,
      fireModeMaxSec,
      waveMutator: this.currentWaveMutator,
      enemiesPresent,
      waveIndex: this.waveIndex,
      totalWaves: this.stage.wavesCount,
      activeCandy: activeCandyId,
      secondaryCandy: secondaryCandyId,
      activeCandySlot,
      candyCooldownNorm: Math.min(1, this.fireCooldown / activeCandyDef.cooldownSec),
      castleRepairProgress: this.castleRepairProgress,
      castleRepairTarget: 6,
      turboStrawCorridor,
      ultimateUnlocked,
      ultimateTempNorm,
      ultimateReady: ultimateUnlocked && this.ultimateTemp >= ULTIMATE_TEMP_MAX,
      ultimateUsed: this.ultimateUsed,
      dangerWarning,
      lastFunnelLabel: labelActive,
      lastFunnelTimestamp: this.lastFunnelTimestamp,
      bossActive: Boolean(boss),
      bossName: this.world.bossName,
      bossHp: boss ? Math.max(0, boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossShell: boss ? Math.max(0, boss.shellHp) : 0,
      bossMaxShell: boss ? boss.maxShellHp : 1,
      bossPhase: boss ? (boss.hp / boss.maxHp > 0.66 ? 1 : boss.hp / boss.maxHp > 0.33 ? 2 : 3) : 1,
      candiesFired: this.candiesFired,
      candiesHit: this.candiesHit,
      funnelHits: this.funnelHits,
      enemiesKilled: this.enemiesKilled,
      elapsedSec: Math.round(this.simTime),
      fps: this.currentFps,
      renderScale: Number(this.renderScale.toFixed(2)),
    };

    gameBus.emit('hud:update', snap);
  }

  isHudIdle(): boolean {
    return this.idleTime >= BALANCE.IDLE_HUD_FADE_SEC;
  }

  // ==================== RENDERING ====================
  private renderFrame(): void {
    // TownHomeScreen fully covers the viewport on 'title'; skip hidden battle canvas redraws
    if (this.screenState === 'title') {
      return;
    }
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = this.currentFps < BALANCE.FPS_LOW_THRESHOLD ? 'low' : 'medium';
    const ch = this.canvas.height;
    const scale = ch / this.logicalViewHeight;
    const { viewTop, viewHeight } = this.getLogicalFrame();
    const laneOffsetX = (this.logicalViewWidth - BALANCE.LOGICAL_WIDTH) / 2;
    const laneOffsetY = (this.logicalViewHeight - viewHeight) * 0.45 - viewTop;
    const heroX = this.getHeroX();
    const battleLeft = this.getBattleLeft();
    const battleRight = this.getBattleRight();

    this.ensureSkyCache();

    const sceneView: SceneRenderView = {
      simTime: this.simTime,
      screenState: this.screenState,
      world: this.world,
      stage: this.stage,
      skyCacheCanvas: this.skyCacheCanvas,
      battleLeft,
      battleRight,
      heroX,
      enemySpawnX: this.getEnemySpawnX(),
      dangerLineX: this.getDangerLineX(),
      laneTaintFrontX: this.laneTaintFrontX,
      heroManualLane: this.heroManualLane,
      heroTargetY: this.heroTargetY,
      heroManualReturnTimer: this.heroManualReturnTimer,
      heroManualReturnMaxSec: computeAssistedReturnDelaySec(this.mode),
      castleHp: this.castleHp,
      castleMaxHp: this.castleMaxHp,
      ovenCharge: this.ovenCharge,
      ultimateUnlocked: this.save.unlockedCandies.includes('estrela_acucar'),
      ultimateTempNorm: Math.max(0, Math.min(1, this.ultimateTemp / ULTIMATE_TEMP_MAX)),
      ultimateReady: this.isUltimateAvailable(),
      portalHitFlash: this.portalHitFlash,
      portalHp: this.portalHp,
      portalMaxHp: this.portalMaxHp,
      colorblindMode: this.save.settings.colorblindMode,
      reduceMotion: this.save.settings.reduceMotion,
      waveMutator: this.currentWaveMutator,
      bgCandies: this.bgCandies,
      candySprites: this.candySprites,
      enemies: this.enemies,
    };

    const chamberView: ChamberRenderView = {
      simTime: this.simTime,
      worldId: this.world.id,
      heroX,
      cannonX: this.cannonX,
      equippedCandy: this.getActiveCandyId(),
      colorblindMode: this.save.settings.colorblindMode,
      reduceMotion: this.save.settings.reduceMotion,
      breakHintTimer: this.breakHintTimer,
      labyrinth: this.labyrinth,
      baffleHitTimers: this.baffleHitTimers,
      strawRoutes: this.strawRoutes,
      strawPulse: this.strawPulse,
      gates: this.gates,
      locks: this.locks,
      bumpers: this.bumpers,
      gateRipples: this.gateRipples,
      splitArcs: this.splitArcs,
      candySprites: this.candySprites,
    };

    const cannonHeroView: CannonAndHeroRenderView = {
      simTime: this.simTime,
      screenState: this.screenState,
      battleLeft,
      battleRight,
      logicalViewHeight: this.logicalViewHeight,
      heroX,
      heroY: this.heroY,
      heroVy: this.heroVy,
      heroMovePhase: this.heroMovePhase,
      heroJumpDir: this.heroJumpDir,
      heroJumpProgress: this.heroJumpProgress,
      heroHp: this.heroHp,
      heroTilt: this.heroTilt,
      heroSquashX: this.heroSquashX,
      heroSquashY: this.heroSquashY,
      heroRecoil: this.heroRecoil,
      heroHurtTimer: this.heroHurtTimer,
      heroHurtDuration: this.heroHurtDuration,
      heroHurtKnockback: this.heroHurtKnockback,
      heroShotTimer: this.heroShotTimer,
      heroShotDuration: this.heroShotDuration,
      heroShotStyle: this.heroShotStyle,
      heroBlinkTimer: this.heroBlinkTimer,
      heroMuzzleFlash: this.heroMuzzleFlash,
      heroCallout: this.heroCallout,
      heroCalloutTimer: this.heroCalloutTimer,
      heroAmmoQueueLength: this.heroAmmoQueue.length,
      activeFireMode: this.activeFireMode,
      bonusCelebrateTimer: this.bonusCelebrateTimer,
      hasActiveEnemiesOnScreen: this.hasActiveEnemiesOnScreen(),
      heroSpriteSheet: this.heroSpriteSheet,
      cannonX: this.cannonX,
      cannonRecoil: this.cannonRecoil,
      cannonSquash: this.cannonSquash,
      fireCooldown: this.fireCooldown,
      muzzleFlash: this.muzzleFlash,
      cannonAmmoReserve: this.cannonAmmoReserve,
      cannonChargeProgress: this.cannonChargeProgress,
      equippedCandy: this.getActiveCandyId(),
      equippedSkin: this.save.equippedSkin,
      colorblindMode: this.save.settings.colorblindMode,
      autoFire: this.save.settings.autoFire,
      heroControlMode: this.getHeroControlMode(),
      evolutionRanks: this.save.evolutionRanks,
      candySprites: this.candySprites,
    };

    ctx.save();
    ctx.scale(scale, scale);

    if (this.zoomPulseTimer > 0 && !this.save.settings.reduceMotion) {
      const z = 1 + Math.sin((this.zoomPulseTimer / 0.35) * Math.PI) * 0.035;
      ctx.translate(this.logicalViewWidth / 2, this.logicalViewHeight / 2);
      ctx.scale(z, z);
      ctx.translate(-this.logicalViewWidth / 2, -this.logicalViewHeight / 2);
    }

    if (this.shakeTimer > 0 && !this.save.settings.reduceMotion) {
      const amp = this.shakeIntensity * Math.min(1, this.shakeTimer / BALANCE.SHAKE_DURATION_SEC);
      const sx = Math.sin(this.simTime * 86) * amp;
      const sy = Math.cos(this.simTime * 71) * amp;
      ctx.translate(sx, sy);
    }

    renderParallaxBackground(ctx, this.logicalViewWidth, this.logicalViewHeight, sceneView);

    if (this.screenState === 'boot') {
      renderBgCandies(ctx, sceneView);
    }

    ctx.translate(laneOffsetX, laneOffsetY);

    renderTopBattleBridge(ctx, sceneView);

    if (this.screenState === 'boot') {
      renderGiantSodaStraws(ctx, false, chamberView);
      renderChibiHero(ctx, cannonHeroView);
      renderCannonPlatform(ctx, cannonHeroView);
      renderConfectionerCannon(ctx, cannonHeroView);
    } else {
      const combatView: CombatRenderView = {
        simTime: this.simTime,
        worldId: this.world.id,
        laneCount: this.getLaneCount(),
        heroX,
        heroY: this.heroY,
        heroManualLane: this.heroManualLane,
        enemySpawnX: sceneView.enemySpawnX,
        colorblindMode: this.save.settings.colorblindMode,
        reduceMotion: this.save.settings.reduceMotion,
        waveMutator: this.currentWaveMutator,
        ammoFeeds: this.ammoFeeds,
        projectiles: this.projectiles,
        puddles: this.puddles,
        enemies: this.enemies,
        fireModePickups: this.fireModePickups,
        laneHazards: this.laneHazards,
        vitamins: this.vitamins,
        particles: this.particles,
        floatingTexts: this.floatingTexts,
        candySprites: this.candySprites,
        enemySprites: this.enemySprites,
      };

      renderCandyChamber(ctx, chamberView);
      renderGiantSodaStraws(ctx, false, chamberView);
      renderSplitEffects(ctx, chamberView);
      renderAmmoFeeds(ctx, combatView);
      renderGiantSodaStraws(ctx, true, chamberView);
      renderBitterBumpers(ctx, chamberView);
      renderGates(ctx, chamberView);
      renderLocks(ctx, chamberView);
      renderStrategicAimAndCounters(ctx, chamberView);
      renderDangerLine(ctx, sceneView);
      renderLaneHazards(ctx, combatView);
      renderPuddles(ctx, combatView);
      renderFireModePickups(ctx, combatView);
      renderEnemies(ctx, combatView);
      renderVitamins(ctx, combatView);
      renderProjectiles(ctx, combatView);
      renderChibiHero(ctx, cannonHeroView);
      renderCannonPlatform(ctx, cannonHeroView);
      renderConfectionerCannon(ctx, cannonHeroView);
      renderParticles(ctx, combatView);
      renderFloatingTexts(ctx, combatView);

      if (this.screenState === 'playing' && !this.storyPaused && this.battleSpeech) {
        renderBattleSpeechBubble(ctx, this.battleSpeech, sceneView, heroX, this.heroY);
      }

      if (
        this.screenState === 'playing' &&
        !this.storyPaused &&
        this.onboardingState.active &&
        this.onboardingState.step !== 'done'
      ) {
        const centerStraw = this.strawRoutes.center;
        renderOnboardingVisualGuide(ctx, {
          step: this.onboardingState.step,
          simTime: this.simTime,
          reduceMotion: this.save.settings.reduceMotion,
          battleLeft,
          battleRight,
          heroX,
          heroY: this.heroY,
          cannonX: this.cannonX,
          laneCount: this.getLaneCount(),
          heroControlMode: this.getHeroControlMode(),
          ultimateReady: this.isUltimateAvailable(),
          strawMouthX: centerStraw?.mouthX ?? 310,
          strawMouthY: centerStraw?.mouthY ?? 516,
        });
      }
    }

    if (this.combo >= 10 && this.screenState === 'playing') {
      ctx.strokeStyle = 'rgba(255, 214, 59, 0.45)';
      ctx.lineWidth = 6;
      ctx.strokeRect(battleLeft + 3, 3, this.logicalViewWidth - 6, BALANCE.LOGICAL_HEIGHT - 6);
    }

    if (this.chromaticTimer > 0 && !this.save.settings.reduceMotion) {
      const alpha = (this.chromaticTimer / 0.45) * 0.25;
      ctx.fillStyle = `rgba(255, 40, 110, ${alpha})`;
      ctx.fillRect(-laneOffsetX, -laneOffsetY, this.logicalViewWidth, this.logicalViewHeight);
    }

    if (this.flashAlpha > 0) {
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(-laneOffsetX, -laneOffsetY, this.logicalViewWidth, this.logicalViewHeight);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
