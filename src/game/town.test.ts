import assert from 'node:assert/strict';
import test from 'node:test';
import { CHEF_SPECIALIZATIONS, EVOLUTION_NODES } from './catalog';
import { createDefaultSave } from './progression';
import {
  getAllMappedEvolutionNodeIds,
  getAllMappedSpecializationIds,
  getBuildingForEvolutionNode,
  getBuildingProgress,
  getBuildingVisualStage,
  getCityLevel,
  getTotalEvolutionRanks,
  getTownNotificationCounts,
  TOWN_BUILDINGS,
} from './town';

test('every EVOLUTION_NODE is mapped to exactly one town building', () => {
  const mapped = getAllMappedEvolutionNodeIds();
  const catalogIds = EVOLUTION_NODES.map((n) => n.id);

  assert.equal(
    mapped.length,
    new Set(mapped).size,
    'No evolution node should appear in multiple buildings'
  );
  assert.deepEqual(
    [...mapped].sort(),
    [...catalogIds].sort(),
    'Town buildings must cover all 15 EVOLUTION_NODES with zero orphans'
  );
});

test('every CHEF_SPECIALIZATION is mapped to exactly one town building', () => {
  const mapped = getAllMappedSpecializationIds();
  const catalogIds = CHEF_SPECIALIZATIONS.map((s) => s.id);

  assert.equal(
    mapped.length,
    new Set(mapped).size,
    'No specialization should appear in multiple buildings'
  );
  assert.deepEqual(
    [...mapped].sort(),
    [...catalogIds].sort(),
    'Town buildings must cover all 3 CHEF_SPECIALIZATIONS'
  );
});

test('all 7 town buildings have unique coordinates inside viewport bounds', () => {
  assert.equal(TOWN_BUILDINGS.length, 7);
  const ids = new Set(TOWN_BUILDINGS.map((b) => b.id));
  assert.equal(ids.size, 7);
  for (const b of TOWN_BUILDINGS) {
    assert.ok(b.xPct >= 15 && b.xPct <= 85, `${b.id} xPct out of safe bounds`);
    assert.ok(b.yPct >= 15 && b.yPct <= 85, `${b.id} yPct out of safe bounds`);
  }
});

test('getBuildingVisualStage transitions at 34% and 75%', () => {
  assert.equal(getBuildingVisualStage(0), 1);
  assert.equal(getBuildingVisualStage(0.33), 1);
  assert.equal(getBuildingVisualStage(0.34), 2);
  assert.equal(getBuildingVisualStage(0.74), 2);
  assert.equal(getBuildingVisualStage(0.75), 3);
  assert.equal(getBuildingVisualStage(1), 3);
});

test('getBuildingProgress and getCityLevel scale from empty to maxed save', () => {
  const empty = createDefaultSave('2026-12-20');
  assert.equal(getCityLevel(empty), 1);
  assert.equal(getBuildingProgress('castelo', empty).stage, 1);
  assert.equal(getBuildingProgress('arsenal', empty).stage, 1);
  assert.equal(getBuildingProgress('heroi', empty).stage, 1);
  assert.equal(getBuildingProgress('loja_forja', empty).stage, 1);

  const mid = createDefaultSave('2026-12-20');
  mid.evolutionRanks = {
    doc_power: 4,
    doc_cadence: 3,
    doc_magazine: 3,
    gor_shield: 2,
    gor_regen: 1,
    ast_xp: 2,
    ast_funnel: 3,
  };
  assert.equal(getBuildingProgress('heroi', mid).stage, 2);
  assert.equal(getBuildingProgress('loja_forja', mid).stage, 2);
  assert.ok(getCityLevel(mid) > 1);
  assert.equal(getBuildingProgress('castelo', mid).stage, 2);

  const maxed = createDefaultSave('2026-12-20');
  maxed.evolutionRanks = Object.fromEntries(EVOLUTION_NODES.map((n) => [n.id, n.maxRank]));
  const totals = getTotalEvolutionRanks(maxed);
  assert.equal(totals.currentRanks, totals.maxRanks);
  assert.equal(totals.pct, 1);
  assert.equal(getBuildingProgress('castelo', maxed).stage, 3);
  assert.equal(getBuildingProgress('heroi', maxed).stage, 3);
  assert.equal(getBuildingProgress('arsenal', maxed).stage, 3);
  assert.equal(getBuildingProgress('loja_forja', maxed).stage, 3);
});

test('getTownNotificationCounts detects affordable upgrades, specializations and daily bonus', () => {
  const save = createDefaultSave('2026-12-20');
  save.sugarCoins = 500;
  save.caramelCrystals = 3;
  save.lastDailyRewardDate = '2026-12-20'; // daily already claimed

  const counts = getTownNotificationCounts(save);
  assert.ok(counts.arsenal >= 3, 'arsenal should flag affordable nodes + spec_alchemist');
  assert.ok(counts.heroi >= 2, 'heroi should flag gor_shield + spec_gunslinger');
  assert.ok(counts.castelo >= 1, 'castelo should flag spec_sentinel');
  assert.equal(counts.historia, 0);
  assert.equal(counts.mural, 0);

  // Prerequisite lookup helper
  assert.equal(getBuildingForEvolutionNode('gor_shield')?.id, 'heroi');
  assert.equal(getBuildingForEvolutionNode('ast_xp')?.id, 'loja_forja');
  assert.equal(getBuildingForEvolutionNode('doc_power')?.id, 'arsenal');
  assert.equal(getBuildingForEvolutionNode('gor_castle_wall')?.id, 'castelo');
});
