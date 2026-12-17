import { BALANCE } from './balance';
import {
  CHEF_SPECIALIZATIONS,
  CRYSTAL_SHOP_ITEMS,
  ENEMIES,
  EVOLUTION_NODES,
  STAGES,
  STAR_MILESTONES,
  WORLD_MASTERY_REWARDS,
  WORLDS,
} from './catalog';
import {
  applyRunEndToSave,
  claimStarMilestone,
  claimWorldMastery,
  createDefaultSave,
  getDifficultyCompletionCount,
  getTotalCampaignStars,
} from './progression';
import {
  computeProjectileDamage,
  computeRunRewards,
  computeScoreGain,
  computeStageEnemyScaling,
  evaluateStageStars,
  getStageStarTargets,
} from './rules';
import type { DifficultyMode, HeroControlMode, SaveProgressData } from './types';

export interface StageSimulationReport {
  stageId: string;
  mode: DifficultyMode;
  hpMult: number;
  speedMult: number;
  spawnFloorSec: number;
  broccoliHp: number;
  targetScore: number;
  firstClearCoins: number;
  repeatCoins: number;
  firstClearCrystals: number;
  repeatCrystals: number;
  star3Reachable: boolean;
}

export interface ProfileSimulationSummary {
  profile: string;
  runsSimulated: number;
  totalStars: number;
  challengesCleared: number;
  finalLevel: number;
  totalCoinsEarned: number;
  totalCrystalsEarned: number;
  afkRunsBlocked: number;
}

export interface ControlModeComparison {
  mode: HeroControlMode;
  damageMultiplier: number;
  scoreMultiplier: number;
  baseScoreExample: number;
  victoryStarsPossible: number;
}

export function simulateAll72StageCombinations(): StageSimulationReport[] {
  const modes: DifficultyMode[] = ['sweet', 'bitter', 'acidic', 'nightmare'];
  const reports: StageSimulationReport[] = [];

  for (const stage of STAGES) {
    const world = WORLDS.find((w) => w.id === stage.worldId) ?? WORLDS[0];
    for (const mode of modes) {
      const scaling = computeStageEnemyScaling(world.difficulty, stage.stageInWorld, mode);
      const targets = getStageStarTargets(stage.id, mode);
      const broccoliHp = Math.round(ENEMIES.brocolis.hp * scaling.hpMult);

      const estKills = 12 + stage.wavesCount * 5;
      const estFunnels = targets.targetFunnelHits;
      const estScore = Math.max(targets.targetScore, 1400 + stage.order * 350);

      const firstClear = computeRunRewards({
        stageId: stage.id,
        mode,
        victory: true,
        score: estScore,
        enemiesKilled: estKills,
        funnelHits: estFunnels,
        progressRatio: 1,
        crystalLuckRank: 0,
        isFirstClearOnMode: true,
      });

      const repeat = computeRunRewards({
        stageId: stage.id,
        mode,
        victory: true,
        score: estScore,
        enemiesKilled: estKills,
        funnelHits: estFunnels,
        progressRatio: 1,
        crystalLuckRank: 0,
        isFirstClearOnMode: false,
      });

      const star3 = evaluateStageStars({
        stageId: stage.id,
        mode,
        victory: true,
        score: targets.targetScore,
        heroHp: 3,
        heroMaxHp: 3,
        castleHp: stage.castleMaxHp,
        castleMaxHp: stage.castleMaxHp,
        funnelHits: targets.targetFunnelHits,
        bridgePurityPct: 100,
      });

      reports.push({
        stageId: stage.id,
        mode,
        hpMult: scaling.hpMult,
        speedMult: scaling.speedMult,
        spawnFloorSec: scaling.spawnFloorSec,
        broccoliHp,
        targetScore: targets.targetScore,
        firstClearCoins: firstClear.coinsEarned,
        repeatCoins: repeat.coinsEarned,
        firstClearCrystals: firstClear.crystalsEarned,
        repeatCrystals: repeat.crystalsEarned,
        star3Reachable: star3.starsEarned === 3,
      });
    }
  }

  return reports;
}

export function simulatePlayerProfile(
  profile: 'casual_doce' | 'intermediario_amargo' | 'veterano_acido' | 'mestre_pesadelo' | 'afk_auto'
): ProfileSimulationSummary {
  let save: SaveProgressData = createDefaultSave('2026-12-15');
  let runsSimulated = 0;
  let totalCoinsEarned = 0;
  let totalCrystalsEarned = 0;
  let afkRunsBlocked = 0;

  if (profile === 'afk_auto') {
    for (let i = 0; i < 4; i++) {
      const rewards = computeRunRewards({
        stageId: '1-1',
        mode: 'sweet',
        victory: false,
        score: 0,
        enemiesKilled: 0,
        funnelHits: 0,
        progressRatio: 0.05,
        crystalLuckRank: 0,
        isFirstClearOnMode: false,
      });
      if (rewards.afkGuardTriggered) afkRunsBlocked += 1;
      runsSimulated += 1;
      totalCoinsEarned += rewards.coinsEarned;
      totalCrystalsEarned += rewards.crystalsEarned;
    }
    return {
      profile,
      runsSimulated,
      totalStars: getTotalCampaignStars(save),
      challengesCleared: getDifficultyCompletionCount(save),
      finalLevel: save.level,
      totalCoinsEarned,
      totalCrystalsEarned,
      afkRunsBlocked,
    };
  }

  const runStages = (
    modesToRun: DifficultyMode[],
    maxOrder: number,
    heroControl: HeroControlMode,
    perfectRate: number
  ) => {
    for (const mode of modesToRun) {
      for (const stage of STAGES) {
        if (stage.order > maxOrder) continue;
        const targets = getStageStarTargets(stage.id, mode);
        const isPerfect = (stage.order % 10) / 10 <= perfectRate;
        const score = isPerfect ? targets.targetScore + 250 : Math.round(targets.targetScore * 0.85);
        const heroHp = isPerfect ? 3 : 2;
        const castleHp = isPerfect ? stage.castleMaxHp : Math.max(1, Math.ceil(stage.castleMaxHp * 0.78));
        const starEval = evaluateStageStars({
          stageId: stage.id,
          mode,
          victory: true,
          score,
          heroHp,
          heroMaxHp: 3,
          castleHp,
          castleMaxHp: stage.castleMaxHp,
          funnelHits: targets.targetFunnelHits,
          bridgePurityPct: 100,
        });
        const isFirst = (save.stageDifficultyStars?.[`${stage.id}:${mode}`] ?? 0) === 0;
        const rewards = computeRunRewards({
          stageId: stage.id,
          mode,
          victory: true,
          score,
          enemiesKilled: 18 + stage.wavesCount * 4,
          funnelHits: targets.targetFunnelHits,
          progressRatio: 1,
          crystalLuckRank: 0,
          isFirstClearOnMode: isFirst,
        });

        const applied = applyRunEndToSave(save, {
          summary: {
            victory: true,
            worldId: stage.worldId,
            worldName: `Mundo ${stage.worldId}`,
            stageId: stage.id,
            stageName: stage.name,
            objectiveKind: stage.objectiveKind,
            objectiveTitle: stage.objectiveTitle,
            objectiveCompleted: true,
            objectiveProgressLabel: 'Concluído!',
            castleHpRemaining: castleHp,
            castleMaxHp: stage.castleMaxHp,
            mode,
            score,
            bestScore: score,
            starsEarned: starEval.starsEarned,
            starCriteria: starEval.criteria,
            maxCombo: 20,
            accuracyPct: 84,
            candiesFired: 60,
            funnelHits: targets.targetFunnelHits,
            enemiesKilled: 18 + stage.wavesCount * 4,
            elapsedSec: 45,
            xpEarned: rewards.xpEarned,
            coinsEarned: rewards.coinsEarned,
            crystalsEarned: rewards.crystalsEarned,
            firstClearBonusCoins: rewards.firstClearBonusCoins,
            firstClearBonusCrystals: rewards.firstClearBonusCrystals,
            afkGuardTriggered: rewards.afkGuardTriggered,
            heroControlMode: heroControl,
            usedManualCannonInRun: heroControl === 'manual',
            heroHpRemaining: heroHp,
            bossHpRemainingPct: 0,
            newlyUnlockedCandies: [],
            newlyUnlockedWorld: null,
            newlyUnlockedStageId: null,
            leveledUp: false,
            newLevel: save.level,
          },
          broccoliKillsInRun: 8,
          bestFunnelStreakInRun: 10,
        });
        save = applied.save;
        runsSimulated += 1;
        totalCoinsEarned += rewards.coinsEarned;
        totalCrystalsEarned += rewards.crystalsEarned;
      }
    }
    for (const m of STAR_MILESTONES) {
      const claimed = claimStarMilestone(save, m.id);
      if (claimed) {
        save = claimed;
        totalCoinsEarned += m.rewardCoins;
        totalCrystalsEarned += m.rewardCrystals;
      }
    }
    for (const w of WORLDS) {
      const wClaimed = claimWorldMastery(save, w.id);
      if (wClaimed) {
        save = wClaimed;
        totalCoinsEarned += WORLD_MASTERY_REWARDS[w.id].rewardCoins;
        totalCrystalsEarned += WORLD_MASTERY_REWARDS[w.id].rewardCrystals;
      }
    }
  };

  if (profile === 'casual_doce') {
    runStages(['sweet'], 12, 'auto', 0.4);
  } else if (profile === 'intermediario_amargo') {
    runStages(['sweet', 'bitter'], 15, 'assisted', 0.7);
  } else if (profile === 'veterano_acido') {
    runStages(['sweet', 'bitter', 'acidic'], 18, 'assisted', 0.85);
  } else {
    runStages(['sweet', 'bitter', 'acidic', 'nightmare'], 18, 'manual', 1.0);
  }

  return {
    profile,
    runsSimulated,
    totalStars: getTotalCampaignStars(save),
    challengesCleared: getDifficultyCompletionCount(save),
    finalLevel: save.level,
    totalCoinsEarned,
    totalCrystalsEarned,
    afkRunsBlocked,
  };
}

export function compareControlModesBalance(): ControlModeComparison[] {
  const modes: HeroControlMode[] = ['auto', 'assisted', 'manual'];
  return modes.map((mode) => {
    const damageMultiplier =
      mode === 'manual'
        ? BALANCE.HERO_MANUAL_DAMAGE_BONUS_MULT
        : mode === 'assisted'
          ? BALANCE.HERO_ASSISTED_INTERCEPT_BONUS_MULT
          : 1.0;
    const scoreMultiplier = mode === 'manual' ? BALANCE.HERO_MANUAL_SCORE_BONUS_MULT : 1.0;
    const baseScoreExample = computeScoreGain(100, 15, 'bitter', mode);
    const dmgSample = computeProjectileDamage({
      baseDamage: 20,
      funnelBonusMult: damageMultiplier,
      docuraRank: 2,
      isCrit: false,
      isShredded: false,
      isSpectral: false,
      candyId: 'jujuba',
    });
    return {
      mode,
      damageMultiplier: dmgSample / 26,
      scoreMultiplier,
      baseScoreExample,
      victoryStarsPossible: 3,
    };
  });
}

export function auditCrystalEconomyCapacity(): {
  oneTimeCrystalSinks: number;
  hasInfiniteCrystalSink: boolean;
} {
  const evoCrystals = EVOLUTION_NODES.reduce((sum, n) => sum + n.crystalCost * n.maxRank, 0);
  const specCrystals = CHEF_SPECIALIZATIONS.reduce((sum, s) => sum + s.crystalCost, 0);
  const skinCrystals = CRYSTAL_SHOP_ITEMS.filter((i) => i.kind === 'skin').reduce(
    (sum, i) => sum + i.costCrystals,
    0
  );
  const hasInfiniteCrystalSink = CRYSTAL_SHOP_ITEMS.some((i) => i.kind === 'elixir_pack');
  return {
    oneTimeCrystalSinks: evoCrystals + specCrystals + skinCrystals,
    hasInfiniteCrystalSink,
  };
}
