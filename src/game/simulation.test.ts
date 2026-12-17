import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditCrystalEconomyCapacity,
  compareControlModesBalance,
  simulateAll72StageCombinations,
  simulatePlayerProfile,
} from './simulation';

test('all 72 (stage x difficulty) combinations produce finite, monotonic scaling and reachable 3-star targets', () => {
  const reports = simulateAll72StageCombinations();
  assert.equal(reports.length, 72);

  for (const r of reports) {
    assert.ok(Number.isFinite(r.hpMult) && r.hpMult > 0);
    assert.ok(Number.isFinite(r.speedMult) && r.speedMult > 0);
    assert.ok(r.spawnFloorSec >= 1.42 && r.spawnFloorSec <= 3.5);
    assert.ok(r.firstClearCoins > r.repeatCoins);
    assert.ok(r.repeatCoins <= 1500, `${r.stageId}:${r.mode} repeatCoins ${r.repeatCoins} too high`);
    assert.equal(r.star3Reachable, true);
  }

  // Verify difficulty ordering on Stage 6-3
  const s63 = reports.filter((r) => r.stageId === '6-3');
  assert.equal(s63.length, 4);
  for (let i = 1; i < s63.length; i++) {
    assert.ok(s63[i].hpMult > s63[i - 1].hpMult);
    assert.ok(s63[i].targetScore > s63[i - 1].targetScore);
  }
});

test('all 5 player profiles progress cleanly without hyperinflation or AFK exploits', () => {
  const afk = simulatePlayerProfile('afk_auto');
  assert.equal(afk.afkRunsBlocked, 4);
  assert.equal(afk.totalCoinsEarned, 0);
  assert.equal(afk.totalCrystalsEarned, 0);

  const casual = simulatePlayerProfile('casual_doce');
  const inter = simulatePlayerProfile('intermediario_amargo');
  const vet = simulatePlayerProfile('veterano_acido');
  const master = simulatePlayerProfile('mestre_pesadelo');

  assert.ok(casual.totalStars > 0 && casual.totalCoinsEarned > 500);
  assert.ok(inter.totalStars > casual.totalStars);
  assert.ok(vet.challengesCleared >= 54);
  assert.equal(master.challengesCleared, 72);
  assert.equal(master.totalStars, 54);
  assert.ok(master.totalCrystalsEarned >= 90);
});

test('control modes maintain equilibrium while rewarding active manual/assisted skill', () => {
  const cmp = compareControlModesBalance();
  const auto = cmp.find((c) => c.mode === 'auto')!;
  const assisted = cmp.find((c) => c.mode === 'assisted')!;
  const manual = cmp.find((c) => c.mode === 'manual')!;

  assert.equal(auto.victoryStarsPossible, 3);
  assert.equal(assisted.victoryStarsPossible, 3);
  assert.equal(manual.victoryStarsPossible, 3);
  assert.ok(assisted.damageMultiplier > auto.damageMultiplier);
  assert.ok(manual.damageMultiplier > assisted.damageMultiplier);
  assert.ok(manual.baseScoreExample > auto.baseScoreExample);
});

test('crystal economy provides deep one-time sinks plus an infinite repeatable sink', () => {
  const audit = auditCrystalEconomyCapacity();
  assert.ok(audit.oneTimeCrystalSinks >= 25);
  assert.equal(audit.hasInfiniteCrystalSink, true);
});
