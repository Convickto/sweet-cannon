import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceOnboardingState,
  createOnboardingState,
  getOnboardingCue,
  pickContextualTip,
} from './onboarding';

test('createOnboardingState activates only on stage 1-1 when incomplete', () => {
  const active = createOnboardingState('1-1', true);
  assert.equal(active.active, true);
  assert.equal(active.step, 'aim_cannon');

  const otherStage = createOnboardingState('1-2', true);
  assert.equal(otherStage.active, false);
  assert.equal(otherStage.step, 'done');

  const completed = createOnboardingState('1-1', false);
  assert.equal(completed.active, false);
  assert.equal(completed.step, 'done');
});

test('advanceOnboardingState progresses through all 4 steps and emits completedNow', () => {
  let state = createOnboardingState('1-1', true);
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 1);

  state = advanceOnboardingState(state, { type: 'funnel_hit' });
  assert.equal(state.step, 'watch_straws');
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 2);

  // Ammo delivery before 1.2s dwell stays on watch_straws
  state = advanceOnboardingState(state, { type: 'ammo_delivered' });
  assert.equal(state.step, 'watch_straws');

  state = advanceOnboardingState(state, { type: 'tick', dt: 1.5 });
  state = advanceOnboardingState(state, { type: 'ammo_delivered' });
  assert.equal(state.step, 'move_hero');
  assert.equal(getOnboardingCue(state, 'assisted')?.stepIndex, 3);

  state = advanceOnboardingState(state, { type: 'hero_lane_changed' });
  assert.equal(state.step, 'explore_modes');
  assert.equal(getOnboardingCue(state, 'manual')?.stepIndex, 4);

  state = advanceOnboardingState(state, { type: 'hero_mode_changed' });
  assert.equal(state.active, false);
  assert.equal(state.step, 'done');
  assert.equal(state.completedNow, true);
  assert.equal(getOnboardingCue(state, 'manual'), null);
});

test('advanceOnboardingState handles timeouts and dismiss cleanly', () => {
  const dismissed = advanceOnboardingState(createOnboardingState('1-1', true), { type: 'dismiss' });
  assert.equal(dismissed.active, false);
  assert.equal(dismissed.completedNow, true);

  let state = createOnboardingState('1-1', true);
  state = advanceOnboardingState(state, { type: 'tick', dt: 15 });
  assert.equal(state.step, 'watch_straws');
  state = advanceOnboardingState(state, { type: 'tick', dt: 6 });
  assert.equal(state.step, 'move_hero');
  state = advanceOnboardingState(state, { type: 'tick', dt: 12 });
  assert.equal(state.step, 'explore_modes');
  state = advanceOnboardingState(state, { type: 'tick', dt: 8 });
  assert.equal(state.active, false);
  assert.equal(state.step, 'done');
  assert.equal(state.completedNow, true);
});

test('pickContextualTip returns unseen tips once and ignores seen ones', () => {
  const first = pickContextualTip('hero_manual', {});
  assert.ok(first);
  assert.equal(first.id, 'hero_manual');

  const alreadySeen = pickContextualTip('hero_manual', { hero_manual: true });
  assert.equal(alreadySeen, null);
});
