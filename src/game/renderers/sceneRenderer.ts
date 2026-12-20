import { BALANCE } from '../balance';
import {
  BATTLE_ISO,
  battleToScreen,
  getActiveLaneYs,
  getIsoLaneTerraceMetrics,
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

function isoQuadPath(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  yBack: number,
  yFront: number
): void {
  const tl = battleToScreen(x0, yBack);
  const tr = battleToScreen(x1, yBack);
  const br = battleToScreen(x1, yFront);
  const bl = battleToScreen(x0, yFront);
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
}

function renderIsoUnderCliff(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  yFront: number,
  floorBottomY: number,
  worldId: number
): void {
  const bl = battleToScreen(x0, yFront);
  const br = battleToScreen(x1, yFront);
  const bridgeTheme = WORLD_WORKSHOP_THEMES[worldId] ?? WORLD_WORKSHOP_THEMES[1];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bl.x - 18, bl.y);
  ctx.lineTo(br.x + 28, br.y);
  ctx.lineTo(br.x + 28, floorBottomY);
  ctx.lineTo(bl.x - 18, floorBottomY);
  ctx.closePath();
  const cliffGrad = ctx.createLinearGradient(0, Math.min(bl.y, br.y), 0, floorBottomY);
  cliffGrad.addColorStop(0, '#9a6035');
  cliffGrad.addColorStop(0.32, '#7d4a26');
  cliffGrad.addColorStop(0.7, '#5c3318');
  cliffGrad.addColorStop(1, bridgeTheme.cabinetBottom);
  ctx.fillStyle = cliffGrad;
  ctx.fill();
  ctx.clip();

  // Horizontal earth strata following the road slope
  ctx.strokeStyle = 'rgba(42, 20, 8, 0.34)';
  ctx.lineWidth = 2.2;
  for (let band = 1; band <= 4; band++) {
    const offY = band * 26;
    ctx.beginPath();
    ctx.moveTo(bl.x - 20, bl.y + offY);
    ctx.quadraticCurveTo(
      (bl.x + br.x) * 0.5,
      (bl.y + br.y) * 0.5 + offY + (band % 2 === 0 ? 5 : -4),
      br.x + 30,
      br.y + offY
    );
    ctx.stroke();
  }

  // Embedded rounded stones & pebbles inside cliff face
  const stoneSpan = Math.max(80, x1 - x0);
  const steps = Math.max(6, Math.floor(stoneSpan / 62));
  for (let i = 0; i <= steps; i++) {
    const sx = x0 + (stoneSpan * i) / steps + Math.sin(i * 3.7) * 14;
    const sp = battleToScreen(sx, yFront);
    const depth = 20 + ((i * 29) % 72);
    const sy = sp.y + depth;
    if (sy > floorBottomY - 6) continue;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 94, 58, 0.52)' : 'rgba(62, 34, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(sp.x, sy, 10 + (i % 4) * 3, 5 + (i % 3) * 1.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft cast shadow just under bottom lane lip
  ctx.strokeStyle = 'rgba(28, 12, 6, 0.52)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(bl.x - 18, bl.y + 3);
  ctx.lineTo(br.x + 28, br.y + 3);
  ctx.stroke();
  ctx.restore();
}

function renderIsoLaneCliffFace(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  yFront: number,
  cliffH: number,
  laneIdx: number,
  worldId: number
): void {
  const tl = battleToScreen(x0, yFront);
  const tr = battleToScreen(x1, yFront);
  const isFrontLane = worldId >= 1;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(tr.x, tr.y + cliffH);
  ctx.lineTo(tl.x, tl.y + cliffH);
  ctx.closePath();

  const faceGrad = ctx.createLinearGradient(0, Math.min(tl.y, tr.y), 0, Math.max(tl.y, tr.y) + cliffH);
  faceGrad.addColorStop(0, '#b57b4a');
  faceGrad.addColorStop(0.28, '#935c33');
  faceGrad.addColorStop(1, '#64381c');
  ctx.fillStyle = faceGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Vertical soil ribs / wafer cracks giving crisp 3D terrace height
  ctx.strokeStyle = 'rgba(46, 22, 10, 0.34)';
  ctx.lineWidth = 1.6;
  const crackStep = 34;
  for (let cx = Math.floor(x0 / crackStep) * crackStep; cx <= x1 + crackStep; cx += crackStep) {
    const top = battleToScreen(cx, yFront);
    const wave = Math.sin(cx * 0.08 + laneIdx * 1.9) * 3.5;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y + 2);
    ctx.lineTo(top.x + wave, top.y + cliffH - 1);
    ctx.stroke();

    if (isFrontLane && Math.abs(Math.round(cx / crackStep) + laneIdx) % 2 === 0) {
      ctx.fillStyle = 'rgba(214, 152, 92, 0.24)';
      ctx.fillRect(top.x + 2, top.y + 5, 10, cliffH * 0.45);
    }
  }

  // Dark overhanging shadow line directly beneath terrace deck lip
  ctx.strokeStyle = 'rgba(42, 18, 8, 0.45)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y + 2);
  ctx.lineTo(tr.x, tr.y + 2);
  ctx.stroke();

  // Mid strata seam
  ctx.strokeStyle = 'rgba(48, 22, 10, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y + cliffH * 0.56);
  ctx.lineTo(tr.x, tr.y + cliffH * 0.56);
  ctx.stroke();

  ctx.restore();

  // Clean crisp ink rim along top overhang & bottom crease
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y + cliffH);
  ctx.lineTo(tr.x, tr.y + cliffH);
  ctx.stroke();

  ctx.restore();
}

function renderIsoLaneDeck(
  ctx: CanvasRenderingContext2D,
  laneIdx: number,
  themeIdx: number,
  x0: number,
  x1: number,
  yBack: number,
  yFront: number,
  worldId: number,
  worldGroundColor: string
): void {
  const th = BRIDGE_LANE_THEMES[themeIdx] ?? BRIDGE_LANE_THEMES[1];
  const rowSplits = 3;
  const tileWidths = [46, 58, 52, 48, 54] as const;

  ctx.save();
  isoQuadPath(ctx, x0, x1, yBack, yFront);
  ctx.fillStyle = th.grout;
  ctx.fill();
  ctx.clip();

  const laneSpanY = yFront - yBack;
  const rowStep = laneSpanY / rowSplits;

  for (let row = 0; row < rowSplits; row++) {
    const rBack = yBack + row * rowStep + 1;
    const rFront = yBack + (row + 1) * rowStep - 1.5;
    const stagger = ((row + laneIdx) % 2) * 24;
    let bx = x0 - stagger - 18;
    let col = 0;

    while (bx < x1 + 24) {
      const hash = Math.abs((col * 17 + row * 31 + laneIdx * 13) | 0);
      const bw = tileWidths[hash % tileWidths.length] - 2.5;
      const fillCol = th.tiles[hash % th.tiles.length];

      const p0 = battleToScreen(bx, rBack);
      const p1 = battleToScreen(bx + bw, rBack);
      const p2 = battleToScreen(bx + bw, rFront);
      const p3 = battleToScreen(bx, rFront);

      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();

      // Top icing highlight along angled rear tile edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p0.x + 1, p0.y + 1.5);
      ctx.lineTo(p1.x - 1, p1.y + 1.5);
      ctx.stroke();

      // Subtle wafer border
      ctx.strokeStyle = 'rgba(110, 48, 56, 0.24)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.stroke();

      if (hash % 7 === 2) {
        const center = battleToScreen(bx + bw * 0.5, (rBack + rFront) * 0.5);
        ctx.fillStyle = th.sprinkle;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y, 4.5, 2.5, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd63b';
        ctx.beginPath();
        ctx.arc(center.x, center.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      bx += bw + 3;
      col++;
    }
  }

  if (worldId > 1) {
    ctx.fillStyle = worldGroundColor;
    ctx.globalAlpha = 0.09;
    isoQuadPath(ctx, x0, x1, yBack, yFront);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Front wafer bevel highlight right before cliff drop
  const fl = battleToScreen(x0, yFront - 4);
  const fr = battleToScreen(x1, yFront - 4);
  ctx.strokeStyle = 'rgba(255, 245, 232, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fl.x, fl.y);
  ctx.lineTo(fr.x, fr.y);
  ctx.stroke();

  ctx.restore();

  // Crisp ink border along rear edge of road terrace
  const bl = battleToScreen(x0, yBack);
  const br = battleToScreen(x1, yBack);
  ctx.strokeStyle = 'rgba(72, 30, 26, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(br.x, br.y);
  ctx.stroke();
}

function renderIsoCreepingTurf(
  ctx: CanvasRenderingContext2D,
  laneIdx: number,
  x0: number,
  x1: number,
  yBack: number,
  yFront: number,
  heroSafeX: number,
  portalEntryX: number,
  laneTaintFrontX: number,
  screenState: SceneRenderView['screenState']
): void {
  const rawFront =
    screenState === 'playing'
      ? Math.max(heroSafeX, Math.min(portalEntryX, laneTaintFrontX))
      : Math.max(heroSafeX, (x0 + portalEntryX) * 0.48);
  const taintX = Math.min(rawFront, portalEntryX - 18);
  if (portalEntryX - taintX <= 2) return;

  ctx.save();
  isoQuadPath(ctx, x0, x1, yBack, yFront);
  ctx.clip();

  const buildFrontierPath = (xOffset: number) => {
    const tr = battleToScreen(x1 + 20, yBack - 4);
    const br = battleToScreen(x1 + 20, yFront + 4);
    const steps = 8;
    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y);
    for (let i = 0; i <= steps; i++) {
      const ly = yBack + ((yFront - yBack) * i) / steps;
      const wave =
        Math.sin(ly * 0.14 + laneIdx * 2.1) * 8 +
        Math.cos(ly * 0.29 + laneIdx * 1.3) * 4;
      const pt = battleToScreen(taintX + xOffset + wave, ly);
      if (i === 0) ctx.lineTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(br.x, br.y);
    ctx.closePath();
  };

  buildFrontierPath(0);
  const pLeft = battleToScreen(taintX, (yBack + yFront) * 0.5);
  const pRight = battleToScreen(portalEntryX, (yBack + yFront) * 0.5);
  const turfGrad = ctx.createLinearGradient(pLeft.x - 10, pLeft.y, pRight.x, pRight.y);
  turfGrad.addColorStop(0, '#84cc16');
  turfGrad.addColorStop(0.18, '#65a30d');
  turfGrad.addColorStop(0.6, '#4d7c0f');
  turfGrad.addColorStop(1, '#365314');
  ctx.fillStyle = turfGrad;
  ctx.fill();

  // Moss patches aligned to the isometric ground plane
  ctx.save();
  buildFrontierPath(0);
  ctx.clip();
  for (let mx = Math.ceil((taintX + 10) / 56) * 56; mx < x1 + 12; mx += 56) {
    const my = yBack + 14 + (Math.abs(mx * 13 + laneIdx * 29) % Math.max(16, yFront - yBack - 28));
    const mp = battleToScreen(mx, my);
    ctx.fillStyle = 'rgba(190, 242, 100, 0.24)';
    ctx.beginPath();
    ctx.ellipse(mp.x, mp.y, 17, 6.5, -0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  // Upright grass tufts popping out of the tilted meadow
  ctx.strokeStyle = 'rgba(34, 62, 12, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let vx = Math.ceil((taintX + 6) / 38) * 38; vx < x1; vx += 38) {
    const vy = yBack + 14 + (Math.abs(vx * 11 + laneIdx * 23) % Math.max(16, yFront - yBack - 26));
    const vp = battleToScreen(vx, vy);
    ctx.beginPath();
    ctx.moveTo(vp.x - 3, vp.y + 1);
    ctx.lineTo(vp.x - 5, vp.y - 6);
    ctx.moveTo(vp.x, vp.y + 1);
    ctx.lineTo(vp.x + 1, vp.y - 8);
    ctx.moveTo(vp.x + 3, vp.y + 1);
    ctx.lineTo(vp.x + 5, vp.y - 5);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp grass frontier edge
  ctx.strokeStyle = '#365314';
  ctx.lineWidth = 4.6;
  buildFrontierPath(2);
  ctx.stroke();
  ctx.strokeStyle = '#d9f99d';
  ctx.lineWidth = 2.2;
  buildFrontierPath(0);
  ctx.stroke();

  ctx.restore();
}

function renderIsoRopeFence(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  yBorder: number,
  postHeight: number,
  laneSeed: number
): void {
  const span = Math.max(40, x1 - x0);
  const postSpacing = 66;
  const count = Math.max(2, Math.floor(span / postSpacing));
  const posts: { x: number; y: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const px = x0 + (span * i) / count;
    posts.push(battleToScreen(px, yBorder));
  }

  ctx.save();
  // Drooping striped candy-cane ropes between adjacent posts
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i];
    const b = posts[i + 1];
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5 + 5;
    const rTop = -postHeight + 5.5;

    // Dark ink rope border
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + rTop);
    ctx.quadraticCurveTo(midX, midY + rTop, b.x, b.y + rTop);
    ctx.stroke();

    // Crisp icing white core rope
    ctx.strokeStyle = '#fff5f8';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + rTop);
    ctx.quadraticCurveTo(midX, midY + rTop, b.x, b.y + rTop);
    ctx.stroke();

    // Strawberry candy stripes dashed along the sagging rope
    ctx.strokeStyle = (i + laneSeed) % 2 === 0 ? '#ff5ca8' : '#ef4444';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + rTop);
    ctx.quadraticCurveTo(midX, midY + rTop, b.x, b.y + rTop);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Upright vertical wooden/wafer fence posts anchored cleanly on the sloped border
  for (const p of posts) {
    // Contact shadow ellipse
    ctx.fillStyle = 'rgba(42, 18, 12, 0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 1, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vertical post
    const postGrad = ctx.createLinearGradient(p.x - 3.5, 0, p.x + 3.5, 0);
    postGrad.addColorStop(0, '#c88c52');
    postGrad.addColorStop(0.55, '#9d6234');
    postGrad.addColorStop(1, '#6d3e1e');
    ctx.fillStyle = postGrad;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(p.x - 3.5, p.y - postHeight, 7, postHeight + 2, 2.5);
    ctx.fill();
    ctx.stroke();

    // Cream finial knob on top of post
    ctx.fillStyle = '#fff5f8';
    ctx.beginPath();
    ctx.arc(p.x, p.y - postHeight, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function renderIsoCastleRampart(
  ctx: CanvasRenderingContext2D,
  battleLeft: number,
  castleFrontX: number,
  laneYs: readonly number[],
  deckHalfH: number,
  cliffH: number
): void {
  const topY = (laneYs[0] ?? BALANCE.HERO_Y) - deckHalfH / BATTLE_ISO.yScale - 14;
  const botY = (laneYs[laneYs.length - 1] ?? BALANCE.HERO_Y) + deckHalfH / BATTLE_ISO.yScale + 20;
  const wallOuterX = Math.min(battleLeft - 8, castleFrontX - 66);
  const deckInnerX = castleFrontX;

  const backOuter = battleToScreen(wallOuterX, topY);
  const backInner = battleToScreen(deckInnerX, topY);
  const frontInner = battleToScreen(deckInnerX, botY);
  const frontOuter = battleToScreen(wallOuterX, botY);
  const wallDrop = cliffH + 54;

  ctx.save();

  // Golden biscuit angled top walkway deck along the castle rampart
  ctx.beginPath();
  ctx.moveTo(backOuter.x, backOuter.y);
  ctx.lineTo(backInner.x, backInner.y);
  ctx.lineTo(frontInner.x, frontInner.y);
  ctx.lineTo(frontOuter.x, frontOuter.y);
  ctx.closePath();
  const topGrad = ctx.createLinearGradient(backOuter.x, backOuter.y, frontInner.x, frontInner.y);
  topGrad.addColorStop(0, '#f8d094');
  topGrad.addColorStop(1, '#e6a866');
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Angled biscuit brick seams on castle walkway
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.28)';
  ctx.lineWidth = 1.4;
  for (let y = topY + 24; y < botY; y += 28) {
    const a = battleToScreen(wallOuterX, y);
    const b = battleToScreen(deckInnerX, y);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();

  // Right vertical brick wall rising off the bridge terraces
  ctx.beginPath();
  ctx.moveTo(backInner.x, backInner.y);
  ctx.lineTo(frontInner.x, frontInner.y);
  ctx.lineTo(frontInner.x, frontInner.y + wallDrop);
  ctx.lineTo(backInner.x, backInner.y + wallDrop);
  ctx.closePath();
  const sideGrad = ctx.createLinearGradient(backInner.x, 0, frontInner.x, 0);
  sideGrad.addColorStop(0, '#d89352');
  sideGrad.addColorStop(1, '#a9622e');
  ctx.fillStyle = sideGrad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Front vertical tower face with the dark arched candy-pipe tunnel!
  ctx.beginPath();
  ctx.moveTo(frontOuter.x, frontOuter.y);
  ctx.lineTo(frontInner.x, frontInner.y);
  ctx.lineTo(frontInner.x, frontInner.y + wallDrop);
  ctx.lineTo(frontOuter.x, frontOuter.y + wallDrop);
  ctx.closePath();
  const frontGrad = ctx.createLinearGradient(frontOuter.x, frontOuter.y, frontOuter.x, frontOuter.y + wallDrop);
  frontGrad.addColorStop(0, '#e8a864');
  frontGrad.addColorStop(1, '#a65c29');
  ctx.fillStyle = frontGrad;
  ctx.fill();
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Recessed arched dark tunnel mouth feeding the candy factory below
  const tunnelCx = (frontOuter.x + frontInner.x) * 0.5 + 8;
  const tunnelBotY = frontInner.y + wallDrop - 4;
  const tunnelW = 28;
  const tunnelH = 44;
  ctx.fillStyle = '#3b1c0e';
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(tunnelCx - tunnelW / 2, tunnelBotY - tunnelH, tunnelW, tunnelH, [14, 14, 2, 2]);
  ctx.fill();
  ctx.stroke();

  // Warm interior rim highlight inside arch
  ctx.strokeStyle = 'rgba(255, 214, 102, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tunnelCx - tunnelW / 2 + 3, tunnelBotY - tunnelH + 3, tunnelW - 6, tunnelH - 4, [11, 11, 0, 0]);
  ctx.stroke();

  // Frosting battlements along the rear castle edge
  ctx.fillStyle = PALETTE.icingWhite;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.9;
  for (let i = 0; i < 4; i++) {
    const t = i / 3.2;
    const bx = backOuter.x + (backInner.x - backOuter.x) * t;
    const by = backOuter.y + (backInner.y - backOuter.y) * t - 8;
    ctx.beginPath();
    ctx.roundRect(bx - 5, by, 13, 10, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function renderTopBattleBridge(ctx: CanvasRenderingContext2D, view: SceneRenderView): void {
  const left = view.battleLeft;
  const right = view.battleRight;
  const heroX = view.heroX;
  const railX = heroX - 28;
  const roadStartX = railX - 18;
  const portalEntryX = view.enemySpawnX + 4;
  const roadEndX = right + 28;
  const laneCount = getStageLaneCount(view.stage);
  const activeLaneYs = getActiveLaneYs(laneCount);
  const metrics = getIsoLaneTerraceMetrics(laneCount);
  const deckHalfLogicY = metrics.deckHalfH / BATTLE_ISO.yScale;
  const activeLaneIdx = view.heroManualLane ?? nearestLaneIndex(view.heroTargetY, activeLaneYs);
  const themeOrder =
    laneCount === 1
      ? [1]
      : laneCount === 2
        ? [0, 2]
        : laneCount === 3
          ? [0, 1, 2]
          : laneCount === 4
            ? [0, 3, 1, 2]
            : [0, 3, 1, 2, 4];
  const fencePostH = laneCount >= 5 ? 16 : laneCount === 4 ? 18 : 21;

  ctx.save();

  // 1. Deep earthy hillside cliff descending from front terrace cleanly to the factory rim
  const frontLaneY = activeLaneYs[activeLaneYs.length - 1] ?? BALANCE.HERO_Y;
  renderIsoUnderCliff(
    ctx,
    roadStartX - 26,
    roadEndX,
    frontLaneY + deckHalfLogicY,
    BALANCE.CHAMBER_TOP - 28,
    view.world.id
  );

  // 2. Render each lane terrace BACK-TO-FRONT (painter's algorithm for crisp 3D stacking!)
  for (let li = 0; li < activeLaneYs.length; li++) {
    const laneCenterY = activeLaneYs[li];
    const yBack = laneCenterY - deckHalfLogicY;
    const yFront = laneCenterY + deckHalfLogicY;

    // Back candy-cane rope fence on lane 0 (rear hillside edge)
    if (li === 0) {
      renderIsoRopeFence(ctx, roadStartX, roadEndX - 10, yBack + 2, fencePostH + 1, 0);
    }

    // Sloped pastel candy tile road surface
    renderIsoLaneDeck(
      ctx,
      li,
      themeOrder[li] ?? 1,
      roadStartX - 12,
      roadEndX,
      yBack,
      yFront,
      view.world.id,
      view.world.groundColor
    );

    // Active hero lane spotlight tint projected cleanly onto the exact tilted quad
    if (view.screenState === 'playing' && li === activeLaneIdx && laneCount > 1) {
      ctx.save();
      isoQuadPath(ctx, roadStartX - 6, roadEndX, yBack + 1, yFront - 1);
      ctx.fillStyle =
        view.heroManualLane !== null ? 'rgba(255, 79, 154, 0.14)' : 'rgba(255, 214, 59, 0.12)';
      ctx.fill();
      ctx.restore();
    }

    // Creeping enemy grass turf clipped to the angled road deck
    renderIsoCreepingTurf(
      ctx,
      li,
      roadStartX,
      roadEndX,
      yBack,
      yFront,
      heroX + 34,
      portalEntryX,
      view.laneTaintFrontX[li] ?? portalEntryX,
      view.screenState
    );

    // 3D vertical dirt/wafer cliff face underneath every terrace edge
    renderIsoLaneCliffFace(
      ctx,
      roadStartX - 12,
      roadEndX,
      yFront,
      li < activeLaneYs.length - 1 ? metrics.cliffH + 1.5 : 22,
      li,
      view.world.id
    );

    // Candy-cane rope fence along the front edge separating lanes
    if (li < activeLaneYs.length - 1) {
      renderIsoRopeFence(ctx, roadStartX + 4, portalEntryX - 14, yFront - 2, fencePostH, li + 1);
    }
  }

  // 3. Angled left biscuit castle rampart + arched tunnel + dynamic thermometer/crest
  renderIsoCastleRampart(ctx, left, railX - 6, activeLaneYs, metrics.deckHalfH, metrics.cliffH);
  renderCandyCastleDynamic(ctx, left, railX - 6, view);

  // 4. Right emerald veggie portal standing upright on the elevated right terrace
  renderVeggiePortal(ctx, right, view);

  // 5. Projected lane elevator rail + live lane stop dots + countdown ring
  const railTopPt = battleToScreen(railX, activeLaneYs[0] ?? BALANCE.HERO_Y);
  const railBotPt = battleToScreen(railX, activeLaneYs[activeLaneYs.length - 1] ?? BALANCE.HERO_Y);
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(railTopPt.x, railTopPt.y);
  ctx.lineTo(railBotPt.x, railBotPt.y);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.icingWhite;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(railTopPt.x, railTopPt.y);
  ctx.lineTo(railBotPt.x, railBotPt.y);
  ctx.stroke();

  for (let li = 0; li < activeLaneYs.length; li++) {
    const pt = battleToScreen(railX, activeLaneYs[li]);
    const isSelected = li === activeLaneIdx;
    ctx.fillStyle = isSelected
      ? view.heroManualLane !== null
        ? PALETTE.strawberryAccent
        : PALETTE.goldHighlight
      : PALETTE.icingWhite;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isSelected ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (
      isSelected &&
      view.heroManualLane !== null &&
      view.heroManualReturnTimer > 0 &&
      view.heroManualReturnMaxSec > 0
    ) {
      const pct = Math.max(0, Math.min(1, view.heroManualReturnTimer / view.heroManualReturnMaxSec));
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
    }
  }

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
  _battleRight: number,
  view: SceneRenderView
): void {
  const portalX = view.enemySpawnX + 18;
  const centerPt = battleToScreen(portalX, BALANCE.HERO_Y);
  const cx = centerPt.x;
  const cy = centerPt.y;
  const portalH = 166;
  const portalW = 54;
  const isPortalObjective = view.screenState === 'playing' && view.stage.objectiveKind === 'seal_portal';
  const pulse = 0.88 + Math.sin(view.simTime * 4) * 0.12;

  ctx.save();

  // Soft green ground glow ellipse on the angled terrace right under the portal
  ctx.fillStyle = isPortalObjective ? 'rgba(244, 114, 182, 0.25)' : 'rgba(132, 204, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - 4, cy + portalH * 0.44, 34 * pulse, 12, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Outer swirling emerald energy rings
  ctx.fillStyle = view.portalHitFlash > 0
    ? 'rgba(255, 255, 255, 0.72)'
    : isPortalObjective
      ? 'rgba(168, 85, 247, 0.34)'
      : 'rgba(163, 230, 53, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, (portalW * 0.62) * pulse, (portalH * 0.54) * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  const vortexGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, portalH * 0.48);
  if (view.portalHitFlash > 0) {
    vortexGrad.addColorStop(0, PALETTE.icingWhite);
    vortexGrad.addColorStop(1, PALETTE.strawberryAccent);
  } else if (isPortalObjective) {
    vortexGrad.addColorStop(0, '#fdf2f8');
    vortexGrad.addColorStop(0.45, '#ec4899');
    vortexGrad.addColorStop(1, '#581c87');
  } else {
    vortexGrad.addColorStop(0, '#fef9c3');
    vortexGrad.addColorStop(0.38, '#a3e635');
    vortexGrad.addColorStop(0.75, '#16a34a');
    vortexGrad.addColorStop(1, '#052e16');
  }
  ctx.fillStyle = vortexGrad;
  ctx.strokeStyle = isPortalObjective ? '#fbcfe8' : '#dcfce7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy, portalW * 0.48, portalH * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Concentric spinning spiral arcs inside the glowing oval portal
  for (let ring = 0; ring < 3; ring++) {
    const rScale = 0.78 - ring * 0.22;
    const dir = ring % 2 === 0 ? 1 : -1;
    ctx.strokeStyle = ring === 0 ? '#fef9c3' : ring === 1 ? '#86efac' : '#ffffff';
    ctx.lineWidth = 2.4 - ring * 0.4;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      portalW * 0.42 * rScale,
      portalH * 0.42 * rScale,
      0,
      view.simTime * (2.1 + ring * 0.5) * dir,
      view.simTime * (2.1 + ring * 0.5) * dir + Math.PI * 1.25
    );
    ctx.stroke();
  }

  // Drifting spore sparks exiting left into the battle lane
  ctx.fillStyle = isPortalObjective ? PALETTE.goldHighlight : '#bef264';
  for (let si = 0; si < 4; si++) {
    const phase = (view.simTime * 0.85 + si * 0.25) % 1;
    const sx = cx - 10 - phase * 26;
    const sy = cy + Math.sin(view.simTime * 3.4 + si * 1.9) * 44;
    ctx.globalAlpha = (1 - phase) * 0.85;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (isPortalObjective && view.portalMaxHp > 0) {
    const hpNorm = Math.max(0, Math.min(1, view.portalHp / view.portalMaxHp));
    const bw = 42;
    const bx = cx - bw / 2;
    const by = cy + portalH * 0.46 + 6;
    ctx.fillStyle = 'rgba(20, 10, 20, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 7, 3.5);
    ctx.fill();
    ctx.fillStyle = hpNorm > 0.4 ? '#a3e635' : '#ff4f9a';
    if (hpNorm > 0) {
      ctx.beginPath();
      ctx.roundRect(bx + 1, by + 1, Math.max(3, (bw - 2) * hpNorm), 5, 2.5);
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
  const pTop = battleToScreen(dangerX, BALANCE.BATTLE_LANE_TOP + 6);
  const pBot = battleToScreen(dangerX, BALANCE.BATTLE_LANE_BOTTOM - 16);
  ctx.save();
  ctx.strokeStyle = `rgba(255, 52, 92, ${pulse})`;
  ctx.lineWidth = 2.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(pTop.x, pTop.y);
  ctx.lineTo(pBot.x, pBot.y);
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
    const tapPt = battleToScreen(guide.heroX + 122, targetY);

    if (laneYs.length > 1) {
      ctx.strokeStyle = 'rgba(255, 214, 59, 0.78)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      isoQuadPath(ctx, guide.heroX + 36, guide.heroX + 256, targetY - 40, targetY + 40);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawTouchCursorCircle(ctx, tapPt.x, tapPt.y, pulse, '#ffd63b');
    drawGuideTag(
      ctx,
      tapPt.x + 8,
      tapPt.y - 28,
      guide.heroControlMode === 'manual' ? 'Toque: mover ou atirar' : 'Toque na faixa p/ mover',
      '#ffd63b'
    );
  } else if (guide.step === 'explore_modes') {
    const heroPt = battleToScreen(guide.heroX, guide.heroY);
    ctx.strokeStyle = 'rgba(255, 79, 154, 0.88)';
    ctx.lineWidth = 2.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(heroPt.x, heroPt.y, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawTouchCursorCircle(ctx, heroPt.x + 6, heroPt.y + 6, pulse, '#ff4f9a');
    drawGuideTag(ctx, Math.max(guide.battleLeft + 88, heroPt.x + 56), heroPt.y - 48, 'Toque na Jujuba: Auto / Assist. / Manual', '#ff4f9a');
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

  const defaultEnemyPt = battleToScreen(sceneView.enemySpawnX - 44, defaultEnemyY);
  let targetX = defaultEnemyPt.x;
  let targetTopY = defaultEnemyPt.y - 26;

  if (isHero) {
    const heroPt = battleToScreen(heroX, heroY);
    targetX = heroPt.x + 14;
    targetTopY = heroPt.y - 38;
  } else if (speech.speaker.startsWith('boss_')) {
    const boss = activeEnemies.find((e) => e.kind === 'boss');
    if (boss) {
      const bossPt = battleToScreen(boss.x, boss.y);
      targetX = Math.min(sceneView.battleRight - 24, bossPt.x);
      targetTopY = bossPt.y - boss.radius - 10;
    } else {
      targetX = defaultEnemyPt.x - 4;
      targetTopY = defaultEnemyPt.y - 38;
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
      const chosenPt = battleToScreen(chosen.x, chosen.y);
      targetX = Math.max(heroX + 46, Math.min(sceneView.battleRight - 24, chosenPt.x));
      targetTopY = chosenPt.y - chosen.radius - 8;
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
