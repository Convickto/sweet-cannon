import test from 'node:test';
import assert from 'node:assert/strict';
import { ACHIEVEMENTS, ACHIEVEMENT_TRACKS, CANDY_LIST } from './catalog';
import {
  applyRunEndToSave,
  buyEvolutionNode,
  canClaimWorldMastery,
  claimAchievementReward,
  claimDailyReward,
  claimMissionReward,
  claimStarMilestone,
  claimWorldMastery,
  createDefaultSave,
  equipCandySlot,
  getAchievementProgress,
  getActiveMissionsForSave,
  getCampaignUnlockedCandiesForStage,
  getDifficultyCompletionCount,
  getNextProgressionGoal,
  getReadyAchievementsToClaim,
  getReadyStarMilestones,
  getTotalCampaignStars,
  getTrackMuralState,
  getWeekKey,
  purchaseCrystalShopItem,
  purchaseShopItem,
  refreshDailyMissionsIfNeeded,
  selectDailyMissionsForDate,
  unlockCandy,
  unlockOrEquipFireMode,
  unlockOrEquipSpecialization,
} from './progression';

test('default save starts at level 1 with jujuba unlocked and empty claimed achievements', () => {
  const save = createDefaultSave('2026-12-06');
  assert.equal(save.level, 1);
  assert.equal(save.equippedCandy, 'jujuba');
  assert.deepEqual(save.unlockedCandies, ['jujuba']);
  assert.equal(save.highestWorldUnlocked, 1);
  assert.deepEqual(save.achievementsUnlocked, {});
  assert.deepEqual(save.achievementsClaimed, {});
});

test('catalog has 5 sequential tracks of 9 achievements each and 10 total candies', () => {
  assert.equal(ACHIEVEMENT_TRACKS.length, 5);
  assert.equal(ACHIEVEMENTS.length, 45);
  assert.equal(CANDY_LIST.length, 10);

  for (const track of ACHIEVEMENT_TRACKS) {
    const steps = ACHIEVEMENTS.filter((a) => a.track === track.id).sort(
      (a, b) => a.orderInTrack - b.orderInTrack
    );
    assert.equal(steps.length, 9);
    assert.equal(steps[0].requiresAchievementId, undefined);
    for (let i = 1; i < steps.length; i++) {
      assert.equal(steps[i].orderInTrack, i + 1);
      assert.equal(steps[i].requiresAchievementId, steps[i - 1].id);
    }
  }
});

test('buyEvolutionNode enforces prerequisites, currency, and max rank', () => {
  const save = createDefaultSave('2026-12-06');
  save.sugarCoins = 500;
  assert.equal(buyEvolutionNode(save, 'doc_cadence'), null);

  const afterPower = buyEvolutionNode(save, 'doc_power');
  assert.ok(afterPower);
  assert.equal(afterPower.evolutionRanks['doc_power'], 1);
  assert.equal(afterPower.sugarCoins, 410);

  const afterCadence = buyEvolutionNode(afterPower, 'doc_cadence');
  assert.ok(afterCadence);
  assert.equal(afterCadence.evolutionRanks['doc_cadence'], 1);

  assert.equal(buyEvolutionNode(save, 'doc_magazine'), null);
  const afterMagazine = buyEvolutionNode(afterPower, 'doc_magazine');
  assert.ok(afterMagazine);
  assert.equal(afterMagazine.evolutionRanks['doc_magazine'], 1);

  const afterStorage = buyEvolutionNode(afterMagazine, 'ast_storage');
  assert.ok(afterStorage);
  assert.equal(afterStorage.evolutionRanks['ast_storage'], 1);
});

test('unlockCandy deducts coins and rejects achievement-exclusive candies', () => {
  const save = createDefaultSave('2026-12-06');
  save.sugarCoins = 400;
  const next = unlockCandy(save, 'chiclete');
  assert.ok(next);
  assert.equal(next.sugarCoins, 270);
  assert.ok(next.unlockedCandies.includes('chiclete'));
  assert.equal(next.equippedCandy, 'chiclete');

  assert.equal(unlockCandy(next, 'suspiro_relampago'), null);
  assert.equal(unlockCandy(next, 'macaron_prisma'), null);
});

test('Stage 1-1 starter run does NOT auto-pop achievements, while Boss 1-3 marks only ach_rea_1 ready without auto-crediting', () => {
  const save = createDefaultSave('2026-12-06');
  const stage11Result = applyRunEndToSave(save, {
    summary: {
      victory: true,
      worldId: 1,
      worldName: 'Vila Baunilha',
      stageId: '1-1',
      stageName: 'Portão da Padaria',
      objectiveKind: 'protect_castle',
      objectiveTitle: 'Defender o Castelo de Açúcar',
      objectiveCompleted: true,
      objectiveProgressLabel: '3/3 Ondas',
      castleHpRemaining: 6,
      castleMaxHp: 6,
      mode: 'sweet',
      score: 2100,
      bestScore: 2100,
      starsEarned: 3,
      maxCombo: 14,
      accuracyPct: 82,
      candiesFired: 40,
      funnelHits: 8,
      enemiesKilled: 14,
      elapsedSec: 36,
      xpEarned: 90,
      coinsEarned: 80,
      crystalsEarned: 0,
      heroHpRemaining: 3,
      bossHpRemainingPct: 0,
      newlyUnlockedCandies: [],
      newlyUnlockedWorld: null,
      newlyUnlockedStageId: '1-2',
      leveledUp: false,
      newLevel: 1,
    },
    broccoliKillsInRun: 14,
    bestFunnelStreakInRun: 8,
  });

  assert.equal(stage11Result.save.highestStageOrderUnlocked, 2);
  assert.equal(stage11Result.save.highestWorldUnlocked, 1);
  assert.equal(stage11Result.save.stageStars['1-1'], 3);
  // Zero achievements pop automatically on Stage 1-1
  assert.equal(stage11Result.unlockedAchievements.length, 0);
  assert.equal(getReadyAchievementsToClaim(stage11Result.save).length, 0);

  const bossResult = applyRunEndToSave(stage11Result.save, {
    summary: {
      victory: true,
      worldId: 1,
      worldName: 'Vila Baunilha',
      stageId: '1-3',
      stageName: 'Forte do Barão Brócolis',
      objectiveKind: 'defeat_boss',
      objectiveTitle: 'Derrotar Barão Brócolis',
      objectiveCompleted: true,
      objectiveProgressLabel: 'Chefe derrotado',
      castleHpRemaining: 6,
      castleMaxHp: 6,
      mode: 'sweet',
      score: 4200,
      bestScore: 4200,
      starsEarned: 3,
      maxCombo: 22,
      accuracyPct: 86,
      candiesFired: 65,
      funnelHits: 14,
      enemiesKilled: 28,
      usedManualCannonInRun: true,
      elapsedSec: 52,
      xpEarned: 160,
      coinsEarned: 120,
      crystalsEarned: 1,
      heroHpRemaining: 3,
      bossHpRemainingPct: 0,
      newlyUnlockedCandies: [],
      newlyUnlockedWorld: 2,
      newlyUnlockedStageId: '2-1',
      leveledUp: true,
      newLevel: 2,
    },
    broccoliKillsInRun: 12,
    bestFunnelStreakInRun: 14,
  });

  assert.equal(bossResult.save.highestStageOrderUnlocked, 4);
  assert.equal(bossResult.save.highestWorldUnlocked, 2);
  // ach_rea_1 becomes ready to claim, while ach_rea_2 stays gated until ach_rea_1 is manually claimed!
  assert.ok(bossResult.unlockedAchievements.some((a) => a.id === 'ach_rea_1'));
  assert.ok(!bossResult.unlockedAchievements.some((a) => a.id === 'ach_rea_2'));
  assert.equal(bossResult.save.achievementsClaimed['ach_rea_1'], undefined);
  // Crystal count reflects ONLY summary.crystalsEarned (1), NOT auto-credited achievement bonus yet
  assert.equal(bossResult.save.caramelCrystals, 1);

  // Cannot claim step 2 before step 1
  assert.equal(claimAchievementReward(bossResult.save, 'ach_rea_2'), null);

  // Claiming ach_rea_1 credits Coins, Crystals, Boosts AND reveals/evaluates ach_rea_2
  const claimed1 = claimAchievementReward(bossResult.save, 'ach_rea_1');
  assert.ok(claimed1);
  assert.equal(claimed1.save.achievementsClaimed['ach_rea_1'], true);
  assert.equal(claimed1.save.caramelCrystals, 2);
  assert.equal(claimed1.save.ownedBoosts.start_shield, 1);
  assert.ok(claimed1.newlyReady.some((a) => a.id === 'ach_rea_2'));
  // Idempotent: cannot claim ach_rea_1 twice
  assert.equal(claimAchievementReward(claimed1.save, 'ach_rea_1'), null);
});

test('track mural state reveals 1 active step, 1 next teaser, and sealed remaining steps', () => {
  let save = createDefaultSave('2026-12-06');
  const initialMural = getTrackMuralState(save, 'forno_funis');
  assert.equal(initialMural.claimed.length, 0);
  assert.equal(initialMural.active?.id, 'ach_fun_1');
  assert.equal(initialMural.nextTeaser?.id, 'ach_fun_2');
  assert.equal(initialMural.mysteryList.length, 7);

  save.achievementsUnlocked['ach_fun_1'] = true;
  const afterClaim = claimAchievementReward(save, 'ach_fun_1')!;
  save = afterClaim.save;
  assert.equal(save.ownedBoosts.funnel_magnet, 1);

  const step2Mural = getTrackMuralState(save, 'forno_funis');
  assert.equal(step2Mural.claimed.length, 1);
  assert.equal(step2Mural.active?.id, 'ach_fun_2');
  assert.equal(step2Mural.nextTeaser?.id, 'ach_fun_3');
  assert.equal(step2Mural.mysteryList.length, 6);
});

test('claiming achievement rewards grants exclusive candies, exclusive skins, boosts, and evolution nodes with maxed refund', () => {
  let save = createDefaultSave('2026-12-06');
  // Pre-claim steps 1..5 on forno_funis
  for (const id of ['ach_fun_1', 'ach_fun_2', 'ach_fun_3', 'ach_fun_4', 'ach_fun_5']) {
    save.achievementsClaimed[id] = true;
    save.achievementsUnlocked[id] = true;
  }
  save.achievementsUnlocked['ach_fun_6'] = true;
  const candyClaim = claimAchievementReward(save, 'ach_fun_6')!;
  assert.ok(candyClaim.save.unlockedCandies.includes('suspiro_relampago'));
  save = candyClaim.save;

  // Pre-claim steps 7..8 on forno_funis and unlock golden_chef skin on step 9
  save.achievementsClaimed['ach_fun_7'] = true;
  save.achievementsClaimed['ach_fun_8'] = true;
  save.achievementsUnlocked['ach_fun_9'] = true;
  const skinClaim = claimAchievementReward(save, 'ach_fun_9')!;
  assert.ok(skinClaim.save.unlockedSkins.includes('golden_chef'));

  // Test evolution node grant + maxed node coin compensation on ach_chf_1 (doc_power +1)
  save.achievementsUnlocked['ach_chf_1'] = true;
  save.evolutionRanks['doc_power'] = 4; // already maxRank
  const coinsBefore = save.sugarCoins;
  const evoMaxClaim = claimAchievementReward(save, 'ach_chf_1')!;
  assert.equal(evoMaxClaim.maxedEvoRefundCoins, 120);
  assert.equal(evoMaxClaim.save.sugarCoins, coinsBefore + 90 + 120);
});

test('daily reward and mission claiming work idempotently', () => {
  const save = createDefaultSave('2026-12-06');
  const reward1 = claimDailyReward(save, '2026-12-06');
  assert.ok(reward1.coinsAwarded > 0);
  const reward2 = claimDailyReward(reward1.save, '2026-12-06');
  assert.equal(reward2.coinsAwarded, 0);

  reward1.save.missionProgress['m_daily_fire'] = 50;
  const claimed = claimMissionReward(reward1.save, 'm_daily_fire');
  assert.ok(claimed);
  assert.equal(claimMissionReward(claimed, 'm_daily_fire'), null);

  const nextDay = refreshDailyMissionsIfNeeded(claimed, '2026-12-07');
  assert.equal(nextDay.missionProgress['m_daily_fire'], 0);
  assert.equal(nextDay.missionsClaimed['m_daily_fire'], false);
});

test('shop purchase equips skins, stacks boosts, and blocks coin-buying Mural-exclusive skins', () => {
  const save = createDefaultSave('2026-12-06');
  save.sugarCoins = 500;
  const withSkin = purchaseShopItem(save, 'shop_skin_caramel');
  assert.ok(withSkin);
  assert.equal(withSkin.equippedSkin, 'caramel_gold');

  const withBoost = purchaseShopItem(withSkin, 'shop_boost_coins');
  assert.ok(withBoost);
  assert.equal(withBoost.ownedBoosts.double_coins, 1);

  assert.equal(purchaseShopItem(withBoost, 'shop_skin_golden_chef'), null);
  assert.equal(purchaseShopItem(withBoost, 'shop_skin_ruby_royal'), null);
  assert.equal(purchaseShopItem(withBoost, 'shop_skin_crystal_void'), null);
});

test('weekly mission resets across ISO week boundaries and rotating missions respect minWorld', () => {
  const save = createDefaultSave('2026-12-06');
  assert.equal(save.lastWeeklyResetDate, '2026-W49');

  save.missionProgress['m_daily_fire'] = 50;
  save.missionProgress['m_weekly_boss'] = 3;
  save.missionsClaimed['m_weekly_boss'] = true;

  const nextWeek = refreshDailyMissionsIfNeeded(save, '2026-12-07');
  assert.equal(nextWeek.lastWeeklyResetDate, getWeekKey('2026-12-07'));
  assert.equal(nextWeek.missionProgress['m_daily_fire'], 0);
  assert.equal(nextWeek.missionProgress['m_weekly_boss'], 0);
  assert.equal(nextWeek.missionsClaimed['m_weekly_boss'], false);

  nextWeek.missionProgress['m_daily_fire'] = 40;
  nextWeek.missionProgress['m_weekly_boss'] = 2;
  const midWeek = refreshDailyMissionsIfNeeded(nextWeek, '2026-12-09');
  assert.equal(midWeek.missionProgress['m_daily_fire'], 0);
  assert.equal(midWeek.missionProgress['m_weekly_boss'], 2);

  const w1Dailies = selectDailyMissionsForDate('2026-12-09', 1, 4);
  assert.equal(w1Dailies.length, 4);
  assert.ok(w1Dailies.every((m) => (m.minWorld ?? 1) <= 1));

  const active = getActiveMissionsForSave(midWeek);
  assert.equal(active.length, 5);
  assert.equal(active.filter((m) => m.isWeekly).length, 1);
});

test('ach_rea_7 (Barriga Intacta) strictly uses heroHitsTakenInRun === 0 once unlocked sequentially', () => {
  const base = createDefaultSave('2026-12-07');
  // Pre-claim steps 1..6 on desafios_reais so ach_rea_7 is the active open step
  for (const id of ['ach_rea_1', 'ach_rea_2', 'ach_rea_3', 'ach_rea_4', 'ach_rea_5', 'ach_rea_6']) {
    base.achievementsUnlocked[id] = true;
    base.achievementsClaimed[id] = true;
  }

  const hitRun = applyRunEndToSave(base, {
    summary: {
      victory: true,
      worldId: 1,
      worldName: 'Vila Baunilha',
      stageId: '1-3',
      stageName: 'Forte do Barão Brócolis',
      objectiveKind: 'defeat_boss',
      objectiveTitle: 'Derrotar Barão Brócolis',
      objectiveCompleted: true,
      objectiveProgressLabel: 'Concluído!',
      castleHpRemaining: 6,
      castleMaxHp: 6,
      mode: 'sweet',
      score: 4000,
      bestScore: 4000,
      starsEarned: 2,
      maxCombo: 15,
      accuracyPct: 80,
      candiesFired: 50,
      funnelHits: 5,
      enemiesKilled: 20,
      heroHitsTakenInRun: 1,
      elapsedSec: 45,
      xpEarned: 120,
      coinsEarned: 100,
      crystalsEarned: 2,
      heroHpRemaining: 3,
      bossHpRemainingPct: 0,
      newlyUnlockedCandies: [],
      newlyUnlockedWorld: 2,
      newlyUnlockedStageId: '2-1',
      leveledUp: false,
      newLevel: 1,
    },
    broccoliKillsInRun: 10,
    bestFunnelStreakInRun: 5,
  });

  assert.equal(hitRun.save.achievementStats.noHitBossCleared, false);
  assert.ok(!hitRun.unlockedAchievements.some((a) => a.id === 'ach_rea_7'));

  const cleanRun = applyRunEndToSave(hitRun.save, {
    summary: {
      victory: true,
      worldId: 1,
      worldName: 'Vila Baunilha',
      stageId: '1-3',
      stageName: 'Forte do Barão Brócolis',
      objectiveKind: 'defeat_boss',
      objectiveTitle: 'Derrotar Barão Brócolis',
      objectiveCompleted: true,
      objectiveProgressLabel: 'Concluído!',
      castleHpRemaining: 6,
      castleMaxHp: 6,
      mode: 'sweet',
      score: 4800,
      bestScore: 4800,
      starsEarned: 3,
      maxCombo: 20,
      accuracyPct: 88,
      candiesFired: 55,
      funnelHits: 8,
      enemiesKilled: 22,
      heroHitsTakenInRun: 0,
      elapsedSec: 42,
      xpEarned: 140,
      coinsEarned: 110,
      crystalsEarned: 2,
      heroHpRemaining: 3,
      bossHpRemainingPct: 0,
      newlyUnlockedCandies: [],
      newlyUnlockedWorld: null,
      newlyUnlockedStageId: null,
      leveledUp: false,
      newLevel: 1,
    },
    broccoliKillsInRun: 10,
    bestFunnelStreakInRun: 8,
  });

  assert.equal(cleanRun.save.achievementStats.noHitBossCleared, true);
  assert.ok(cleanRun.unlockedAchievements.some((a) => a.id === 'ach_rea_7'));
  const claimed = claimAchievementReward(cleanRun.save, 'ach_rea_7');
  assert.ok(claimed);
  assert.equal(claimed.save.evolutionRanks['gor_vitamin'], 1);
  assert.equal(claimed.save.caramelCrystals, cleanRun.save.caramelCrystals + 3);
});

test('unlockOrEquipFireMode and getAchievementProgress behave deterministically', () => {
  const save = createDefaultSave('2026-12-06');
  const eq = unlockOrEquipFireMode(save, 'cadenciado');
  assert.ok(eq);
  assert.equal(eq.action, 'equipped');

  const prog = getAchievementProgress(save, 'ach_fun_1');
  assert.equal(prog.current, 0);
  assert.equal(prog.target, 25);
});

test('worldStars sums stageStars, tracks 72 difficulty challenges, and unlocks star/world chests', () => {
  let save = createDefaultSave('2026-12-15');
  for (const stageId of ['1-1', '1-2', '1-3']) {
    save = applyRunEndToSave(save, {
      summary: {
        victory: true,
        worldId: 1,
        worldName: 'Vila Baunilha',
        stageId,
        stageName: stageId,
        objectiveKind: stageId === '1-3' ? 'defeat_boss' : 'protect_castle',
        objectiveTitle: 'Obj',
        objectiveCompleted: true,
        objectiveProgressLabel: 'Concluído!',
        castleHpRemaining: 6,
        castleMaxHp: 6,
        mode: stageId === '1-1' ? 'sweet' : 'bitter',
        score: 2500,
        bestScore: 2500,
        starsEarned: 3,
        maxCombo: 15,
        accuracyPct: 85,
        candiesFired: 45,
        funnelHits: 10,
        enemiesKilled: 20,
        elapsedSec: 40,
        xpEarned: 100,
        coinsEarned: 120,
        crystalsEarned: 1,
        heroHpRemaining: 3,
        bossHpRemainingPct: 0,
        newlyUnlockedCandies: [],
        newlyUnlockedWorld: null,
        newlyUnlockedStageId: null,
        leveledUp: false,
        newLevel: 1,
      },
      broccoliKillsInRun: 10,
      bestFunnelStreakInRun: 10,
    }).save;
  }

  assert.equal(save.worldStars[1], 9);
  assert.equal(getTotalCampaignStars(save), 9);
  assert.equal(getDifficultyCompletionCount(save), 3);
  assert.equal(save.stageDifficultyStars?.['1-1:sweet'], 3);
  assert.equal(save.stageDifficultyStars?.['1-2:bitter'], 3);

  assert.equal(canClaimWorldMastery(save, 1), true);
  const readyMilestones = getReadyStarMilestones(save);
  assert.equal(readyMilestones[0]?.id, 'stars_6');

  const withChest = claimStarMilestone(save, 'stars_6')!;
  assert.ok(withChest.caramelCrystals > save.caramelCrystals);
  assert.equal(claimStarMilestone(withChest, 'stars_6'), null);

  const withMastery = claimWorldMastery(withChest, 1)!;
  assert.equal(canClaimWorldMastery(withMastery, 1), false);
  assert.ok(withMastery.caramelCrystals > withChest.caramelCrystals);

  const goal = getNextProgressionGoal(withMastery);
  assert.ok(goal.title.includes('9/12'));
});

test('chef specializations and crystal shop items spend crystals and unlock/equip cleanly', () => {
  let save = createDefaultSave('2026-12-15');
  save.caramelCrystals = 7;

  const specUnlock = unlockOrEquipSpecialization(save, 'spec_alchemist')!;
  assert.equal(specUnlock.action, 'unlocked');
  assert.equal(specUnlock.save.equippedSpecialization, 'spec_alchemist');
  assert.equal(specUnlock.save.caramelCrystals, 5);

  const specToggleOff = unlockOrEquipSpecialization(specUnlock.save, 'spec_alchemist')!;
  assert.equal(specToggleOff.action, 'unequipped');
  assert.equal(specToggleOff.save.equippedSpecialization, null);

  const withSkin = purchaseCrystalShopItem(specToggleOff.save, 'crystal_skin_aurora')!;
  assert.equal(withSkin.equippedSkin, 'aurora_pastel');
  assert.equal(withSkin.caramelCrystals, 0);

  withSkin.caramelCrystals = 2;
  const withElixir = purchaseCrystalShopItem(withSkin, 'crystal_elixir_pack')!;
  assert.equal(withElixir.sugarCoins, withSkin.sugarCoins + 240);
  assert.equal(withElixir.ownedBoosts.start_shield, 1);
  assert.equal(withElixir.ownedBoosts.start_fire_mode, 1);
});

test('campaign candy unlock cadence unlocks milestone candies and dual tactical slots equip/swap cleanly', () => {
  const base = createDefaultSave('2026-12-15');
  assert.deepEqual(getCampaignUnlockedCandiesForStage('1-1', base.unlockedCandies), []);
  assert.deepEqual(getCampaignUnlockedCandiesForStage('1-2', base.unlockedCandies), ['chiclete']);
  assert.deepEqual(getCampaignUnlockedCandiesForStage('2-3', ['jujuba', 'chiclete']), ['bala_goma', 'pirulito']);

  // Clearing stage 1-2 grants chiclete and auto-fills secondary tactical slot
  const cleared12 = applyRunEndToSave(base, {
    summary: {
      victory: true,
      worldId: 1,
      worldName: 'Vila Baunilha',
      stageId: '1-2',
      stageName: 'Ponte Cristalizada',
      objectiveKind: 'purify_bridge',
      objectiveTitle: 'Purificar a Ponte',
      objectiveCompleted: true,
      objectiveProgressLabel: '100%',
      castleHpRemaining: 6,
      castleMaxHp: 6,
      mode: 'sweet',
      score: 1800,
      bestScore: 1800,
      starsEarned: 3,
      maxCombo: 10,
      accuracyPct: 80,
      candiesFired: 30,
      funnelHits: 8,
      enemiesKilled: 15,
      elapsedSec: 32,
      xpEarned: 60,
      coinsEarned: 80,
      crystalsEarned: 0,
      heroHpRemaining: 3,
      bossHpRemainingPct: 0,
      newlyUnlockedCandies: ['chiclete'],
      newlyUnlockedWorld: null,
      newlyUnlockedStageId: '1-3',
      leveledUp: false,
      newLevel: 1,
    },
    broccoliKillsInRun: 8,
    bestFunnelStreakInRun: 5,
  }).save;

  assert.ok(cleared12.unlockedCandies.includes('chiclete'));
  assert.equal(cleared12.equippedCandy, 'jujuba');
  assert.equal(cleared12.secondaryCandy, 'chiclete');

  // Swapping Slot 1 <-> Slot 2 keeps slots distinct
  const swapped = equipCandySlot(cleared12, 1, 'chiclete')!;
  assert.equal(swapped.equippedCandy, 'chiclete');
  assert.equal(swapped.secondaryCandy, 'jujuba');
});

