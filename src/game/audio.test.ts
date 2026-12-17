import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldAllowSfx } from './audio';

test('shouldAllowSfx allows initial playback before any previous timestamp', () => {
  assert.equal(shouldAllowSfx(-1, 0, 0.05), true);
  assert.equal(shouldAllowSfx(-1, 12.3, 0.05), true);
});

test('shouldAllowSfx suppresses rapid bursts below minGapSec and permits at threshold', () => {
  assert.equal(shouldAllowSfx(10.0, 10.01, 0.048), false);
  assert.equal(shouldAllowSfx(10.0, 10.047, 0.048), false);
  assert.equal(shouldAllowSfx(10.0, 10.048, 0.048), true);
  assert.equal(shouldAllowSfx(10.0, 10.1, 0.048), true);
});

test('shouldAllowSfx recovers if AudioContext clock resets backwards', () => {
  assert.equal(shouldAllowSfx(42.5, 0.2, 0.05), true);
});
