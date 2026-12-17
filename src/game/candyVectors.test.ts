import test from 'node:test';
import assert from 'node:assert/strict';
import { CANDY_LIST } from './catalog';
import { CANDY_VISUAL_META, drawCandyVector } from './candyVectors';

function createMockCanvasContext() {
  let saveDepth = 0;
  let drawCalls = 0;
  const assertFinite = (...nums: number[]) => {
    for (const n of nums) {
      assert.ok(Number.isFinite(n), `Expected finite coordinate, got ${n}`);
    }
  };
  const gradientStub = {
    addColorStop: (offset: number, color: string) => {
      assertFinite(offset);
      assert.ok(typeof color === 'string' && color.length > 0);
    },
  };

  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineJoin: 'miter',
    lineCap: 'butt',
    save: () => { saveDepth += 1; },
    restore: () => { saveDepth -= 1; },
    translate: (x: number, y: number) => assertFinite(x, y),
    scale: (x: number, y: number) => assertFinite(x, y),
    rotate: (a: number) => assertFinite(a),
    beginPath: () => { drawCalls += 1; },
    closePath: () => {},
    moveTo: (x: number, y: number) => assertFinite(x, y),
    lineTo: (x: number, y: number) => assertFinite(x, y),
    quadraticCurveTo: (cpx: number, cpy: number, x: number, y: number) => assertFinite(cpx, cpy, x, y),
    bezierCurveTo: (cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) =>
      assertFinite(cp1x, cp1y, cp2x, cp2y, x, y),
    arc: (x: number, y: number, r: number, s: number, e: number) => assertFinite(x, y, r, s, e),
    ellipse: (x: number, y: number, rx: number, ry: number, rot: number, s: number, e: number) =>
      assertFinite(x, y, rx, ry, rot, s, e),
    roundRect: (x: number, y: number, w: number, h: number, r: number) => assertFinite(x, y, w, h, r),
    fillRect: (x: number, y: number, w: number, h: number) => {
      assertFinite(x, y, w, h);
      drawCalls += 1;
    },
    fill: () => { drawCalls += 1; },
    stroke: () => { drawCalls += 1; },
    clip: () => {},
    createRadialGradient: (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) => {
      assertFinite(x0, y0, r0, x1, y1, r1);
      return gradientStub;
    },
    createLinearGradient: (x0: number, y0: number, x1: number, y1: number) => {
      assertFinite(x0, y0, x1, y1);
      return gradientStub;
    },
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    getState: () => ({ saveDepth, drawCalls }),
  };
}

test('all catalog candies map to unique realistic candy shapes', () => {
  const shapes = new Set<string>();
  for (const candy of CANDY_LIST) {
    const spec = CANDY_VISUAL_META[candy.id];
    assert.ok(spec, `Missing visual spec for ${candy.id}`);
    assert.ok(spec.worldVisualScale >= 2.5 && spec.worldVisualScale <= 4.0);
    shapes.add(spec.shape);
  }
  assert.equal(shapes.size, CANDY_LIST.length);
  assert.ok(shapes.has('wrapped_candy'));
  assert.ok(shapes.has('lollipop'));
  assert.ok(shapes.has('cake_slice'));
  assert.ok(shapes.has('chocolate_bar'));
  assert.ok(shapes.has('gummy_bear'));
  assert.ok(shapes.has('gummy_worm'));
  assert.ok(shapes.has('gumdrop'));
  assert.ok(shapes.has('crystal_star'));
});

test('drawCandyVector renders balanced finite geometry for all candies in standard and colorblind modes', () => {
  for (const candy of CANDY_LIST) {
    for (const colorblind of [false, true]) {
      const mock = createMockCanvasContext();
      drawCandyVector(mock.ctx, candy.id, 96, colorblind);
      const { saveDepth, drawCalls } = mock.getState();
      assert.equal(saveDepth, 0, `Unbalanced save/restore for ${candy.id}`);
      assert.ok(drawCalls >= 6, `Expected rich multi-layered vector calls for ${candy.id}, got ${drawCalls}`);
    }
  }
});
