import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ENEMY_SHEET_PATH = path.resolve('public/assets/aistudio/file_0000000054dc820e8747d2dbab2d28a3_cd3b1846.png');
const HERO_SHEET_PATH = path.resolve('public/assets/hero-chef-sheet.jpg');
const PORTRAITS_DIR = path.resolve('public/assets/enemies/portraits');
const SPRITES_DIR = path.resolve('public/assets/enemies/sprites');

interface CropSpec {
  outPath: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  flipX?: boolean;
  /** Allow slightly higher saturation in exterior flood fill to eat pastel glow paper-cutouts */
  glowBgMaxSat?: number;
  glowBgMinLum?: number;
  /** Keep glowing particles/sparks even if small & near border */
  preserveGlowIslands?: boolean;
}

function decodeImageRgba(filePath: string, w: number, h: number): Uint8Array {
  const buf = execFileSync('convert', [filePath, '-alpha', 'on', '-depth', '8', 'rgba:-'], {
    maxBuffer: 40 * 1024 * 1024,
  });
  if (buf.length !== w * h * 4) {
    throw new Error(`Unexpected decoded size for ${filePath}: got ${buf.length}, expected ${w * h * 4}`);
  }
  return new Uint8Array(buf);
}

function encodePngFromRgba(rgba: Uint8Array, w: number, h: number, outPath: string): void {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  execFileSync(
    'convert',
    ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', '-define', 'png:color-type=6', outPath],
    { input: Buffer.from(rgba) }
  );
}

function isCheckerboardOrWhiteBg(r: number, g: number, b: number, thresholdMin = 218, maxSat = 20): boolean {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return mn >= thresholdMin && mx - mn <= maxSat;
}

function findMinXValley(
  rgba: Uint8Array,
  sheetW: number,
  approxX: number,
  searchRadius: number,
  y0: number,
  y1: number
): number {
  let bestX = approxX;
  let minScore = Infinity;
  const xStart = Math.max(2, approxX - searchRadius);
  const xEnd = Math.min(sheetW - 3, approxX + searchRadius);

  for (let x = xStart; x <= xEnd; x++) {
    let ink = 0;
    for (let y = y0; y < y1; y++) {
      const i = (y * sheetW + x) * 4;
      if (!isCheckerboardOrWhiteBg(rgba[i], rgba[i + 1], rgba[i + 2], 200, 18)) {
        ink++;
      }
    }
    const score = ink * 100 + Math.abs(x - approxX) * 0.15;
    if (score < minScore) {
      minScore = score;
      bestX = x;
    }
  }
  return bestX;
}

function findMinYValley(
  rgba: Uint8Array,
  sheetW: number,
  x0: number,
  x1: number,
  approxY: number,
  searchRadius: number
): number {
  let bestY = approxY;
  let minScore = Infinity;
  for (let y = approxY - searchRadius; y <= approxY + searchRadius; y++) {
    let ink = 0;
    for (let x = x0; x < x1; x++) {
      const i = (y * sheetW + x) * 4;
      if (!isCheckerboardOrWhiteBg(rgba[i], rgba[i + 1], rgba[i + 2], 205, 18)) {
        ink++;
      }
    }
    const score = ink * 100 + Math.abs(y - approxY) * 0.15;
    if (score < minScore) {
      minScore = score;
      bestY = y;
    }
  }
  return bestY;
}

function extractSpriteRegion(
  src: Uint8Array,
  srcW: number,
  spec: CropSpec,
  bgThresholdMin = 218,
  bgMaxSat = 20
): { width: number; height: number; data: Uint8Array } {
  const cw = spec.x1 - spec.x0;
  const ch = spec.y1 - spec.y0;
  const cell = new Uint8Array(cw * ch * 4);

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const si = ((spec.y0 + y) * srcW + (spec.x0 + x)) * 4;
      const di = (y * cw + x) * 4;
      cell[di] = src[si];
      cell[di + 1] = src[si + 1];
      cell[di + 2] = src[si + 2];
      cell[di + 3] = 255;
    }
  }

  const total = cw * ch;
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const effMin = spec.glowBgMinLum ?? bgThresholdMin;
  const effSat = spec.glowBgMaxSat ?? bgMaxSat;

  const trySeed = (idx: number) => {
    if (bgMask[idx] === 1) return;
    const p = idx * 4;
    const r = cell[p];
    const g = cell[p + 1];
    const b = cell[p + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    const sat = mx - mn;
    // Neutral checkerboard or very bright pale glow-tinted checkerboard
    if ((mn >= bgThresholdMin && sat <= bgMaxSat) || (lum >= effMin && sat <= effSat)) {
      bgMask[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    trySeed(x);
    trySeed((ch - 1) * cw + x);
  }
  for (let y = 0; y < ch; y++) {
    trySeed(y * cw);
    trySeed(y * cw + (cw - 1));
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % cw;
    const y = (idx / cw) | 0;
    if (x > 0) trySeed(idx - 1);
    if (x < cw - 1) trySeed(idx + 1);
    if (y > 0) trySeed(idx - cw);
    if (y < ch - 1) trySeed(idx + cw);
  }

  // Clear enclosed checkerboard pockets (must contain both pure white and flat interior gray checkerboard tiles)
  const pocketVisited = new Uint8Array(total);
  const pocketQueue = new Int32Array(total);
  const isFlatGray = (idx: number) => {
    const np = idx * 4;
    const r = cell[np],
      g = cell[np + 1],
      b = cell[np + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    return mn >= 230 && mx <= 244 && mx - mn <= 6;
  };
  for (let start = 0; start < total; start++) {
    if (bgMask[start] === 1 || pocketVisited[start] === 1) continue;
    const sp = start * 4;
    const r0 = cell[sp];
    const g0 = cell[sp + 1];
    const b0 = cell[sp + 2];
    const mx0 = Math.max(r0, g0, b0);
    const mn0 = Math.min(r0, g0, b0);
    if (!(mn0 >= 232 && mx0 <= 243 && mx0 - mn0 <= 5)) continue;

    let h = 0;
    let t = 0;
    let pureWhite = 0;
    let interiorGray = 0;
    const comp: number[] = [];
    pocketVisited[start] = 1;
    pocketQueue[t++] = start;

    while (h < t) {
      const cur = pocketQueue[h++];
      comp.push(cur);
      const cx = cur % cw;
      const cy = (cur / cw) | 0;
      if (isFlatGray(cur) && cx > 0 && cx < cw - 1 && cy > 0 && cy < ch - 1) {
        if (isFlatGray(cur - 1) && isFlatGray(cur + 1) && isFlatGray(cur - cw) && isFlatGray(cur + cw)) {
          interiorGray++;
        }
      }
      const nbs = [
        cx > 0 ? cur - 1 : -1,
        cx < cw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy < ch - 1 ? cur + cw : -1,
      ];
      for (const nb of nbs) {
        if (nb < 0 || pocketVisited[nb] === 1 || bgMask[nb] === 1) continue;
        const np = nb * 4;
        const r = cell[np];
        const g = cell[np + 1];
        const b = cell[np + 2];
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        if (mn >= 230 && mx - mn <= 6) {
          if (mn >= 250) pureWhite++;
          pocketVisited[nb] = 1;
          pocketQueue[t++] = nb;
        }
      }
    }

    if (pureWhite >= 12 && interiorGray >= 12 && comp.length >= 65) {
      for (const idx of comp) bgMask[idx] = 1;
    }
  }

  // Prune tiny disconnected bleed fragments near crop edges (e.g. text descenders or neighbor cape corners)
  const compVisited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  const components: Array<{ indices: number[]; minX: number; maxX: number; minY: number; maxY: number }> = [];

  for (let start = 0; start < total; start++) {
    if (bgMask[start] === 1 || compVisited[start] === 1) continue;
    let h = 0;
    let t = 0;
    const indices: number[] = [];
    let cMinX = cw,
      cMaxX = 0,
      cMinY = ch,
      cMaxY = 0;

    compVisited[start] = 1;
    compQueue[t++] = start;
    while (h < t) {
      const cur = compQueue[h++];
      indices.push(cur);
      const cx = cur % cw;
      const cy = (cur / cw) | 0;
      if (cx < cMinX) cMinX = cx;
      if (cx > cMaxX) cMaxX = cx;
      if (cy < cMinY) cMinY = cy;
      if (cy > cMaxY) cMaxY = cy;

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= cw || ny < 0 || ny >= ch) continue;
          const nb = ny * cw + nx;
          if (bgMask[nb] === 0 && compVisited[nb] === 0) {
            compVisited[nb] = 1;
            compQueue[t++] = nb;
          }
        }
      }
    }
    components.push({ indices, minX: cMinX, maxX: cMaxX, minY: cMinY, maxY: cMaxY });
  }

  // Largest component is always the main character body
  let maxCompSize = 0;
  for (const c of components) {
    if (c.indices.length > maxCompSize) maxCompSize = c.indices.length;
  }

  for (const c of components) {
    if (c.indices.length >= maxCompSize * 0.2) continue;
    const touchesTopBanner = c.minY <= 5 && c.indices.length < 320;
    const touchesLeftRightBleed = (c.minX <= 5 || c.maxX >= cw - 6) && c.indices.length < 360;
    const tinySpeck = c.indices.length < 22;
    // Preserve intentional bright floating glow orbs / sparks when requested
    if (spec.preserveGlowIslands && !touchesTopBanner && !touchesLeftRightBleed && c.indices.length >= 16) {
      continue;
    }
    if (touchesTopBanner || touchesLeftRightBleed || tinySpeck) {
      for (const idx of c.indices) {
        bgMask[idx] = 1;
      }
    }
  }

  // Apply alpha removal + 2-ring anti-aliased fringe feathering (also softens residual pastel glow halos)
  for (let idx = 0; idx < total; idx++) {
    const p = idx * 4;
    if (bgMask[idx] === 1) {
      cell[p + 3] = 0;
    } else {
      const x = idx % cw;
      const y = (idx / cw) | 0;
      const touchesBg =
        (x > 0 && bgMask[idx - 1] === 1) ||
        (x < cw - 1 && bgMask[idx + 1] === 1) ||
        (y > 0 && bgMask[idx - cw] === 1) ||
        (y < ch - 1 && bgMask[idx + cw] === 1);
      if (touchesBg) {
        const r = cell[p];
        const g = cell[p + 1];
        const b = cell[p + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > 184 && sat < 28) {
          cell[p + 3] = Math.max(0, Math.min(255, Math.round((230 - lum) * 5.0)));
        } else if (spec.glowBgMaxSat && lum > 196 && sat <= spec.glowBgMaxSat + 32) {
          cell[p + 3] = Math.max(0, Math.min(255, Math.round((242 - lum) * 3.0 + sat * 1.4)));
        }
      }
    }
  }

  // Softly fade residual neutral light-gray ground shadow pixels in the bottom 8px strip
  for (let y = Math.max(0, ch - 8); y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const p = (y * cw + x) * 4;
      if (cell[p + 3] === 0) continue;
      const r = cell[p],
        g = cell[p + 1],
        b = cell[p + 2];
      const lum = (r + g + b) / 3;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum >= 175 && sat <= 14) {
        cell[p + 3] = Math.min(cell[p + 3], Math.max(0, Math.round((215 - lum) * 3)));
      }
    }
  }

  // Tightly crop to non-transparent pixels + 2px transparent padding
  let minX = cw;
  let maxX = -1;
  let minY = ch;
  let maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (cell[(y * cw + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    throw new Error(`Empty sprite extracted for ${spec.outPath}`);
  }

  const pad = 2;
  const outW = maxX - minX + 1 + pad * 2;
  const outH = maxY - minY + 1 + pad * 2;
  const out = new Uint8Array(outW * outH * 4);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const si = (y * cw + x) * 4;
      const ox = spec.flipX ? pad + (maxX - x) : pad + (x - minX);
      const oy = pad + (y - minY);
      const di = (oy * outW + ox) * 4;
      out[di] = cell[si];
      out[di + 1] = cell[si + 1];
      out[di + 2] = cell[si + 2];
      out[di + 3] = cell[si + 3];
    }
  }

  return { width: outW, height: outH, data: out };
}

/**
 * Horizontally mirrors pixels inside a tight eye-interior bounding box so backward-looking
 * pupils inside sclera cavities lock gaze forward-left toward Chef Pipoca without disturbing
 * brows, skin, or specular catchlights.
 */
function flipEyeBoxInPlace(
  rgba: Uint8Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): void {
  const cx0 = Math.max(0, x0);
  const cx1 = Math.min(w - 1, x1);
  const cy0 = Math.max(0, y0);
  const cy1 = Math.min(h - 1, y1);
  for (let y = cy0; y <= cy1; y++) {
    let lx = cx0;
    let rx = cx1;
    while (lx < rx) {
      const li = (y * w + lx) * 4;
      const ri = (y * w + rx) * 4;
      for (let c = 0; c < 4; c++) {
        const tmp = rgba[li + c];
        rgba[li + c] = rgba[ri + c];
        rgba[ri + c] = tmp;
      }
      lx++;
      rx--;
    }
  }
}

const EYE_GAZE_FIX_BOXES: Record<string, Array<[number, number, number, number]>> = {
  // Quiabo Ligeiro
  'sprites/quiabo_idle.png': [[13, 46, 24, 54]],
  'sprites/quiabo_attack.png': [[19, 48, 29, 57]],
  'sprites/quiabo_hurt.png': [[22, 47, 32, 55]],
  'portraits/quiabo.png': [[88, 94, 107, 113]],
  // Jiló Sniper (after flipX)
  'sprites/jilo_idle.png': [[13, 67, 26, 79]],
  'sprites/jilo_attack.png': [[26, 67, 37, 79]],
  'sprites/jilo_hurt.png': [[21, 64, 34, 75]],
  'portraits/jilo.png': [[92, 124, 117, 142]],
  // Boss 1: Barão Brócolis (viewer-left eye had white on left, pupil on right)
  'sprites/boss_1_phase1.png': [[35, 50, 44, 59]],
  'sprites/boss_1_phase2.png': [[27, 50, 36, 59]],
  'sprites/boss_1_phase3.png': [[27, 50, 37, 59]],
  'portraits/boss_1.png': [[98, 101, 118, 114]],
  // Boss 2: General Couve (viewer-left eye across all + viewer-right eye on phase 1 & 2)
  'sprites/boss_2_phase1.png': [
    [28, 61, 36, 67],
    [43, 62, 49, 67],
  ],
  'sprites/boss_2_phase2.png': [
    [21, 61, 29, 67],
    [38, 62, 45, 67],
  ],
  'sprites/boss_2_phase3.png': [[20, 59, 28, 66]],
  'portraits/boss_2.png': [[98, 151, 118, 159]],
};

function main(): void {
  const sheetW = 1536;
  const sheetH = 1024;
  const enemyRgba = decodeImageRgba(ENEMY_SHEET_PATH, sheetW, sheetH);

  // Locate main troop columns (5)
  const troopCut1 = findMinXValley(enemyRgba, sheetW, 309, 30, 92, 442);
  const troopCut2 = findMinXValley(enemyRgba, sheetW, 598, 30, 92, 442);
  const troopCut3 = findMinXValley(enemyRgba, sheetW, 918, 30, 92, 442);
  const troopCut4 = findMinXValley(enemyRgba, sheetW, 1203, 30, 92, 442);
  const troopBounds: Array<[string, number, number, boolean]> = [
    // Brócolis, Jiló, and Couve-Bomba face/angle right on the sheet; flip horizontally so they face LEFT toward Chef Pipoca
    ['brocolis', 0, troopCut1, true],
    ['quiabo', troopCut1, troopCut2, false],
    ['jilo', troopCut2, troopCut3, true],
    ['couve_bomba', troopCut3, troopCut4, true],
    ['espinafre', troopCut4, sheetW, false],
  ];

  const crops: CropSpec[] = [];

  for (const [kind, x0, x1, flipX] of troopBounds) {
    const ySplit = findMinYValley(enemyRgba, sheetW, x0, x1, 329, 14);
    const subY0 = kind === 'espinafre' ? 339 : ySplit + 1;
    // Portrait (y0=89 cleanly avoids the troop label text row y<=87)
    crops.push({
      outPath: path.join(PORTRAITS_DIR, `${kind}.png`),
      x0,
      y0: 89,
      x1,
      y1: ySplit,
      flipX,
      preserveGlowIslands: kind === 'espinafre' || kind === 'couve_bomba',
      glowBgMinLum: kind === 'jilo' ? 212 : undefined,
      glowBgMaxSat: kind === 'jilo' ? 52 : undefined,
    });

    // 3 combat poses: idle, attack, hurt
    const poses = ['idle', 'attack', 'hurt'] as const;
    const subStep = (x1 - x0) / 3;
    const subCut1 = findMinXValley(enemyRgba, sheetW, Math.round(x0 + subStep), 24, subY0, 443);
    const subCut2 = findMinXValley(enemyRgba, sheetW, Math.round(x0 + subStep * 2), 24, subY0, 443);
    const subXs = [x0, subCut1, subCut2, x1];
    poses.forEach((pose, idx) => {
      const needsGlowCutoutCleanup =
        (kind === 'couve_bomba' && (pose === 'attack' || pose === 'hurt')) ||
        (kind === 'jilo' && (pose === 'attack' || pose === 'hurt'));
      crops.push({
        outPath: path.join(SPRITES_DIR, `${kind}_${pose}.png`),
        x0: subXs[idx],
        y0: subY0,
        x1: subXs[idx + 1],
        y1: 444,
        flipX,
        preserveGlowIslands: kind === 'espinafre' || kind === 'couve_bomba',
        glowBgMinLum: needsGlowCutoutCleanup ? 204 : undefined,
        glowBgMaxSat: needsGlowCutoutCleanup ? 74 : undefined,
      });
    });
  }

  // Locate boss portrait columns (6) and boss sub-sprite columns (6)
  const bpCut1 = findMinXValley(enemyRgba, sheetW, 261, 25, 572, 816);
  const bpCut2 = findMinXValley(enemyRgba, sheetW, 504, 25, 572, 816);
  const bpCut3 = findMinXValley(enemyRgba, sheetW, 744, 25, 572, 816);
  const bpCut4 = findMinXValley(enemyRgba, sheetW, 979, 25, 572, 816);
  const bpCut5 = findMinXValley(enemyRgba, sheetW, 1251, 25, 572, 816);
  const bossPortraitXs = [0, bpCut1, bpCut2, bpCut3, bpCut4, bpCut5, sheetW];

  const bsCut1 = findMinXValley(enemyRgba, sheetW, 256, 20, 820, 938);
  const bsCut2 = findMinXValley(enemyRgba, sheetW, 501, 20, 820, 938);
  const bsCut3 = findMinXValley(enemyRgba, sheetW, 755, 20, 820, 938);
  const bsCut4 = findMinXValley(enemyRgba, sheetW, 960, 20, 820, 938);
  const bsCut5 = findMinXValley(enemyRgba, sheetW, 1248, 20, 820, 938);
  const bossSubXs = [0, bsCut1, bsCut2, bsCut3, bsCut4, bsCut5, sheetW];

  for (let b = 1; b <= 6; b++) {
    const px0 = bossPortraitXs[b - 1];
    const px1 = bossPortraitXs[b];
    const pySplit = findMinYValley(enemyRgba, sheetW, px0, px1, 816, 10);
    crops.push({
      outPath: path.join(PORTRAITS_DIR, `boss_${b}.png`),
      x0: px0,
      y0: 571,
      x1: px1,
      y1: pySplit,
      preserveGlowIslands: b === 2 || b === 4,
    });

    const sx0 = bossSubXs[b - 1];
    const sx1 = bossSubXs[b];
    const subCount = b === 4 ? 2 : 3;
    if (subCount === 2) {
      const cut = findMinXValley(enemyRgba, sheetW, Math.round((sx0 + sx1) / 2), 20, 820, 928);
      crops.push({
        outPath: path.join(SPRITES_DIR, `boss_${b}_phase1.png`),
        x0: sx0,
        y0: 820,
        x1: cut,
        y1: 939,
        preserveGlowIslands: true,
      });
      crops.push({
        outPath: path.join(SPRITES_DIR, `boss_${b}_phase2.png`),
        x0: cut,
        y0: 820,
        x1: sx1,
        y1: 939,
        preserveGlowIslands: true,
      });
      crops.push({
        outPath: path.join(SPRITES_DIR, `boss_${b}_phase3.png`),
        x0: px0,
        y0: 571,
        x1: px1,
        y1: pySplit,
        preserveGlowIslands: true,
      });
    } else {
      const step = (sx1 - sx0) / 3;
      const c1 = findMinXValley(enemyRgba, sheetW, Math.round(sx0 + step), 18, 820, 926);
      const c2 = findMinXValley(enemyRgba, sheetW, Math.round(sx0 + step * 2), 18, 820, 926);
      const xs = [sx0, c1, c2, sx1];
      for (let p = 1; p <= 3; p++) {
        crops.push({
          outPath: path.join(SPRITES_DIR, `boss_${b}_phase${p}.png`),
          x0: xs[p - 1],
          y0: 820,
          x1: xs[p],
          y1: 939,
          preserveGlowIslands: b === 2 || b === 6,
        });
      }
    }
  }

  for (const spec of crops) {
    const result = extractSpriteRegion(enemyRgba, sheetW, spec, 218, 20);
    const relKey = path.relative(path.resolve('public/assets/enemies'), spec.outPath).replace(/\\/g, '/');
    const boxes = EYE_GAZE_FIX_BOXES[relKey];
    if (boxes) {
      for (const [ex0, ey0, ex1, ey1] of boxes) {
        flipEyeBoxInPlace(result.data, result.width, result.height, ex0, ey0, ex1, ey1);
      }
    }
    encodePngFromRgba(result.data, result.width, result.height, spec.outPath);
    console.log(`Wrote ${path.relative(process.cwd(), spec.outPath)} (${result.width}x${result.height})`);
  }

  // Extract Hero portrait from Row 0, Col 0 of hero-chef-sheet.jpg (1376x768, 6x3 grid)
  const heroW = 1376;
  const heroH = 768;
  const heroRgba = decodeImageRgba(HERO_SHEET_PATH, heroW, heroH);
  const heroCutX = findMinXValley(heroRgba, heroW, Math.round(heroW / 6), 50, 4, Math.floor(heroH / 3) - 4);
  const heroCutY = Math.floor(heroH / 3);
  const heroResult = extractSpriteRegion(
    heroRgba,
    heroW,
    {
      outPath: path.join(PORTRAITS_DIR, 'hero.png'),
      x0: 0,
      y0: 0,
      x1: heroCutX,
      y1: heroCutY,
    },
    234,
    24
  );
  encodePngFromRgba(heroResult.data, heroResult.width, heroResult.height, path.join(PORTRAITS_DIR, 'hero.png'));
  console.log(`Wrote public/assets/enemies/portraits/hero.png (${heroResult.width}x${heroResult.height})`);
}

main();
