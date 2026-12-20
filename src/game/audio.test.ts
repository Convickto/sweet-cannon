import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTrackVolume, shouldAllowSfx } from './audio';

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

test('computeTrackVolume multiplies masterVolume, musicVolume, and trackMix and silences when muted or zero', () => {
  assert.equal(
    computeTrackVolume({ muted: false, masterVolume: 0, musicVolume: 0.8, trackMix: 0.78 }),
    0
  );
  assert.equal(
    computeTrackVolume({ muted: false, masterVolume: 0.8, musicVolume: 0, trackMix: 0.85 }),
    0
  );
  assert.equal(
    computeTrackVolume({ muted: true, masterVolume: 1, musicVolume: 1, trackMix: 0.85 }),
    0
  );
  assert.ok(
    Math.abs(
      computeTrackVolume({ muted: false, masterVolume: 0.5, musicVolume: 0.6, trackMix: 0.8 }) - 0.24
    ) < 1e-6
  );
  assert.equal(
    computeTrackVolume({ muted: false, masterVolume: 1.5, musicVolume: 2, trackMix: 1.2 }),
    1
  );
});
