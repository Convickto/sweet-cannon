import { BALANCE } from '../balance';
import {
  drawCanvasBoltIcon,
  drawCanvasPadlockIcon,
  drawCanvasSwapArrowsIcon,
  drawCanvasWarningIcon,
} from '../canvasIcons';
import {
  computeCorridorAdvantages,
  CORRIDOR_BOUNDS,
  STRAW_ROLE_DEFS,
  traceCannonAimPath,
  type ChamberCorridor,
  type Point2D,
} from '../rules';
import {
  AIM_TIER_COLORS,
  CHAMBER_GEOMETRY,
  PALETTE,
  STRAW_CORRIDOR_COLORS,
  WORLD_WORKSHOP_THEMES,
} from '../theme';
import type { ChamberRenderView } from './renderTypes';

interface ChamberBaseCache {
  key: string;
  canvas: HTMLCanvasElement;
  originX: number;
  originY: number;
}

let chamberBaseCache: ChamberBaseCache | null = null;

function ensureChamberBaseCache(view: ChamberRenderView): ChamberBaseCache | null {
  if (typeof document === 'undefined') return null;
  const { CABINET_RECT, BOARD_RECT, LEFT_WALL_X, RIGHT_WALL_X, WALL_W } = CHAMBER_GEOMETRY;
  const worldId = view.worldId ?? 1;
  const key = `${worldId}:${view.labyrinth.pattern}:${view.labyrinth.highValueCorridor}:${view.labyrinth.baffles.length}:${view.labyrinth.wallSegments.length}`;
  if (chamberBaseCache && chamberBaseCache.key === key) {
    return chamberBaseCache;
  }

  const pad = 10;
  const originX = CABINET_RECT.x - pad;
  const originY = CABINET_RECT.y - pad;
  const width = CABINET_RECT.w + pad * 2;
  const height = CABINET_RECT.h + pad * 2 + 6;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const cctx = canvas.getContext('2d');
  if (!cctx) return null;

  const wt = WORLD_WORKSHOP_THEMES[worldId] ?? WORLD_WORKSHOP_THEMES[1];
  cctx.translate(-originX, -originY);

  // 1. Outer ambient drop shadow + Caramel-Brass & Wood Cabinet Frame
  cctx.fillStyle = 'rgba(42, 14, 34, 0.30)';
  cctx.beginPath();
  cctx.roundRect(CABINET_RECT.x, CABINET_RECT.y + 4, CABINET_RECT.w, CABINET_RECT.h, 22);
  cctx.fill();

  const frameGrad = cctx.createLinearGradient(0, CABINET_RECT.y, 0, CABINET_RECT.y + CABINET_RECT.h);
  frameGrad.addColorStop(0, wt.cabinetTop);
  frameGrad.addColorStop(0.5, wt.cabinetMid);
  frameGrad.addColorStop(1, wt.cabinetBottom);
  cctx.fillStyle = frameGrad;
  cctx.strokeStyle = PALETTE.outlineInk;
  cctx.lineWidth = 2.6;
  cctx.beginPath();
  cctx.roundRect(CABINET_RECT.x, CABINET_RECT.y, CABINET_RECT.w, CABINET_RECT.h, 21);
  cctx.fill();
  cctx.stroke();

  cctx.strokeStyle = 'rgba(255, 246, 214, 0.48)';
  cctx.lineWidth = 1.6;
  cctx.beginPath();
  cctx.roundRect(CABINET_RECT.x + 2.5, CABINET_RECT.y + 2.5, CABINET_RECT.w - 5, CABINET_RECT.h - 5, 19);
  cctx.stroke();

  cctx.fillStyle = PALETTE.goldHighlight;
  cctx.strokeStyle = PALETTE.outlineInk;
  cctx.lineWidth = 1.3;
  for (const [rx, ry] of [
    [44, 522],
    [586, 522],
    [44, 744],
    [586, 744],
  ] as const) {
    cctx.beginPath();
    cctx.arc(rx, ry, 2.7, 0, Math.PI * 2);
    cctx.fill();
    cctx.stroke();
  }

  // 2. Recessed high-contrast confectionery backboard inside the cabinet
  const boardGrad = cctx.createLinearGradient(0, BOARD_RECT.y + 1, 0, BOARD_RECT.y + BOARD_RECT.h - 1);
  boardGrad.addColorStop(0, wt.boardTop);
  boardGrad.addColorStop(0.35, wt.boardMid);
  boardGrad.addColorStop(1, wt.boardBottom);
  cctx.fillStyle = boardGrad;
  cctx.strokeStyle = PALETTE.outlineInk;
  cctx.lineWidth = 2;
  cctx.beginPath();
  cctx.roundRect(BOARD_RECT.x, BOARD_RECT.y, BOARD_RECT.w, BOARD_RECT.h, 15);
  cctx.fill();
  cctx.stroke();

  cctx.save();
  cctx.beginPath();
  cctx.roundRect(BOARD_RECT.x + 1, BOARD_RECT.y + 1, BOARD_RECT.w - 2, BOARD_RECT.h - 2, 14);
  cctx.clip();

  cctx.strokeStyle = 'rgba(110, 56, 40, 0.065)';
  cctx.lineWidth = 1.5;
  for (let px = 72; px < 584; px += 34) {
    cctx.beginPath();
    cctx.moveTo(px, 522);
    cctx.lineTo(px, 744);
    cctx.stroke();
  }

  const topInsetShadow = cctx.createLinearGradient(0, 522, 0, 538);
  topInsetShadow.addColorStop(0, 'rgba(59, 23, 50, 0.20)');
  topInsetShadow.addColorStop(1, 'rgba(59, 23, 50, 0)');
  cctx.fillStyle = topInsetShadow;
  cctx.fillRect(44, 522, 542, 16);

  const hvBounds = CORRIDOR_BOUNDS[view.labyrinth.highValueCorridor];
  const hvGrad = cctx.createLinearGradient(0, 524, 0, 690);
  hvGrad.addColorStop(0, 'rgba(255, 214, 59, 0.26)');
  hvGrad.addColorStop(1, 'rgba(255, 214, 59, 0)');
  cctx.fillStyle = hvGrad;
  cctx.beginPath();
  cctx.roundRect(hvBounds.minX - 6, 524, hvBounds.maxX - hvBounds.minX + 12, 166, 12);
  cctx.fill();
  cctx.restore();

  // Wafer & Brass Divider Wall Segments separating Left, Center, Right corridors
  for (const side of ['left', 'right'] as const) {
    const wx = side === 'left' ? LEFT_WALL_X : RIGHT_WALL_X;
    const segs = view.labyrinth.wallSegments
      .filter((s) => s.wall === side)
      .sort((a, b) => a.y1 - b.y1);

    for (const seg of segs) {
      const segH = Math.max(16, seg.y2 - seg.y1);
      cctx.fillStyle = 'rgba(59, 23, 50, 0.16)';
      cctx.beginPath();
      cctx.roundRect(wx + 2, seg.y1 + 2.5, WALL_W, segH, 6);
      cctx.fill();

      const wallGrad = cctx.createLinearGradient(wx, 0, wx + WALL_W, 0);
      wallGrad.addColorStop(0, wt.dividerLight);
      wallGrad.addColorStop(0.5, wt.dividerMid);
      wallGrad.addColorStop(1, wt.dividerDark);
      cctx.fillStyle = wallGrad;
      cctx.strokeStyle = PALETTE.outlineInk;
      cctx.lineWidth = 2.4;
      cctx.beginPath();
      cctx.roundRect(wx, seg.y1, WALL_W, segH, 6);
      cctx.fill();
      cctx.stroke();

      cctx.fillStyle = 'rgba(255, 224, 178, 0.45)';
      for (let wy = seg.y1 + 12; wy < seg.y2 - 8; wy += 22) {
        cctx.fillRect(wx + 2, wy, WALL_W - 4, 4);
      }

      cctx.fillStyle = PALETTE.brassTrim;
      cctx.strokeStyle = PALETTE.outlineInk;
      cctx.lineWidth = 1.4;
      for (const capY of [seg.y1 + 4, seg.y2 - 4]) {
        cctx.beginPath();
        cctx.arc(wx + WALL_W / 2, capY, 2.3, 0, Math.PI * 2);
        cctx.fill();
        cctx.stroke();
      }
    }

    for (let i = 0; i < segs.length - 1; i++) {
      const gapTop = segs[i].y2;
      const gapBottom = segs[i + 1].y1;
      if (gapBottom - gapTop >= 30) {
        const midY = (gapTop + gapBottom) / 2;
        cctx.fillStyle = 'rgba(255, 214, 59, 0.24)';
        cctx.fillRect(wx - 2, gapTop + 4, WALL_W + 4, gapBottom - gapTop - 8);
        cctx.strokeStyle = PALETTE.goldHighlight;
        cctx.lineWidth = 1.6;
        cctx.setLineDash([4, 4]);
        cctx.beginPath();
        cctx.moveTo(wx + WALL_W / 2, gapTop + 5);
        cctx.lineTo(wx + WALL_W / 2, gapBottom - 5);
        cctx.stroke();
        cctx.setLineDash([]);

        cctx.fillStyle = PALETTE.goldHighlight;
        cctx.strokeStyle = PALETTE.outlineInk;
        cctx.lineWidth = 2;
        cctx.font = '800 13px "Baloo 2", sans-serif';
        cctx.textAlign = 'center';
        cctx.textBaseline = 'middle';
        const arrow = side === 'left' ? '◀' : '▶';
        cctx.strokeText(arrow, wx + WALL_W / 2, midY);
        cctx.fillText(arrow, wx + WALL_W / 2, midY);
      }
    }
  }

  // Static Labyrinth Tactical Baffles
  cctx.lineCap = 'round';
  cctx.lineJoin = 'round';
  for (const bf of view.labyrinth.baffles) {
    const isSpring = bf.kind === 'spring_pad';
    const isShelf = bf.kind === 'caramel_shelf';
    const thickness = bf.radius * 2;

    cctx.strokeStyle = 'rgba(59, 23, 50, 0.20)';
    cctx.lineWidth = thickness + 4;
    cctx.beginPath();
    cctx.moveTo(bf.x1 + 1.5, bf.y1 + 3);
    cctx.lineTo(bf.x2 + 1.5, bf.y2 + 3);
    cctx.stroke();

    cctx.strokeStyle = PALETTE.outlineInk;
    cctx.lineWidth = thickness + 4;
    cctx.beginPath();
    cctx.moveTo(bf.x1, bf.y1);
    cctx.lineTo(bf.x2, bf.y2);
    cctx.stroke();

    cctx.strokeStyle = isSpring ? '#38bdf8' : isShelf ? '#9a4d2c' : '#fb923c';
    cctx.lineWidth = thickness;
    cctx.beginPath();
    cctx.moveTo(bf.x1, bf.y1);
    cctx.lineTo(bf.x2, bf.y2);
    cctx.stroke();

    cctx.strokeStyle = isSpring ? '#e0f2fe' : isShelf ? '#fde68a' : '#fff7ed';
    cctx.lineWidth = 3.2;
    if (isSpring) cctx.setLineDash([7, 5]);
    cctx.beginPath();
    cctx.moveTo(bf.x1, bf.y1);
    cctx.lineTo(bf.x2, bf.y2);
    cctx.stroke();
    cctx.setLineDash([]);

    for (const [ex, ey] of [
      [bf.x1, bf.y1],
      [bf.x2, bf.y2],
    ] as const) {
      cctx.fillStyle = isSpring ? PALETTE.goldHighlight : PALETTE.icingWhite;
      cctx.strokeStyle = PALETTE.outlineInk;
      cctx.lineWidth = 2;
      cctx.beginPath();
      cctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
      cctx.fill();
      cctx.stroke();
    }
  }

  chamberBaseCache = { key, canvas, originX, originY };
  return chamberBaseCache;
}

export function renderCandyChamber(ctx: CanvasRenderingContext2D, view: ChamberRenderView): void {
  const cached = ensureChamberBaseCache(view);
  if (cached) {
    ctx.drawImage(cached.canvas, cached.originX, cached.originY);
  }

  const { BOARD_RECT } = CHAMBER_GEOMETRY;
  let hasLocks = false;
  for (const lk of view.locks) {
    if (lk.active && lk.hp > 0) {
      hasLocks = true;
      break;
    }
  }
  if (hasLocks) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(BOARD_RECT.x + 1, BOARD_RECT.y + 1, BOARD_RECT.w - 2, BOARD_RECT.h - 2, 14);
    ctx.clip();
    ctx.fillStyle = 'rgba(59, 23, 50, 0.20)';
    for (const lk of view.locks) {
      if (!lk.active || lk.hp <= 0) continue;
      ctx.beginPath();
      ctx.roundRect(lk.x, 524, lk.width, Math.max(120, lk.y - 524), 12);
      ctx.fill();
    }
    ctx.restore();
  }

  if (view.baffleHitTimers.size > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    for (const bf of view.labyrinth.baffles) {
      const hitNorm = Math.max(0, Math.min(1, (view.baffleHitTimers.get(bf.id) ?? 0) / 0.16));
      if (hitNorm <= 0.1) continue;
      ctx.globalAlpha = Math.min(0.9, hitNorm);
      ctx.lineWidth = bf.radius * 2;
      ctx.beginPath();
      ctx.moveTo(bf.x1, bf.y1);
      ctx.lineTo(bf.x2, bf.y2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function renderGiantSodaStraws(
  ctx: CanvasRenderingContext2D,
  foregroundGlossPass: boolean,
  view: ChamberRenderView
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawStrawPath = (points: readonly Point2D[]) => {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
  };

  const routeOrder: readonly ChamberCorridor[] = ['right', 'center', 'left'];

  if (!foregroundGlossPass) {
    for (const key of routeOrder) {
      const route = view.strawRoutes[key];
      const pts = route.points;
      const pulse = view.strawPulse[key] ?? 0;
      const rgb = STRAW_CORRIDOR_COLORS[key].rgb;

      ctx.strokeStyle = 'rgba(59, 23, 50, 0.20)';
      ctx.lineWidth = 31;
      ctx.save();
      ctx.translate(0, 3.5);
      drawStrawPath(pts);
      ctx.stroke();
      ctx.restore();

      if (route.isTurbo || pulse > 0.05) {
        const glowAlpha = Math.max(route.isTurbo ? 0.34 : 0, pulse * 0.48);
        ctx.strokeStyle = route.isTurbo
          ? `rgba(255, 214, 59, ${glowAlpha})`
          : `rgba(${rgb}, ${glowAlpha})`;
        ctx.lineWidth = 37;
        drawStrawPath(pts);
        ctx.stroke();
      }

      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 30;
      drawStrawPath(pts);
      ctx.stroke();

      ctx.strokeStyle = route.isTurbo
        ? 'rgba(254, 240, 138, 0.90)'
        : key === 'right'
          ? 'rgba(130, 240, 220, 0.78)'
          : 'rgba(255, 198, 226, 0.78)';
      ctx.lineWidth = 24;
      drawStrawPath(pts);
      ctx.stroke();

      ctx.strokeStyle = route.isTurbo
        ? `rgba(249, 115, 22, ${0.56 + pulse * 0.28})`
        : key === 'right'
          ? `rgba(255, 92, 168, ${0.42 + pulse * 0.30})`
          : `rgba(69, 217, 184, ${0.42 + pulse * 0.30})`;
      ctx.lineWidth = 17;
      ctx.setLineDash([11, 15]);
      ctx.lineDashOffset = -view.simTime * 42;
      drawStrawPath(pts);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;

      if (Math.abs(route.mouthY - route.elbowY) >= 24) {
        ctx.fillStyle = '#e8b365';
        ctx.strokeStyle = PALETTE.outlineInk;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(route.mouthX - 15, route.elbowY - 7, 30, 14, 6);
        ctx.fill();
        ctx.stroke();
      }
    }

    for (const key of routeOrder) {
      const route = view.strawRoutes[key];
      const pulse = view.strawPulse[key] ?? 0;
      const colorSpec = STRAW_CORRIDOR_COLORS[key];

      const coneGrad = ctx.createRadialGradient(
        route.mouthX,
        route.mouthY + 8,
        4,
        route.mouthX,
        route.mouthY + 20,
        route.mouthWidth * 0.56
      );
      coneGrad.addColorStop(0, `rgba(${colorSpec.rgb}, ${0.32 + pulse * 0.34})`);
      coneGrad.addColorStop(1, `rgba(${colorSpec.rgb}, 0)`);
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(route.mouthX - route.mouthWidth * 0.48, route.mouthY + 10);
      ctx.lineTo(route.mouthX + route.mouthWidth * 0.48, route.mouthY + 10);
      ctx.lineTo(route.mouthX + route.mouthWidth * 0.62, route.mouthY + 36);
      ctx.lineTo(route.mouthX - route.mouthWidth * 0.62, route.mouthY + 36);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c8803c';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(route.mouthX - 19, route.mouthY - 12, 38, 6, 3);
      ctx.fill();
      ctx.stroke();

      const bellTop = route.mouthY - 7;
      const bellBottom = route.mouthY + 11;
      const bellGrad = ctx.createLinearGradient(0, bellTop, 0, bellBottom);
      if (route.isTurbo) {
        bellGrad.addColorStop(0, '#fde68a');
        bellGrad.addColorStop(0.55, PALETTE.goldHighlight);
        bellGrad.addColorStop(1, '#d97706');
      } else {
        bellGrad.addColorStop(0, PALETTE.icingWhite);
        bellGrad.addColorStop(0.38, colorSpec.hex);
        bellGrad.addColorStop(1, '#9d4f2b');
      }
      ctx.fillStyle = bellGrad;
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(route.mouthX - route.mouthWidth / 2, bellBottom);
      ctx.lineTo(route.mouthX - 20, bellTop);
      ctx.lineTo(route.mouthX + 20, bellTop);
      ctx.lineTo(route.mouthX + route.mouthWidth / 2, bellBottom);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 250, 220, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(route.mouthX - route.mouthWidth / 2 + 5, bellBottom - 2.5);
      ctx.lineTo(route.mouthX + route.mouthWidth / 2 - 5, bellBottom - 2.5);
      ctx.stroke();

      const roleDef = STRAW_ROLE_DEFS[key];
      if (route.isTurbo) {
        ctx.font = '400 12.5px "Lilita One", "Baloo 2", sans-serif';
        const turboW = ctx.measureText('TURBO').width;
        const pairLeft = route.mouthX - (11 + 4 + turboW) / 2;
        drawCanvasBoltIcon(ctx, pairLeft + 5.5, route.mouthY + 1, 10.5, PALETTE.icingWhite, PALETTE.outlineInk);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.outlineInk;
        ctx.fillText('TURBO', pairLeft + 15, route.mouthY + 1.5, route.mouthWidth - 22);

        // Keep permanent corridor role cleanly tucked just below the funnel rim (never overlapping pipe elbow)
        const pillY = bellBottom + 1;
        ctx.fillStyle = PALETTE.darkInterior;
        ctx.strokeStyle = roleDef.accentColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(route.mouthX - 24, pillY, 48, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 8.5px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = PALETTE.icingWhite;
        ctx.fillText(roleDef.badge, route.mouthX, pillY + 6.5, 44);
      } else {
        ctx.font = '400 10.5px "Lilita One", "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(255, 245, 248, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.strokeText(roleDef.badge, route.mouthX, route.mouthY + 3, route.mouthWidth - 16);
        ctx.fillStyle = PALETTE.outlineInk;
        ctx.fillText(roleDef.badge, route.mouthX, route.mouthY + 3, route.mouthWidth - 16);
      }
    }

    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(view.heroX - 20, BALANCE.BATTLE_LANE_BOTTOM - 9, 40, 13, 5);
    ctx.fill();
    ctx.stroke();
  } else {
    for (const key of routeOrder) {
      const route = view.strawRoutes[key];
      const pulse = view.strawPulse[key] ?? 0;
      ctx.strokeStyle =
        route.isTurbo || pulse > 0.1
          ? `rgba(255, 255, 255, ${0.54 + pulse * 0.25})`
          : 'rgba(255, 255, 255, 0.38)';
      ctx.lineWidth = 6;
      drawStrawPath(route.points);
      ctx.stroke();

      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 2;
      for (let rOff = -5; rOff <= 5; rOff += 5) {
        ctx.beginPath();
        ctx.moveTo(route.mouthX - 13, route.elbowY + rOff);
        ctx.lineTo(route.mouthX + 13, route.elbowY + rOff);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export function renderGates(ctx: CanvasRenderingContext2D, view: ChamberRenderView): void {
  const suffix = view.colorblindMode ? 'cb' : 'std';

  for (const g of view.gates) {
    if (!g.active) continue;
    const cfg = BALANCE.FUNNELS[g.kind];
    const jitterX = g.shakeTimer > 0 ? Math.sin(view.simTime * 72) * 3 * (g.shakeTimer / 0.16) : 0;
    const popScale = g.spawnTimer > 0 ? 0.58 + (1 - g.spawnTimer / 0.35) * 0.42 : 1;
    const expiringAlpha = g.life < 2.2 ? 0.56 + 0.44 * Math.abs(Math.sin(view.simTime * 11)) : 1;
    const lifeRatio = g.maxLife > 0 ? Math.max(0, Math.min(1, g.life / g.maxLife)) : 1;

    ctx.save();
    ctx.translate(g.x + jitterX, g.y);
    ctx.scale(popScale, popScale);
    ctx.globalAlpha = expiringAlpha;

    if (g.rainbowTimer > 0) {
      ctx.save();
      ctx.globalAlpha = (g.rainbowTimer / 0.24) * 0.85 * expiringAlpha;
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(-g.width / 2 - 4, -g.height / 2 - 4, g.width + 8, g.height + 8, 11);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(59, 23, 50, 0.42)';
    ctx.beginPath();
    ctx.roundRect(-g.width / 2, -g.height / 2 + 3, g.width, g.height, 10);
    ctx.fill();

    ctx.fillStyle = cfg.color;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-g.width / 2, -g.height / 2, g.width, g.height, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.roundRect(-g.width / 2 + 5, -g.height / 2 + 2.5, g.width - 10, 4.5, 3);
    ctx.fill();

    const barW = Math.max(6, (g.width - 14) * lifeRatio);
    ctx.fillStyle = 'rgba(36, 13, 30, 0.46)';
    ctx.beginPath();
    ctx.roundRect(-g.width / 2 + 7, g.height / 2 - 5.8, g.width - 14, 3.8, 2);
    ctx.fill();
    ctx.fillStyle = g.life < 2.4 ? '#fef08a' : 'rgba(255, 255, 255, 0.94)';
    ctx.beginPath();
    ctx.roundRect(-g.width / 2 + 7, g.height / 2 - 5.8, barW, 3.8, 2);
    ctx.fill();

    ctx.lineJoin = 'round';
    if (g.kind === 'candy_swap' && g.targetCandy) {
      const sprite = view.candySprites.get(`${g.targetCandy}_${suffix}`);
      ctx.font = '400 15.5px "Lilita One", "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.6;
      ctx.strokeText('×2→', -13, -1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('×2→', -13, -1);
      if (sprite) {
        ctx.fillStyle = PALETTE.icingWhite;
        ctx.strokeStyle = PALETTE.outlineInk;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(14, -1, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.drawImage(sprite, 5, -10, 18, 18);
      }
    } else if (g.kind === 'transmuter') {
      const maxLabelW = Math.max(28, g.width - 26);
      ctx.font = '400 13px "Lilita One", "Baloo 2", sans-serif';
      const labelW = Math.min(maxLabelW, ctx.measureText(cfg.label).width);
      const pairLeft = -(11 + 4 + labelW) / 2;
      drawCanvasSwapArrowsIcon(ctx, pairLeft + 5.5, -1, 10.5, PALETTE.goldHighlight, PALETTE.outlineInk);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.4;
      ctx.strokeText(cfg.label, pairLeft + 15, -1, maxLabelW);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(cfg.label, pairLeft + 15, -1, maxLabelW);
    } else {
      const maxLabelW = Math.max(36, g.width - 10);
      const fontSize = cfg.label.length >= 6 ? 14.5 : 17;
      ctx.font = `400 ${fontSize}px "Lilita One", "Baloo 2", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.8;
      ctx.strokeText(cfg.label, 0, -1, maxLabelW);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(cfg.label, 0, -1, maxLabelW);
    }

    ctx.restore();
  }
}

export function renderLocks(ctx: CanvasRenderingContext2D, view: ChamberRenderView): void {
  let hintTargetSide: ChamberCorridor | null = null;
  let lowestHp = Infinity;
  for (const lk of view.locks) {
    if (lk.active && lk.hp > 0 && lk.hp < lowestHp) {
      lowestHp = lk.hp;
      hintTargetSide = lk.side;
    }
  }

  for (const lk of view.locks) {
    if (!lk.active || lk.hp <= 0) continue;
    const jitterY = lk.hitTimer > 0 ? -3 : 0;

    ctx.save();
    ctx.translate(lk.x, lk.y + jitterY);

    const isWeakestHint = lk.side === hintTargetSide && view.breakHintTimer > 0;
    const hintPulse = isWeakestHint ? 0.55 + 0.45 * Math.sin(view.simTime * 8) : 0;
    if (isWeakestHint) {
      ctx.strokeStyle = `rgba(255, 214, 59, ${hintPulse})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-2, -2, lk.width + 4, 34, 11);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(59, 23, 50, 0.35)';
    ctx.beginPath();
    ctx.roundRect(0, 3, lk.width, 30, 10);
    ctx.fill();

    ctx.fillStyle =
      lk.hitTimer > 0
        ? '#fff3b0'
        : lk.side === 'right'
          ? '#ffe082'
          : lk.side === 'center'
            ? '#bae6fd'
            : '#fbcfe8';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(0, 0, lk.width, 30, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.roundRect(5, 2.5, lk.width - 10, 4, 2);
    ctx.fill();

    const cx = lk.width / 2;
    const cy = 15.5;
    const hpStr = String(lk.hp);
    ctx.font = '400 16px "Lilita One", "Baloo 2", sans-serif';
    const textW = ctx.measureText(hpStr).width;
    const groupLeft = cx - (14 + 5 + textW) / 2;
    drawCanvasPadlockIcon(
      ctx,
      groupLeft + 7,
      cy,
      14,
      lk.side === 'right' ? '#f59e0b' : lk.side === 'center' ? '#38bdf8' : '#f472b6',
      PALETTE.outlineInk
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.outlineInk;
    ctx.fillText(hpStr, groupLeft + 19, cy + 0.5);

    ctx.restore();
  }
}

export function renderSplitEffects(ctx: CanvasRenderingContext2D, view: ChamberRenderView): void {
  ctx.save();
  for (const r of view.gateRipples) {
    if (!r.active) continue;
    const t = 1 - r.life / r.maxLife;
    const expand = t * 18;
    ctx.globalAlpha = (1 - t) * 0.72;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.8 * (1 - t * 0.5);
    ctx.beginPath();
    ctx.roundRect(
      r.x - r.width / 2 - expand,
      r.y - r.height / 2 - expand * 0.45,
      r.width + expand * 2,
      r.height + expand * 0.9,
      12
    );
    ctx.stroke();
  }

  ctx.lineCap = 'round';
  for (const sa of view.splitArcs) {
    if (!sa.active) continue;
    const alpha = Math.max(0, sa.life / sa.maxLife);
    ctx.globalAlpha = alpha * 0.78;
    ctx.strokeStyle = sa.color;
    ctx.lineWidth = 3 * alpha + 1;
    const ctrlY = sa.startY - 12;
    ctx.beginPath();
    ctx.moveTo(sa.startX, sa.startY);
    ctx.quadraticCurveTo(sa.endX, ctrlY, sa.endX, sa.endY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sa.endX, sa.endY, 2.5 * alpha, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderStrategicAimAndCounters(
  ctx: CanvasRenderingContext2D,
  view: ChamberRenderView
): void {
  const collectorYs: Record<ChamberCorridor, number> = {
    left: view.strawRoutes.left.mouthY,
    center: view.strawRoutes.center.mouthY,
    right: view.strawRoutes.right.mouthY,
  };
  const advantages = computeCorridorAdvantages(
    view.gates,
    view.locks,
    view.bumpers,
    view.equippedCandy
  );
  const { pathPoints, forecast } = traceCannonAimPath(
    view.cannonX,
    CHAMBER_GEOMETRY.LEFT_WALL_X,
    CHAMBER_GEOMETRY.RIGHT_WALL_X,
    CHAMBER_GEOMETRY.WALL_W,
    view.gates,
    view.locks,
    view.bumpers,
    view.labyrinth,
    view.equippedCandy,
    advantages,
    collectorYs
  );

  const tierColor = AIM_TIER_COLORS[forecast.tier];

  ctx.save();

  const bestOpen = advantages.find((a) => a.isBest && !a.locked);
  if (bestOpen) {
    const b = CORRIDOR_BOUNDS[bestOpen.corridor];
    ctx.fillStyle = 'rgba(255, 214, 59, 0.28)';
    ctx.beginPath();
    ctx.roundRect(b.minX + 6, 742, b.maxX - b.minX - 12, 5, 2.5);
    ctx.fill();
  }

  if (pathPoints.length >= 2) {
    ctx.strokeStyle = tierColor;
    ctx.globalAlpha = forecast.tier === 'neutral' ? 0.42 : 0.76;
    ctx.lineWidth = forecast.tier === 'best' ? 2.8 : 2.2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(pathPoints[0].x, pathPoints[0].y);
    for (let i = 1; i < pathPoints.length; i++) {
      ctx.lineTo(pathPoints[i].x, pathPoints[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    for (let i = 1; i < pathPoints.length - 1; i++) {
      ctx.beginPath();
      ctx.arc(pathPoints[i].x, pathPoints[i].y, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  const lastPt = pathPoints[pathPoints.length - 1] ?? { x: view.cannonX, y: forecast.hitY };
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = tierColor;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(lastPt.x, lastPt.y, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (forecast.hitKind === 'multiplier' || forecast.hitKind === 'bumper') {
    const displayLabel = forecast.label.replace(/^⚠\s*/, '');
    ctx.font = '400 13.5px "Lilita One", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const labelY = lastPt.y < 548 ? lastPt.y + 15 : lastPt.y - 14;
    const labelX = Math.max(82, Math.min(548, lastPt.x));
    if (forecast.hitKind === 'bumper') {
      const tw = ctx.measureText(displayLabel).width;
      drawCanvasWarningIcon(ctx, labelX - tw / 2 - 9, labelY, 12, '#fbbf24', PALETTE.outlineInk);
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.5;
      ctx.strokeText(displayLabel, labelX + 5, labelY);
      ctx.fillStyle = tierColor;
      ctx.fillText(displayLabel, labelX + 5, labelY);
    } else {
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.5;
      ctx.strokeText(displayLabel, labelX, labelY);
      ctx.fillStyle = tierColor;
      ctx.fillText(displayLabel, labelX, labelY);
    }
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

export function renderBitterBumpers(ctx: CanvasRenderingContext2D, view: ChamberRenderView): void {
  for (const b of view.bumpers) {
    if (!b.active) continue;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = b.hitTimer > 0 ? '#bef264' : '#3f6212';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius - 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', 0, 1);
    ctx.restore();
  }
}
