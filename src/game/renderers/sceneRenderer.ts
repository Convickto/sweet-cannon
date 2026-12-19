import { BALANCE } from '../balance';
import {
  getActiveLaneYs,
  getBridgeLaneLayouts,
  getStageLaneCount,
  getUltimateCrestPos,
  getUltimateThermometerRect,
  nearestLaneIndex,
} from '../rules';
import { BRIDGE_LANE_THEMES, PALETTE, WORLD_WORKSHOP_THEMES } from '../theme';
import type {
  BattleSpeechRenderView,
  OnboardingGuideRenderView,
  SceneRenderView,
} from './renderTypes';

interface StaticLayerCache {
  key: string;
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
  width: number;
  height: number;
}

let workshopBackdropCache: StaticLayerCache | null = null;
let bridgeCanopyCache: StaticLayerCache | null = null;
let bridgeOverlayStaticCache: StaticLayerCache | null = null;

function ensureWorkshopBackdropCache(
  worldId: number,
  w: number,
  h: number
): StaticLayerCache | null {
  if (typeof document === 'undefined') return null;
  const workshopTop = BALANCE.BATTLE_LANE_BOTTOM;
  const workshopH = Math.max(80, Math.ceil(h - workshopTop));
  const rw = Math.max(100, Math.ceil(w));
  const key = `${worldId}:${rw}:${workshopH}`;
  if (workshopBackdropCache && workshopBackdropCache.key === key) {
    return workshopBackdropCache;
  }

  const wt = WORLD_WORKSHOP_THEMES[worldId] ?? WORLD_WORKSHOP_THEMES[1];
  const canvas = document.createElement('canvas');
  canvas.width = rw;
  canvas.height = workshopH;
  const g = canvas.getContext('2d');
  if (!g) return null;

  g.translate(0, -workshopTop);

  const wallGrad = g.createLinearGradient(0, workshopTop, 0, workshopTop + workshopH);
  wallGrad.addColorStop(0, wt.wallTop);
  wallGrad.addColorStop(1, wt.wallBottom);
  g.fillStyle = wallGrad;
  g.fillRect(0, workshopTop, rw, workshopH);

  g.strokeStyle = 'rgba(255, 235, 220, 0.05)';
  g.lineWidth = 1.4;
  for (let row = 0; row * 34 < workshopH; row++) {
    const ry = workshopTop + row * 34;
    g.beginPath();
    g.moveTo(0, ry);
    g.lineTo(rw, ry);
    g.stroke();
    const offset = (row % 2) * 32;
    for (let bx = offset; bx < rw; bx += 64) {
      g.beginPath();
      g.moveTo(bx, ry);
      g.lineTo(bx, Math.min(workshopTop + workshopH, ry + 34));
      g.stroke();
    }
  }

  const centerX = rw * 0.5;
  const archPositions = rw > 760 ? [58, rw - 58, 136, rw - 136] : [30, rw - 30];
  for (const ax of archPositions) {
    g.save();
    g.fillStyle = wt.archFill;
    g.globalAlpha = 0.36;
    g.beginPath();
    g.roundRect(ax - 34, workshopTop + 14, 68, workshopH - 18, [34, 34, 6, 6]);
    g.fill();
    g.strokeStyle = PALETTE.outlineInk;
    g.globalAlpha = 0.24;
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  for (const px of [20, rw - 20]) {
    g.fillStyle = wt.pipeBase;
    g.strokeStyle = PALETTE.outlineInk;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(px - 7, workshopTop, 14, workshopH, 4);
    g.fill();
    g.stroke();

    g.fillStyle = wt.pipeHighlight;
    g.globalAlpha = 0.45;
    g.fillRect(px - 3, workshopTop + 4, 3, workshopH - 8);
    g.globalAlpha = 1;

    for (let ry = workshopTop + 46; ry < workshopTop + workshopH - 24; ry += 88) {
      g.fillStyle = wt.gearFill;
      g.strokeStyle = PALETTE.outlineInk;
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(px - 10, ry - 4, 20, 8, 3);
      g.fill();
      g.stroke();
    }
  }

  const spotGrad = g.createRadialGradient(
    centerX,
    workshopTop + workshopH * 0.48,
    30,
    centerX,
    workshopTop + workshopH * 0.48,
    320
  );
  spotGrad.addColorStop(0, 'rgba(255, 244, 232, 0.20)');
  spotGrad.addColorStop(0.55, 'rgba(255, 224, 206, 0.07)');
  spotGrad.addColorStop(1, 'rgba(20, 8, 18, 0.25)');
  g.fillStyle = spotGrad;
  g.fillRect(0, workshopTop, rw, workshopH);

  workshopBackdropCache = {
    key,
    canvas,
    originX: 0,
    originY: workshopTop,
    width: rw,
    height: workshopH,
  };
  return workshopBackdropCache;
}

export function renderParallaxBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: SceneRenderView
): void {
  const t = view.simTime;
  const isActivePlay = view.screenState !== 'title' && view.screenState !== 'boot';

  if (view.skyCacheCanvas) {
    ctx.drawImage(view.skyCacheCanvas, 0, 0, w, h);
  } else {
    ctx.fillStyle = view.world.skyTop;
    ctx.fillRect(0, 0, w, h);
  }

  // Soft puffy candy clouds across upper sky & distant horizon
  ctx.fillStyle = view.world.cloudColor;
  ctx.globalAlpha = isActivePlay ? 0.24 : 0.68;
  const cloudCount = Math.max(4, Math.ceil(w / 230));
  for (let i = 0; i < cloudCount; i++) {
    const cx = ((i * 230 + t * 8) % (w + 180)) - 90;
    const cy = isActivePlay ? 42 + (i % 2) * 24 : h * 0.28 + (i % 2) * 68;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy + 5, 22, 0, Math.PI * 2);
    ctx.arc(cx - 22, cy + 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft rolling confectionery hills instead of sharp triangles
  const farHillBase = isActivePlay ? h * 0.69 : h * 0.68;
  ctx.fillStyle = view.world.crystalColor;
  ctx.globalAlpha = isActivePlay ? 0.14 : 0.22;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 40; x += 40) {
    const hillY = farHillBase - Math.sin(x * 0.0085 + 0.6) * 28 - Math.cos(x * 0.017) * 12;
    ctx.lineTo(x, hillY);
  }
  ctx.lineTo(w + 40, h);
  ctx.closePath();
  ctx.fill();

  // Mid syrup/meadow horizon wave
  const midHillBase = isActivePlay ? h * 0.77 : h * 0.81;
  ctx.fillStyle = view.world.syrupColor;
  ctx.globalAlpha = isActivePlay ? 0.17 : 0.28;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w + 32; x += 32) {
    const waveY = midHillBase + Math.sin(x * 0.014 + t * 0.6) * 11;
    ctx.lineTo(x, waveY);
  }
  ctx.lineTo(w + 32, h);
  ctx.closePath();
  ctx.fill();

  // Underground Confectionery Workshop backdrop below the battle bridge
  if (isActivePlay) {
    const wt = WORLD_WORKSHOP_THEMES[view.world.id] ?? WORLD_WORKSHOP_THEMES[1];
    const centerX = w * 0.5;
    ctx.globalAlpha = 1;

    const backdrop = ensureWorkshopBackdropCache(view.world.id, w, h);
    if (backdrop) {
      ctx.drawImage(backdrop.canvas, backdrop.originX, backdrop.originY);
    }

    // 3. Subtle rotating brass workshop gears in lower corners (static if reduceMotion)
    const gearAngle = view.reduceMotion ? 0.35 : t * 0.45;
    const gearCorners: readonly [number, number, number][] = [
      [34, h - 42, 22],
      [w - 34, h - 42, 22],
    ];
    for (const [gx, gy, gr] of gearCorners) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(gx < centerX ? gearAngle : -gearAngle);
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = wt.gearFill;
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 1.8;
      const teeth = 8;
      ctx.beginPath();
      for (let ti = 0; ti < teeth * 2; ti++) {
        const rad = ti % 2 === 0 ? gr : gr * 0.76;
        const ang = (ti * Math.PI) / teeth;
        const tx = Math.cos(ang) * rad;
        const ty = Math.sin(ang) * rad;
        if (ti === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, gr * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = wt.wallBottom;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    const workshopTop = h - 110;
    const workshopGrad = ctx.createLinearGradient(0, workshopTop, 0, h);
    workshopGrad.addColorStop(0, 'rgba(62, 24, 52, 0)');
    workshopGrad.addColorStop(0.45, 'rgba(62, 24, 52, 0.14)');
    workshopGrad.addColorStop(1, 'rgba(46, 17, 39, 0.34)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = workshopGrad;
    ctx.fillRect(0, workshopTop, w, h - workshopTop);
  }
}

interface BridgeDeckCacheEntry {
  key: string;
  canvas: HTMLCanvasElement;
  originX: number;
  width: number;
  height: number;
}

let bridgeDeckCache: BridgeDeckCacheEntry | null = null;

function ensureBridgeDeckCache(
  worldId: number,
  laneCount: 1 | 2 | 3,
  worldGroundColor: string,
  roadStartX: number,
  roadWidth: number,
  portalEntryX: number,
  bridgeTop: number,
  deckHeight: number
): BridgeDeckCacheEntry | null {
  if (typeof document === 'undefined') return null;
  const roundedStart = Math.round(roadStartX);
  const roundedW = Math.max(60, Math.round(roadWidth));
  const roundedPortal = Math.round(portalEntryX);
  const key = `${worldId}:${laneCount}:${worldGroundColor}:${roundedStart}:${roundedW}:${roundedPortal}`;
  if (bridgeDeckCache && bridgeDeckCache.key === key) {
    return bridgeDeckCache;
  }

  const supersample = 2;
  const canvas = document.createElement('canvas');
  canvas.width = roundedW * supersample;
  canvas.height = deckHeight * supersample;
  const bctx = canvas.getContext('2d');
  if (!bctx) return null;

  bctx.scale(supersample, supersample);
  bctx.translate(-roundedStart, -bridgeTop);

  // Warm biscuit mortar bed under active candy walkways
  bctx.fillStyle = '#f2c894';
  bctx.fillRect(roundedStart, bridgeTop, roundedW, deckHeight);

  const { lanes } = getBridgeLaneLayouts(laneCount);
  const rowSplits = laneCount === 1 ? 6 : laneCount === 2 ? 4 : 3;
  const tileWidths = [46, 62, 54, 48, 58] as const;

  for (let li = 0; li < lanes.length; li++) {
    const lane = lanes[li];
    const th = BRIDGE_LANE_THEMES[lane.themeIndex] ?? BRIDGE_LANE_THEMES[1];

    // Base lane glaze + subtle mortar grout
    bctx.fillStyle = th.grout;
    bctx.fillRect(roundedStart, lane.top, roundedW, lane.h);

    bctx.save();
    bctx.beginPath();
    bctx.rect(roundedStart, lane.top, roundedW, lane.h);
    bctx.clip();

    const rowH = (lane.h - 10) / rowSplits;
    const brickStartY = lane.top + 5;

    for (let row = 0; row < rowSplits; row++) {
      const by = brickStartY + row * rowH;
      const bh = rowH - 2.5;
      const stagger = ((row + li) % 2) * 26;
      let bx = roundedStart - stagger;
      let col = 0;

      while (bx < roundedStart + roundedW + 24) {
        const hash = Math.abs((col * 17 + row * 31 + li * 13) | 0);
        const bw = tileWidths[hash % tileWidths.length] - 3;
        const fillCol = th.tiles[hash % th.tiles.length];

        // Biscuit/sugar tile body
        bctx.fillStyle = fillCol;
        bctx.beginPath();
        bctx.roundRect(bx + 1.2, by + 1, bw, bh, 4.5);
        bctx.fill();

        // Top glossy icing highlight + bottom toasted biscuit shadow
        bctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
        bctx.fillRect(bx + 4, by + 2.2, Math.max(8, bw - 6), 3);

        bctx.fillStyle = 'rgba(138, 65, 38, 0.14)';
        bctx.fillRect(bx + 3, by + bh - 3, Math.max(8, bw - 4), 3);

        // Wafer crisp outline
        bctx.strokeStyle = 'rgba(110, 48, 56, 0.22)';
        bctx.lineWidth = 1.15;
        bctx.beginPath();
        bctx.roundRect(bx + 1.2, by + 1, bw, bh, 4.5);
        bctx.stroke();

        // Waffle-cone cross-hatching on alternate biscuit tiles
        if (hash % 3 === 0) {
          bctx.save();
          bctx.beginPath();
          bctx.roundRect(bx + 3, by + 3, bw - 4, bh - 4, 3);
          bctx.clip();
          bctx.strokeStyle = 'rgba(148, 72, 42, 0.14)';
          bctx.lineWidth = 1;
          for (let wx = bx - bh; wx < bx + bw + bh; wx += 9) {
            bctx.beginPath();
            bctx.moveTo(wx, by);
            bctx.lineTo(wx + bh, by + bh);
            bctx.moveTo(wx + bh, by);
            bctx.lineTo(wx, by + bh);
            bctx.stroke();
          }
          bctx.restore();
        } else if (hash % 7 === 2) {
          const cx = bx + bw * 0.5 + 1;
          const cy = by + bh * 0.5 + 1;
          bctx.fillStyle = th.sprinkle;
          bctx.globalAlpha = 0.28;
          for (let p = 0; p < 5; p++) {
            const ang = (p * Math.PI * 2) / 5;
            bctx.beginPath();
            bctx.arc(cx + Math.cos(ang) * 4.2, cy + Math.sin(ang) * 4.2, 2.1, 0, Math.PI * 2);
            bctx.fill();
          }
          bctx.fillStyle = '#ffd63b';
          bctx.beginPath();
          bctx.arc(cx, cy, 2.1, 0, Math.PI * 2);
          bctx.fill();
          bctx.globalAlpha = 1;
        }

        bx += bw + 3;
        col++;
      }
    }

    if (worldId > 1) {
      const wt = WORLD_WORKSHOP_THEMES[worldId] ?? WORLD_WORKSHOP_THEMES[1];
      bctx.fillStyle = worldGroundColor;
      bctx.globalAlpha = 0.08;
      bctx.fillRect(roundedStart, lane.top, roundedW, lane.h);
      bctx.fillStyle = wt.bridgeBeamTop;
      bctx.globalAlpha = 0.12;
      bctx.fillRect(roundedStart, lane.top, roundedW, 3);
      bctx.globalAlpha = 1;
    }

    bctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    bctx.fillRect(roundedStart, lane.top + 1, roundedW, 4);
    bctx.fillStyle = th.shade;
    bctx.fillRect(roundedStart, lane.top + lane.h - 9, roundedW, 9);

    bctx.restore();
  }

  bridgeDeckCache = {
    key,
    canvas,
    originX: roundedStart,
    width: roundedW,
    height: deckHeight,
  };
  return bridgeDeckCache;
}

function renderCreepingEnemyTurf(
  ctx: CanvasRenderingContext2D,
  laneIdx: number,
  laneTop: number,
  laneH: number,
  heroSafeX: number,
  portalEntryX: number,
  laneTaintFrontX: number,
  screenState: SceneRenderView['screenState']
): void {
  const rawFront =
    screenState === 'playing'
      ? Math.max(heroSafeX, Math.min(portalEntryX, laneTaintFrontX))
      : portalEntryX - 18;
  const taintX = Math.min(rawFront, portalEntryX - 18);
  const taintW = portalEntryX - taintX;
  if (taintW <= 2) return;

  ctx.save();

  const buildFrontierPath = (xOffset: number) => {
    ctx.beginPath();
    ctx.moveTo(portalEntryX + 16, laneTop + 1);
    ctx.lineTo(taintX + xOffset, laneTop + 1);
    const stepY = 10;
    for (let y = laneTop + stepY; y <= laneTop + laneH - 2; y += stepY) {
      const wave =
        Math.sin(y * 0.14 + laneIdx * 2.1) * 6.5 +
        Math.cos(y * 0.31 + laneIdx * 1.4) * 3.5;
      ctx.lineTo(taintX + xOffset + wave, y);
    }
    ctx.lineTo(taintX + xOffset, laneTop + laneH - 1);
    ctx.lineTo(portalEntryX + 16, laneTop + laneH - 1);
    ctx.closePath();
  };

  buildFrontierPath(0);
  ctx.clip();

  const turfGrad = ctx.createLinearGradient(taintX - 8, 0, portalEntryX, 0);
  turfGrad.addColorStop(0, 'rgba(132, 204, 22, 0.78)');
  turfGrad.addColorStop(0.16, 'rgba(101, 163, 13, 0.88)');
  turfGrad.addColorStop(0.55, 'rgba(77, 124, 15, 0.93)');
  turfGrad.addColorStop(1, 'rgba(54, 83, 20, 0.97)');
  ctx.fillStyle = turfGrad;
  ctx.fillRect(taintX - 14, laneTop, taintW + 32, laneH);

  ctx.fillStyle = 'rgba(163, 230, 53, 0.22)';
  for (let mx = Math.ceil((taintX - 12) / 56) * 56; mx < portalEntryX + 12; mx += 56) {
    const my = laneTop + 20 + (Math.abs(mx * 13 + laneIdx * 29) % Math.max(20, laneH - 42));
    ctx.beginPath();
    ctx.ellipse(mx + 14, my, 18, 7, 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(30, 58, 12, 0.26)';
  for (let mx = Math.ceil((taintX - 10) / 68) * 68; mx < portalEntryX + 12; mx += 68) {
    const my = laneTop + 18 + (Math.abs(mx * 19 + laneIdx * 17) % Math.max(20, laneH - 36));
    ctx.beginPath();
    ctx.ellipse(mx, my, 15, 6, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(38, 66, 14, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let vx = Math.ceil((taintX - 6) / 36) * 36; vx < portalEntryX + 6; vx += 36) {
    const vy = laneTop + 16 + (Math.abs(vx * 11 + laneIdx * 23) % Math.max(20, laneH - 32));
    ctx.beginPath();
    ctx.moveTo(vx - 3, vy + 2);
    ctx.lineTo(vx - 5, vy - 5);
    ctx.moveTo(vx, vy + 2);
    ctx.lineTo(vx + 1, vy - 6);
    ctx.moveTo(vx + 3, vy + 2);
    ctx.lineTo(vx + 5, vy - 4);
    ctx.stroke();
  }

  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 5;
  buildFrontierPath(3);
  ctx.stroke();

  ctx.strokeStyle = '#bef264';
  ctx.lineWidth = 2.6;
  buildFrontierPath(0);
  ctx.stroke();

  ctx.restore();
}

function renderCandyBridgeParapet(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  xEnd: number,
  yCenter: number,
  drawPosts: boolean,
  laneSeed: number
): void {
  const span = Math.max(20, xEnd - xStart);
  ctx.save();

  // Cast shadow onto walkway below the divider parapet
  ctx.fillStyle = 'rgba(59, 23, 50, 0.17)';
  ctx.fillRect(xStart, yCenter + 4, span, 6.5);

  // Wafer biscuit stone curb base
  const curbGrad = ctx.createLinearGradient(0, yCenter - 1, 0, yCenter + 5.5);
  curbGrad.addColorStop(0, '#f3be7c');
  curbGrad.addColorStop(1, '#c5783d');
  ctx.fillStyle = curbGrad;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(xStart, yCenter - 1, span, 6.2, 2.5);
  ctx.fill();
  ctx.stroke();

  // Swirled Pink & White Candy-Cane Handrail Bar
  const railTop = yCenter - 6.8;
  const railH = 5.6;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(xStart, railTop, span, railH, 2.8);
  ctx.clip();

  ctx.fillStyle = '#fff5f8';
  ctx.fillRect(xStart, railTop, span, railH);

  ctx.fillStyle = '#ff5ca8';
  for (let sx = xStart - 12; sx < xEnd + 16; sx += 18) {
    ctx.beginPath();
    ctx.moveTo(sx, railTop);
    ctx.lineTo(sx + 8, railTop);
    ctx.lineTo(sx + 3, railTop + railH);
    ctx.lineTo(sx - 5, railTop + railH);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.fillRect(xStart, railTop + 0.8, span, 1.5);
  ctx.restore();

  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(xStart, railTop, span, railH, 2.8);
  ctx.stroke();

  // Whipped-cream frosting clusters + jellybean studs along the bridge divider
  const beanColors = ['#ff5ca8', '#45d9b8', '#ffd63b', '#a855f7'] as const;
  let postIdx = 0;
  for (let fx = xStart + 44; fx < xEnd - 24; fx += 88) {
    ctx.fillStyle = PALETTE.icingWhite;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(fx - 7, yCenter - 5.5, 4.2, Math.PI * 0.9, Math.PI * 2.1);
    ctx.arc(fx, yCenter - 7, 5.4, Math.PI * 0.95, Math.PI * 2.05);
    ctx.arc(fx + 7, yCenter - 5.5, 4.2, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const beanCol = beanColors[(postIdx + laneSeed) % beanColors.length];
    ctx.fillStyle = beanCol;
    ctx.beginPath();
    ctx.ellipse(fx, yCenter - 6.8, 3, 2, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    postIdx++;
  }

  if (drawPosts) {
    for (const [px, finCol] of [
      [xStart + 2, '#ff4f9a'],
      [xEnd - 2, '#ffd63b'],
    ] as const) {
      ctx.fillStyle = '#f5c289';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(px - 5, yCenter - 7, 10, 13, 3.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.icingWhite;
      ctx.beginPath();
      ctx.ellipse(px, yCenter - 7.5, 6.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = finCol;
      ctx.beginPath();
      ctx.arc(px, yCenter - 11.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(px - 1.2, yCenter - 12.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function ensureBridgeCanopyCache(
  canopyStart: number,
  canopyEnd: number,
  bridgeTop: number
): StaticLayerCache | null {
  if (typeof document === 'undefined') return null;
  const startX = Math.floor(canopyStart) - 20;
  const endX = Math.ceil(canopyEnd) + 20;
  const width = Math.max(40, endX - startX);
  const topY = bridgeTop - 26;
  const height = 34;
  const key = `${startX}:${width}:${bridgeTop}`;
  if (bridgeCanopyCache && bridgeCanopyCache.key === key) {
    return bridgeCanopyCache;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const cctx = canvas.getContext('2d');
  if (!cctx) return null;

  cctx.translate(-startX, -topY);
  for (let gx = canopyStart; gx <= canopyEnd; gx += 30) {
    const idx = Math.round(gx / 30);
    const r = 14 + ((Math.abs(idx) * 7) % 5);
    const gy = bridgeTop - 3;
    cctx.fillStyle = idx % 2 === 0 ? '#3f7c38' : '#589c48';
    cctx.strokeStyle = '#254522';
    cctx.lineWidth = 1.6;
    cctx.beginPath();
    cctx.arc(gx, gy, r, Math.PI, 0);
    cctx.fill();
    cctx.stroke();

    cctx.fillStyle = 'rgba(217, 249, 157, 0.30)';
    cctx.beginPath();
    cctx.arc(gx - r * 0.22, gy - r * 0.45, r * 0.34, 0, Math.PI * 2);
    cctx.fill();

    if (Math.abs(idx) % 4 === 1) {
      cctx.fillStyle = '#ffd6e7';
      cctx.beginPath();
      cctx.arc(gx + 3, gy - r * 0.55, 2.3, 0, Math.PI * 2);
      cctx.fill();
    }
  }

  bridgeCanopyCache = {
    key,
    canvas,
    originX: startX,
    originY: topY,
    width,
    height,
  };
  return bridgeCanopyCache;
}

function ensureBridgeStaticOverlayCache(
  worldId: number,
  laneCount: 1 | 2 | 3,
  worldGroundColor: string,
  left: number,
  right: number,
  railX: number,
  roadStartX: number,
  portalEntryX: number,
  deckBottom: number
): StaticLayerCache | null {
  if (typeof document === 'undefined') return null;
  const originX = Math.floor(left - 8);
  const width = Math.max(120, Math.ceil(right - left + 16));
  const bridgeTop = BALANCE.BATTLE_LANE_TOP;
  const originY = bridgeTop - 22;
  const height = BALANCE.BATTLE_LANE_BOTTOM + 10 - originY;
  const key = `${worldId}:${laneCount}:${originX}:${width}:${Math.round(railX)}:${Math.round(portalEntryX)}`;
  if (bridgeOverlayStaticCache && bridgeOverlayStaticCache.key === key) {
    return bridgeOverlayStaticCache;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const octx = canvas.getContext('2d');
  if (!octx) return null;

  octx.translate(-originX, -originY);

  // Outer top candy-cane parapet + dynamic inner bridge balustrades (0, 1, or 2)
  const { dividerYs } = getBridgeLaneLayouts(laneCount);
  renderCandyBridgeParapet(octx, roadStartX, right - 12, bridgeTop - 1, false, 0);
  const dividerStartX = railX + 12;
  const dividerEndX = Math.max(dividerStartX + 40, portalEntryX - 4);
  for (let di = 0; di < dividerYs.length; di++) {
    renderCandyBridgeParapet(octx, dividerStartX, dividerEndX, dividerYs[di], true, di + 1);
  }

  // Lower bridge drop shadow + Wafer-Biscuit Lower Bridge Beam
  octx.fillStyle = 'rgba(59, 23, 50, 0.22)';
  octx.fillRect(left - 4, BALANCE.BATTLE_LANE_BOTTOM, right - left + 8, 7);

  const bridgeTheme = WORLD_WORKSHOP_THEMES[worldId] ?? WORLD_WORKSHOP_THEMES[1];
  const beamGrad = octx.createLinearGradient(0, deckBottom, 0, BALANCE.BATTLE_LANE_BOTTOM);
  beamGrad.addColorStop(0, '#f3c184');
  beamGrad.addColorStop(0.55, worldGroundColor);
  beamGrad.addColorStop(1, bridgeTheme.cabinetBottom);
  octx.fillStyle = beamGrad;
  octx.strokeStyle = PALETTE.outlineInk;
  octx.lineWidth = 2.4;
  octx.fillRect(left - 4, deckBottom, right - left + 8, 14);
  octx.beginPath();
  octx.moveTo(left - 4, deckBottom);
  octx.lineTo(right + 4, deckBottom);
  octx.moveTo(left - 4, BALANCE.BATTLE_LANE_BOTTOM);
  octx.lineTo(right + 4, BALANCE.BATTLE_LANE_BOTTOM);
  octx.stroke();

  octx.fillStyle = worldId > 1 ? bridgeTheme.bridgeBeamTop : PALETTE.icingWhite;
  octx.globalAlpha = worldId > 1 ? 0.52 : 1;
  octx.fillRect(left - 4, deckBottom + 1.5, right - left + 8, 3.5);
  octx.globalAlpha = 1;
  octx.strokeStyle = 'rgba(59, 23, 50, 0.22)';
  octx.lineWidth = 1.2;
  for (let rx = Math.floor(left / 26) * 26; rx < right; rx += 26) {
    octx.beginPath();
    octx.moveTo(rx, deckBottom + 6);
    octx.lineTo(rx + 8, BALANCE.BATTLE_LANE_BOTTOM - 1);
    octx.stroke();
  }

  // Static Candy Castle structure (curtain wall, keep bricks, battlements, cupola dome, trim, window, gate)
  renderCandyCastleStatic(octx, left, railX - 6);

  // Static Vertical Frosting Lane-Elevator Track (scaled to active lane span)
  const activeLaneYs = getActiveLaneYs(laneCount);
  const railTopY =
    activeLaneYs.length > 1 ? activeLaneYs[0] : (activeLaneYs[0] ?? BALANCE.HERO_Y) - 12;
  const railBottomY =
    activeLaneYs.length > 1
      ? activeLaneYs[activeLaneYs.length - 1]
      : (activeLaneYs[0] ?? BALANCE.HERO_Y) + 12;

  octx.strokeStyle = PALETTE.outlineInk;
  octx.lineWidth = 6.5;
  octx.lineCap = 'round';
  octx.beginPath();
  octx.moveTo(railX, railTopY);
  octx.lineTo(railX, railBottomY);
  octx.stroke();

  octx.strokeStyle = PALETTE.icingWhite;
  octx.lineWidth = 3.2;
  octx.beginPath();
  octx.moveTo(railX, railTopY);
  octx.lineTo(railX, railBottomY);
  octx.stroke();

  bridgeOverlayStaticCache = {
    key,
    canvas,
    originX,
    originY,
    width,
    height,
  };
  return bridgeOverlayStaticCache;
}

export function renderTopBattleBridge(ctx: CanvasRenderingContext2D, view: SceneRenderView): void {
  const left = view.battleLeft;
  const right = view.battleRight;
  const heroX = view.heroX;
  const railX = heroX - 28;
  const roadStartX = railX - 6;
  const portalEntryX = view.enemySpawnX + 4;
  const roadWidth = Math.max(40, right - roadStartX + 4);
  const bridgeTop = BALANCE.BATTLE_LANE_TOP;
  const deckBottom = BALANCE.BATTLE_LANE_BOTTOM - 14;
  const deckHeight = deckBottom - bridgeTop;
  const laneCount = getStageLaneCount(view.stage);
  const { lanes } = getBridgeLaneLayouts(laneCount);
  const activeLaneYs = getActiveLaneYs(laneCount);

  ctx.save();

  // 0. Cached garden foliage canopy seated cleanly behind the top parapet
  const canopyStart = Math.max(left + 44, railX - 2);
  const canopyEnd = right - 40;
  const canopyCache = ensureBridgeCanopyCache(canopyStart, canopyEnd, bridgeTop);
  if (canopyCache) {
    ctx.drawImage(canopyCache.canvas, canopyCache.originX, canopyCache.originY);
  }

  // 1. Full-span cached dynamic candy mosaic & wafer deck
  const deckCache = ensureBridgeDeckCache(
    view.world.id,
    laneCount,
    view.world.groundColor,
    roadStartX,
    roadWidth,
    portalEntryX,
    bridgeTop,
    deckHeight
  );
  if (deckCache) {
    ctx.drawImage(
      deckCache.canvas,
      deckCache.originX,
      bridgeTop,
      deckCache.width,
      deckCache.height
    );
  } else {
    ctx.fillStyle = '#f6d198';
    ctx.fillRect(roadStartX, bridgeTop, roadWidth, deckHeight);
  }

  // Active hero lane spotlight tint (illuminates the candy deck beneath any creeping veggie turf)
  const activeLaneIdx = view.heroManualLane ?? nearestLaneIndex(view.heroTargetY, activeLaneYs);
  const activeLaneLayout = lanes[activeLaneIdx] ?? lanes[0];
  if (view.screenState === 'playing' && activeLaneLayout && laneCount > 1) {
    ctx.fillStyle = view.heroManualLane !== null ? 'rgba(255, 79, 154, 0.13)' : 'rgba(255, 214, 59, 0.10)';
    ctx.fillRect(roadStartX, activeLaneLayout.top + 1, roadWidth, activeLaneLayout.h - 2);
  }

  // 2. Organic creeping enemy vegetation covering each walkway as veggies advance left
  for (let li = 0; li < lanes.length; li++) {
    const lane = lanes[li];
    renderCreepingEnemyTurf(
      ctx,
      li,
      lane.top,
      lane.h,
      heroX + 32,
      portalEntryX,
      view.laneTaintFrontX[li] ?? portalEntryX,
      view.screenState
    );
  }

  // 3. Cached static parapets, lower wafer beam, static castle masonry, and elevator rail
  const overlayStatic = ensureBridgeStaticOverlayCache(
    view.world.id,
    laneCount,
    view.world.groundColor,
    left,
    right,
    railX,
    roadStartX,
    portalEntryX,
    deckBottom
  );
  if (overlayStatic) {
    ctx.drawImage(overlayStatic.canvas, overlayStatic.originX, overlayStatic.originY);
  }

  renderCandyCastleDynamic(ctx, left, railX - 6, view);
  renderVeggiePortal(ctx, right, view);

  // Live elevator lane stops + manual return progress ring
  for (let li = 0; li < activeLaneYs.length; li++) {
    const ly = activeLaneYs[li];
    const isSelected = li === activeLaneIdx;
    ctx.fillStyle = isSelected ? (view.heroManualLane !== null ? PALETTE.strawberryAccent : PALETTE.goldHighlight) : PALETTE.icingWhite;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(railX, ly, isSelected ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isSelected && view.heroManualLane !== null && view.heroManualReturnTimer > 0) {
      const pct = Math.max(0, Math.min(1, view.heroManualReturnTimer / BALANCE.HERO_MANUAL_RETURN_DELAY_SEC));
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(railX, ly, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderCandyCastleStatic(
  ctx: CanvasRenderingContext2D,
  battleLeft: number,
  castleFrontX: number
): void {
  const keepLeft = Math.max(battleLeft + 2, castleFrontX - 44);
  const keepW = Math.max(30, castleFrontX - keepLeft);
  const bridgeTop = BALANCE.BATTLE_LANE_TOP;
  const deckBottom = BALANCE.BATTLE_LANE_BOTTOM - 14;
  const keepH = deckBottom - bridgeTop;

  ctx.save();

  // Soft cast shadow from castle keep onto the candy lanes
  const castGrad = ctx.createLinearGradient(castleFrontX, 0, castleFrontX + 16, 0);
  castGrad.addColorStop(0, 'rgba(59, 23, 50, 0.18)');
  castGrad.addColorStop(1, 'rgba(59, 23, 50, 0)');
  ctx.fillStyle = castGrad;
  ctx.fillRect(castleFrontX, bridgeTop + 2, 16, keepH - 2);

  // Extended biscuit-and-frosting castle curtain wall on wide screens
  if (keepLeft > battleLeft + 2) {
    const wallStart = battleLeft - 4;
    const wallW = keepLeft - wallStart + 2;
    const wallGrad = ctx.createLinearGradient(wallStart, bridgeTop, wallStart, deckBottom);
    wallGrad.addColorStop(0, '#f5c289');
    wallGrad.addColorStop(1, '#d99352');
    ctx.fillStyle = wallGrad;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.2;
    ctx.fillRect(wallStart, bridgeTop + 12, wallW, keepH - 12);
    ctx.strokeRect(wallStart, bridgeTop + 12, wallW, keepH - 12);

    ctx.fillStyle = PALETTE.icingWhite;
    for (let bx = wallStart + 6; bx < keepLeft - 14; bx += 24) {
      ctx.beginPath();
      ctx.roundRect(bx, bridgeTop + 2, 15, 11, 4);
      ctx.fill();
      ctx.stroke();
    }
    for (let wx = wallStart + 18; wx < keepLeft - 24; wx += 54) {
      ctx.fillStyle = '#5c331c';
      ctx.beginPath();
      ctx.roundRect(wx, bridgeTop + 42, 18, 28, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 214, 102, 0.72)';
      ctx.beginPath();
      ctx.roundRect(wx + 3, bridgeTop + 45, 12, 22, 6);
      ctx.fill();
    }
  }

  // Main Candy Castle Gatehouse Keep with warm 3D side shading
  const keepGrad = ctx.createLinearGradient(keepLeft, 0, castleFrontX, 0);
  keepGrad.addColorStop(0, '#f4be82');
  keepGrad.addColorStop(0.6, '#e8a864');
  keepGrad.addColorStop(1, '#c87e42');
  ctx.fillStyle = keepGrad;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.roundRect(keepLeft, bridgeTop, keepW, keepH, [6, 6, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Wafer horizontal & staggered vertical brick texture inside keep
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(keepLeft + 2, bridgeTop + 2, keepW - 4, keepH - 4, 4);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
  ctx.lineWidth = 1.2;
  let row = 0;
  for (let y = bridgeTop + 16; y < deckBottom; y += 16) {
    ctx.beginPath();
    ctx.moveTo(keepLeft, y);
    ctx.lineTo(castleFrontX, y);
    ctx.stroke();
    const vx = keepLeft + (row % 2 === 0 ? 14 : 24);
    if (vx < castleFrontX - 8) {
      ctx.beginPath();
      ctx.moveTo(vx, y - 16);
      ctx.lineTo(vx, y);
      ctx.stroke();
    }
    row++;
  }
  ctx.restore();

  // Shadow directly under frosting battlements
  ctx.fillStyle = 'rgba(59, 23, 50, 0.18)';
  ctx.fillRect(keepLeft + 2, bridgeTop + 2, keepW - 8, 5);

  // Whipped cream frosting eaves & battlements along top of keep
  ctx.fillStyle = PALETTE.icingWhite;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.9;
  const battStep = (keepW - 6) / 3;
  for (let i = 0; i < 3; i++) {
    const mx = keepLeft + 2 + i * battStep;
    ctx.beginPath();
    ctx.roundRect(mx, bridgeTop - 7, Math.max(7, battStep - 2), 9.5, 3.5);
    ctx.fill();
    ctx.stroke();
  }

  // Pink strawberry cupola dome + specular highlight
  const turretCx = keepLeft + keepW * 0.44;
  ctx.fillStyle = PALETTE.strawberryAccent;
  ctx.beginPath();
  ctx.moveTo(turretCx - 11, bridgeTop - 5);
  ctx.quadraticCurveTo(turretCx, bridgeTop - 17, turretCx + 11, bridgeTop - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(turretCx - 3, bridgeTop - 9, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Candy-cane flanking tower trim on right edge of castle
  const trimW = 7;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(castleFrontX - trimW, bridgeTop + 4, trimW, keepH - 6, 3.5);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(castleFrontX - trimW, bridgeTop + 4, trimW, keepH - 6, 3.5);
  ctx.clip();
  ctx.fillStyle = '#ff4f9a';
  for (let sy = bridgeTop + 8; sy < deckBottom; sy += 15) {
    ctx.fillRect(castleFrontX - trimW, sy, trimW, 6);
  }
  ctx.restore();

  // Warm sugar-crystal rose window
  const towerCenterX = keepLeft + (keepW - trimW) * 0.5;
  ctx.fillStyle = PALETTE.goldHighlight;
  ctx.beginPath();
  ctx.arc(towerCenterX, bridgeTop + 34, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff85b3';
  ctx.beginPath();
  ctx.arc(towerCenterX, bridgeTop + 34, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.icingWhite;
  ctx.beginPath();
  ctx.arc(towerCenterX - 1.3, bridgeTop + 32.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Recessed chocolate castle gate arch + warm hearth glow
  const gateW = Math.min(19, Math.max(13, keepW - trimW - 7));
  const gateX = towerCenterX - gateW / 2;
  ctx.fillStyle = '#472512';
  ctx.beginPath();
  ctx.roundRect(gateX, deckBottom - 58, gateW, 58, [gateW * 0.5, gateW * 0.5, 0, 0]);
  ctx.fill();
  ctx.stroke();

  const doorGlow = ctx.createRadialGradient(
    towerCenterX,
    deckBottom - 26,
    1,
    towerCenterX,
    deckBottom - 26,
    gateW * 0.65
  );
  doorGlow.addColorStop(0, 'rgba(255, 200, 87, 0.55)');
  doorGlow.addColorStop(1, 'rgba(255, 200, 87, 0)');
  ctx.fillStyle = doorGlow;
  ctx.beginPath();
  ctx.roundRect(gateX + 2, deckBottom - 54, gateW - 4, 52, [gateW * 0.4, gateW * 0.4, 0, 0]);
  ctx.fill();

  ctx.fillStyle = PALETTE.goldHighlight;
  ctx.beginPath();
  ctx.arc(gateX + gateW * 0.72, deckBottom - 24, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderCandyCastleDynamic(
  ctx: CanvasRenderingContext2D,
  battleLeft: number,
  castleFrontX: number,
  view: SceneRenderView
): void {
  const keepLeft = Math.max(battleLeft + 2, castleFrontX - 44);
  const keepW = Math.max(30, castleFrontX - keepLeft);
  const bridgeTop = BALANCE.BATTLE_LANE_TOP;
  const deckBottom = BALANCE.BATTLE_LANE_BOTTOM - 14;
  const turretCx = keepLeft + keepW * 0.44;
  const towerCenterX = keepLeft + (keepW - 7) * 0.5;

  const wave = Math.sin(view.simTime * 5) * 1.5;
  ctx.fillStyle = PALETTE.goldHighlight;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(turretCx, bridgeTop - 13);
  ctx.lineTo(turretCx + 11, bridgeTop - 9.5 + wave);
  ctx.lineTo(turretCx, bridgeTop - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (view.screenState === 'playing') {
    const castleNorm = Math.max(0, Math.min(1, view.castleHp / Math.max(1, view.castleMaxHp)));
    const barW = Math.max(22, keepW - 8);
    const barX = keepLeft + 4;
    const barY = deckBottom - 10;
    ctx.fillStyle = 'rgba(36, 13, 30, 0.82)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = castleNorm > 0.5 ? PALETTE.mintAccent : castleNorm > 0.25 ? '#fbbf24' : '#ef4444';
    if (castleNorm > 0) {
      ctx.beginPath();
      ctx.roundRect(barX + 1, barY + 1, Math.max(3, (barW - 2) * castleNorm), 3.5, 2);
      ctx.fill();
    }

    if (view.stage.objectiveKind === 'charge_oven') {
      const ovenNorm = Math.max(0, Math.min(1, view.ovenCharge / 100));
      const ovenX = view.ultimateUnlocked ? castleFrontX - 7 : towerCenterX;
      ctx.fillStyle = PALETTE.outlineInk;
      ctx.beginPath();
      ctx.arc(ovenX, bridgeTop + 60, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ovenNorm >= 0.8 ? PALETTE.goldHighlight : '#fb923c';
      ctx.beginPath();
      ctx.arc(ovenX, bridgeTop + 60, 3.8 * Math.max(0.25, ovenNorm), 0, Math.PI * 2);
      ctx.fill();
    }

    if (view.ultimateUnlocked) {
      const thermo = getUltimateThermometerRect(view.heroX, battleLeft);
      const crest = getUltimateCrestPos(view.heroX, battleLeft);
      const tempNorm = Math.max(0, Math.min(1, view.ultimateTempNorm));
      const isReady = view.ultimateReady;
      const pulse = isReady ? 0.9 + Math.sin(view.simTime * 7.2) * 0.1 : 1;
      const tubeH = Math.max(10, thermo.bottomY - thermo.topY);
      const halfW = thermo.width / 2;

      ctx.save();

      // Warm outer halo when near max or ready
      if (tempNorm >= 0.65 || isReady) {
        const haloAlpha = isReady
          ? 0.28 + Math.sin(view.simTime * 6.5) * 0.14
          : (tempNorm - 0.65) * 0.45;
        ctx.fillStyle = isReady
          ? `rgba(255, 214, 59, ${haloAlpha.toFixed(3)})`
          : `rgba(255, 71, 155, ${haloAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(thermo.x - halfW - 5, thermo.topY - 6, thermo.width + 10, tubeH + thermo.bulbRadius * 2 + 12, 12);
        ctx.fill();
      }

      // Outer glass casing (tube + bulb)
      ctx.fillStyle = 'rgba(32, 11, 18, 0.88)';
      ctx.strokeStyle = isReady ? PALETTE.goldHighlight : PALETTE.outlineInk;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(thermo.x - halfW - 2, thermo.topY - 2, thermo.width + 4, tubeH + 14, 7);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(thermo.x, thermo.bulbCy, thermo.bulbRadius + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Liquid color ramp based on temperature
      const liquidGrad = ctx.createLinearGradient(0, thermo.bulbCy + thermo.bulbRadius, 0, thermo.topY);
      if (isReady) {
        liquidGrad.addColorStop(0, '#ff479b');
        liquidGrad.addColorStop(0.45, '#ff9d2e');
        liquidGrad.addColorStop(1, '#fff7b8');
      } else if (tempNorm >= 0.7) {
        liquidGrad.addColorStop(0, '#be123c');
        liquidGrad.addColorStop(0.55, '#ff479b');
        liquidGrad.addColorStop(1, '#ffd166');
      } else if (tempNorm >= 0.35) {
        liquidGrad.addColorStop(0, '#c2410c');
        liquidGrad.addColorStop(1, '#fbbf24');
      } else {
        liquidGrad.addColorStop(0, '#b45309');
        liquidGrad.addColorStop(1, '#fcd34d');
      }

      // Bulb liquid fill
      ctx.fillStyle = liquidGrad;
      ctx.beginPath();
      ctx.arc(thermo.x, thermo.bulbCy, thermo.bulbRadius - 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Rising mercury column
      if (tempNorm > 0.01) {
        const fillH = Math.max(4, tubeH * tempNorm);
        const fillTopY = thermo.bottomY - fillH;
        ctx.fillStyle = liquidGrad;
        ctx.beginPath();
        ctx.roundRect(thermo.x - halfW + 1.2, fillTopY, thermo.width - 2.4, fillH + 10, 4);
        ctx.fill();

        // Boiling shimmer bubbles inside heated column
        if (tempNorm >= 0.35 && !view.reduceMotion) {
          ctx.fillStyle = 'rgba(255, 255, 240, 0.7)';
          const bubbleCount = isReady ? 4 : 2;
          for (let b = 0; b < bubbleCount; b++) {
            const phase = (view.simTime * (isReady ? 1.8 : 0.95) + b * 0.31) % 1;
            const by = thermo.bottomY - phase * fillH;
            const bx = thermo.x + Math.sin(view.simTime * 5 + b * 2.1) * 1.8;
            ctx.beginPath();
            ctx.arc(bx, by, isReady ? 1.8 : 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Graduation tick marks (25%, 50%, 75%)
      ctx.strokeStyle = 'rgba(255, 248, 238, 0.65)';
      ctx.lineWidth = 1.2;
      for (const mark of [0.25, 0.5, 0.75]) {
        const my = Math.round(thermo.bottomY - tubeH * mark) + 0.5;
        ctx.beginPath();
        ctx.moveTo(thermo.x - halfW + 0.5, my);
        ctx.lineTo(thermo.x - 1, my);
        ctx.stroke();
      }

      // Glass gloss streak on tube and bulb
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(thermo.x + halfW - 2.2, thermo.topY + 4);
      ctx.lineTo(thermo.x + halfW - 2.2, thermo.bottomY - 4);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(thermo.x - 3.2, thermo.bulbCy - 3.2, 2.6, 0, Math.PI * 2);
      ctx.fill();

      // Percent label tucked cleanly below the bulb above HP bar
      const pctText = isReady ? 'MAX!' : `${Math.round(tempNorm * 100)}%`;
      ctx.font = '800 8.5px "Fredoka", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 2.6;
      ctx.strokeText(pctText, thermo.x, thermo.bulbCy + thermo.bulbRadius + 9);
      ctx.fillStyle = isReady ? '#ffd63b' : '#fff7ed';
      ctx.fillText(pctText, thermo.x, thermo.bulbCy + thermo.bulbRadius + 9);

      // Crown star crest at top of thermometer (dimmed while heating, glowing gold at 100%)
      ctx.translate(crest.x, crest.y);
      if (isReady) {
        ctx.fillStyle = 'rgba(255, 214, 59, 0.36)';
        ctx.beginPath();
        ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isReady ? PALETTE.goldHighlight : '#785a4d';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const outer = isReady ? 12.5 : 8.5;
        const inner = isReady ? 5.6 : 4.0;
        const rad = (i % 2 === 0 ? outer : inner) * pulse;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (isReady) {
        ctx.fillStyle = '#fff5f8';
        ctx.beginPath();
        ctx.arc(-2.5, -2.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function renderVeggiePortal(
  ctx: CanvasRenderingContext2D,
  battleRight: number,
  view: SceneRenderView
): void {
  const portalW = 38;
  const portalLeft = battleRight - portalW;
  const bridgeTop = BALANCE.BATTLE_LANE_TOP;
  const deckBottom = BALANCE.BATTLE_LANE_BOTTOM - 14;
  const portalH = deckBottom - bridgeTop;
  const cx = portalLeft + portalW / 2;
  const cy = bridgeTop + portalH / 2;
  const isPortalObjective = view.screenState === 'playing' && view.stage.objectiveKind === 'seal_portal';

  ctx.save();

  // Soft spore & ground shadow extending onto right end of lanes
  const pShadow = ctx.createLinearGradient(portalLeft - 18, 0, portalLeft + 4, 0);
  pShadow.addColorStop(0, 'rgba(20, 40, 12, 0)');
  pShadow.addColorStop(1, 'rgba(20, 40, 12, 0.24)');
  ctx.fillStyle = pShadow;
  ctx.fillRect(portalLeft - 18, bridgeTop + 2, 22, portalH - 2);

  // Dark-bark & thorny vine portal pillars framing enemy spawn
  const barkGrad = ctx.createLinearGradient(portalLeft + 3, 0, battleRight, 0);
  barkGrad.addColorStop(0, view.portalHitFlash > 0 ? '#fce7f3' : '#57402a');
  barkGrad.addColorStop(0.55, view.portalHitFlash > 0 ? '#fce7f3' : '#3f2e1e');
  barkGrad.addColorStop(1, '#261b11');
  ctx.fillStyle = barkGrad;
  ctx.strokeStyle = isPortalObjective ? '#a3e635' : '#1b2410';
  ctx.lineWidth = isPortalObjective ? 2.8 : 2.4;
  ctx.beginPath();
  ctx.roundRect(portalLeft + 3, bridgeTop - 4, portalW - 3, portalH + 4, [10, 4, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(24, 16, 8, 0.45)';
  ctx.lineWidth = 1.4;
  for (let by = bridgeTop + 24; by < deckBottom - 24; by += 36) {
    ctx.beginPath();
    ctx.moveTo(portalLeft + 5, by);
    ctx.quadraticCurveTo(portalLeft + 10, by + 6, portalLeft + 6, by + 13);
    ctx.stroke();
  }

  // Swirling bitter-emerald spore portal interior
  const pulse = 0.85 + Math.sin(view.simTime * 4) * 0.15;
  const vortexGrad = ctx.createRadialGradient(cx + 1, cy, 2, cx + 1, cy, portalH * 0.46);
  if (view.portalHitFlash > 0) {
    vortexGrad.addColorStop(0, PALETTE.icingWhite);
    vortexGrad.addColorStop(1, PALETTE.strawberryAccent);
  } else if (isPortalObjective) {
    vortexGrad.addColorStop(0, '#f472b6');
    vortexGrad.addColorStop(0.55, '#6b21a8');
    vortexGrad.addColorStop(1, '#1e1b4b');
  } else {
    vortexGrad.addColorStop(0, '#bef264');
    vortexGrad.addColorStop(0.45, '#15803d');
    vortexGrad.addColorStop(1, '#052e16');
  }
  ctx.fillStyle = vortexGrad;
  ctx.strokeStyle = '#1b2410';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(portalLeft + 8, bridgeTop + 10, portalW - 12, portalH - 14, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPortalObjective
    ? `rgba(255, 214, 59, ${0.32 * pulse})`
    : `rgba(190, 242, 100, ${0.34 * pulse})`;
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy, 8.5 * pulse, portalH * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isPortalObjective ? PALETTE.goldHighlight : '#d9f99d';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy, 6.2, portalH * 0.25, 0, view.simTime * 2.2, view.simTime * 2.2 + Math.PI * 1.25);
  ctx.stroke();

  ctx.strokeStyle = isPortalObjective ? '#ff85b3' : '#4ade80';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy, 3.6, portalH * 0.14, 0, -view.simTime * 2.8, -view.simTime * 2.8 + Math.PI * 1.1);
  ctx.stroke();

  ctx.fillStyle = isPortalObjective ? PALETTE.goldHighlight : '#bef264';
  for (let si = 0; si < 3; si++) {
    const phase = (view.simTime * 0.9 + si * 0.34) % 1;
    const sx = portalLeft + 6 - phase * 14;
    const sy = cy + Math.sin(view.simTime * 3 + si * 2.1) * 56 + (si - 1) * 28;
    ctx.globalAlpha = (1 - phase) * 0.75;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = '#1b2410';
  ctx.lineWidth = 2;
  for (const [ox, oy, r, col] of [
    [-9, -4, 8.5, '#365314'],
    [13, -4, 8.5, '#365314'],
    [2, -8, 10.8, '#4d7c0f'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx + ox, bridgeTop + oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = isPortalObjective ? PALETTE.goldHighlight : '#bef264';
  ctx.beginPath();
  ctx.arc(cx + 2, bridgeTop - 8, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isPortalObjective && view.portalMaxHp > 0) {
    const hpNorm = Math.max(0, Math.min(1, view.portalHp / view.portalMaxHp));
    const bw = 32;
    const bx = cx - bw / 2 + 1;
    const by = deckBottom - 11;
    ctx.fillStyle = 'rgba(20, 10, 20, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 6, 3);
    ctx.fill();
    ctx.fillStyle = hpNorm > 0.4 ? '#a3e635' : '#ff4f9a';
    if (hpNorm > 0) {
      ctx.beginPath();
      ctx.roundRect(bx + 1, by + 1, Math.max(3, (bw - 2) * hpNorm), 4, 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function renderBgCandies(ctx: CanvasRenderingContext2D, view: SceneRenderView): void {
  const suffix = view.colorblindMode ? 'cb' : 'std';
  for (const c of view.bgCandies) {
    const sprite = view.candySprites.get(`${c.candyId}_${suffix}`);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = 0.65;
    if (sprite) {
      const drawSize = c.radius * 2.1;
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderDangerLine(ctx: CanvasRenderingContext2D, view: SceneRenderView): void {
  const dangerX = view.dangerLineX;
  const danger = view.enemies.some((e) => e.active && !e.dying && e.x <= dangerX + 26);
  if (!danger) return;
  const pulse = 0.35 + 0.45 * Math.abs(Math.sin(view.simTime * 8));
  ctx.save();
  ctx.strokeStyle = `rgba(255, 52, 92, ${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(dangerX, BALANCE.BATTLE_LANE_TOP + 6);
  ctx.lineTo(dangerX, BALANCE.BATTLE_LANE_BOTTOM - 16);
  ctx.stroke();
  ctx.restore();
}

function drawTouchCursorCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pulse: number,
  color = '#ffd63b'
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.35 + (1 - pulse) * 0.5;
  ctx.beginPath();
  ctx.arc(x, y, 12 + pulse * 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.95;
  ctx.fillStyle = color;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 2.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGuideTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accent = '#ffd63b'
): void {
  ctx.save();
  ctx.font = '800 15px "Baloo 2", sans-serif';
  const tw = ctx.measureText(text).width + 22;
  const rx = x - tw / 2;
  const ry = y - 14;
  ctx.fillStyle = 'rgba(36, 13, 30, 0.92)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, tw, 28, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5f8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

export function renderOnboardingVisualGuide(
  ctx: CanvasRenderingContext2D,
  guide: OnboardingGuideRenderView
): void {
  const t = guide.reduceMotion ? 0.35 : guide.simTime;
  const pulse = guide.reduceMotion ? 0.3 : (t * 1.15) % 1;
  const sway = guide.reduceMotion ? 0 : Math.sin(t * 3.1);

  ctx.save();

  if (guide.step === 'aim_cannon') {
    // Highlight chamber multiplier path + animated horizontal swipe cursor under cannon
    ctx.strokeStyle = 'rgba(255, 214, 59, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.roundRect(226, 512, 168, 128, 14);
    ctx.stroke();
    ctx.setLineDash([]);

    const dragX = guide.cannonX + sway * 54;
    const dragY = BALANCE.CANNON_Y + 42;
    ctx.strokeStyle = 'rgba(255, 214, 59, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(guide.cannonX - 58, dragY);
    ctx.lineTo(guide.cannonX + 58, dragY);
    ctx.stroke();
    drawTouchCursorCircle(ctx, dragX, dragY, pulse, '#ffd63b');
    drawGuideTag(ctx, guide.cannonX, dragY + 28, '◄ Arraste para mirar ►', '#ffd63b');
  } else if (guide.step === 'watch_straws') {
    // Highlight straw intake mouth and upward candy flow chevrons
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(guide.strawMouthX, guide.strawMouthY, 24 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 3; i++) {
      const flow = ((t * 0.9 + i * 0.33) % 1);
      const ax = guide.strawMouthX + (guide.heroX - guide.strawMouthX) * flow * 0.45;
      const ay = guide.strawMouthY - flow * 150;
      ctx.save();
      ctx.globalAlpha = 1 - flow * 0.65;
      ctx.strokeStyle = '#67e8d6';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax - 7, ay + 6);
      ctx.lineTo(ax, ay - 2);
      ctx.lineTo(ax + 7, ay + 6);
      ctx.stroke();
      ctx.restore();
    }
    drawGuideTag(ctx, guide.strawMouthX, guide.strawMouthY + 34, '▲ Doces sobem pelos dutos', '#38bdf8');
  } else if (guide.step === 'move_hero') {
    const laneYs = getActiveLaneYs(guide.laneCount);
    const curLane = nearestLaneIndex(guide.heroY, laneYs);
    const targetLane = laneYs.length > 1 ? (curLane === 0 ? 1 : 0) : 0;
    const targetY = laneYs[targetLane] ?? guide.heroY;
    const tapX = guide.heroX + 122;

    if (laneYs.length > 1) {
      ctx.strokeStyle = 'rgba(255, 214, 59, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.roundRect(guide.heroX + 36, targetY - 40, 220, 80, 14);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawTouchCursorCircle(ctx, tapX, targetY, pulse, '#ffd63b');
    drawGuideTag(
      ctx,
      tapX + 8,
      targetY - 28,
      guide.heroControlMode === 'manual' ? 'Toque: mover ou atirar' : 'Toque na faixa p/ mover',
      '#ffd63b'
    );
  } else if (guide.step === 'explore_modes') {
    // Highlight Jujuba herself with tap ripple
    ctx.strokeStyle = 'rgba(255, 79, 154, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(guide.heroX, guide.heroY, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawTouchCursorCircle(ctx, guide.heroX + 6, guide.heroY + 6, pulse, '#ff4f9a');
    drawGuideTag(ctx, Math.max(guide.battleLeft + 88, guide.heroX + 56), guide.heroY - 48, 'Toque na Jujuba: Auto / Assist. / Manual', '#ff4f9a');
  } else if (guide.step === 'two_finger_gestures') {
    // Two-finger drag animation in chamber for Cannon Auto/Manual
    const centerX = 310 + sway * 48;
    const centerY = 665;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(246, centerY);
    ctx.lineTo(374, centerY);
    ctx.stroke();

    drawTouchCursorCircle(ctx, centerX - 18, centerY, pulse, '#38bdf8');
    drawTouchCursorCircle(ctx, centerX + 18, centerY, pulse, '#38bdf8');
    drawGuideTag(ctx, 310, centerY + 34, '2 dedos + arraste: Canhão Auto/Manual', '#38bdf8');

    // Star crest tap cue (for Ultimate ONLY when unlocked and ready)
    if (guide.ultimateReady) {
      const crest = getUltimateCrestPos(guide.heroX, guide.battleLeft);
      drawTouchCursorCircle(ctx, crest.x, crest.y, pulse, '#ffd63b');
      drawGuideTag(
        ctx,
        Math.max(guide.battleLeft + 105, crest.x + 86),
        crest.y + 30,
        '2 dedos ou ★: Chuva de Estrelas',
        '#ffd63b'
      );
    }
  }

  ctx.restore();
}

function wrapSpeechLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxLineWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxLineWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderBattleSpeechBubble(
  ctx: CanvasRenderingContext2D,
  speech: BattleSpeechRenderView,
  sceneView: SceneRenderView,
  heroX: number,
  heroY: number
): void {
  if (!speech.text) return;

  const isHero = speech.speaker === 'hero';
  const activeEnemies = sceneView.enemies.filter((e) => e.active && !e.dying);
  const laneYs = getActiveLaneYs(getStageLaneCount(sceneView.stage));
  const defaultEnemyY = laneYs[0] ?? BALANCE.HERO_Y;

  let targetX = sceneView.enemySpawnX - 44;
  let targetTopY = defaultEnemyY - 26;

  if (isHero) {
    targetX = heroX + 14;
    targetTopY = heroY - 38;
  } else if (speech.speaker.startsWith('boss_')) {
    const boss = activeEnemies.find((e) => e.kind === 'boss');
    if (boss) {
      targetX = Math.min(sceneView.battleRight - 24, boss.x);
      targetTopY = boss.y - boss.radius - 10;
    } else {
      targetX = sceneView.enemySpawnX - 48;
      targetTopY = defaultEnemyY - 38;
    }
  } else {
    const sameKind = activeEnemies.filter((e) => e.kind === speech.speaker);
    const pool = sameKind.length > 0 ? sameKind : activeEnemies;
    if (pool.length > 0) {
      const preferredX = (heroX + sceneView.enemySpawnX) * 0.58;
      let chosen = pool[0];
      let bestDist = Math.abs(chosen.x - preferredX);
      for (const candidate of pool) {
        if (candidate.x <= sceneView.battleRight - 14) {
          const dist = Math.abs(candidate.x - preferredX);
          if (dist < bestDist || chosen.x > sceneView.battleRight - 14) {
            chosen = candidate;
            bestDist = dist;
          }
        }
      }
      targetX = Math.max(heroX + 46, Math.min(sceneView.battleRight - 24, chosen.x));
      targetTopY = chosen.y - chosen.radius - 8;
    }
  }

  ctx.save();
  ctx.font = '800 13.5px "Baloo 2", sans-serif';
  const spanW = Math.max(220, sceneView.battleRight - sceneView.battleLeft);
  const maxTextW = Math.min(238, Math.max(156, spanW * 0.44));
  const lines = wrapSpeechLines(ctx, `“${speech.text}”`, maxTextW);
  let longestLineW = 0;
  for (const line of lines) {
    longestLineW = Math.max(longestLineW, ctx.measureText(line).width);
  }

  const padX = 12;
  const padY = 8;
  const lineH = 17;
  const bw = Math.min(maxTextW + padX * 2, Math.max(100, longestLineW + padX * 2));
  const bh = lines.length * lineH + padY * 2;
  const tailH = 9;

  const minBx = sceneView.battleLeft + 10;
  const maxBx = sceneView.battleRight - bw - 10;
  const preferredBx = isHero ? targetX - 18 : targetX - bw * 0.55;
  const bx = Math.max(minBx, Math.min(maxBx, preferredBx));

  let by = targetTopY - tailH - bh;
  let tailAtTop = false;
  if (by < 14) {
    const belowY = targetTopY + 54;
    if (belowY + bh <= BALANCE.BATTLE_LANE_BOTTOM + 8) {
      by = belowY;
      tailAtTop = true;
    } else {
      by = 14;
    }
  }

  const tipX = Math.max(bx + 16, Math.min(bx + bw - 16, targetX));
  const tailBaseY = tailAtTop ? by : by + bh;
  const tailTipY = tailAtTop ? by - tailH : by + bh + tailH;

  const useDark = speech.isDarkTone && !isHero;
  const bg = useDark ? 'rgba(36, 13, 30, 0.95)' : 'rgba(255, 255, 255, 0.97)';
  const stroke = useDark ? '#bef264' : PALETTE.outlineInk;
  const textCol = useDark ? '#fff5f8' : PALETTE.outlineInk;

  // Soft drop shadow
  ctx.fillStyle = 'rgba(24, 8, 20, 0.22)';
  ctx.beginPath();
  ctx.roundRect(bx + 2, by + 3, bw, bh, 12);
  ctx.fill();

  // Comic speech bubble box
  ctx.fillStyle = bg;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 12);
  ctx.fill();
  ctx.stroke();

  // Seamless directional speech tail pointing to speaker sprite
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(tipX - 6, tailBaseY - (tailAtTop ? -1 : 1));
  ctx.lineTo(tipX, tailTipY);
  ctx.lineTo(tipX + 6, tailBaseY - (tailAtTop ? -1 : 1));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tipX - 6, tailBaseY);
  ctx.lineTo(tipX, tailTipY);
  ctx.lineTo(tipX + 6, tailBaseY);
  ctx.stroke();

  // Text lines
  ctx.fillStyle = textCol;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], bx + padX, by + padY + i * lineH);
  }

  ctx.restore();
}
