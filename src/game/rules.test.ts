import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addUltimateTemperature,
  advanceCannonManualCharge,
  BATTLE_ISO,
  battleToScreen,
  buildEnemyFormation,
  canThreatHitHero,
  circlesCollide,
  circleIntersectsRect,
  classifyDamageNumberKind,
  classifyTwoFingerMove,
  classifyTwoFingerRelease,
  closestPointOnSegment,
  computeActiveFunnelCount,
  computeAssistedReturnDelaySec,
  computeBossCeasefireCooldowns,
  computeBossVolleyLanes,
  computeBridgePurityPct,
  computeCannonAimForecast,
  computeCanvasBackingSize,
  computeCappedCloneBatch,
  computeComboMultiplier,
  computeCorridorAdvantages,
  computeDamageNumberStyle,
  computeDamageNumberVelocity,
  computeEffectiveLongArcMult,
  computeFloatingTextRenderState,
  computeFunnelOutcome,
  computeFunnelX,
  computeHeroFireSalvo,
  computeLaneHazardTimings,
  computeLaneJumpDurationSec,
  computeLaneJumpThreshold,
  computeLockMaxHp,
  computeMaxSimultaneousLaneHazards,
  computeOvenChargeGain,
  computeProjectileDamage,
  computeRunRewards,
  computeScoreGain,
  computeStageEnemyScaling,
  computeStageStarsEarned,
  computeStarsEarned,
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
  getBridgeLaneLayouts,
  getDefaultLaneIndex,
  getEnemyHitboxRect,
  getIsoLaneTerraceMetrics,
  getLaneSpacing,
  getNextStage,
  getStageById,
  getStageLaneCount,
  getUltimateCrestPos,
  getUltimateThermometerRect,
  isHeroAirborne,
  isHeroDirectTap,
  isUltimateCrestTap,
  nearestLaneIndex,
  pickHopTargetLane,
  pickLaneFromLogicalY,
  pickStageEnemyKind,
  reflectVelocityOverNormal,
  resolveHeroTrackingState,
  screenToBattle,
  shouldHeroAutoFire,
  shouldTriggerMidBridgeLaneHop,
  stepHeroLane,
  stepHeroManualReturnTimer,
  traceCannonAimPath,
  ULTIMATE_TEMP_BOSS_SHELL_BREAK,
  ULTIMATE_TEMP_LOCK_BREAK,
  ULTIMATE_TEMP_MAX,
  ULTIMATE_TEMP_PASSIVE_PER_SEC,
  updateLaneTaintFront,
  xpRequiredForLevel,
  type BumperSnapshot,
  type ChamberCorridor,
  type GateSnapshot,
  type LockSnapshot,
} from './rules';
import { CANDIES, STAGES, WORLDS } from './catalog';
import { selectHeroSpriteFrame } from './heroSprites';
import { resolveMusicTransition, TRACK_URLS } from './audio';

test('computeProjectileDamage applies evolution, crit, shred, and spectral resistance', () => {
  const base = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.0,
    docuraRank: 2,
    isCrit: false,
    isShredded: false,
    isSpectral: false,
    candyId: 'jujuba',
  });
  assert.equal(base, 26); // 20 * (1 + 0.30)

  const critShred = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.5,
    docuraRank: 0,
    isCrit: true,
    isShredded: true,
    isSpectral: false,
    candyId: 'jujuba',
  });
  assert.equal(critShred, 76); // round(20 * 1.5 * 1.8 * 1.4 = 75.6 -> 76)

  const spectralNormal = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.0,
    docuraRank: 0,
    isCrit: false,
    isShredded: false,
    isSpectral: true,
    candyId: 'jujuba',
  });
  assert.equal(spectralNormal, 13);

  const spectralAzedinha = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.0,
    docuraRank: 0,
    isCrit: false,
    isShredded: false,
    isSpectral: true,
    candyId: 'azedinha',
  });
  assert.equal(spectralAzedinha, 20);
});

test('computeFunnelOutcome multiplies and transmutes candies correctly', () => {
  const x3 = computeFunnelOutcome('x3', 'jujuba');
  assert.equal(x3.cloneCount, 3);
  assert.equal(x3.damageMult, 1.0);
  assert.equal(x3.resultingCandy, 'jujuba');

  const golden = computeFunnelOutcome('golden', 'pirulito');
  assert.equal(golden.cloneCount, 2);
  assert.equal(golden.damageMult, 1.45);

  const transmuter = computeFunnelOutcome('transmuter', 'jujuba');
  assert.equal(transmuter.cloneCount, 2);
  assert.equal(transmuter.resultingCandy, 'chiclete');

  const legendary = computeFunnelOutcome('legendary', 'jujuba');
  assert.equal(legendary.cloneCount, 4);
});

test('combo multiplier and score scaling work for sweet and bitter modes', () => {
  assert.equal(computeComboMultiplier(1), 1.0);
  assert.equal(computeComboMultiplier(11), 1.88);
  assert.equal(computeComboMultiplier(100), 5.0);

  const sweetScore = computeScoreGain(100, 11, 'sweet');
  const bitterScore = computeScoreGain(100, 11, 'bitter');
  const bitterManualScore = computeScoreGain(100, 11, 'bitter', 'manual');
  assert.equal(sweetScore, 188);
  assert.equal(bitterScore, 254);
  assert.equal(bitterManualScore, 279);
});

test('collision helpers detect circle-circle and circle-rect intersections accurately', () => {
  assert.equal(circlesCollide(10, 10, 5, 18, 10, 5), true);
  assert.equal(circlesCollide(10, 10, 5, 25, 10, 5), false);

  assert.equal(circleIntersectsRect(50, 50, 10, 45, 45, 30, 20), true);
  assert.equal(circleIntersectsRect(10, 10, 5, 45, 45, 30, 20), false);
});

test('xp curve, star rating, and funnel bounds behave monotonically', () => {
  assert.ok(xpRequiredForLevel(2) > xpRequiredForLevel(1));
  assert.equal(computeStarsEarned(false, 3, 3), 0);
  assert.equal(computeStarsEarned(true, 3, 3), 3);
  assert.equal(computeStarsEarned(true, 2, 3), 2);
  assert.equal(computeStarsEarned(true, 1, 3), 1);

  const clamped = computeFunnelX(240, 300, 0, Math.PI / 2, 1, 60, 420);
  assert.equal(clamped, 420);

  assert.equal(evalQuadraticBezier(100, 300, 68, 0), 100);
  assert.equal(evalQuadraticBezier(100, 300, 68, 1), 68);
  assert.ok(evalQuadraticBezier(100, 300, 68, 0.5) > 150);
});

test('level progression helpers enforce multi-lane formations, wave scaling, and miss penalty', () => {
  assert.equal(computeActiveFunnelCount(1, 1, 2), 1);
  assert.equal(computeActiveFunnelCount(1, 3, 2), 2);
  assert.equal(computeActiveFunnelCount(2, 1, 2), 2);

  const wedge = buildEnemyFormation('wedge');
  assert.equal(wedge.length, 3);
  const uniqueLanes = new Set(wedge.map((s) => s.laneIndex));
  assert.equal(uniqueLanes.size, 3);

  const escort = buildEnemyFormation('tank_escort');
  assert.equal(escort[0].role, 'front');
  assert.equal(escort[1].role, 'back');
  assert.ok(escort[1].xOffset > escort[0].xOffset);

  assert.ok(computeEffectiveLongArcMult() < 1.0);
});

test('straw polyline routing, lock scaling, and clone caps work deterministically', () => {
  const path = [
    { x: 510, y: 350 },
    { x: 510, y: 295 },
    { x: 70, y: 295 },
    { x: 70, y: 210 },
  ];
  const start = evalPolylinePath(path, 0);
  const end = evalPolylinePath(path, 1);
  const mid = evalPolylinePath(path, 0.5);
  assert.equal(start.x, 510);
  assert.equal(start.y, 350);
  assert.equal(end.x, 70);
  assert.equal(end.y, 210);
  assert.ok(mid.x > 70 && mid.x < 510);
  assert.equal(Math.round(mid.y), 295);

  assert.equal(computeLockMaxHp('right', 1), 10);
  assert.equal(computeLockMaxHp('left', 1), 28);
  assert.ok(computeLockMaxHp('right', 3) > computeLockMaxHp('right', 1));

  assert.equal(computeCappedCloneBatch(1, 3, 6), 3);
  assert.equal(computeCappedCloneBatch(4, 3, 6), 1);
});

test('computeCorridorAdvantages ranks open high-multiplier corridors best and reports lock status', () => {
  const gates: GateSnapshot[] = [
    { active: true, corridor: 'center', kind: 'x2', x: 320, y: 565, width: 56, height: 20 },
    { active: true, corridor: 'center', kind: 'x3', x: 320, y: 468, width: 52, height: 20 },
    { active: true, corridor: 'right', kind: 'x2', x: 515, y: 636, width: 122, height: 20 },
    { active: true, corridor: 'right', kind: 'golden', x: 515, y: 578, width: 122, height: 20 },
    { active: true, corridor: 'left', kind: 'x3', x: 122, y: 500, width: 134, height: 20 },
    { active: true, corridor: 'left', kind: 'legendary', x: 122, y: 428, width: 66, height: 20 },
  ];
  const locksLocked: LockSnapshot[] = [
    { active: true, side: 'left', hp: 28, maxHp: 28, y: 668, height: 28 },
    { active: true, side: 'right', hp: 10, maxHp: 10, y: 684, height: 28 },
  ];
  const bumpers: BumperSnapshot[] = [{ active: true, x: 320, y: 655, radius: 15 }];

  const advLocked = computeCorridorAdvantages(gates, locksLocked, bumpers, 'jujuba');
  const bestLocked = advLocked.find((a) => a.isBest);
  assert.equal(bestLocked?.corridor, 'center');
  assert.equal(advLocked.find((a) => a.corridor === 'right')?.locked, true);
  assert.equal(advLocked.find((a) => a.corridor === 'center')?.bumperRisk, true);

  // Unlock right corridor: right has golden x1.45 damage * x2 * x2 = x4 clones with golden bonus
  const locksRightOpen: LockSnapshot[] = [
    { active: true, side: 'left', hp: 28, maxHp: 28, y: 668, height: 28 },
    { active: false, side: 'right', hp: 0, maxHp: 10, y: 684, height: 28 },
  ];
  const advRightOpen = computeCorridorAdvantages(gates, locksRightOpen, bumpers, 'jujuba');
  assert.equal(advRightOpen.find((a) => a.isBest)?.corridor, 'right');
});

test('computeCannonAimForecast detects lock block, bitter bumper detour, and stacked multipliers', () => {
  const gates: GateSnapshot[] = [
    { active: true, corridor: 'center', kind: 'x2', x: 320, y: 565, width: 56, height: 20 },
    { active: true, corridor: 'center', kind: 'x3', x: 320, y: 468, width: 52, height: 20 },
  ];
  const locks: LockSnapshot[] = [
    { active: true, side: 'left', hp: 28, maxHp: 28, y: 668, height: 28 },
    { active: true, side: 'right', hp: 10, maxHp: 10, y: 684, height: 28 },
  ];
  const bumpers: BumperSnapshot[] = [{ active: true, x: 380, y: 655, radius: 15 }];

  // Aiming at right locked corridor
  const lockForecast = computeCannonAimForecast(515, 198, 434, 12, gates, locks, bumpers, 'jujuba');
  assert.equal(lockForecast.hitKind, 'lock');
  assert.equal(lockForecast.tier, 'warning');

  // Aiming directly at bumper in center
  const bumperForecast = computeCannonAimForecast(380, 198, 434, 12, gates, locks, bumpers, 'jujuba');
  assert.equal(bumperForecast.hitKind, 'bumper');
  assert.equal(bumperForecast.tier, 'warning');

  // Aiming cleanly at center stacked gates (x2 then x3 = x6)
  const gateForecast = computeCannonAimForecast(320, 198, 434, 12, gates, locks, bumpers, 'jujuba');
  assert.equal(gateForecast.hitKind, 'multiplier');
  assert.equal(gateForecast.multiplier, 6);
  assert.equal(gateForecast.tier, 'best');

  // Aiming in center empty gap missing gates
  const directForecast = computeCannonAimForecast(235, 198, 434, 12, gates, locks, bumpers, 'jujuba');
  assert.equal(directForecast.hitKind, 'direct');
  assert.equal(directForecast.multiplier, 1);
  assert.equal(directForecast.tier, 'neutral');
});

test('computeHeroFireSalvo holds ammo when no enemies are present and applies mode patterns', () => {
  const held = computeHeroFireSalvo({
    mode: 'cone',
    enemiesPresent: false,
    reserveCount: 10,
  });
  assert.equal(held.fireCount, 0);
  assert.equal(held.angles.length, 0);

  const cone = computeHeroFireSalvo({
    mode: 'cone',
    enemiesPresent: true,
    reserveCount: 3,
  });
  assert.equal(cone.fireCount, 3);
  assert.ok(cone.angles[0] < 0 && cone.angles[1] === 0 && cone.angles[2] > 0);
  assert.equal(cone.heroAnimStyle, 'special');

  const metralha = computeHeroFireSalvo({
    mode: 'metralhadora',
    enemiesPresent: true,
    reserveCount: 8,
    jitterSeed: 0.75,
  });
  assert.equal(metralha.fireCount, 1);
  assert.ok(metralha.intervalSec < 0.12);

  const concentrado = computeHeroFireSalvo({
    mode: 'concentrado',
    enemiesPresent: true,
    reserveCount: 5,
  });
  assert.equal(concentrado.fireCount, 5);
  assert.ok(concentrado.damageBonusMult > 1.15);
  assert.ok(concentrado.speedMult > 1.1);
  assert.equal(concentrado.heroAnimStyle, 'heavy');
});

function makeSeededRng(seed = 1234567): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('computeFunnelOutcome handles x4 and candy_swap conversions', () => {
  const x4 = computeFunnelOutcome('x4', 'chiclete');
  assert.equal(x4.cloneCount, 4);
  assert.equal(x4.resultingCandy, 'chiclete');
  assert.ok(x4.damageMult >= 1.0);

  const swap = computeFunnelOutcome('candy_swap', 'jujuba', 'doce_leite');
  assert.equal(swap.cloneCount, 2);
  assert.equal(swap.resultingCandy, 'doce_leite');
  assert.ok(swap.damageMult > 1.0);
});

test('generateDynamicStrawRoutes respects corridor mouth bounds, elbow separation, and designates 1 turbo straw', () => {
  const rng = makeSeededRng(42);
  for (let i = 0; i < 10; i++) {
    const routes = generateDynamicStrawRoutes(68, rng);
    const corridors: ChamberCorridor[] = ['left', 'center', 'right'];
    let turboCount = 0;
    const elbows = new Set<number>();

    for (const c of corridors) {
      const r = routes[c];
      const b = CORRIDOR_BOUNDS[c];
      assert.ok(r.mouthX >= b.mouthXMin && r.mouthX <= b.mouthXMax);
      assert.ok(r.mouthY >= b.mouthYMin && r.mouthY <= b.mouthYMax);
      assert.equal(r.points[0].x, r.mouthX);
      assert.equal(r.points[0].y, r.mouthY);
      assert.equal(r.points[r.points.length - 1].x, 68);
      elbows.add(r.elbowY);
      if (r.isTurbo) {
        turboCount += 1;
        assert.ok(r.damageBonusMult > 1.0);
      }
    }
    assert.equal(turboCount, 1);
    assert.equal(elbows.size, 3);
  }
});

test('generateDynamicLockPlan always keeps at least one corridor open across formations', () => {
  const rng = makeSeededRng(99);
  const seenOpenCorridors = new Set<ChamberCorridor>();

  for (let i = 0; i < 40; i++) {
    const plan = generateDynamicLockPlan(2, 2, rng);
    assert.equal(plan.length, 3);
    const open = plan.filter((p) => p.hp === 0);
    assert.ok(open.length >= 1, 'At least one corridor must start open');
    for (const o of open) seenOpenCorridors.add(o.side);
  }
  assert.ok(seenOpenCorridors.size >= 2, 'Multiple corridor formations should appear');
});

test('generateDynamicChamberGates enforces corridor X bounds, lock/mouth Y limits, vertical spacing, and lifetimes', () => {
  const rng = makeSeededRng(777);
  const routes = generateDynamicStrawRoutes(68, rng);
  const locks = generateDynamicLockPlan(2, 3, rng);
  const gates = generateDynamicChamberGates(2, 3, 1.0, false, routes, locks, 'jujuba', rng);

  assert.ok(gates.length >= 5);
  const swapGate = generateDynamicGateCandidate(
    'center',
    3,
    4,
    1.0,
    true,
    routes.center.mouthY + 42,
    620,
    gates,
    'jujuba',
    rng
  );
  if (swapGate) {
    assert.ok(swapGate.maxLife >= 9.5 && swapGate.maxLife <= 16.0);
  }

  for (const g of gates) {
    const b = CORRIDOR_BOUNDS[g.corridor];
    assert.ok(g.centerX - g.width / 2 - g.amplitude >= b.minX - 1);
    assert.ok(g.centerX + g.width / 2 + g.amplitude <= b.maxX + 1);
    assert.ok(g.y >= routes[g.corridor].mouthY + 42);
    const lock = locks.find((l) => l.side === g.corridor);
    if (lock && lock.hp > 0) {
      assert.ok(g.y <= lock.y - 38);
    }
    assert.ok(g.maxLife >= 9.5 && g.maxLife <= 16.0);
    if (g.kind === 'candy_swap') {
      assert.ok(g.targetCandy && g.targetCandy !== 'jujuba');
    }
  }

  // Verify >= 34px vertical spacing within each corridor
  for (const c of ['left', 'center', 'right'] as const) {
    const ys = gates.filter((g) => g.corridor === c).map((g) => g.y).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) {
      assert.ok(ys[i] - ys[i - 1] >= 34, `Vertical overlap detected in ${c}: ${ys[i]} vs ${ys[i - 1]}`);
    }
  }
});

test('computeCorridorAdvantages and computeCannonAimForecast support center lock and candy_swap', () => {
  const gates: GateSnapshot[] = [
    { active: true, corridor: 'right', kind: 'candy_swap', targetCandy: 'pirulito', x: 515, y: 540, width: 64, height: 22 },
    { active: true, corridor: 'center', kind: 'x4', x: 322, y: 510, width: 60, height: 22 },
  ];
  const locks: LockSnapshot[] = [
    { active: true, side: 'left', hp: 20, maxHp: 20, y: 668, height: 28 },
    { active: true, side: 'center', hp: 12, maxHp: 12, y: 678, height: 28 },
    { active: false, side: 'right', hp: 0, maxHp: 0, y: 682, height: 28 },
  ];

  const adv = computeCorridorAdvantages(gates, locks, [], 'jujuba');
  assert.equal(adv.find((a) => a.corridor === 'center')?.locked, true);
  assert.equal(adv.find((a) => a.isBest)?.corridor, 'right');

  const aimCenter = computeCannonAimForecast(322, 198, 434, 12, gates, locks, [], 'jujuba', adv);
  assert.equal(aimCenter.hitKind, 'lock');
  assert.equal(aimCenter.label, '🔒 12');

  const aimRight = computeCannonAimForecast(515, 198, 434, 12, gates, locks, [], 'jujuba', adv, {
    left: 360,
    center: 350,
    right: 372,
  });
  assert.equal(aimRight.hitKind, 'multiplier');
  assert.equal(aimRight.multiplier, 2);
  assert.ok(aimRight.label.includes('★Doce'));
});

test('manual hero lane helpers step, pick by Y, and leave a dodge gap in boss volleys', () => {
  assert.equal(nearestLaneIndex(148), 0);
  assert.equal(nearestLaneIndex(266), 1);
  assert.equal(nearestLaneIndex(384), 2);

  // Stepping from auto-tracking middle lane up/down clamps cleanly to [0, 2]
  assert.equal(stepHeroLane(266, null, -1), 0);
  assert.equal(stepHeroLane(148, 0, -1), 0);
  assert.equal(stepHeroLane(266, null, 1), 2);
  assert.equal(stepHeroLane(384, 2, 1), 2);

  // Direct bridge tap/click maps cleanly to the 3 lanes
  assert.equal(pickLaneFromLogicalY(150), 0);
  assert.equal(pickLaneFromLogicalY(260), 1);
  assert.equal(pickLaneFromLogicalY(390), 2);

  // Boss volley targets hero's lane + 1 adjacent lane, always leaving 1 safe dodge lane open
  for (const heroLane of [0, 1, 2]) {
    const volley = computeBossVolleyLanes(heroLane);
    assert.equal(volley.length, 2);
    assert.ok(volley.includes(heroLane));
    assert.equal(new Set(volley).size, 2);
  }
});

test('updateLaneTaintFront tramples left with advancing enemies and recovers into candy when cleared', () => {
  const spawnX = 576;
  const heroSafeX = 100;

  // Marching enemy advances taint left
  const afterAdvance = updateLaneTaintFront({
    currentFrontX: spawnX,
    heroSafeX,
    spawnX,
    enemyXsInLane: [380],
    purifyImpulsePx: 0,
    recoverySpeedPxPerSec: 150,
    dt: 1 / 60,
  });
  assert.equal(afterAdvance, 376);

  // Killing the vanguard enemy triggers a sweet purification pulse and starts recovering toward the next enemy
  const afterKillWithBackup = updateLaneTaintFront({
    currentFrontX: 250,
    heroSafeX,
    spawnX,
    enemyXsInLane: [420],
    purifyImpulsePx: 60,
    recoverySpeedPxPerSec: 150,
    dt: 0.5,
  });
  assert.ok(afterKillWithBackup > 250 && afterKillWithBackup <= 416);

  // When lane is completely clear of enemies, frosting recovers smoothly back to spawnX
  const recovered = updateLaneTaintFront({
    currentFrontX: 480,
    heroSafeX,
    spawnX,
    enemyXsInLane: [],
    purifyImpulsePx: 0,
    recoverySpeedPxPerSec: 200,
    dt: 1.0,
  });
  assert.equal(recovered, spawnX);
});

test('stage lookups, bridge purity, oven charge, stage stars, and stage enemy filtering behave accurately', () => {
  const s11 = getStageById('1-1');
  assert.equal(s11.worldId, 1);
  assert.equal(s11.objectiveKind, 'protect_castle');

  const s12 = getNextStage('1-1');
  assert.equal(s12?.id, '1-2');
  assert.equal(s12?.objectiveKind, 'purify_bridge');

  const s63 = getStageById('6-3');
  assert.equal(s63.isBossStage, true);
  assert.equal(getNextStage('6-3'), null);

  assert.equal(computeBridgePurityPct([100, 100, 100], 100, 500), 0);
  assert.equal(computeBridgePurityPct([300, 300, 300], 100, 500), 50);
  assert.equal(computeBridgePurityPct([500, 500, 500], 100, 500), 100);

  assert.ok(computeOvenChargeGain(4, false) > computeOvenChargeGain(1, false));
  assert.ok(computeOvenChargeGain(1, true) > 0);

  assert.equal(computeStageStarsEarned(false, 3, 3, 6, 6), 0);
  assert.equal(computeStageStarsEarned(true, 3, 3, 6, 6), 3);
  assert.equal(computeStageStarsEarned(true, 3, 3, 3, 6), 2);
  assert.equal(computeStageStarsEarned(true, 1, 3, 2, 6), 1);

  const rng = makeSeededRng(101);
  for (let i = 0; i < 20; i++) {
    const picked = pickStageEnemyKind(['brocolis', 'quiabo'], 'flank', rng);
    assert.ok(picked === 'brocolis' || picked === 'quiabo');
  }
});

test('generateChamberLabyrinth creates distinct patterns, valid wall gaps, and safe dynamic gate spacing', () => {
  const seenPatterns = new Set<string>();
  const rng = makeSeededRng(2026);
  for (let w = 1; w <= 5; w++) {
    for (let wave = 1; wave <= 4; wave++) {
      const lab = generateChamberLabyrinth(w, wave, rng);
      seenPatterns.add(lab.pattern);
      assert.ok(lab.title.length > 0);
      assert.ok(lab.wallSegments.length >= 3);
      assert.ok(lab.baffles.length >= 3);
      assert.ok(['left', 'center', 'right'].includes(lab.highValueCorridor));

      const routes = generateDynamicStrawRoutes(68, rng);
      const locks = generateDynamicLockPlan(w, wave, rng);
      const gates = generateDynamicChamberGates(w, wave, 1.0, false, routes, locks, 'jujuba', rng, lab);
      assert.ok(gates.length >= 3);
      for (const c of ['left', 'center', 'right'] as const) {
        const ys = gates.filter((g) => g.corridor === c).map((g) => g.y).sort((a, b) => a - b);
        for (let i = 1; i < ys.length; i++) {
          assert.ok(ys[i] - ys[i - 1] >= 34, `Labyrinth gate overlap in ${c}: ${ys[i]} vs ${ys[i - 1]}`);
        }
      }
    }
  }
  assert.equal(seenPatterns.size, 4);
});

test('closestPointOnSegment, reflectVelocityOverNormal, and traceCannonAimPath simulate angled baffle bounces across wall gaps', () => {
  const hit = closestPointOnSegment(100, 100, 80, 95, 120, 95);
  assert.equal(hit.x, 100);
  assert.equal(hit.y, 95);
  assert.equal(hit.dist, 5);
  assert.equal(hit.ny, 1);

  const refl = reflectVelocityOverNormal(0, -300, -Math.SQRT1_2, Math.SQRT1_2, 1.0);
  assert.ok(refl.vx < -250);
  assert.ok(Math.abs(refl.vy) < 20);

  // s_curve_vault has left bank ramp (276,682)->(242,636) & left wall gap (596..650)
  const lab = generateChamberLabyrinth(2, 2, () => 0.0);
  assert.equal(lab.pattern, 's_curve_vault');

  const gates: GateSnapshot[] = [
    { active: true, corridor: 'left', kind: 'x4', x: 122, y: 560, width: 92, height: 28 },
  ];
  // Aiming from center-left hits sc_bank and banks through left wall window into left x4 gate!
  const aim = traceCannonAimPath(262, 198, 434, 12, gates, [], [], lab, 'jujuba');
  assert.ok(aim.pathPoints.length >= 3, 'Should produce multi-segment bounced aim path');
  assert.equal(aim.forecast.corridor, 'left');
  assert.equal(aim.forecast.hitKind, 'multiplier');
  assert.equal(aim.forecast.multiplier, 4);
  assert.ok(aim.forecast.label.includes('↱'));
});

test('computeStorageCapacities, advanceCannonManualCharge, and stepHeroManualReturnTimer behave accurately', () => {
  const baseCap = computeStorageCapacities({});
  assert.equal(baseCap.cannonMax, 6);
  assert.equal(baseCap.heroMax, 20);
  assert.equal(baseCap.manualChargeRateMult, 1);

  const upgradedCap = computeStorageCapacities({ ast_storage: 2, doc_magazine: 3 });
  assert.equal(upgradedCap.cannonMax, 6 + 6 + 6);
  assert.equal(upgradedCap.heroMax, 20 + 20 + 15);
  assert.equal(upgradedCap.manualChargeRateMult, 1.36);

  // Accumulate 2 candies in manual mode then clamp at reserveMax
  const step1 = advanceCannonManualCharge(0, 0, 3, 0.5, 1.0, 1.1);
  assert.equal(step1.reserveCount, 2);
  assert.ok(step1.chargeProgress > 0 && step1.chargeProgress < 1);

  const clamped = advanceCannonManualCharge(2, 0.5, 3, 0.5, 1.0, 1.0);
  assert.equal(clamped.reserveCount, 3);
  assert.equal(clamped.chargeProgress, 0);

  // Hero manual auto-return countdown
  const mid = stepHeroManualReturnTimer(0, 2.0, 0.5);
  assert.equal(mid.heroManualLane, 0);
  assert.equal(mid.timerSec, 1.5);

  const expired = stepHeroManualReturnTimer(0, 0.4, 0.5);
  assert.equal(expired.heroManualLane, null);
  assert.equal(expired.timerSec, 0);

  const alreadyAuto = stepHeroManualReturnTimer(null, 0, 0.5);
  assert.equal(alreadyAuto.heroManualLane, null);
});

test('Stage 1-1 wave 1 onboarding lock keeps center open, docOverdriveRank boosts funnel shots, and selectHeroSpriteFrame resolves valid grid poses', () => {
  const rng = makeSeededRng(2027);
  for (let i = 0; i < 12; i++) {
    const onboardingPlan = generateDynamicLockPlan(1, 1, rng);
    const center = onboardingPlan.find((p) => p.side === 'center');
    assert.equal(center?.hp, 0);
  }

  const boostedFunnel = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.45,
    docuraRank: 0,
    docOverdriveRank: 2,
    isCrit: false,
    isShredded: false,
    isSpectral: false,
    candyId: 'jujuba',
  });
  assert.equal(boostedFunnel, 34); // round(20 * 1.45 * 1.16 = 33.64 -> 34)

  const unmultiplied = computeProjectileDamage({
    baseDamage: 20,
    funnelBonusMult: 1.0,
    docuraRank: 0,
    docOverdriveRank: 3,
    isCrit: false,
    isShredded: false,
    isSpectral: false,
    candyId: 'jujuba',
  });
  assert.equal(unmultiplied, 20);

  const idleFrame = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: false,
    isMoving: false,
    isShooting: false,
    shotProgress: 0,
    reserveCount: 2,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 0.4,
    bonusCelebrateTimer: 0,
  });
  assert.equal(idleFrame.row, 0);
  assert.equal(idleFrame.col, 0);

  const heavyFrame = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: false,
    isMoving: false,
    isShooting: true,
    shotProgress: 0.5,
    reserveCount: 3,
    fireMode: 'concentrado',
    candyId: 'jujuba',
    simTime: 1.2,
    bonusCelebrateTimer: 0,
  });
  assert.equal(heavyFrame.row, 2);
  assert.equal(heavyFrame.col, 2);

  const hurtFrame = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: true,
    isMoving: false,
    isShooting: false,
    shotProgress: 0,
    reserveCount: 1,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 1.2,
    bonusCelebrateTimer: 0,
  });
  assert.equal(hurtFrame.sheet, 'main');
  assert.equal(hurtFrame.row, 1);
  assert.equal(hurtFrame.col, 4);

  const jumpUpMid = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: false,
    isMoving: true,
    isShooting: true,
    shotProgress: 0.4,
    reserveCount: 2,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 1.5,
    bonusCelebrateTimer: 0,
    moveSpeed: 320,
    movePhase: 2.1,
    jumpDir: -1,
    jumpProgress: 0.55,
  });
  assert.equal(jumpUpMid.sheet, 'jump');
  assert.equal(jumpUpMid.row, 0);
  assert.equal(jumpUpMid.col, 3);

  const jumpDownEnd = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: false,
    isMoving: true,
    isShooting: false,
    shotProgress: 0,
    reserveCount: 0,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 1.8,
    bonusCelebrateTimer: 0,
    moveSpeed: 120,
    movePhase: 1.0,
    jumpDir: 1,
    jumpProgress: 0.88,
  });
  assert.equal(jumpDownEnd.sheet, 'jump');
  assert.equal(jumpDownEnd.row, 1);
  assert.equal(jumpDownEnd.col, 5);

  const hurtOverridesJump = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: true,
    isMoving: true,
    isShooting: false,
    shotProgress: 0,
    reserveCount: 0,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 2.0,
    bonusCelebrateTimer: 0,
    jumpDir: -1,
    jumpProgress: 0.45,
  });
  assert.equal(hurtOverridesJump.sheet, 'main');
  assert.equal(hurtOverridesJump.row, 1);
  assert.equal(hurtOverridesJump.col, 4);

  const moveFrame = selectHeroSpriteFrame({
    screenState: 'playing',
    isHurt: false,
    isMoving: true,
    isShooting: false,
    shotProgress: 0,
    reserveCount: 0,
    fireMode: 'cadenciado',
    candyId: 'jujuba',
    simTime: 2.4,
    bonusCelebrateTimer: 0,
    moveSpeed: 90,
    movePhase: 2.7,
    jumpDir: 0,
    jumpProgress: 0,
  });
  assert.equal(moveFrame.sheet, 'main');
});

test('computeCanvasBackingSize preserves native/HiDPI density on PC fullscreen instead of sub-1x downscaling', () => {
  // PC 1080p fullscreen @ 1x DPR gets 1.5x supersampling (2880x1449), never crushed down to 1100px
  const pc1080 = computeCanvasBackingSize({
    cssWidth: 1920,
    cssHeight: 966,
    devicePixelRatio: 1,
    isSoftwareRenderer: false,
  });
  assert.equal(pc1080.width, 2880);
  assert.equal(pc1080.height, 1449);
  assert.equal(pc1080.backingScale, 1.5);

  // PC 1440p fullscreen @ 1x DPR exceeds 1x native within 4.2M hardware pixel budget
  const pc1440 = computeCanvasBackingSize({
    cssWidth: 2560,
    cssHeight: 1320,
    devicePixelRatio: 1,
    isSoftwareRenderer: false,
  });
  assert.ok(pc1440.width > 2560);
  assert.ok(pc1440.height > 1320);
  assert.ok(pc1440.width * pc1440.height <= 4_250_000);

  // PC HiDPI / Retina (2x) scales cleanly within hardware budget
  const pcRetina = computeCanvasBackingSize({
    cssWidth: 1920,
    cssHeight: 966,
    devicePixelRatio: 2,
    isSoftwareRenderer: false,
  });
  assert.ok(pcRetina.width >= 2800);
  assert.ok(pcRetina.width * pcRetina.height <= 4_250_000);

  // Mobile & tablet keep crisp 2x backing
  const mobile = computeCanvasBackingSize({
    cssWidth: 390,
    cssHeight: 700,
    devicePixelRatio: 3,
    isSoftwareRenderer: false,
  });
  assert.equal(mobile.width, 780);
  assert.equal(mobile.height, 1400);

  const tablet = computeCanvasBackingSize({
    cssWidth: 768,
    cssHeight: 900,
    devicePixelRatio: 2,
    isSoftwareRenderer: false,
  });
  assert.equal(tablet.width, 1536);
  assert.equal(tablet.height, 1800);

  // Software renderer caps pixel count safely for SwiftShader
  const sw = computeCanvasBackingSize({
    cssWidth: 1920,
    cssHeight: 966,
    devicePixelRatio: 1,
    isSoftwareRenderer: true,
  });
  assert.ok(sw.width <= 1100);
  assert.ok(sw.width * sw.height <= 710_000);
});

test('hero control mode helpers cycle cleanly and enforce auto, assisted, and manual behaviors', () => {
  assert.equal(cycleHeroControlMode('auto'), 'assisted');
  assert.equal(cycleHeroControlMode('assisted'), 'manual');
  assert.equal(cycleHeroControlMode('manual'), 'auto');

  assert.equal(shouldHeroAutoFire('auto'), true);
  assert.equal(shouldHeroAutoFire('assisted'), true);
  assert.equal(shouldHeroAutoFire('manual'), false);

  // Auto mode clears manual lane & tracks enemies automatically
  const autoTrack = resolveHeroTrackingState({
    mode: 'auto',
    heroY: 148,
    currentManualLane: 0,
    returnTimerSec: 2.5,
    holdingLaneInput: true,
    dt: 0.1,
  });
  assert.equal(autoTrack.heroManualLane, null);
  assert.equal(autoTrack.returnTimerSec, 0);
  assert.equal(autoTrack.trackAutoTarget, true);

  // Assisted mode ticks countdown unless holdingLaneInput, then returns to auto target
  const assistedHold = resolveHeroTrackingState({
    mode: 'assisted',
    heroY: 148,
    currentManualLane: 0,
    returnTimerSec: 1.5,
    holdingLaneInput: true,
    dt: 0.5,
  });
  assert.equal(assistedHold.heroManualLane, 0);
  assert.equal(assistedHold.trackAutoTarget, false);
  assert.ok(assistedHold.returnTimerSec > 2.5);

  const assistedExpire = resolveHeroTrackingState({
    mode: 'assisted',
    heroY: 148,
    currentManualLane: 0,
    returnTimerSec: 0.2,
    holdingLaneInput: false,
    dt: 0.5,
  });
  assert.equal(assistedExpire.heroManualLane, null);
  assert.equal(assistedExpire.trackAutoTarget, true);

  // Manual mode locks lane permanently with returnTimerSec = 0
  const manualTrack = resolveHeroTrackingState({
    mode: 'manual',
    heroY: 384,
    currentManualLane: null,
    returnTimerSec: 1.0,
    holdingLaneInput: false,
    dt: 2.0,
  });
  assert.equal(manualTrack.heroManualLane, 2);
  assert.equal(manualTrack.returnTimerSec, 0);
  assert.equal(manualTrack.trackAutoTarget, false);

  // Manual override allows firing even when no enemies are on screen yet
  const manualNoEnemySalvo = computeHeroFireSalvo({
    mode: 'cadenciado',
    enemiesPresent: false,
    reserveCount: 3,
    manualOverride: true,
  });
  assert.equal(manualNoEnemySalvo.fireCount, 1);
});

test('computeStageEnemyScaling scales smoothly across worlds, stages-in-world, and difficulties', () => {
  const s11Sweet = computeStageEnemyScaling(1, 1, 'sweet');
  const s12Sweet = computeStageEnemyScaling(1, 2, 'sweet');
  const s63Nightmare = computeStageEnemyScaling(6, 3, 'nightmare');

  assert.equal(s11Sweet.hpMult, 1);
  assert.ok(s12Sweet.hpMult > s11Sweet.hpMult);
  assert.ok(s63Nightmare.hpMult < 7.0); // non-sponge ceiling verified
  assert.ok(s63Nightmare.spawnFloorSec < s11Sweet.spawnFloorSec);
  assert.ok(s63Nightmare.spawnFloorSec >= 1.42);
});

test('evaluateStageStars applies non-contradictory objective criteria per stage archetype', () => {
  const purify3 = evaluateStageStars({
    stageId: '1-2',
    mode: 'sweet',
    victory: true,
    score: 900,
    heroHp: 2,
    heroMaxHp: 3,
    castleHp: 5,
    castleMaxHp: 6,
    funnelHits: 5,
    bridgePurityPct: 99,
  });
  assert.equal(purify3.starsEarned, 3);
  assert.equal(purify3.criteria.length, 3);
  assert.ok(purify3.criteria.every((c) => c.met));

  const loss = evaluateStageStars({
    stageId: '1-2',
    mode: 'sweet',
    victory: false,
    score: 3000,
    heroHp: 0,
    heroMaxHp: 3,
    castleHp: 6,
    castleMaxHp: 6,
    funnelHits: 10,
    bridgePurityPct: 100,
  });
  assert.equal(loss.starsEarned, 0);
});

test('computeRunRewards enforces anti-AFK guard and awards first-clear difficulty bonus', () => {
  const afkLoss = computeRunRewards({
    stageId: '1-1',
    mode: 'sweet',
    victory: false,
    score: 0,
    enemiesKilled: 0,
    funnelHits: 0,
    progressRatio: 0,
    crystalLuckRank: 0,
    isFirstClearOnMode: false,
  });
  assert.equal(afkLoss.afkGuardTriggered, true);
  assert.equal(afkLoss.coinsEarned, 0);
  assert.equal(afkLoss.xpEarned, 0);

  const firstClear = computeRunRewards({
    stageId: '1-3',
    mode: 'bitter',
    victory: true,
    score: 4500,
    enemiesKilled: 24,
    funnelHits: 12,
    progressRatio: 1,
    crystalLuckRank: 0,
    isFirstClearOnMode: true,
  });
  assert.equal(firstClear.afkGuardTriggered, false);
  assert.ok(firstClear.firstClearBonusCoins > 0);
  assert.ok(firstClear.firstClearBonusCrystals >= 1);
  assert.ok(firstClear.crystalsEarned >= 2);
});

test('doesProjectileHitEnemy covers brocolis head, waist, and feet without hitting adjacent lanes', () => {
  const broc = { kind: 'brocolis' as const, x: 340, y: 148, radius: 17 };
  const rect = getEnemyHitboxRect(broc.kind, broc.x, broc.y, broc.radius);
  assert.ok(rect.y < broc.y - 36);
  assert.ok(rect.y + rect.h > broc.y + 20);

  // Waist, broccoli crown (head), and feet all register hits
  assert.equal(doesProjectileHitEnemy(340, 148, 8, broc), true);
  assert.equal(doesProjectileHitEnemy(340, broc.y - 40, 8, broc), true);
  assert.equal(doesProjectileHitEnemy(340, broc.y + 24, 8, broc), true);

  // Shot in adjacent lane (y = 266) or clearly above head misses
  assert.equal(doesProjectileHitEnemy(340, 266, 10, broc), false);
  assert.equal(doesProjectileHitEnemy(340, broc.y - 60, 8, broc), false);
  assert.equal(doesProjectileHitEnemy(390, broc.y, 8, broc), false);
});

test('computeStrawDeliveryBonus applies Fortress repair/full-castle damage, Express burst trim, and Alchemy fire-mode trim', () => {
  // Left (Fortress) charges castle repair by 1 (normal) or 2 (turbo), healing +1 at target 6
  const normalStep = computeStrawDeliveryBonus({
    corridor: 'left',
    isTurbo: false,
    castleHp: 4,
    castleMaxHp: 6,
    currentRepairCharge: 4,
  });
  assert.equal(normalStep.repairCharge, 5);
  assert.equal(normalStep.castleHealed, 0);
  assert.equal(normalStep.fullCastleBonusMult, 1.0);

  const turboHeal = computeStrawDeliveryBonus({
    corridor: 'left',
    isTurbo: true,
    castleHp: 4,
    castleMaxHp: 6,
    currentRepairCharge: 5,
  });
  assert.equal(turboHeal.castleHealed, 1);
  assert.equal(turboHeal.repairCharge, 1);
  assert.equal(turboHeal.bonusLabel, '+1 Castelo!');

  // Left with full castle grants 1.15 damage bonus
  const fullCastle = computeStrawDeliveryBonus({
    corridor: 'left',
    isTurbo: false,
    castleHp: 6,
    castleMaxHp: 6,
    currentRepairCharge: 2,
  });
  assert.equal(fullCastle.castleHealed, 0);
  assert.equal(fullCastle.fullCastleBonusMult, 1.15);

  // Center (Express) trims hero burst cooldown (0.06 normal / 0.09 turbo)
  const expNormal = computeStrawDeliveryBonus({
    corridor: 'center',
    isTurbo: false,
    castleHp: 6,
    castleMaxHp: 6,
    currentRepairCharge: 0,
  });
  const expTurbo = computeStrawDeliveryBonus({
    corridor: 'center',
    isTurbo: true,
    castleHp: 6,
    castleMaxHp: 6,
    currentRepairCharge: 0,
  });
  assert.equal(expNormal.burstCooldownTrimSec, 0.06);
  assert.equal(expTurbo.burstCooldownTrimSec, 0.09);

  // Right (Alchemy) trims fire-mode spawn timer (0.65 normal / 0.95 turbo)
  const alcNormal = computeStrawDeliveryBonus({
    corridor: 'right',
    isTurbo: false,
    castleHp: 6,
    castleMaxHp: 6,
    currentRepairCharge: 0,
  });
  const alcTurbo = computeStrawDeliveryBonus({
    corridor: 'right',
    isTurbo: true,
    castleHp: 6,
    castleMaxHp: 6,
    currentRepairCharge: 0,
  });
  assert.equal(alcNormal.fireModeSpawnTrimSec, 0.65);
  assert.equal(alcTurbo.fireModeSpawnTrimSec, 0.95);
});

test('shouldTriggerMidBridgeLaneHop and pickHopTargetLane enforce world thresholds, mid-bridge window, and safe bounds', () => {
  // Quiabo unlocks hop at World >= 2, Espinafre at World >= 4, Brocolis never
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'quiabo',
      worldId: 1,
      x: 320,
      heroX: 70,
      spawnX: 600,
      hasHopped: false,
      hopTelegraphTimer: 0,
    }),
    false
  );
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'quiabo',
      worldId: 2,
      x: 320,
      heroX: 70,
      spawnX: 600,
      hasHopped: false,
      hopTelegraphTimer: 0,
    }),
    true
  );
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'espinafre',
      worldId: 3,
      x: 320,
      heroX: 70,
      spawnX: 600,
      hasHopped: false,
      hopTelegraphTimer: 0,
    }),
    false
  );
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'espinafre',
      worldId: 4,
      x: 320,
      heroX: 70,
      spawnX: 600,
      hasHopped: false,
      hopTelegraphTimer: 0,
    }),
    true
  );
  // Already hopped or outside mid-bridge window does not re-trigger
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'quiabo',
      worldId: 3,
      x: 320,
      heroX: 70,
      spawnX: 600,
      hasHopped: true,
      hopTelegraphTimer: 0,
    }),
    false
  );
  assert.equal(
    shouldTriggerMidBridgeLaneHop({
      kind: 'quiabo',
      worldId: 3,
      x: 150,
      heroX: 70,
      spawnX: 600,
      hasHopped: false,
      hopTelegraphTimer: 0,
    }),
    false
  );

  // Target lane stays within [0, 2] and differs from current lane
  assert.equal(pickHopTargetLane(0, 3), 1);
  assert.equal(pickHopTargetLane(2, 3), 1);
  const midLow = pickHopTargetLane(1, 3, () => 0.1);
  const midHigh = pickHopTargetLane(1, 3, () => 0.9);
  assert.equal(midLow, 0);
  assert.equal(midHigh, 2);
});

test('dynamic lane progression scales monotonically across stages and drives geometry, formations, purity, and controls', () => {
  // Verify monotonic 1 -> 2 -> 3 -> 4 -> 5 lane progression across all 18 STAGES
  assert.equal(getStageLaneCount(getStageById('1-1')), 1);
  assert.equal(getStageLaneCount(getStageById('1-2')), 2);
  assert.equal(getStageLaneCount(getStageById('1-3')), 2);
  assert.equal(getStageLaneCount(getStageById('2-1')), 2);
  assert.equal(getStageLaneCount(getStageById('2-2')), 2);
  assert.equal(getStageLaneCount(getStageById('2-3')), 2);
  assert.equal(getStageLaneCount(getStageById('3-1')), 3);
  assert.equal(getStageLaneCount(getStageById('4-1')), 4);
  assert.equal(getStageLaneCount(getStageById('5-1')), 5);
  assert.equal(getStageLaneCount(getStageById('6-3')), 5);

  let prevLanes = 0;
  for (const st of STAGES) {
    const count = getStageLaneCount(st);
    assert.ok(count >= prevLanes, `Stage ${st.id} decreased laneCount from ${prevLanes} to ${count}`);
    prevLanes = count;
  }

  // Geometry & divider alignment
  const l1 = getBridgeLaneLayouts(1);
  assert.equal(l1.lanes.length, 1);
  assert.equal(l1.dividerYs.length, 0);
  assert.deepEqual(getActiveLaneYs(1), [266]);
  assert.equal(getDefaultLaneIndex(1), 0);

  const l2 = getBridgeLaneLayouts(2);
  assert.equal(l2.lanes.length, 2);
  assert.deepEqual(l2.dividerYs, [266]);
  assert.deepEqual(getActiveLaneYs(2), [177, 355]);
  assert.equal(getDefaultLaneIndex(2), 0);

  const l3 = getBridgeLaneLayouts(3);
  assert.equal(l3.lanes.length, 3);
  assert.deepEqual(l3.dividerYs, [207, 325]);

  // Formations remap safely for 1-lane (capped at 2 staggered enemies) and 2-lane boards
  const wedge1 = buildEnemyFormation('wedge', 1);
  assert.equal(wedge1.length, 2);
  assert.ok(wedge1.every((s) => s.laneIndex === 0));
  assert.equal(new Set(wedge1.map((s) => s.xOffset)).size, 2);

  // Hazard clamp always keeps at least 1 dodge lane open
  assert.equal(computeMaxSimultaneousLaneHazards(2, 1), 0);
  assert.equal(computeMaxSimultaneousLaneHazards(2, 2), 1);
  assert.equal(computeMaxSimultaneousLaneHazards(2, 3), 2);

  const wedge2 = buildEnemyFormation('wedge', 2);
  assert.equal(wedge2.length, 3);
  assert.ok(wedge2.every((s) => s.laneIndex === 0 || s.laneIndex === 1));
  assert.equal(new Set(wedge2.map((s) => s.laneIndex)).size, 2);

  // Purity ignores unused lanes
  assert.equal(computeBridgePurityPct([500, 100, 100], 100, 500, 1), 100);
  assert.equal(computeBridgePurityPct([500, 300, 100], 100, 500, 2), 75);

  // Hero lane stepping and manual tracking clamp to active lane count
  const ys1 = getActiveLaneYs(1);
  assert.equal(stepHeroLane(266, 0, 1, ys1), 0);
  assert.equal(stepHeroLane(266, 0, -1, ys1), 0);

  const ys2 = getActiveLaneYs(2);
  assert.equal(stepHeroLane(177, 0, 1, ys2), 1);
  assert.equal(stepHeroLane(355, 1, 1, ys2), 1);
  const manual2 = resolveHeroTrackingState({
    mode: 'manual',
    heroY: 355,
    currentManualLane: 2,
    returnTimerSec: 0,
    holdingLaneInput: false,
    dt: 0.1,
    laneYs: ys2,
  });
  assert.equal(manual2.heroManualLane, 1);

  // Boss volley leaves a safe dodge lane on 2-lane (1-3) and 3-lane stages
  assert.deepEqual(computeBossVolleyLanes(0, 1), [0]);
  assert.deepEqual(computeBossVolleyLanes(0, 2), [0]);
  assert.deepEqual(computeBossVolleyLanes(1, 2), [1]);
  assert.equal(computeBossVolleyLanes(1, 3).length, 2);

  // Boss spawn ceasefire ensures cannon and hero pause firing cleanly
  const ceasefire = computeBossCeasefireCooldowns(0.05, 0.1);
  assert.ok(ceasefire.fireCooldownSec >= 0.55);
  assert.ok(ceasefire.heroBurstCooldownSec >= 1.0);
});

test('canvas gesture hitboxes distinguish ultimate crest, hero character, lane bridge, and cannon', () => {
  const battleLeft = 0;
  const heroX = 74;
  const heroY = 266;

  // Castle ultimate crest sits cleanly on top of keep without overlapping Hero hitbox
  const crest = getUltimateCrestPos(heroX, battleLeft);
  assert.equal(isUltimateCrestTap(crest.x, crest.y, heroX, battleLeft), true);
  assert.equal(isHeroDirectTap(crest.x, crest.y, heroX, heroY), false);
  assert.equal(isUltimateCrestTap(crest.x + 40, crest.y, heroX, battleLeft), false);

  // Hero direct tap triggers on Jujuba, not ahead on the bridge lane
  assert.equal(isHeroDirectTap(heroX, heroY, heroX, heroY), true);
  assert.equal(isHeroDirectTap(heroX + 20, heroY - 15, heroX, heroY), true);
  assert.equal(isHeroDirectTap(heroX + 80, heroY, heroX, heroY), false);

  // Two-finger drag toggles Cannon Auto/Manual cleanly without firing Ultimate
  assert.equal(classifyTwoFingerMove(200, 700, 212, 704, false), 'none');
  assert.equal(classifyTwoFingerMove(200, 700, 234, 704, false), 'cannon_toggle');
  assert.equal(classifyTwoFingerMove(200, 700, 260, 704, true), 'none');

  // Two-finger stationary release triggers Ultimate only when not already consumed by drag
  assert.equal(classifyTwoFingerRelease(8, false, true), 'ultimate');
  assert.equal(classifyTwoFingerRelease(34, true, true), 'none');
  assert.equal(classifyTwoFingerRelease(8, false, false), 'none');
});

test('all 6 world bosses last at least 120s at 80% accuracy with world-appropriate firepower', () => {
  const models = [
    { id: 1, candyId: 'chiclete' as const, clones: 2.35, funnelDmg: 1.18, strawDmg: 1.10, modeDmg: 1.04, manualBonus: 1.06, docPower: 1, docCadence: 0, docCrit: 0, docOverdrive: 0, specAlchemist: false, shredUptime: 0 },
    { id: 2, candyId: 'bala_goma' as const, clones: 2.65, funnelDmg: 1.22, strawDmg: 1.11, modeDmg: 1.06, manualBonus: 1.06, docPower: 2, docCadence: 1, docCrit: 0, docOverdrive: 0, specAlchemist: false, shredUptime: 0 },
    { id: 3, candyId: 'bala_goma' as const, clones: 3.00, funnelDmg: 1.26, strawDmg: 1.12, modeDmg: 1.08, manualBonus: 1.06, docPower: 2, docCadence: 1, docCrit: 1, docOverdrive: 0, specAlchemist: false, shredUptime: 0 },
    { id: 4, candyId: 'doce_leite' as const, clones: 3.10, funnelDmg: 1.28, strawDmg: 1.12, modeDmg: 1.08, manualBonus: 1.06, docPower: 3, docCadence: 2, docCrit: 1, docOverdrive: 1, specAlchemist: true, shredUptime: 0.25 },
    { id: 5, candyId: 'azedinha' as const, clones: 3.45, funnelDmg: 1.32, strawDmg: 1.13, modeDmg: 1.10, manualBonus: 1.06, docPower: 4, docCadence: 2, docCrit: 2, docOverdrive: 2, specAlchemist: true, shredUptime: 0.85 },
    { id: 6, candyId: 'macaron_prisma' as const, clones: 3.70, funnelDmg: 1.35, strawDmg: 1.14, modeDmg: 1.12, manualBonus: 1.06, docPower: 4, docCadence: 3, docCrit: 3, docOverdrive: 3, specAlchemist: true, shredUptime: 0.90 },
  ];

  let prevHp = 0;
  let prevShell = 0;
  for (const m of models) {
    const world = WORLDS.find((w) => w.id === m.id);
    assert.ok(world, `missing world ${m.id}`);
    assert.ok(world.bossMaxHp > prevHp, `world ${m.id} bossMaxHp must exceed previous`);
    assert.ok(world.bossShellArmor > prevShell, `world ${m.id} bossShellArmor must exceed previous`);
    prevHp = world.bossMaxHp;
    prevShell = world.bossShellArmor;

    const scaling = computeStageEnemyScaling(m.id, 3, 'sweet');
    const actualHp = Math.round(world.bossMaxHp * scaling.bossHpMult);
    const actualShell = Math.round(world.bossShellArmor * scaling.bossHpMult);

    // Shell must crack well before the boss dies: (0.52 / 0.72) * actualShell < actualHp
    assert.ok((0.52 / 0.72) * actualShell < actualHp, `world ${m.id} shell should break before death`);

    // World 5 Imperador Brócolis regenerates 45% shell armor below 55% HP
    const totalShell = actualShell * (m.id === 5 ? 1.45 : 1.0);
    const effectiveRawHp = actualHp + (2 / 3) * totalShell;

    const candy = CANDIES[m.candyId];
    const cannonSps = 1 / (candy.cooldownSec * Math.pow(0.92, m.docCadence));
    const effSps = cannonSps * m.clones;
    const evoMult = 1 + m.docPower * 0.15;
    const odMult = 1 + m.docOverdrive * 0.08;
    const critEV = 1 + m.docCrit * 0.12 * 0.8;
    const specMult = m.specAlchemist ? 1.2 : 1.0;
    const shredEV = 1 + m.shredUptime * 0.4;
    const rawDps =
      effSps *
      candy.damage *
      m.funnelDmg *
      m.strawDmg *
      m.modeDmg *
      m.manualBonus *
      evoMult *
      odMult *
      critEV *
      specMult *
      shredEV;
    const dpsAt80Pct = rawDps * 0.8;
    const ttkSec = effectiveRawHp / dpsAt80Pct;

    assert.ok(ttkSec >= 120, `world ${m.id} (${world.bossName}) TTK=${ttkSec.toFixed(1)}s should be >= 120s`);
    assert.ok(ttkSec <= 165, `world ${m.id} (${world.bossName}) TTK=${ttkSec.toFixed(1)}s should not drag excessively`);
  }
});

test('castle thermometer temperature clamps cleanly, rewards spotless waves, and covers the full tube hitbox', () => {
  assert.equal(addUltimateTemperature(0, 12), 12);
  assert.equal(addUltimateTemperature(92, 20), ULTIMATE_TEMP_MAX);
  assert.equal(addUltimateTemperature(40, -10), 40);
  assert.equal(addUltimateTemperature(40, Number.NaN), 40);

  assert.equal(computeWaveClearTempGain(true), 18);
  assert.equal(computeWaveClearTempGain(false), 32);
  assert.ok(ULTIMATE_TEMP_PASSIVE_PER_SEC > 0);
  assert.ok(ULTIMATE_TEMP_LOCK_BREAK > 0);
  assert.ok(ULTIMATE_TEMP_BOSS_SHELL_BREAK > ULTIMATE_TEMP_LOCK_BREAK);

  const heroX = 74;
  const battleLeft = 0;
  const thermo = getUltimateThermometerRect(heroX, battleLeft);
  assert.ok(thermo.bottomY > thermo.topY);
  assert.equal(isUltimateCrestTap(thermo.x, (thermo.topY + thermo.bottomY) / 2, heroX, battleLeft), true);
  assert.equal(isUltimateCrestTap(thermo.x, thermo.bulbCy, heroX, battleLeft), true);
  assert.equal(isUltimateCrestTap(heroX, 266, heroX, battleLeft), false);
});

test('resolveMusicTransition always restarts boss and ambient tracks on transition and preserves victory fanfare', () => {
  // New boss spawns from calm/combat: restart boss track from 0
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 2, nextIntensity: 3, fanfareActive: false }),
    { resetBossTime: true, resetBgTime: false, delayBgForFanfare: false }
  );
  // Explicit restart on boss track (back-to-back boss spawn): restart boss track
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 3, nextIntensity: 3, restart: true, fanfareActive: false }),
    { resetBossTime: true, resetBgTime: false, delayBgForFanfare: false }
  );
  // Unpause during boss fight: resume seamlessly without resetting
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 3, nextIntensity: 3, restart: false, fanfareActive: false }),
    { resetBossTime: false, resetBgTime: false, delayBgForFanfare: false }
  );
  // Returning from boss to normal ambient track: reset both boss and ambient to 0
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 3, nextIntensity: 1, fanfareActive: false }),
    { resetBossTime: true, resetBgTime: true, delayBgForFanfare: false }
  );
  // Boss defeat -> gameover while victory fanfare is playing: delay ambient until fanfare finishes
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 1, nextIntensity: 1, fanfareActive: true }),
    { resetBossTime: false, resetBgTime: false, delayBgForFanfare: true }
  );
  // Player starts a new combat run immediately during fanfare: cancel delay and play right away
  assert.deepEqual(
    resolveMusicTransition({ prevIntensity: 1, nextIntensity: 2, fanfareActive: true }),
    { resetBossTime: false, resetBgTime: false, delayBgForFanfare: false }
  );

  // Uploaded soundtrack paths are wired accurately
  assert.equal(TRACK_URLS.bgm, '/assets/aistudio/Gentle_Garden_Loop_c519be55.m4a');
  assert.equal(TRACK_URLS.boss, '/assets/aistudio/Final_Bow_449cabf1.m4a');
  assert.equal(TRACK_URLS.victory, '/assets/aistudio/Victory_Loop_79536afe.m4a');
});

test('assisted return delay exceeds thorn lifetime on standard difficulties and inverts on harder modes', () => {
  const sweetHazard = computeLaneHazardTimings('sweet');
  const sweetDelay = computeAssistedReturnDelaySec('sweet');
  assert.ok(sweetDelay > sweetHazard.totalSec, `sweet delay (${sweetDelay}s) must exceed hazard (${sweetHazard.totalSec}s)`);

  const bitterHazard = computeLaneHazardTimings('bitter');
  const bitterDelay = computeAssistedReturnDelaySec('bitter');
  assert.ok(bitterDelay > bitterHazard.totalSec, `bitter delay (${bitterDelay}s) must exceed hazard (${bitterHazard.totalSec}s)`);

  const acidicHazard = computeLaneHazardTimings('acidic');
  const acidicDelay = computeAssistedReturnDelaySec('acidic');
  assert.ok(acidicDelay < acidicHazard.totalSec, `acidic delay (${acidicDelay}s) should tighten below hazard (${acidicHazard.totalSec}s)`);

  const nightmareHazard = computeLaneHazardTimings('nightmare');
  const nightmareDelay = computeAssistedReturnDelaySec('nightmare');
  assert.ok(nightmareDelay < nightmareHazard.totalSec, `nightmare delay (${nightmareDelay}s) should invert below hazard (${nightmareHazard.totalSec}s)`);
  assert.ok(nightmareDelay < acidicDelay);

  // resolveHeroTrackingState resets timer using the caller-provided per-difficulty delay
  const held = resolveHeroTrackingState({
    mode: 'assisted',
    heroY: 148,
    currentManualLane: 0,
    returnTimerSec: 0.4,
    holdingLaneInput: true,
    dt: 0.1,
    returnDelaySec: bitterDelay,
  });
  assert.equal(held.returnTimerSec, bitterDelay);
  assert.equal(held.trackAutoTarget, false);
});

test('lane-swap jump timing and hit isolation scale cleanly across arbitrary N lanes', () => {
  const lanes3 = [148, 266, 384];
  const lanes5 = [120, 195, 270, 345, 420];

  assert.equal(getLaneSpacing(lanes3), 118);
  assert.equal(getLaneSpacing(lanes5), 75);

  // Threshold scales with lane spacing so switching any adjacent lane triggers a jump
  assert.ok(computeLaneJumpThreshold(lanes3) < getLaneSpacing(lanes3));
  assert.ok(computeLaneJumpThreshold(lanes5) < getLaneSpacing(lanes5));

  // Multi-lane jump takes longer than single-lane hop on both 3-lane and 5-lane layouts
  const hop1Of3 = computeLaneJumpDurationSec(118, lanes3);
  const hop2Of3 = computeLaneJumpDurationSec(236, lanes3);
  assert.ok(hop2Of3 > hop1Of3);

  const hop1Of5 = computeLaneJumpDurationSec(75, lanes5);
  const hop4Of5 = computeLaneJumpDurationSec(300, lanes5);
  assert.ok(hop4Of5 > hop1Of5);
  assert.ok(hop4Of5 <= 1.05);

  // Airborne hero is immune to thorns, soldiers, and projectiles on intermediate lanes (e.g. jumping 1 -> 3 or 1 -> 5)
  assert.equal(isHeroAirborne(0.3, 0.4), true);
  assert.equal(isHeroAirborne(0.05, 0.95), false);
  assert.equal(isHeroAirborne(0, 0), false);

  for (let lane = 0; lane < lanes5.length; lane++) {
    assert.equal(
      canThreatHitHero({ heroAirborne: true, heroLaneIndex: 2, threatLaneIndex: lane }),
      false
    );
  }

  // Grounded hero can only be hit by threats on their exact lane
  assert.equal(
    canThreatHitHero({ heroAirborne: false, heroLaneIndex: 0, threatLaneIndex: 1 }),
    false
  );
  assert.equal(
    canThreatHitHero({ heroAirborne: false, heroLaneIndex: 0, threatLaneIndex: 2 }),
    false
  );
  assert.equal(
    canThreatHitHero({ heroAirborne: false, heroLaneIndex: 2, threatLaneIndex: 2 }),
    true
  );
  // Active hurt timer still grants i-frames against grounded hazards
  assert.equal(
    canThreatHitHero({ heroAirborne: false, heroLaneIndex: 2, threatLaneIndex: 2, heroHurtTimerSec: 0.2 }),
    false
  );
});

test('2.5D isometric battle-bridge projection is invertible, slopes upward right, and tiles terraces without overlap', () => {
  // Upward diagonal slope from left castle to right portal
  const leftPt = battleToScreen(74, 266);
  const rightPt = battleToScreen(576, 266);
  assert.ok(rightPt.y < leftPt.y, 'road should climb upward from left castle to right portal');
  assert.ok(leftPt.y - rightPt.y >= 70, 'road rise should be unmistakably angled');

  // Isometric wall skew pushes back lanes left and front lanes right
  const backPt = battleToScreen(74, 148);
  const frontPt = battleToScreen(74, 384);
  assert.ok(backPt.x < leftPt.x && leftPt.x < frontPt.x);

  // Exact round-trip invertibility across the whole playable bridge
  for (const bx of [60, 180, 310, 440, 576]) {
    for (const by of [100, 148, 266, 384, 430]) {
      const sp = battleToScreen(bx, by);
      const back = screenToBattle(sp.x, sp.y);
      assert.ok(Math.abs(back.x - bx) < 1e-6, `round-trip x failed for (${bx}, ${by})`);
      assert.ok(Math.abs(back.y - by) < 1e-6, `round-trip y failed for (${bx}, ${by})`);
    }
  }

  // Non-overlapping deck + 3D cliff terrace metrics for 2, 3, and 5 lanes
  for (const n of [2, 3, 5]) {
    const m = getIsoLaneTerraceMetrics(n);
    assert.ok(m.deckHalfH > 0 && m.cliffH > 0);
    assert.ok(Math.abs(m.deckHalfH * 2 + m.cliffH - m.pitch) < 1e-6);
  }
  assert.ok(BATTLE_ISO.slope < 0 && BATTLE_ISO.skewX > 0 && BATTLE_ISO.yScale < 1);
});

test('floating damage numbers classify tiers, scale hierarchically, fan out in opposite directions, and animate pop/fade', () => {
  // Tier classification
  assert.equal(classifyDamageNumberKind({ isCrit: false }), 'normal');
  assert.equal(classifyDamageNumberKind({ isCrit: false, isShell: true }), 'shell');
  assert.equal(classifyDamageNumberKind({ isCrit: false, isExtra: true }), 'extra');
  assert.equal(classifyDamageNumberKind({ isCrit: true }), 'crit');
  assert.equal(classifyDamageNumberKind({ isCrit: true, isExtra: true }), 'crit_extra');
  // Crit outranks shell absorb so crits still feel rewarding
  assert.equal(classifyDamageNumberKind({ isCrit: true, isShell: true }), 'crit');

  // Visual hierarchy (shell < normal < extra < crit < crit_extra)
  const shell = computeDamageNumberStyle('shell');
  const normal = computeDamageNumberStyle('normal');
  const extra = computeDamageNumberStyle('extra');
  const crit = computeDamageNumberStyle('crit');
  const critExtra = computeDamageNumberStyle('crit_extra');
  assert.ok(shell.baseScale < normal.baseScale);
  assert.ok(normal.baseScale < extra.baseScale);
  assert.ok(extra.baseScale < crit.baseScale);
  assert.ok(crit.baseScale < critExtra.baseScale);
  assert.ok(shell.drawOrder < normal.drawOrder);
  assert.ok(normal.drawOrder < extra.drawOrder);
  assert.ok(extra.drawOrder < crit.drawOrder);
  assert.ok(crit.drawOrder < critExtra.drawOrder);
  assert.equal(normal.suffix, '');
  assert.equal(extra.suffix, '+');
  assert.equal(crit.suffix, '!');
  assert.equal(critExtra.suffix, '!!');

  // Alternating directional fan scatter
  const left = computeDamageNumberVelocity('normal', 0, 0.5);
  const right = computeDamageNumberVelocity('normal', 1, 0.5);
  assert.ok(left.vx < 0 && right.vx > 0, 'consecutive hits should launch in opposite horizontal directions');
  assert.ok(left.vy < 0 && right.vy < 0, 'all damage particles should pop upward initially');
  assert.ok(left.gravity > 0 && right.gravity > 0, 'damage particles should arc under gravity');

  // Render pop-in overshoot, crisp mid-flight hold, and late exit fade
  const pop = computeFloatingTextRenderState('crit', 0.1);
  const mid = computeFloatingTextRenderState('crit', 0.4);
  const end = computeFloatingTextRenderState('crit', 0.9);
  assert.ok(pop.scaleMult > 1.2, 'crit should overshoot during pop-in');
  assert.equal(mid.alpha, 1, 'number should stay 100% opaque mid-flight');
  assert.ok(end.alpha < 0.5, 'number should fade smoothly near end of life');
});

test('worlds 4, 5, and 6 expand cleanly to 4, 5, and 5 isometric lanes', () => {
  for (const s of [1, 2, 3]) {
    assert.equal(getStageById(`4-${s}`).laneCount, 4);
    assert.equal(getStageById(`5-${s}`).laneCount, 5);
    assert.equal(getStageById(`6-${s}`).laneCount, 5);
  }
  assert.equal(getStageLaneCount(4), 4);
  assert.equal(getStageLaneCount(5), 5);
  assert.equal(getActiveLaneYs(4).length, 4);
  assert.equal(getActiveLaneYs(5).length, 5);
  assert.equal(getBridgeLaneLayouts(4).lanes.length, 4);
  assert.equal(getBridgeLaneLayouts(5).lanes.length, 5);
  assert.equal(getDefaultLaneIndex(4), 1);
  assert.equal(getDefaultLaneIndex(5), 2);

  // Formations use outer lanes symmetrically without out-of-bounds indices
  for (const kind of ['staggered_2', 'pincer', 'tank_escort', 'wedge'] as const) {
    for (const slot of buildEnemyFormation(kind, 4)) {
      assert.ok(slot.laneIndex >= 0 && slot.laneIndex < 4);
    }
    for (const slot of buildEnemyFormation(kind, 5)) {
      assert.ok(slot.laneIndex >= 0 && slot.laneIndex < 5);
    }
  }

  // Bridge purity handles all 5 lanes accurately
  assert.equal(computeBridgePurityPct([100, 100, 100, 100, 500], 100, 500, 5), 20);
  assert.equal(computeBridgePurityPct([500, 500, 500, 500, 500], 100, 500, 5), 100);

  // Isometric terrace metrics for 4 and 5 lanes remain positive and non-overlapping
  for (const n of [4, 5]) {
    const m = getIsoLaneTerraceMetrics(n);
    assert.ok(m.deckHalfH > 12 && m.cliffH > 10);
    assert.ok(Math.abs(m.deckHalfH * 2 + m.cliffH - m.pitch) < 1e-6);
  }
});
