import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_ART_GUIDE_MARKDOWN } from './artGuide';
import { STAGES, WORLDS } from './catalog';
import {
  BOSS_SCRIPTS,
  computeWaveBannerPlacement,
  getBossIntroDialogue,
  getBossPhaseDialogue,
  getRunEndDialogue,
  getStageStartDialogue,
  getWaveShiftDialogue,
  STORY_CHARACTERS,
  STORY_WORLD_CHRONICLES,
} from './story';
import type { WaveMutatorId } from './types';

test('all 18 stages have complete start dialogues and valid characters', () => {
  assert.equal(STAGES.length, 18);
  for (const stage of STAGES) {
    const seq = getStageStartDialogue(stage.id);
    assert.equal(seq.trigger, 'stage_start');
    assert.equal(seq.blocking, true);
    assert.equal(seq.objectiveTitle, stage.objectiveTitle);
    assert.equal(seq.objectiveDescription, stage.objectiveDescription);
    assert.ok(seq.lines.length >= 2, `stage ${stage.id} should have at least 2 opening lines`);
    for (const line of seq.lines) {
      assert.ok(STORY_CHARACTERS[line.speaker], `unknown speaker ${line.speaker}`);
      assert.ok(line.text.trim().length > 10);
    }
  }
});

test('all 6 worlds have chronicles, boss intros, phase lines, boss defeats, and hero defeats', () => {
  assert.equal(STORY_WORLD_CHRONICLES.length, WORLDS.length);
  for (const world of WORLDS) {
    const chronicle = STORY_WORLD_CHRONICLES.find((c) => c.worldId === world.id);
    assert.ok(chronicle, `missing chronicle for world ${world.id}`);
    assert.ok(BOSS_SCRIPTS[world.id], `missing boss script for world ${world.id}`);

    const intro = getBossIntroDialogue(world.id);
    assert.equal(intro.trigger, 'boss_intro');
    assert.equal(intro.blocking, true);
    assert.ok(intro.lines.length >= 2);

    const p2 = getBossPhaseDialogue(world.id, 2);
    const p3 = getBossPhaseDialogue(world.id, 3);
    assert.equal(p2.blocking, false);
    assert.equal(p3.blocking, false);
    assert.ok(p2.lines.length >= 1 && p3.lines.length >= 1);

    const bossWin = getRunEndDialogue({
      victory: true,
      stageId: `${world.id}-3`,
      worldId: world.id,
      bossSpawned: true,
      bossDefeated: true,
    });
    assert.equal(bossWin.trigger, 'boss_defeat');
    assert.ok(bossWin.lines.some((l) => l.speaker === `boss_${world.id}`));
    assert.ok(bossWin.lines.some((l) => l.speaker === 'hero'));

    const heroLossToBoss = getRunEndDialogue({
      victory: false,
      stageId: `${world.id}-3`,
      worldId: world.id,
      bossSpawned: true,
      bossDefeated: false,
      defeatReason: 'hero',
    });
    assert.equal(heroLossToBoss.trigger, 'hero_defeat');
    assert.ok(heroLossToBoss.lines.some((l) => l.speaker === `boss_${world.id}`));
  }
});

test('wave shift dialogues react to wave advances and all weather mutators', () => {
  const mutators: WaveMutatorId[] = ['normal', 'turbo_march', 'iron_rind', 'acid_rain', 'bonus_shower'];
  for (const mut of mutators) {
    const seq = getWaveShiftDialogue('1-1', 2, mut, 1);
    assert.ok(seq, `expected wave dialogue for mutator ${mut}`);
    assert.equal(seq.trigger, 'wave_shift');
    assert.equal(seq.blocking, false);
    assert.ok(seq.lines.length >= 1);
  }

  const castleLoss = getRunEndDialogue({
    victory: false,
    stageId: '1-1',
    worldId: 1,
    bossSpawned: false,
    bossDefeated: false,
    defeatReason: 'castle',
  });
  assert.equal(castleLoss.trigger, 'hero_defeat');
  assert.ok(castleLoss.title?.includes('Castelo'));
});

test('wave banner placement never covers hero/enemy battle lanes across desktop, tablet, and mobile viewports', () => {
  const viewports: Array<[number, number, string]> = [
    [1440, 900, 'desktop-1440'],
    [1280, 720, 'laptop-1280'],
    [1024, 768, 'tablet-landscape'],
    [768, 900, 'tablet-square'],
    [390, 844, 'mobile-390'],
    [375, 667, 'mobile-se'],
  ];

  for (const [w, h, label] of viewports) {
    const p = computeWaveBannerPlacement(w, h);
    const bannerTop = p.topPx;
    const bannerBottom = p.topPx + Math.min(82, p.maxHeightPx);
    const overlapsBridge =
      bannerBottom > p.bridgeTopViewportY + 1 && bannerTop < p.bridgeBottomViewportY - 1;
    assert.equal(
      overlapsBridge,
      false,
      `${label} (${p.zone}) banner [${bannerTop}..${bannerBottom}] must not overlap battle bridge [${p.bridgeTopViewportY}..${p.bridgeBottomViewportY}]`
    );
    assert.ok(p.widthPx >= 230, `${label} widthPx should be legible (>=230)`);
  }
});

test('enemy art guide markdown includes all 5 regular enemies and 6 world bosses', () => {
  const requiredTerms = [
    'Brócolis Soldado',
    'Quiabo Ligeiro',
    'Jiló Sniper',
    'Couve-de-Bruxelas Bomba',
    'Espinafre Espectral',
    'Barão Brócolis',
    'General Couve',
    'Duque Jiló',
    'Espectro Espinafre',
    'Imperador Brócolis',
    'Alquimista Abacate',
  ];
  for (const term of requiredTerms) {
    assert.ok(
      ENEMY_ART_GUIDE_MARKDOWN.includes(term),
      `ENEMY_ART_GUIDE_MARKDOWN missing "${term}"`
    );
  }
});
