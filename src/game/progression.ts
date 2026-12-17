import { BALANCE } from './balance';
import {
  ACHIEVEMENTS,
  CANDIES,
  CANDY_LIST,
  CHEF_SPECIALIZATIONS,
  CRYSTAL_SHOP_ITEMS,
  DAILY_MISSION_POOL,
  DAILY_MISSIONS,
  EVOLUTION_NODES,
  HERO_FIRE_MODES,
  SHOP_ITEMS,
  STAGES,
  STAR_MILESTONES,
  WEEKLY_MISSION_POOL,
  WORLD_MASTERY_REWARDS,
  WORLDS,
} from './catalog';
import { getStageById, xpRequiredForLevel } from './rules';
import type {
  AchievementDef,
  AchievementTrackId,
  BoostId,
  CandyId,
  HeroFireModeId,
  MissionDef,
  RunEndSummary,
  SaveProgressData,
  SkinId,
  SpecializationId,
  StarMilestoneDef,
} from './types';

export function getTodayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getWeekKey(nowOrDateKey: Date | string = new Date()): string {
  const date =
    typeof nowOrDateKey === 'string'
      ? new Date(`${nowOrDateKey}T00:00:00Z`)
      : new Date(Date.UTC(nowOrDateKey.getUTCFullYear(), nowOrDateKey.getUTCMonth(), nowOrDateKey.getUTCDate()));
  if (Number.isNaN(date.getTime())) {
    return '1970-W01';
  }
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function selectDailyMissionsForDate(
  dateKey: string,
  highestWorldUnlocked = 1,
  count = 4
): MissionDef[] {
  const eligible = DAILY_MISSION_POOL.filter((m) => (m.minWorld ?? 1) <= highestWorldUnlocked);
  const pool = eligible.length >= count ? eligible : DAILY_MISSION_POOL;
  const start = hashSeed(dateKey) % pool.length;
  const picked: MissionDef[] = [];
  const usedIds = new Set<string>();
  const usedMetrics = new Set<string>();

  // Pass 1: prioritize distinct metrics for daily variety
  for (let offset = 0; offset < pool.length && picked.length < count; offset++) {
    const candidate = pool[(start + offset) % pool.length];
    if (!usedMetrics.has(candidate.metric)) {
      picked.push(candidate);
      usedIds.add(candidate.id);
      usedMetrics.add(candidate.metric);
    }
  }
  // Pass 2: top up if eligible metrics < count
  for (let offset = 0; offset < pool.length && picked.length < count; offset++) {
    const candidate = pool[(start + offset) % pool.length];
    if (!usedIds.has(candidate.id)) {
      picked.push(candidate);
      usedIds.add(candidate.id);
    }
  }
  return picked;
}

export function selectWeeklyMissionForWeek(weekKey: string): MissionDef {
  const idx = hashSeed(weekKey) % WEEKLY_MISSION_POOL.length;
  return WEEKLY_MISSION_POOL[idx] ?? WEEKLY_MISSION_POOL[0];
}

export function getActiveMissionsForSave(save: SaveProgressData): MissionDef[] {
  const dateKey = save.lastDailyResetDate || getTodayKey();
  const weekKey = save.lastWeeklyResetDate || getWeekKey(dateKey);
  const dailies = selectDailyMissionsForDate(dateKey, save.highestWorldUnlocked ?? 1, 4);
  const weekly = selectWeeklyMissionForWeek(weekKey);
  return [...dailies, weekly];
}

export function createDefaultSave(todayKey: string = getTodayKey()): SaveProgressData {
  return {
    version: BALANCE.SAVE_VERSION,
    xp: 0,
    level: 1,
    sugarCoins: 45,
    caramelCrystals: 0,
    equippedCandy: 'jujuba',
    secondaryCandy: null,
    unlockedCandies: ['jujuba'],
    equippedSkin: 'classic',
    unlockedSkins: ['classic'],
    equippedFireMode: 'cadenciado',
    unlockedFireModes: ['cadenciado'],
    ownedBoosts: {
      double_coins: 0,
      start_shield: 0,
      funnel_magnet: 0,
      start_fire_mode: 0,
    },
    activeBoosts: [],
    highestWorldUnlocked: 1,
    highestStageOrderUnlocked: 1,
    worldStars: {},
    worldBestScores: {},
    stageStars: {},
    stageBestScores: {},
    stageDifficultyStars: {},
    stageDifficultyBestScores: {},
    evolutionRanks: {},
    unlockedSpecializations: [],
    equippedSpecialization: null,
    starMilestonesClaimed: {},
    worldMasteryClaimed: {},
    achievementsUnlocked: {},
    achievementsClaimed: {},
    achievementStats: {
      totalCandiesFired: 0,
      totalFunnelHits: 0,
      bestFunnelStreak: 0,
      bestRunFunnelHits: 0,
      totalKills: 0,
      broccoliKills: 0,
      bossesDefeated: 0,
      portalsDestroyed: 0,
      ovensCharged: 0,
      bridgesPurified: 0,
      noHitBossCleared: false,
      maxComboEver: 0,
      runsCompleted: 0,
      fireModeBonusesCollected: 0,
      bitterClears: 0,
      acidicClears: 0,
      nightmareClears: 0,
      nightmareBossesDefeated: 0,
      manualWins: 0,
      maxSingleRunScore: 0,
    },
    missionProgress: {},
    missionsClaimed: {},
    lastDailyResetDate: todayKey,
    lastWeeklyResetDate: getWeekKey(todayKey),
    loginStreak: 1,
    lastDailyRewardDate: '',
    localHighScores: [],
    onboardingCompleted: false,
    seenTips: {},
    settings: {
      reduceMotion: false,
      highContrast: false,
      colorblindMode: false,
      uiScale: 1,
      monoAudio: false,
      visualCaptions: false,
      storyDialogues: true,
      autoFire: true,
      heroControlMode: 'assisted',
      masterVolume: 0.75,
      musicVolume: 0.55,
      sfxVolume: 0.85,
      keyLeft: 'ArrowLeft',
      keyRight: 'ArrowRight',
      keyFire: 'Space',
      keyUltimate: 'KeyQ',
    },
  };
}

export function refreshDailyMissionsIfNeeded(save: SaveProgressData, todayKey: string = getTodayKey()): SaveProgressData {
  const weekKey = getWeekKey(todayKey);
  const dailyChanged = save.lastDailyResetDate !== todayKey;
  const weeklyChanged = save.lastWeeklyResetDate !== weekKey;
  if (!dailyChanged && !weeklyChanged) return save;

  const nextProgress = { ...save.missionProgress };
  const nextClaimed = { ...save.missionsClaimed };
  for (const m of DAILY_MISSIONS) {
    if ((dailyChanged && !m.isWeekly) || (weeklyChanged && m.isWeekly)) {
      nextProgress[m.id] = 0;
      nextClaimed[m.id] = false;
    }
  }
  return {
    ...save,
    missionProgress: nextProgress,
    missionsClaimed: nextClaimed,
    lastDailyResetDate: todayKey,
    lastWeeklyResetDate: weekKey,
  };
}

export function canClaimDailyReward(save: SaveProgressData, todayKey: string = getTodayKey()): boolean {
  return save.lastDailyRewardDate !== todayKey;
}

export function claimDailyReward(
  save: SaveProgressData,
  todayKey: string = getTodayKey()
): { save: SaveProgressData; coinsAwarded: number; crystalsAwarded: number; newStreak: number } {
  if (!canClaimDailyReward(save, todayKey)) {
    return { save, coinsAwarded: 0, crystalsAwarded: 0, newStreak: save.loginStreak };
  }
  const newStreak = save.lastDailyRewardDate === '' ? 1 : (save.loginStreak % 7) + 1;
  const coinsAwarded = 60 + newStreak * 25;
  const crystalsAwarded = newStreak === 7 ? 2 : newStreak >= 4 ? 1 : 0;
  return {
    save: {
      ...save,
      loginStreak: newStreak,
      lastDailyRewardDate: todayKey,
      sugarCoins: save.sugarCoins + coinsAwarded,
      caramelCrystals: save.caramelCrystals + crystalsAwarded,
    },
    coinsAwarded,
    crystalsAwarded,
    newStreak,
  };
}

export function getAchievementMetricValue(save: SaveProgressData, id: string): number {
  const stats = save.achievementStats;
  const totalStageStars = Object.values(save.stageStars ?? {}).reduce((acc, s) => acc + s, 0);
  const totalEvolutionRanks = Object.values(save.evolutionRanks ?? {}).reduce((acc, r) => acc + r, 0);

  switch (id) {
    // Track 1: Alquimia dos Funis
    case 'ach_fun_1':
    case 'ach_fun_3':
    case 'ach_fun_6':
    case 'ach_fun_9':
      return stats.totalFunnelHits;
    case 'ach_fun_2':
    case 'ach_fun_4':
    case 'ach_fun_8':
      return stats.bestFunnelStreak;
    case 'ach_fun_5':
      return stats.fireModeBonusesCollected ?? 0;
    case 'ach_fun_7':
      return stats.maxComboEver;

    // Track 2: Guardião do Arsenal
    case 'ach_grd_1':
      return stats.runsCompleted;
    case 'ach_grd_2':
    case 'ach_grd_7':
    case 'ach_grd_9':
      return save.unlockedCandies.length;
    case 'ach_grd_3':
      return stats.bridgesPurified ?? 0;
    case 'ach_grd_4':
    case 'ach_grd_8':
      return stats.totalCandiesFired;
    case 'ach_grd_5':
      return stats.portalsDestroyed ?? 0;
    case 'ach_grd_6':
      return stats.ovensCharged ?? 0;

    // Track 3: Caçador da Horta
    case 'ach_cac_1':
    case 'ach_cac_3':
    case 'ach_cac_5':
    case 'ach_cac_7':
    case 'ach_cac_9':
      return stats.totalKills;
    case 'ach_cac_2':
      return stats.broccoliKills;
    case 'ach_cac_4':
      return stats.bitterClears ?? 0;
    case 'ach_cac_6':
      return stats.acidicClears ?? 0;
    case 'ach_cac_8':
      return stats.nightmareClears ?? 0;

    // Track 4: Oficina do Chef
    case 'ach_chf_1':
    case 'ach_chf_4':
    case 'ach_chf_7':
      return save.level;
    case 'ach_chf_2':
    case 'ach_chf_5':
    case 'ach_chf_8':
      return totalEvolutionRanks;
    case 'ach_chf_3':
    case 'ach_chf_6':
    case 'ach_chf_9':
      return totalStageStars;

    // Track 5: Proezas Reais
    case 'ach_rea_1':
    case 'ach_rea_4':
      return stats.bossesDefeated;
    case 'ach_rea_2':
      return stats.manualWins ?? 0;
    case 'ach_rea_3':
      return stats.bestRunFunnelHits;
    case 'ach_rea_5':
      return stats.maxComboEver;
    case 'ach_rea_6':
      return (save.worldStars[5] ?? 0) > 0 ? 1 : 0;
    case 'ach_rea_7':
      return stats.noHitBossCleared ? 1 : 0;
    case 'ach_rea_8':
      return (save.worldStars[6] ?? 0) > 0 ? 1 : 0;
    case 'ach_rea_9':
      return stats.nightmareBossesDefeated ?? 0;

    default:
      return 0;
  }
}

export function isAchievementTrackStepOpen(save: SaveProgressData, ach: AchievementDef): boolean {
  if (!ach.requiresAchievementId) return true;
  return Boolean(save.achievementsClaimed?.[ach.requiresAchievementId]);
}

export function getAchievementProgress(save: SaveProgressData, id: string): { current: number; target: number } {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  const target = def?.target ?? 1;
  const raw = getAchievementMetricValue(save, id);
  return { current: Math.min(target, Math.max(0, raw)), target };
}

export function getReadyAchievementsToClaim(save: SaveProgressData): AchievementDef[] {
  return ACHIEVEMENTS.filter(
    (ach) =>
      isAchievementTrackStepOpen(save, ach) &&
      Boolean(save.achievementsUnlocked[ach.id]) &&
      !save.achievementsClaimed?.[ach.id]
  );
}

export interface TrackMuralState {
  claimed: AchievementDef[];
  active: AchievementDef | null;
  nextTeaser: AchievementDef | null;
  mysteryList: AchievementDef[];
  readyCount: number;
  totalCount: number;
}

export function getTrackMuralState(save: SaveProgressData, trackId: AchievementTrackId): TrackMuralState {
  const steps = ACHIEVEMENTS.filter((a) => a.track === trackId).sort(
    (a, b) => a.orderInTrack - b.orderInTrack
  );
  const claimed = steps.filter((s) => Boolean(save.achievementsClaimed?.[s.id]));
  const unClaimed = steps.filter((s) => !save.achievementsClaimed?.[s.id]);
  const active = unClaimed[0] ?? null;
  const nextTeaser = unClaimed[1] ?? null;
  const mysteryList = unClaimed.slice(2);
  const readyCount = active && save.achievementsUnlocked[active.id] ? 1 : 0;

  return {
    claimed,
    active,
    nextTeaser,
    mysteryList,
    readyCount,
    totalCount: steps.length,
  };
}

/**
 * Evaluates only currently open sequential achievements (where the previous step in the track
 * has already been stamped/claimed by the player). Marks satisfied active steps as ready to
 * claim on the Mural without auto-crediting rewards silently.
 */
export function evaluateAchievements(save: SaveProgressData): {
  save: SaveProgressData;
  newlyUnlocked: AchievementDef[];
} {
  const unlocked = { ...save.achievementsUnlocked };
  const newlyUnlocked: AchievementDef[] = [];

  for (const ach of ACHIEVEMENTS) {
    if (!isAchievementTrackStepOpen(save, ach)) continue;
    if (!unlocked[ach.id] && getAchievementMetricValue(save, ach.id) >= ach.target) {
      unlocked[ach.id] = true;
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { save, newlyUnlocked };
  }

  return {
    save: {
      ...save,
      achievementsUnlocked: unlocked,
    },
    newlyUnlocked,
  };
}

export interface ClaimAchievementResult {
  save: SaveProgressData;
  claimed: AchievementDef;
  newlyReady: AchievementDef[];
  maxedEvoRefundCoins: number;
}

export function claimAchievementReward(
  save: SaveProgressData,
  achievementId: string
): ClaimAchievementResult | null {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return null;
  if (!isAchievementTrackStepOpen(save, def)) return null;
  if (!save.achievementsUnlocked[achievementId]) return null;
  if (save.achievementsClaimed?.[achievementId]) return null;

  let nextCoins = save.sugarCoins + def.rewardCoins;
  const nextCrystals = save.caramelCrystals + (def.rewardCrystals ?? 0);

  const nextSkins =
    def.rewardSkinId && !save.unlockedSkins.includes(def.rewardSkinId)
      ? [...save.unlockedSkins, def.rewardSkinId]
      : save.unlockedSkins;

  const nextCandies =
    def.rewardCandyId && !save.unlockedCandies.includes(def.rewardCandyId)
      ? [...save.unlockedCandies, def.rewardCandyId]
      : save.unlockedCandies;

  const nextBoosts = { ...save.ownedBoosts };
  if (def.rewardBoosts) {
    for (const [k, qty] of Object.entries(def.rewardBoosts)) {
      const boostId = k as BoostId;
      nextBoosts[boostId] = (nextBoosts[boostId] ?? 0) + (qty ?? 0);
    }
  }

  const nextEvoRanks = { ...save.evolutionRanks };
  let maxedEvoRefundCoins = 0;
  if (def.rewardEvoNode) {
    const node = EVOLUTION_NODES.find((n) => n.id === def.rewardEvoNode!.nodeId);
    const levels = Math.max(1, def.rewardEvoNode.levels ?? 1);
    if (node) {
      const curRank = nextEvoRanks[node.id] ?? 0;
      const room = Math.max(0, node.maxRank - curRank);
      const granted = Math.min(levels, room);
      const overflow = levels - granted;
      if (granted > 0) {
        nextEvoRanks[node.id] = curRank + granted;
      }
      if (overflow > 0) {
        maxedEvoRefundCoins = overflow * 120;
        nextCoins += maxedEvoRefundCoins;
      }
    }
  }

  const stampedSave: SaveProgressData = {
    ...save,
    sugarCoins: nextCoins,
    caramelCrystals: nextCrystals,
    unlockedSkins: nextSkins,
    unlockedCandies: nextCandies,
    ownedBoosts: nextBoosts,
    evolutionRanks: nextEvoRanks,
    achievementsClaimed: {
      ...(save.achievementsClaimed ?? {}),
      [achievementId]: true,
    },
  };

  const reEvaluated = evaluateAchievements(stampedSave);
  return {
    save: reEvaluated.save,
    claimed: def,
    newlyReady: reEvaluated.newlyUnlocked,
    maxedEvoRefundCoins,
  };
}

export function getAchievementRewardLabels(ach: AchievementDef): string[] {
  const labels: string[] = [];
  if (ach.rewardCoins > 0) {
    labels.push(`+${ach.rewardCoins} Moedas`);
  }
  if (ach.rewardCrystals && ach.rewardCrystals > 0) {
    labels.push(`+${ach.rewardCrystals} ${ach.rewardCrystals === 1 ? 'Cristal' : 'Cristais'}`);
  }
  if (ach.rewardCandyId) {
    const candyName = CANDIES[ach.rewardCandyId]?.name ?? ach.rewardCandyId;
    labels.push(`Doce Exclusivo: ${candyName}`);
  }
  if (ach.rewardSkinId) {
    const skinItem = SHOP_ITEMS.find((s) => s.type === 'skin' && s.targetId === ach.rewardSkinId);
    labels.push(`Visual Exclusivo: ${skinItem?.name ?? ach.rewardSkinId}`);
  }
  if (ach.rewardEvoNode) {
    const node = EVOLUTION_NODES.find((n) => n.id === ach.rewardEvoNode!.nodeId);
    const lv = ach.rewardEvoNode.levels ?? 1;
    labels.push(`+${lv} Nível: ${node?.name ?? ach.rewardEvoNode.nodeId}`);
  }
  if (ach.rewardBoosts) {
    for (const [k, qty] of Object.entries(ach.rewardBoosts)) {
      if (!qty) continue;
      const boostItem = SHOP_ITEMS.find((s) => s.type === 'boost' && s.targetId === k);
      labels.push(`+${qty}× ${boostItem?.name ?? k}`);
    }
  }
  return labels;
}

export interface RunStatsInput {
  summary: RunEndSummary;
  broccoliKillsInRun: number;
  bestFunnelStreakInRun: number;
}

export function getCampaignUnlockedCandiesForStage(
  clearedStageOrderOrId: number | string,
  unlockedCandies: readonly CandyId[]
): CandyId[] {
  const stageOrder =
    typeof clearedStageOrderOrId === 'string'
      ? getStageById(clearedStageOrderOrId).order
      : clearedStageOrderOrId;
  const unlockedSet = new Set<CandyId>(unlockedCandies);
  const newlyUnlocked: CandyId[] = [];
  for (const candy of CANDY_LIST) {
    if (!candy.unlockStageId || unlockedSet.has(candy.id)) continue;
    const milestoneStage = getStageById(candy.unlockStageId);
    if (milestoneStage && milestoneStage.order <= stageOrder) {
      newlyUnlocked.push(candy.id);
      unlockedSet.add(candy.id);
    }
  }
  return newlyUnlocked;
}

export function equipCandySlot(
  save: SaveProgressData,
  slot: 1 | 2,
  candyId: CandyId | null
): SaveProgressData | null {
  if (slot === 1) {
    if (!candyId) return null;
    const def = CANDIES[candyId];
    if (!def || def.isUltimate || !save.unlockedCandies.includes(candyId)) return null;
    const nextSecondary =
      save.secondaryCandy === candyId
        ? save.equippedCandy !== candyId
          ? save.equippedCandy
          : null
        : (save.secondaryCandy ?? null);
    return {
      ...save,
      equippedCandy: candyId,
      secondaryCandy: nextSecondary,
    };
  }

  if (candyId === null) {
    return {
      ...save,
      secondaryCandy: null,
    };
  }
  const def = CANDIES[candyId];
  if (!def || def.isUltimate || !save.unlockedCandies.includes(candyId)) return null;
  if (candyId === save.equippedCandy) {
    if (save.secondaryCandy && save.secondaryCandy !== candyId) {
      return {
        ...save,
        equippedCandy: save.secondaryCandy,
        secondaryCandy: candyId,
      };
    }
    return null;
  }
  return {
    ...save,
    secondaryCandy: candyId,
  };
}

export function applyRunEndToSave(
  rawSave: SaveProgressData,
  input: RunStatsInput
): { save: SaveProgressData; unlockedAchievements: AchievementDef[]; newlyUnlockedCandies: CandyId[] } {
  const { summary, broccoliKillsInRun, bestFunnelStreakInRun } = input;
  const astXpRank = rawSave.evolutionRanks['ast_xp'] ?? 0;
  const xpBonusMult = 1 + astXpRank * 0.2;
  const coinBoostMult = rawSave.activeBoosts.includes('double_coins') ? 2 : 1;

  const finalXp = Math.round(summary.xpEarned * xpBonusMult);
  const finalCoins = Math.round(summary.coinsEarned * xpBonusMult * coinBoostMult);

  let xp = rawSave.xp + finalXp;
  let level = rawSave.level;
  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
  }

  const stage = getStageById(summary.stageId);
  const prevBest = rawSave.worldBestScores[summary.worldId] ?? 0;
  const nextWorldBest = {
    ...rawSave.worldBestScores,
    [summary.worldId]: Math.max(prevBest, summary.score),
  };

  const prevStageBest = rawSave.stageBestScores?.[summary.stageId] ?? 0;
  const prevStageStars = rawSave.stageStars?.[summary.stageId] ?? 0;
  const nextStageStars = {
    ...(rawSave.stageStars ?? {}),
    [summary.stageId]: Math.max(prevStageStars, summary.starsEarned),
  };
  const nextStageBest = {
    ...(rawSave.stageBestScores ?? {}),
    [summary.stageId]: Math.max(prevStageBest, summary.score),
  };

  const diffKey = `${summary.stageId}:${summary.mode}`;
  const prevDiffStars = rawSave.stageDifficultyStars?.[diffKey] ?? 0;
  const prevDiffBest = rawSave.stageDifficultyBestScores?.[diffKey] ?? 0;
  const nextStageDifficultyStars = {
    ...(rawSave.stageDifficultyStars ?? {}),
    [diffKey]: Math.max(prevDiffStars, summary.starsEarned),
  };
  const nextStageDifficultyBestScores = {
    ...(rawSave.stageDifficultyBestScores ?? {}),
    [diffKey]: Math.max(prevDiffBest, summary.score),
  };

  const worldStageSum = STAGES.filter((s) => s.worldId === summary.worldId).reduce(
    (sum, s) => sum + (nextStageStars[s.id] ?? 0),
    0
  );
  const nextWorldStars = {
    ...rawSave.worldStars,
    [summary.worldId]: worldStageSum,
  };

  const prevHighestStageOrder = rawSave.highestStageOrderUnlocked ?? 1;
  const highestStageOrderUnlocked = summary.victory
    ? Math.max(prevHighestStageOrder, Math.min(STAGES.length, stage.order + 1))
    : prevHighestStageOrder;

  const unlockedStageDef = STAGES.find((s) => s.order === highestStageOrderUnlocked) ?? STAGES[0];
  const highestWorldUnlocked = Math.min(
    WORLDS.length,
    Math.max(rawSave.highestWorldUnlocked, unlockedStageDef.worldId)
  );

  const isBossVictory = summary.victory && (stage.isBossStage || summary.objectiveKind === 'defeat_boss');
  const isPortalVictory = summary.victory && summary.objectiveKind === 'seal_portal';
  const isOvenVictory = summary.victory && summary.objectiveKind === 'charge_oven';
  const isPurifyVictory = summary.victory && summary.objectiveKind === 'purify_bridge';

  const activeMissions = getActiveMissionsForSave(rawSave);
  const nextMissionProgress = { ...rawSave.missionProgress };
  for (const m of activeMissions) {
    const prev = nextMissionProgress[m.id] ?? 0;
    if (m.metric === 'candies_fired') nextMissionProgress[m.id] = prev + summary.candiesFired;
    if (m.metric === 'enemies_killed') nextMissionProgress[m.id] = prev + summary.enemiesKilled;
    if (m.metric === 'funnel_hits') nextMissionProgress[m.id] = prev + summary.funnelHits;
    if (m.metric === 'max_combo') nextMissionProgress[m.id] = Math.max(prev, summary.maxCombo);
    if (m.metric === 'worlds_cleared' && summary.victory) nextMissionProgress[m.id] = prev + 1;
    if (m.metric === 'bosses_defeated' && isBossVictory) nextMissionProgress[m.id] = prev + 1;
    if (m.metric === 'portals_destroyed' && isPortalVictory) nextMissionProgress[m.id] = prev + 1;
    if (m.metric === 'ovens_charged' && isOvenVictory) nextMissionProgress[m.id] = prev + 1;
    if (m.metric === 'bridges_purified' && isPurifyVictory) nextMissionProgress[m.id] = prev + 1;
  }

  const nextLocalScores = [
    ...rawSave.localHighScores,
    {
      rank: 0,
      name: 'Você',
      score: summary.score,
      world: summary.worldId,
      mode: summary.mode,
      isPlayer: true,
    },
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  const bossNoHit =
    isBossVictory &&
    (summary.heroHitsTakenInRun !== undefined
      ? summary.heroHitsTakenInRun === 0
      : summary.heroHpRemaining >= 3);

  const newlyUnlockedCandies = summary.victory
    ? getCampaignUnlockedCandiesForStage(stage.order, rawSave.unlockedCandies)
    : [];
  const nextUnlockedCandies =
    newlyUnlockedCandies.length > 0
      ? [...rawSave.unlockedCandies, ...newlyUnlockedCandies]
      : rawSave.unlockedCandies;

  let nextSecondaryCandy = rawSave.secondaryCandy ?? null;
  if (!nextSecondaryCandy && newlyUnlockedCandies.length > 0) {
    const candidate = newlyUnlockedCandies.find(
      (cid) => !CANDIES[cid]?.isUltimate && cid !== rawSave.equippedCandy
    );
    if (candidate) {
      nextSecondaryCandy = candidate;
    }
  }

  const nextSaveBase: SaveProgressData = {
    ...rawSave,
    xp,
    level,
    sugarCoins: rawSave.sugarCoins + finalCoins,
    caramelCrystals: rawSave.caramelCrystals + summary.crystalsEarned,
    unlockedCandies: nextUnlockedCandies,
    secondaryCandy: nextSecondaryCandy,
    highestWorldUnlocked,
    highestStageOrderUnlocked,
    worldStars: nextWorldStars,
    worldBestScores: nextWorldBest,
    stageStars: nextStageStars,
    stageBestScores: nextStageBest,
    stageDifficultyStars: nextStageDifficultyStars,
    stageDifficultyBestScores: nextStageDifficultyBestScores,
    activeBoosts: [],
    achievementStats: {
      totalCandiesFired: rawSave.achievementStats.totalCandiesFired + summary.candiesFired,
      totalFunnelHits: rawSave.achievementStats.totalFunnelHits + summary.funnelHits,
      bestFunnelStreak: Math.max(rawSave.achievementStats.bestFunnelStreak, bestFunnelStreakInRun),
      bestRunFunnelHits: Math.max(rawSave.achievementStats.bestRunFunnelHits, summary.funnelHits),
      totalKills: rawSave.achievementStats.totalKills + summary.enemiesKilled,
      broccoliKills: rawSave.achievementStats.broccoliKills + broccoliKillsInRun,
      bossesDefeated: rawSave.achievementStats.bossesDefeated + (isBossVictory ? 1 : 0),
      portalsDestroyed: (rawSave.achievementStats.portalsDestroyed ?? 0) + (isPortalVictory ? 1 : 0),
      ovensCharged: (rawSave.achievementStats.ovensCharged ?? 0) + (isOvenVictory ? 1 : 0),
      bridgesPurified: (rawSave.achievementStats.bridgesPurified ?? 0) + (isPurifyVictory ? 1 : 0),
      noHitBossCleared: rawSave.achievementStats.noHitBossCleared || bossNoHit,
      maxComboEver: Math.max(rawSave.achievementStats.maxComboEver, summary.maxCombo),
      runsCompleted: rawSave.achievementStats.runsCompleted + 1,
      fireModeBonusesCollected:
        (rawSave.achievementStats.fireModeBonusesCollected ?? 0) + (summary.fireModeBonusesCollectedInRun ?? 0),
      bitterClears:
        (rawSave.achievementStats.bitterClears ?? 0) +
        (summary.victory && (summary.mode === 'bitter' || summary.mode === 'acidic' || summary.mode === 'nightmare') ? 1 : 0),
      acidicClears:
        (rawSave.achievementStats.acidicClears ?? 0) +
        (summary.victory && (summary.mode === 'acidic' || summary.mode === 'nightmare') ? 1 : 0),
      nightmareClears:
        (rawSave.achievementStats.nightmareClears ?? 0) + (summary.victory && summary.mode === 'nightmare' ? 1 : 0),
      nightmareBossesDefeated:
        (rawSave.achievementStats.nightmareBossesDefeated ?? 0) +
        (isBossVictory && summary.mode === 'nightmare' ? 1 : 0),
      manualWins:
        (rawSave.achievementStats.manualWins ?? 0) + (summary.victory && summary.usedManualCannonInRun ? 1 : 0),
      maxSingleRunScore: Math.max(rawSave.achievementStats.maxSingleRunScore ?? 0, summary.score),
    },
    missionProgress: nextMissionProgress,
    localHighScores: nextLocalScores,
  };

  const evaluated = evaluateAchievements(nextSaveBase);
  return {
    save: evaluated.save,
    unlockedAchievements: evaluated.newlyUnlocked,
    newlyUnlockedCandies,
  };
}

export function buyEvolutionNode(save: SaveProgressData, nodeId: string): SaveProgressData | null {
  const node = EVOLUTION_NODES.find((n) => n.id === nodeId);
  if (!node) return null;
  const currentRank = save.evolutionRanks[nodeId] ?? 0;
  if (currentRank >= node.maxRank) return null;
  if (node.requiresId && (save.evolutionRanks[node.requiresId] ?? 0) < 1) return null;

  const coinCost = Math.round(node.coinCostBase * Math.pow(1.45, currentRank));
  if (save.sugarCoins < coinCost || save.caramelCrystals < node.crystalCost) return null;

  const updated: SaveProgressData = {
    ...save,
    sugarCoins: save.sugarCoins - coinCost,
    caramelCrystals: save.caramelCrystals - node.crystalCost,
    evolutionRanks: {
      ...save.evolutionRanks,
      [nodeId]: currentRank + 1,
    },
  };
  return evaluateAchievements(updated).save;
}

export function unlockCandy(save: SaveProgressData, candyId: CandyId): SaveProgressData | null {
  const def = CANDIES[candyId];
  if (!def) return null;
  if (def.unlockAchievementId) return null;
  if (save.unlockedCandies.includes(candyId)) return null;
  if (save.level < def.minLevel || save.sugarCoins < def.unlockCost) return null;

  const updated: SaveProgressData = {
    ...save,
    sugarCoins: save.sugarCoins - def.unlockCost,
    unlockedCandies: [...save.unlockedCandies, candyId],
    equippedCandy: def.isUltimate ? save.equippedCandy : candyId,
  };
  return evaluateAchievements(updated).save;
}

export function claimMissionReward(save: SaveProgressData, missionId: string): SaveProgressData | null {
  const mission = DAILY_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return null;
  if (save.missionsClaimed[missionId]) return null;
  const progress = save.missionProgress[missionId] ?? 0;
  if (progress < mission.target) return null;

  return {
    ...save,
    sugarCoins: save.sugarCoins + mission.rewardCoins,
    caramelCrystals: save.caramelCrystals + (mission.rewardCrystals ?? 0),
    missionsClaimed: {
      ...save.missionsClaimed,
      [missionId]: true,
    },
  };
}

export function purchaseShopItem(save: SaveProgressData, shopItemId: string): SaveProgressData | null {
  const item = SHOP_ITEMS.find((s) => s.id === shopItemId);
  if (!item) return null;
  if (item.unlockAchievementId) return null;
  if (save.sugarCoins < item.costCoins) return null;

  if (item.type === 'skin') {
    const skinId = item.targetId as SkinId;
    if (save.unlockedSkins.includes(skinId)) return null;
    return {
      ...save,
      sugarCoins: save.sugarCoins - item.costCoins,
      unlockedSkins: [...save.unlockedSkins, skinId],
      equippedSkin: skinId,
    };
  }

  const boostId = item.targetId as BoostId;
  return {
    ...save,
    sugarCoins: save.sugarCoins - item.costCoins,
    ownedBoosts: {
      ...save.ownedBoosts,
      [boostId]: (save.ownedBoosts[boostId] ?? 0) + 1,
    },
  };
}

export function unlockOrEquipFireMode(
  save: SaveProgressData,
  modeId: HeroFireModeId
): { save: SaveProgressData; action: 'unlocked' | 'equipped' } | null {
  const def = HERO_FIRE_MODES[modeId];
  if (!def) return null;

  if (save.unlockedFireModes.includes(modeId)) {
    if (save.equippedFireMode === modeId) {
      return { save, action: 'equipped' };
    }
    return {
      save: {
        ...save,
        equippedFireMode: modeId,
      },
      action: 'equipped',
    };
  }

  if (save.sugarCoins < def.costCoins) return null;
  return {
    save: {
      ...save,
      sugarCoins: save.sugarCoins - def.costCoins,
      unlockedFireModes: [...save.unlockedFireModes, modeId],
      equippedFireMode: modeId,
    },
    action: 'unlocked',
  };
}

export function getCandyUnlockCandidates(level: number, unlocked: CandyId[]): CandyId[] {
  return CANDY_LIST.filter((c) => !c.unlockAchievementId && !unlocked.includes(c.id) && c.minLevel <= level).map((c) => c.id);
}

export function getTotalCampaignStars(save: SaveProgressData): number {
  return STAGES.reduce((acc, st) => acc + (save.stageStars?.[st.id] ?? 0), 0);
}

export function getWorldStarsSum(save: SaveProgressData, worldId: number): number {
  return STAGES.filter((st) => st.worldId === worldId).reduce(
    (acc, st) => acc + (save.stageStars?.[st.id] ?? 0),
    0
  );
}

export function getDifficultyCompletionCount(save: SaveProgressData): number {
  const map = save.stageDifficultyStars ?? {};
  return Object.values(map).filter((s) => s > 0).length;
}

export function getReadyStarMilestones(save: SaveProgressData): StarMilestoneDef[] {
  const totalStars = getTotalCampaignStars(save);
  return STAR_MILESTONES.filter(
    (m) => totalStars >= m.starsRequired && !save.starMilestonesClaimed?.[m.id]
  );
}

export function getNextStarMilestone(save: SaveProgressData): StarMilestoneDef | null {
  return STAR_MILESTONES.find((m) => !save.starMilestonesClaimed?.[m.id]) ?? null;
}

export function claimStarMilestone(save: SaveProgressData, milestoneId: string): SaveProgressData | null {
  const def = STAR_MILESTONES.find((m) => m.id === milestoneId);
  if (!def) return null;
  if (save.starMilestonesClaimed?.[milestoneId]) return null;
  if (getTotalCampaignStars(save) < def.starsRequired) return null;

  const nextBoosts = { ...save.ownedBoosts };
  if (def.rewardBoosts) {
    for (const [k, qty] of Object.entries(def.rewardBoosts)) {
      const bid = k as BoostId;
      nextBoosts[bid] = (nextBoosts[bid] ?? 0) + (qty ?? 0);
    }
  }

  return {
    ...save,
    sugarCoins: save.sugarCoins + def.rewardCoins,
    caramelCrystals: save.caramelCrystals + def.rewardCrystals,
    ownedBoosts: nextBoosts,
    starMilestonesClaimed: {
      ...(save.starMilestonesClaimed ?? {}),
      [milestoneId]: true,
    },
  };
}

export function canClaimWorldMastery(save: SaveProgressData, worldId: number): boolean {
  if (save.worldMasteryClaimed?.[worldId]) return false;
  if (!WORLD_MASTERY_REWARDS[worldId]) return false;
  return getWorldStarsSum(save, worldId) >= 9;
}

export function claimWorldMastery(save: SaveProgressData, worldId: number): SaveProgressData | null {
  const reward = WORLD_MASTERY_REWARDS[worldId];
  if (!reward || !canClaimWorldMastery(save, worldId)) return null;

  const nextBoosts = { ...save.ownedBoosts };
  for (const [k, qty] of Object.entries(reward.rewardBoosts)) {
    const bid = k as BoostId;
    nextBoosts[bid] = (nextBoosts[bid] ?? 0) + (qty ?? 0);
  }

  return {
    ...save,
    sugarCoins: save.sugarCoins + reward.rewardCoins,
    caramelCrystals: save.caramelCrystals + reward.rewardCrystals,
    ownedBoosts: nextBoosts,
    worldMasteryClaimed: {
      ...(save.worldMasteryClaimed ?? {}),
      [worldId]: true,
    },
  };
}

export function unlockOrEquipSpecialization(
  save: SaveProgressData,
  specId: SpecializationId
): { save: SaveProgressData; action: 'unlocked' | 'equipped' | 'unequipped' } | null {
  const def = CHEF_SPECIALIZATIONS.find((s) => s.id === specId);
  if (!def) return null;
  const unlocked = save.unlockedSpecializations ?? [];
  if (unlocked.includes(specId)) {
    const isEquipped = save.equippedSpecialization === specId;
    return {
      save: {
        ...save,
        equippedSpecialization: isEquipped ? null : specId,
      },
      action: isEquipped ? 'unequipped' : 'equipped',
    };
  }
  if (save.caramelCrystals < def.crystalCost) return null;
  return {
    save: {
      ...save,
      caramelCrystals: save.caramelCrystals - def.crystalCost,
      unlockedSpecializations: [...unlocked, specId],
      equippedSpecialization: specId,
    },
    action: 'unlocked',
  };
}

export function purchaseCrystalShopItem(save: SaveProgressData, itemId: string): SaveProgressData | null {
  const item = CRYSTAL_SHOP_ITEMS.find((c) => c.id === itemId);
  if (!item) return null;
  if (save.caramelCrystals < item.costCrystals) return null;

  if (item.kind === 'skin' && item.targetSkinId) {
    if (save.unlockedSkins.includes(item.targetSkinId)) return null;
    return {
      ...save,
      caramelCrystals: save.caramelCrystals - item.costCrystals,
      unlockedSkins: [...save.unlockedSkins, item.targetSkinId],
      equippedSkin: item.targetSkinId,
    };
  }

  if (item.kind === 'elixir_pack') {
    return {
      ...save,
      caramelCrystals: save.caramelCrystals - item.costCrystals,
      sugarCoins: save.sugarCoins + 240,
      ownedBoosts: {
        ...save.ownedBoosts,
        start_shield: (save.ownedBoosts.start_shield ?? 0) + 1,
        start_fire_mode: (save.ownedBoosts.start_fire_mode ?? 0) + 1,
      },
    };
  }

  return null;
}

export interface ProgressionGoalHint {
  title: string;
  subtitle: string;
  progressPct: number;
  readyToClaim: boolean;
}

export function getNextProgressionGoal(save: SaveProgressData): ProgressionGoalHint {
  const readyChest = getReadyStarMilestones(save)[0];
  if (readyChest) {
    return {
      title: `Baú ${readyChest.starsRequired}★ pronto!`,
      subtitle: `Abra no Mapa: +${readyChest.rewardCoins} Moedas e +${readyChest.rewardCrystals} ${readyChest.rewardCrystals === 1 ? 'Cristal' : 'Cristais'}`,
      progressPct: 100,
      readyToClaim: true,
    };
  }

  const readyWorld = WORLDS.find((w) => canClaimWorldMastery(save, w.id));
  if (readyWorld) {
    const reward = WORLD_MASTERY_REWARDS[readyWorld.id];
    return {
      title: `Maestria do Mundo ${readyWorld.id} (9★)!`,
      subtitle: `Resgate no Mapa: +${reward.rewardCoins} Moedas e +${reward.rewardCrystals} ${reward.rewardCrystals === 1 ? 'Cristal' : 'Cristais'}`,
      progressPct: 100,
      readyToClaim: true,
    };
  }

  const totalStars = getTotalCampaignStars(save);
  const nextMilestone = getNextStarMilestone(save);
  if (nextMilestone) {
    return {
      title: `Próximo Baú: ${totalStars}/${nextMilestone.starsRequired}★`,
      subtitle: `${nextMilestone.title} (+${nextMilestone.rewardCrystals} ${nextMilestone.rewardCrystals === 1 ? 'Cristal' : 'Cristais'})`,
      progressPct: Math.min(100, Math.round((totalStars / nextMilestone.starsRequired) * 100)),
      readyToClaim: false,
    };
  }

  const challengesCleared = getDifficultyCompletionCount(save);
  return {
    title: `Desafios de Maestria: ${challengesCleared}/72`,
    subtitle: 'Complete todas as fases nos 4 modos de dificuldade',
    progressPct: Math.min(100, Math.round((challengesCleared / 72) * 100)),
    readyToClaim: false,
  };
}
