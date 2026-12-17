import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BROCOLIS_WALK_FRAME_COUNT,
  BROCOLIS_WALK_SHEET_URL,
  computeEnemyMotionTransform,
  ENEMY_PORTRAIT_URLS,
  ENEMY_SPRITE_URLS,
  JILO_ATTACK_SHEET_URL,
  JILO_SHEET_FRAME_COUNT,
  JILO_WALK_SHEET_URL,
  selectEnemySpriteSpec,
} from './enemySprites';

test('all enemy and boss sprite URLs and animated walk/attack sheets exist on disk inside public/', () => {
  for (const sheetUrl of [BROCOLIS_WALK_SHEET_URL, JILO_WALK_SHEET_URL, JILO_ATTACK_SHEET_URL]) {
    const sheetPath = path.resolve(process.cwd(), 'public', sheetUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(sheetPath), `Missing animated sprite sheet: ${sheetPath}`);
    assert.ok(fs.statSync(sheetPath).size > 10_000, `Sprite sheet ${sheetUrl} should be a real image file`);
  }

  for (const [key, url] of Object.entries(ENEMY_SPRITE_URLS)) {
    const rel = url.replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing sprite asset for ${key}: ${full}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 500, `Sprite asset for ${key} looks like a placeholder (${stat.size} bytes)`);
  }
});

test('all character and boss portrait URLs exist on disk inside public/ and are real PNGs', () => {
  for (const [key, url] of Object.entries(ENEMY_PORTRAIT_URLS)) {
    const rel = url.replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `Missing portrait asset for ${key}: ${full}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 500, `Portrait asset for ${key} looks like a placeholder (${stat.size} bytes)`);
  }
});

test('Brócolis and Jiló use animated walk/attack sheets while other regular enemies switch idle/attack/hurt poses', () => {
  const brocFrames = new Set<number>();
  for (let i = 0; i < BROCOLIS_WALK_FRAME_COUNT; i++) {
    const spec = selectEnemySpriteSpec({
      kind: 'brocolis',
      worldId: 1,
      radius: 17,
      hpRatio: 0.9,
      hitFlash: 0,
      telegraphTimer: 0,
      dying: false,
      age: i / 8.5 + 0.01,
      laneSeed: 0,
    });
    assert.equal(spec.key, 'brocolis_walk');
    assert.equal(spec.fallbackKey, 'brocolis_walk');
    assert.ok(spec.targetHeight >= 68 && spec.targetHeight <= 78);
    brocFrames.add(spec.frameIndex);
  }
  assert.equal(brocFrames.size, BROCOLIS_WALK_FRAME_COUNT, 'Expected all 6 Brócolis walk frames to be visited');

  const jiloWalkFrames = new Set<number>();
  for (let i = 0; i < JILO_SHEET_FRAME_COUNT; i++) {
    const spec = selectEnemySpriteSpec({
      kind: 'jilo',
      worldId: 2,
      radius: 14,
      hpRatio: 0.9,
      hitFlash: 0,
      telegraphTimer: 0,
      dying: false,
      age: i / 8.5 + 0.01,
      laneSeed: 0,
      vx: 36,
      recoilTimer: 0,
    });
    assert.equal(spec.key, 'jilo_walk');
    assert.equal(spec.fallbackKey, 'jilo_walk');
    assert.ok(spec.targetHeight >= 56 && spec.targetHeight <= 66);
    jiloWalkFrames.add(spec.frameIndex);
  }
  assert.equal(jiloWalkFrames.size, JILO_SHEET_FRAME_COUNT, 'Expected all 6 Jiló walk frames to be visited');

  const jiloAim = selectEnemySpriteSpec({
    kind: 'jilo',
    worldId: 2,
    radius: 14,
    hpRatio: 0.8,
    hitFlash: 0,
    telegraphTimer: 0.2,
    dying: false,
    vx: 0,
    recoilTimer: 0,
  });
  assert.equal(jiloAim.key, 'jilo_attack');
  assert.equal(jiloAim.frameIndex, 2);

  const jiloFlash = selectEnemySpriteSpec({
    kind: 'jilo',
    worldId: 2,
    radius: 14,
    hpRatio: 0.8,
    hitFlash: 0,
    telegraphTimer: 0,
    dying: false,
    vx: 0,
    recoilTimer: 0.2,
  });
  assert.equal(jiloFlash.key, 'jilo_attack');
  assert.equal(jiloFlash.frameIndex, 3);

  const jiloSmoke = selectEnemySpriteSpec({
    kind: 'jilo',
    worldId: 2,
    radius: 14,
    hpRatio: 0.8,
    hitFlash: 0,
    telegraphTimer: 0,
    dying: false,
    vx: 0,
    recoilTimer: 0.1,
  });
  assert.equal(jiloSmoke.key, 'jilo_attack');
  assert.equal(jiloSmoke.frameIndex, 1);

  const lowHpHurt = selectEnemySpriteSpec({
    kind: 'couve_bomba',
    worldId: 3,
    radius: 15,
    hpRatio: 0.3,
    hitFlash: 0,
    telegraphTimer: 0.5,
    dying: false,
  });
  assert.equal(lowHpHurt.key, 'couve_bomba_hurt');

  const hitFlashing = selectEnemySpriteSpec({
    kind: 'quiabo',
    worldId: 1,
    radius: 14,
    hpRatio: 1,
    hitFlash: 0.12,
    telegraphTimer: 0,
    dying: false,
  });
  assert.equal(hitFlashing.key, 'quiabo_hurt');
});

test('bosses across all 6 worlds switch phase1, phase2, and phase3 sprites by HP ratio', () => {
  for (let worldId = 1; worldId <= 6; worldId++) {
    const p1 = selectEnemySpriteSpec({
      kind: 'boss',
      worldId,
      radius: 36,
      hpRatio: 0.9,
      hitFlash: 0,
      telegraphTimer: 0,
      dying: false,
    });
    const p2 = selectEnemySpriteSpec({
      kind: 'boss',
      worldId,
      radius: 36,
      hpRatio: 0.55,
      hitFlash: 0,
      telegraphTimer: 0,
      dying: false,
    });
    const p3 = selectEnemySpriteSpec({
      kind: 'boss',
      worldId,
      radius: 36,
      hpRatio: 0.2,
      hitFlash: 0,
      telegraphTimer: 0,
      dying: false,
    });

    assert.equal(p1.key, `boss_${worldId}_phase1`);
    assert.equal(p2.key, `boss_${worldId}_phase2`);
    assert.equal(p3.key, `boss_${worldId}_phase3`);
    assert.ok(p1.targetHeight >= 115);
  }
});

test('computeEnemyMotionTransform creates distinct archetype animation and respects reduceMotion', () => {
  const calm = computeEnemyMotionTransform({
    kind: 'brocolis',
    worldId: 1,
    age: 1.5,
    vx: 30,
    vy: 0,
    laneSeed: 148,
    hitFlash: 0,
    telegraphTimer: 0,
    recoilTimer: 0,
    phasePopTimer: 0,
    dying: false,
    reduceMotion: true,
  });
  assert.deepEqual(calm, { offsetX: 0, offsetY: 0, rotation: 0, scaleX: 1, scaleY: 1 });

  const bankUp = computeEnemyMotionTransform({
    kind: 'quiabo',
    worldId: 1,
    age: 1.0,
    vx: 60,
    vy: -70,
    laneSeed: 148,
    hitFlash: 0,
    telegraphTimer: 0,
    recoilTimer: 0,
    phasePopTimer: 0,
    dying: false,
    reduceMotion: false,
  });
  const bankDown = computeEnemyMotionTransform({
    kind: 'quiabo',
    worldId: 1,
    age: 1.0,
    vx: 60,
    vy: 70,
    laneSeed: 148,
    hitFlash: 0,
    telegraphTimer: 0,
    recoilTimer: 0,
    phasePopTimer: 0,
    dying: false,
    reduceMotion: false,
  });
  assert.ok(bankUp.rotation < bankDown.rotation, 'Quiabo should bank cleanly with vertical weave direction');

  const jiloRecoil = computeEnemyMotionTransform({
    kind: 'jilo',
    worldId: 2,
    age: 2.0,
    vx: 0,
    vy: 0,
    laneSeed: 266,
    hitFlash: 0,
    telegraphTimer: 0,
    recoilTimer: 0.2,
    phasePopTimer: 0,
    dying: false,
    reduceMotion: false,
  });
  assert.ok(jiloRecoil.offsetX > 5, 'Jilo sniper should kick back on rifle shot');
  assert.ok(jiloRecoil.rotation > 0, 'Jilo sniper should tilt slightly upward on recoil');

  const bossPop = computeEnemyMotionTransform({
    kind: 'boss',
    worldId: 1,
    age: 3.0,
    vx: 40,
    vy: 20,
    laneSeed: 266,
    hitFlash: 0,
    telegraphTimer: 0,
    recoilTimer: 0,
    phasePopTimer: 0.19,
    dying: false,
    reduceMotion: false,
  });
  assert.ok(bossPop.scaleX > 1.08 && bossPop.scaleY > 1.08, 'Boss should visibly pop on phase change');
});
