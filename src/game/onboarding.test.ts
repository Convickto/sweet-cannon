import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceOnboardingState,
  createOnboardingState,
  getOnboardingCue,
  pickContextualTip,
  shouldPauseBattleForTip,
} from './onboarding';

test('createOnboardingState activates only on stage 1-1 when incomplete', () => {
  const active = createOnboardingState('1-1', true, { laneCount: 1, ultimateReady: false });
  assert.equal(active.active, true);
  assert.equal(active.step, 'aim_cannon');

  const otherStage = createOnboardingState('1-2', true, { laneCount: 2, ultimateReady: false });
  assert.equal(otherStage.active, false);
  assert.equal(otherStage.step, 'done');

  const completed = createOnboardingState('1-1', false);
  assert.equal(completed.active, false);
  assert.equal(completed.step, 'done');
});

test('advanceOnboardingState progresses through multi-lane flow and requires user action instead of expiring', () => {
  let state = createOnboardingState('1-1', true, { laneCount: 3, ultimateReady: false });
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 1);
  assert.equal(getOnboardingCue(state, 'assisted')?.totalSteps, 5);
  assert.equal(shouldPauseBattleForTip(state, null), true);

  // Action-gated step does not auto-skip just from elapsed time
  state = advanceOnboardingState(state, { type: 'tick', dt: 20 });
  assert.equal(state.step, 'aim_cannon');

  state = advanceOnboardingState(state, { type: 'cannon_aimed' });
  assert.equal(state.step, 'watch_straws');
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 2);

  // Ammo delivery before 1.0s dwell stays on watch_straws
  state = advanceOnboardingState(state, { type: 'ammo_delivered' });
  assert.equal(state.step, 'watch_straws');

  state = advanceOnboardingState(state, { type: 'tick', dt: 1.2 });
  state = advanceOnboardingState(state, { type: 'ammo_delivered' });
  assert.equal(state.step, 'move_hero');
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 3);

  state = advanceOnboardingState(state, { type: 'hero_lane_changed' });
  assert.equal(state.step, 'explore_modes');
  assert.equal(getOnboardingCue(state, 'manual')?.stepIndex, 4);

  state = advanceOnboardingState(state, { type: 'hero_mode_changed' });
  assert.equal(state.step, 'two_finger_gestures');
  const lockedUltCue = getOnboardingCue(state, 'manual', false);
  assert.equal(lockedUltCue?.stepIndex, 5);
  assert.ok(!lockedUltCue?.title.includes('★'));

  // Ultimate event ignored when ultimate is locked/unavailable
  state = advanceOnboardingState(state, { type: 'ultimate_triggered' }, { ultimateReady: false });
  assert.equal(state.step, 'two_finger_gestures');

  state = advanceOnboardingState(state, { type: 'cannon_mode_changed' });
  assert.equal(state.active, false);
  assert.equal(state.step, 'done');
  assert.equal(state.completedNow, true);
  assert.equal(getOnboardingCue(state, 'manual'), null);
});

test('1-lane stage 1-1 skips move_hero and gates ultimate cue cleanly', () => {
  let state = createOnboardingState('1-1', true, { laneCount: 1, ultimateReady: true });
  assert.equal(getOnboardingCue(state, 'assisted', true)?.totalSteps, 4);

  state = advanceOnboardingState(state, { type: 'cannon_aimed' }, { laneCount: 1, ultimateReady: true });
  assert.equal(state.step, 'watch_straws');

  state = advanceOnboardingState(state, { type: 'tick', dt: 3.5 }, { laneCount: 1, ultimateReady: true });
  assert.equal(state.step, 'explore_modes');
  assert.equal(getOnboardingCue(state, 'assisted', true)?.stepIndex, 3);

  state = advanceOnboardingState(state, { type: 'hero_mode_changed' }, { laneCount: 1, ultimateReady: true });
  assert.equal(state.step, 'two_finger_gestures');
  const unlockedUltCue = getOnboardingCue(state, 'assisted', true);
  assert.equal(unlockedUltCue?.stepIndex, 4);
  assert.ok(unlockedUltCue?.title.includes('★'));

  state = advanceOnboardingState(state, { type: 'ultimate_triggered' }, { laneCount: 1, ultimateReady: true });
  assert.equal(state.active, false);
  assert.equal(state.step, 'done');
});

test('advanceOnboardingState handles dismiss cleanly', () => {
  const dismissed = advanceOnboardingState(createOnboardingState('1-1', true), { type: 'dismiss' });
  assert.equal(dismissed.active, false);
  assert.equal(dismissed.completedNow, true);
  assert.equal(shouldPauseBattleForTip(dismissed, null), false);
});

test('pickContextualTip and shouldPauseBattleForTip respect actionRequired and seen flags', () => {
  const manual = pickContextualTip('hero_manual', {});
  assert.ok(manual);
  assert.equal(manual.actionRequired, true);
  assert.equal(shouldPauseBattleForTip(createOnboardingState('1-2', false), manual), true);

  const bumper = pickContextualTip('bitter_bumper', {});
  assert.ok(bumper);
  assert.equal(bumper.actionRequired, false);
  assert.equal(shouldPauseBattleForTip(createOnboardingState('1-2', false), bumper), false);

  const ultTip = pickContextualTip('ultimate_ready', {});
  assert.ok(ultTip);
  assert.equal(ultTip.actionRequired, true);

  const alreadySeen = pickContextualTip('hero_manual', { hero_manual: true });
  assert.equal(alreadySeen, null);
});
