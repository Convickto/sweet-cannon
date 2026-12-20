export type GameScreenState = 'boot' | 'title' | 'playing' | 'paused' | 'gameover';

export type DifficultyMode = 'sweet' | 'bitter' | 'acidic' | 'nightmare';

export type HeroControlMode = 'auto' | 'assisted' | 'manual';

export type WaveMutatorId = 'normal' | 'turbo_march' | 'iron_rind' | 'acid_rain' | 'bonus_shower';

export type CandyId =
  | 'jujuba'
  | 'chiclete'
  | 'bala_goma'
  | 'pirulito'
  | 'chocolate_quente'
  | 'doce_leite'
  | 'azedinha'
  | 'estrela_acucar'
  | 'suspiro_relampago'
  | 'macaron_prisma';

export type CandyPattern = 'straight' | 'sine' | 'ricochet' | 'homing';

export type FunnelKind = 'x2' | 'x3' | 'x4' | 'transmuter' | 'golden' | 'legendary' | 'candy_swap';

export type EnemyKind = 'brocolis' | 'jilo' | 'quiabo' | 'couve_bomba' | 'espinafre' | 'boss';

export type EvolutionBranch = 'docura' | 'gordura' | 'astucia';

export type AchievementTier = 'bronze' | 'prata' | 'ouro' | 'diamante';

export type AchievementCategory = 'precisao' | 'combate' | 'boss' | 'progressao' | 'segredo';

export type AchievementTrackId =
  | 'forno_funis'
  | 'guardiao_ponte'
  | 'cacador_horta'
  | 'oficina_chef'
  | 'desafios_reais';

export type SkinId =
  | 'classic'
  | 'caramel_gold'
  | 'mint_frost'
  | 'berry_royal'
  | 'golden_chef'
  | 'ruby_royal'
  | 'crystal_void'
  | 'aurora_pastel';

export type SpecializationId = 'spec_alchemist' | 'spec_sentinel' | 'spec_gunslinger';

export interface ChefSpecializationDef {
  id: SpecializationId;
  name: string;
  title: string;
  description: string;
  crystalCost: number;
  accentColor: string;
}

export interface StarMilestoneDef {
  id: string;
  starsRequired: number;
  title: string;
  rewardCoins: number;
  rewardCrystals: number;
  rewardBoosts?: Partial<Record<BoostId, number>>;
}

export interface StageStarCriterion {
  star: 1 | 2 | 3;
  title: string;
  description: string;
  met: boolean;
  progressLabel: string;
}

export interface CrystalShopItemDef {
  id: string;
  kind: 'skin' | 'elixir_pack';
  name: string;
  description: string;
  costCrystals: number;
  accentColor: string;
  targetSkinId?: SkinId;
}

export type BoostId = 'double_coins' | 'start_shield' | 'funnel_magnet' | 'start_fire_mode';

export type HeroFireModeId = 'cadenciado' | 'cone' | 'metralhadora' | 'concentrado' | 'furia_doce';

export interface HeroFireModeDef {
  id: HeroFireModeId;
  name: string;
  shortLabel: string;
  description: string;
  costCoins: number;
  intervalSec: number;
  burstCount: number;
  spreadRad: number;
  damageBonusMult: number;
  speedMult: number;
  accentColor: string;
  hotkey: string;
}

export interface CandyDefinition {
  id: CandyId;
  name: string;
  role: string;
  description: string;
  damage: number;
  cooldownSec: number;
  speed: number;
  radius: number;
  pattern: CandyPattern;
  pierce: number;
  bounces: number;
  splashRadius: number;
  puddleDuration: number;
  armorShredSec: number;
  funnelNote: string;
  unlockCost: number;
  minLevel: number;
  color: string;
  rimColor: string;
  cbColor: string;
  isUltimate?: boolean;
  unlockAchievementId?: string;
  unlockStageId?: string;
}

export type StrawRoleId = 'fortress' | 'express' | 'alchemy';

export interface WorldDefinition {
  id: number;
  name: string;
  subtitle: string;
  difficulty: number;
  minLevel: number;
  wavesCount: number;
  bossName: string;
  bossTitle: string;
  bossMaxHp: number;
  bossShellArmor: number;
  funnelSpeedMultiplier: number;
  funnelCount: number;
  verticalPlatformsMove: boolean;
  skyTop: string;
  skyBottom: string;
  cloudColor: string;
  syrupColor: string;
  crystalColor: string;
  groundColor: string;
}

export type StageObjectiveKind =
  | 'protect_castle'
  | 'purify_bridge'
  | 'seal_portal'
  | 'charge_oven'
  | 'defeat_boss';

export interface StageDefinition {
  id: string;
  order: number;
  worldId: number;
  stageInWorld: number;
  name: string;
  subtitle: string;
  objectiveKind: StageObjectiveKind;
  objectiveTitle: string;
  objectiveDescription: string;
  objectiveTarget: number;
  wavesCount: number;
  enemyKinds: EnemyKind[];
  isBossStage: boolean;
  castleMaxHp: number;
  funnelCount: number;
  verticalPlatformsMove: boolean;
  laneCount?: 1 | 2 | 3 | 4 | 5;
  rewardCoinsBonus: number;
  mapNodePos: { xPct: number; yPct: number };
}

export interface EnemyDefinition {
  kind: EnemyKind;
  name: string;
  roleLabel: string;
  hp: number;
  speed: number;
  radius: number;
  scoreValue: number;
  coinDrop: number;
  behavior: 'tank' | 'sniper' | 'zigzag' | 'bomber' | 'spectral' | 'boss';
  color: string;
  accentColor: string;
  cbColor: string;
}

export interface EvolutionNodeDef {
  id: string;
  branch: EvolutionBranch;
  name: string;
  description: string;
  maxRank: number;
  coinCostBase: number;
  crystalCost: number;
  requiresId?: string;
}

export interface AchievementTrackDef {
  id: AchievementTrackId;
  title: string;
  subtitle: string;
  accentColor: string;
  ribbonColor: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  track: AchievementTrackId;
  orderInTrack: number;
  requiresAchievementId?: string;
  tier: AchievementTier;
  target: number;
  rewardCoins: number;
  rewardCrystals?: number;
  rewardSkinId?: SkinId;
  rewardCandyId?: CandyId;
  rewardBoosts?: Partial<Record<BoostId, number>>;
  rewardEvoNode?: { nodeId: string; levels?: number };
  badgeIcon: string;
  secret?: boolean;
}

export interface MissionDef {
  id: string;
  title: string;
  metric:
    | 'candies_fired'
    | 'enemies_killed'
    | 'funnel_hits'
    | 'max_combo'
    | 'worlds_cleared'
    | 'bosses_defeated'
    | 'portals_destroyed'
    | 'ovens_charged'
    | 'bridges_purified';
  target: number;
  rewardCoins: number;
  rewardCrystals?: number;
  isWeekly?: boolean;
  minWorld?: number;
}

export interface ShopItemDef {
  id: string;
  type: 'skin' | 'boost';
  targetId: SkinId | BoostId;
  name: string;
  description: string;
  costCoins: number;
  accentColor: string;
  unlockAchievementId?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  world: number;
  mode: DifficultyMode;
  isPlayer?: boolean;
}

export interface AccessibilitySettings {
  reduceMotion: boolean;
  highContrast: boolean;
  colorblindMode: boolean;
  uiScale: number;
  monoAudio: boolean;
  visualCaptions: boolean;
  storyDialogues?: boolean;
  autoFire: boolean;
  heroControlMode?: HeroControlMode;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  keyLeft: string;
  keyRight: string;
  keyFire: string;
  keyUltimate: string;
}

export interface SaveProgressData {
  version: number;
  xp: number;
  level: number;
  sugarCoins: number;
  caramelCrystals: number;
  equippedCandy: CandyId;
  secondaryCandy?: CandyId | null;
  unlockedCandies: CandyId[];
  equippedSkin: SkinId;
  unlockedSkins: SkinId[];
  equippedFireMode: HeroFireModeId;
  unlockedFireModes: HeroFireModeId[];
  ownedBoosts: Record<BoostId, number>;
  activeBoosts: BoostId[];
  highestWorldUnlocked: number;
  highestStageOrderUnlocked: number;
  worldStars: Record<number, number>;
  worldBestScores: Record<number, number>;
  stageStars: Record<string, number>;
  stageBestScores: Record<string, number>;
  stageDifficultyStars?: Record<string, number>;
  stageDifficultyBestScores?: Record<string, number>;
  evolutionRanks: Record<string, number>;
  unlockedSpecializations?: SpecializationId[];
  equippedSpecialization?: SpecializationId | null;
  starMilestonesClaimed?: Record<string, boolean>;
  worldMasteryClaimed?: Record<number, boolean>;
  achievementsUnlocked: Record<string, boolean>;
  achievementsClaimed: Record<string, boolean>;
  achievementStats: {
    totalCandiesFired: number;
    totalFunnelHits: number;
    bestFunnelStreak: number;
    bestRunFunnelHits: number;
    totalKills: number;
    broccoliKills: number;
    bossesDefeated: number;
    portalsDestroyed: number;
    ovensCharged: number;
    bridgesPurified: number;
    noHitBossCleared: boolean;
    maxComboEver: number;
    runsCompleted: number;
    fireModeBonusesCollected?: number;
    bitterClears?: number;
    acidicClears?: number;
    nightmareClears?: number;
    nightmareBossesDefeated?: number;
    manualWins?: number;
    maxSingleRunScore?: number;
  };
  missionProgress: Record<string, number>;
  missionsClaimed: Record<string, boolean>;
  lastDailyResetDate: string;
  lastWeeklyResetDate?: string;
  loginStreak: number;
  lastDailyRewardDate: string;
  localHighScores: LeaderboardEntry[];
  onboardingCompleted?: boolean;
  seenTips?: Record<string, boolean>;
  settings: AccessibilitySettings;
}

export interface RunHudSnapshot {
  worldId: number;
  worldName: string;
  stageId: string;
  stageName: string;
  objectiveKind: StageObjectiveKind;
  objectiveTitle: string;
  objectiveProgress: number;
  objectiveTarget: number;
  objectiveProgressLabel: string;
  castleHp: number;
  castleMaxHp: number;
  bridgePurityPct: number;
  mode: DifficultyMode;
  score: number;
  combo: number;
  maxCombo: number;
  comboTimerNorm: number;
  heroHp: number;
  heroMaxHp: number;
  waveIndex: number;
  totalWaves: number;
  activeCandy: CandyId;
  secondaryCandy: CandyId | null;
  activeCandySlot: 1 | 2;
  candyCooldownNorm: number;
  castleRepairProgress: number;
  castleRepairTarget: number;
  turboStrawCorridor: 'left' | 'center' | 'right';
  autoFire: boolean;
  cannonReserveCount: number;
  cannonReserveMax: number;
  cannonChargeNorm: number;
  heroReserveCount: number;
  heroReserveMax: number;
  heroControlMode: HeroControlMode;
  laneCount: 1 | 2 | 3 | 4 | 5;
  heroLaneIndex: number;
  heroManualLane: number | null;
  heroManualReturnSec: number;
  heroManualReturnMaxSec: number;
  activeFireMode: HeroFireModeId;
  fireModeRemainingSec: number;
  fireModeMaxSec: number;
  waveMutator: WaveMutatorId;
  enemiesPresent: boolean;
  ultimateUnlocked: boolean;
  ultimateTempNorm: number;
  ultimateReady: boolean;
  ultimateUsed: boolean;
  dangerWarning: boolean;
  lastFunnelLabel: string | null;
  lastFunnelTimestamp: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossShell: number;
  bossMaxShell: number;
  bossPhase: number;
  candiesFired: number;
  candiesHit: number;
  funnelHits: number;
  enemiesKilled: number;
  elapsedSec: number;
  fps: number;
  renderScale: number;
}

export interface RunEndSummary {
  victory: boolean;
  worldId: number;
  worldName: string;
  stageId: string;
  stageName: string;
  objectiveKind: StageObjectiveKind;
  objectiveTitle: string;
  objectiveCompleted: boolean;
  objectiveProgressLabel: string;
  castleHpRemaining: number;
  castleMaxHp: number;
  defeatReason?: 'hero' | 'castle';
  mode: DifficultyMode;
  score: number;
  bestScore: number;
  starsEarned: number;
  starCriteria?: StageStarCriterion[];
  maxCombo: number;
  accuracyPct: number;
  candiesFired: number;
  funnelHits: number;
  enemiesKilled: number;
  elapsedSec: number;
  xpEarned: number;
  coinsEarned: number;
  crystalsEarned: number;
  firstClearBonusCoins?: number;
  firstClearBonusCrystals?: number;
  afkGuardTriggered?: boolean;
  heroHpRemaining: number;
  bossHpRemainingPct: number;
  newlyUnlockedCandies: CandyId[];
  newlyUnlockedWorld: number | null;
  newlyUnlockedStageId: string | null;
  leveledUp: boolean;
  newLevel: number;
  fireModeBonusesCollectedInRun?: number;
  usedManualCannonInRun?: boolean;
  heroControlMode?: HeroControlMode;
  heroHitsTakenInRun?: number;
}

export type DialogueSpeakerId =
  | 'hero'
  | 'brocolis'
  | 'quiabo'
  | 'jilo'
  | 'couve_bomba'
  | 'espinafre'
  | 'boss_1'
  | 'boss_2'
  | 'boss_3'
  | 'boss_4'
  | 'boss_5'
  | 'boss_6';

export type DialogueMood = 'confident' | 'alert' | 'hurt' | 'victorious' | 'creepy' | 'funny' | 'angry' | 'defeated';

export type StoryDialogueTrigger =
  | 'stage_start'
  | 'wave_shift'
  | 'boss_intro'
  | 'boss_phase'
  | 'boss_defeat'
  | 'stage_victory'
  | 'hero_defeat';

export interface DialogueLine {
  speaker: DialogueSpeakerId;
  mood: DialogueMood;
  text: string;
}

export interface DialogueSequence {
  id: string;
  trigger: StoryDialogueTrigger;
  tone: 'divertido' | 'tenebroso' | 'epico';
  blocking: boolean;
  title?: string;
  objectiveTitle?: string;
  objectiveDescription?: string;
  lines: DialogueLine[];
}

export type OnboardingStepId =
  | 'aim_cannon'
  | 'watch_straws'
  | 'move_hero'
  | 'explore_modes'
  | 'two_finger_gestures'
  | 'done';

export type OnboardingTargetZone = 'cannon' | 'straws' | 'bridge' | 'modes' | 'two_finger';

export interface OnboardingCue {
  step: Exclude<OnboardingStepId, 'done'>;
  stepIndex: number;
  totalSteps: number;
  targetZone: OnboardingTargetZone;
  title: string;
  subtitle: string;
  actionRequired?: boolean;
}

export type MechanicTipId =
  | 'bitter_bumper'
  | 'candy_swap'
  | 'jilo_sniper'
  | 'hero_manual'
  | 'ultimate_ready'
  | 'lane_switch';

export interface MechanicTipDef {
  id: MechanicTipId;
  title: string;
  message: string;
  actionRequired?: boolean;
}

export interface OnboardingUpdatePayload {
  cue: OnboardingCue | null;
  tip: MechanicTipDef | null;
  pausedForTip?: boolean;
  completedNow?: boolean;
  seenTipId?: MechanicTipId;
}

export interface GameEventMap {
  'hud:update': RunHudSnapshot;
  'run:ended': RunEndSummary;
  'state:changed': GameScreenState;
  'achievement:unlocked': AchievementDef;
  'audio:caption': { text: string; weight: 'light' | 'medium' | 'heavy' };
  'funnel:hit': { kind: FunnelKind; multiplier: number; label: string };
  'combo:milestone': { combo: number };
  'story:dialogue': DialogueSequence;
  'onboarding:update': OnboardingUpdatePayload;
  'settings:patch': Partial<AccessibilitySettings>;
}
