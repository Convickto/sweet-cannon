import { BALANCE } from '../balance';
import { CANDY_VISUAL_META } from '../candyVectors';
import { drawCanvasWarningIcon } from '../canvasIcons';
import { CANDIES, ENEMIES, HERO_FIRE_MODES } from '../catalog';
import { computeEnemyMotionTransform, selectEnemySpriteSpec } from '../enemySprites';
import {
  BATTLE_ISO,
  battleToScreen,
  computeBossVolleyLanes,
  computeDamageNumberStyle,
  computeFloatingTextRenderState,
  getActiveLaneYs,
  getIsoLaneTerraceMetrics,
  nearestLaneIndex,
} from '../rules';
import { BOSS_PALETTES, PALETTE } from '../theme';
import type { CombatRenderView } from './renderTypes';

export function renderAmmoFeeds(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  const suffix = view.colorblindMode ? 'cb' : 'std';
  for (const a of view.ammoFeeds) {
    if (!a.active) continue;
    const sprite = view.candySprites.get(`${a.candyId}_${suffix}`);
    const def = CANDIES[a.candyId];
    const spec = CANDY_VISUAL_META[a.candyId];
    const stageScale = a.stage === 'pipe_straw' ? 0.92 : a.stage === 'long_arc' ? 0.78 : 1.0;
    const splitPop = a.splitBoostTimer > 0 ? 1 + Math.sin((a.splitBoostTimer / 0.28) * Math.PI) * 0.24 : 1;
    const drawSize = def.radius * spec.worldVisualScale * stageScale * splitPop;

    ctx.save();
    ctx.translate(a.x, a.y);
    if (a.stage === 'long_arc') {
      ctx.globalAlpha = 0.65;
    }
    if (spec.spinMode === 'spin') {
      ctx.rotate(view.simTime * 4 + a.x * 0.05);
    } else if (spec.spinMode === 'gentle_tilt') {
      ctx.rotate(Math.max(-0.28, Math.min(0.28, a.vx * 0.002)) + Math.sin(view.simTime * 5.5 + a.y * 0.04) * 0.08);
    } else if (spec.spinMode === 'align_velocity') {
      ctx.rotate(-Math.PI / 2 + Math.max(-0.3, Math.min(0.3, a.vx * 0.002)));
    }

    if (sprite) {
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
    } else {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius * stageScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderProjectiles(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  const suffix = view.colorblindMode ? 'cb' : 'std';
  for (const p of view.projectiles) {
    if (!p.active) continue;
    const sprite = view.candySprites.get(`${p.candyId}_${suffix}`);
    const def = CANDIES[p.candyId];
    const spec = CANDY_VISUAL_META[p.candyId];
    const baseSize = def.radius * spec.worldVisualScale;
    const w = baseSize * p.squashX;
    const h = baseSize * p.squashY;

    const pt = p.y < BALANCE.BATTLE_LANE_BOTTOM + 24 ? battleToScreen(p.x, p.y) : { x: p.x, y: p.y };
    ctx.save();
    ctx.translate(pt.x, pt.y);
    if (spec.spinMode === 'spin') {
      ctx.rotate(p.age * 7.5);
    } else if (spec.spinMode === 'align_velocity') {
      ctx.rotate(Math.atan2(p.vy, p.vx));
    } else if (spec.spinMode === 'gentle_tilt') {
      ctx.rotate(Math.atan2(p.vy, p.vx) * 0.35 + Math.sin(p.age * 11) * 0.09);
    }

    if (sprite) {
      ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderPuddles(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  for (const pd of view.puddles) {
    if (!pd.active) continue;
    const pt = battleToScreen(pd.x, pd.y);
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, pd.life * 0.45);
    ctx.fillStyle = pd.color;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, pd.radius, pd.radius * 0.34, BATTLE_ISO.slope, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderEnemies(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  const cb = view.colorblindMode;
  const sortedEnemies = view.enemies
    .filter((e) => e.active)
    .sort((a, b) => a.y - b.y);
  for (const e of sortedEnemies) {
    const def = ENEMIES[e.kind];
    const hpRatio = Math.max(0, e.hp / e.maxHp);
    const r = e.radius;
    const flash = e.hitFlash > 0;
    const ePt = battleToScreen(e.x, e.y);

    if (e.kind === 'jilo' && e.telegraphTimer > 0) {
      const hPt = battleToScreen(view.heroX + 16, view.heroY);
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(ePt.x - r - 4, ePt.y);
      ctx.lineTo(hPt.x, hPt.y);
      ctx.stroke();
      ctx.restore();
    }
    if (e.kind === 'boss' && e.telegraphTimer > 0) {
      const laneCount = view.laneCount ?? 3;
      const laneYs = getActiveLaneYs(laneCount);
      const heroLane = view.heroManualLane ?? nearestLaneIndex(view.heroY, laneYs);
      const targetLanes = computeBossVolleyLanes(heroLane, laneCount);
      ctx.save();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.font = '400 14px "Lilita One", "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const li of targetLanes) {
        const ly = laneYs[li] ?? laneYs[0] ?? BALANCE.HERO_Y;
        const wPt = battleToScreen(view.heroX + 52, ly);
        ctx.beginPath();
        ctx.arc(wPt.x, wPt.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText('!', wPt.x, wPt.y + 0.5);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
      }
      ctx.restore();
    }

    ctx.save();
    const reduceMotion = view.reduceMotion;
    const isSpectral = e.kind === 'espinafre' || (e.kind === 'boss' && view.worldId === 4);
    const motion = computeEnemyMotionTransform({
      kind: e.kind,
      worldId: view.worldId,
      age: e.age,
      vx: e.vx,
      vy: e.vy,
      laneSeed: e.y,
      hitFlash: e.hitFlash,
      telegraphTimer: e.telegraphTimer,
      recoilTimer: e.recoilTimer,
      phasePopTimer: e.phasePopTimer,
      dying: e.dying,
      reduceMotion,
    });
    const stride = !e.dying && !reduceMotion ? Math.sin(e.age * (e.kind === 'quiabo' ? 11.5 : 6.8) + e.y * 0.05) * 4 : 0;

    const spriteSpec = selectEnemySpriteSpec({
      kind: e.kind,
      worldId: view.worldId,
      radius: r,
      hpRatio,
      hitFlash: e.hitFlash,
      telegraphTimer: e.telegraphTimer,
      dying: e.dying,
      age: e.age,
      laneSeed: e.y,
      vx: e.vx,
      recoilTimer: e.recoilTimer,
    });

    ctx.translate(ePt.x + motion.offsetX, ePt.y + motion.offsetY);

    if (!e.dying) {
      const shadowBaseY =
        e.kind === 'boss'
          ? r * 1.15
          : e.kind === 'jilo'
            ? r * 1.55
            : e.kind === 'brocolis'
              ? r * 1.42
              : r * 1.18;
      const shadowScale = Math.max(0.72, 1 - Math.abs(motion.offsetY) * 0.025);
      const shadowW = (e.kind === 'boss' ? r * 0.98 : r * 1.08) * shadowScale;
      ctx.fillStyle = isSpectral ? 'rgba(20, 83, 65, 0.16)' : 'rgba(27, 36, 16, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, shadowBaseY - motion.offsetY, shadowW, e.kind === 'boss' ? 7 : 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (motion.rotation !== 0) ctx.rotate(motion.rotation);

    if (e.dying) {
      const s = Math.max(0.1, e.deathTimer / 0.26);
      ctx.scale(s, s);
      ctx.rotate((1 - s) * 2.5);
      ctx.globalAlpha = s;
    } else {
      if (e.kind === 'espinafre') {
        ctx.globalAlpha = e.spectralAlpha;
      }
      ctx.scale(motion.scaleX, motion.scaleY);
    }

    if (e.telegraphTimer > 0) {
      ctx.strokeStyle = e.kind === 'couve_bomba' ? '#f97316' : '#d946ef';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, spriteSpec.anchorYOffset * 0.5, r + 8 + Math.sin(view.simTime * 20) * 2.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isSpectral && e.kind === 'boss' && !e.dying && !reduceMotion) {
      view.enemySprites.drawSprite(
        ctx,
        spriteSpec.key,
        spriteSpec.fallbackKey,
        8 + Math.sin(e.age * 4.5) * 2,
        spriteSpec.anchorYOffset - 1,
        spriteSpec.targetHeight,
        0.22,
        0,
        spriteSpec.frameIndex
      );
    }

    const spriteDrawn = view.enemySprites.drawSprite(
      ctx,
      spriteSpec.key,
      spriteSpec.fallbackKey,
      0,
      spriteSpec.anchorYOffset,
      spriteSpec.targetHeight,
      e.kind === 'boss' && view.worldId === 4 ? 0.9 : 1,
      flash ? 0.78 : 0,
      spriteSpec.frameIndex
    );

    if (spriteDrawn && !e.dying && !reduceMotion) {
      if (e.kind === 'quiabo' && (Math.abs(e.vy) > 12 || e.vx > 40)) {
        ctx.save();
        ctx.strokeStyle = 'rgba(190, 242, 100, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        for (let si = 0; si < 2; si++) {
          const sy = spriteSpec.anchorYOffset - 6 + si * 11;
          const sx = r * 1.15 + ((view.simTime * 35 + si * 7) % 10);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 10, sy - Math.sign(e.vy || 0) * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (e.kind === 'jilo') {
        if (e.telegraphTimer > 0) {
          const barrelX = -spriteSpec.targetHeight * 0.44;
          const barrelY = spriteSpec.anchorYOffset + spriteSpec.targetHeight * 0.16;
          const chargeR = 4.2 + Math.sin(view.simTime * 26) * 1.4;
          ctx.save();
          ctx.fillStyle = 'rgba(232, 121, 249, 0.42)';
          ctx.beginPath();
          ctx.arc(barrelX, barrelY, chargeR * 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fae8ff';
          ctx.beginPath();
          ctx.arc(barrelX, barrelY, chargeR * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (e.kind === 'couve_bomba') {
        const fuseX = r * 0.25;
        const fuseY = spriteSpec.anchorYOffset - spriteSpec.targetHeight * 0.42;
        const charging = e.telegraphTimer > 0;
        ctx.save();
        if (charging) {
          ctx.fillStyle = `rgba(249, 115, 22, ${0.2 + 0.14 * Math.sin(view.simTime * 24)})`;
          ctx.beginPath();
          ctx.arc(0, spriteSpec.anchorYOffset + 2, r * 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let sp = 0; sp < (charging ? 3 : 2); sp++) {
          const ph = (e.age * (charging ? 6 : 3.4) + sp * 1.9) % 1;
          const px = fuseX + Math.sin(sp * 3.1 + e.age * 12) * 5;
          const py = fuseY - ph * (charging ? 14 : 9);
          ctx.globalAlpha = 1 - ph;
          ctx.fillStyle = sp % 2 === 0 ? '#fde047' : '#fb923c';
          ctx.beginPath();
          ctx.arc(px, py, (charging ? 2.8 : 2.1) * (1 - ph * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (isSpectral) {
        const orbitR = e.kind === 'boss' ? r * 1.35 : r * 1.45;
        ctx.save();
        for (let w = 0; w < 2; w++) {
          const ang = e.age * 2.6 + w * Math.PI;
          const wx = Math.cos(ang) * orbitR;
          const wy = spriteSpec.anchorYOffset + Math.sin(ang * 1.5) * (orbitR * 0.38);
          ctx.fillStyle = 'rgba(110, 231, 183, 0.35)';
          ctx.beginPath();
          ctx.arc(wx, wy, e.kind === 'boss' ? 6.5 : 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#d1fae5';
          ctx.beginPath();
          ctx.arc(wx, wy, e.kind === 'boss' ? 3 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (e.kind === 'boss') {
        const cannonX = -spriteSpec.targetHeight * 0.34;
        const cannonY = spriteSpec.anchorYOffset + spriteSpec.targetHeight * 0.17;
        if (e.telegraphTimer > 0) {
          const pulseR = 6 + Math.sin(view.simTime * 22) * 2.2;
          ctx.save();
          ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
          ctx.beginPath();
          ctx.arc(cannonX, cannonY, pulseR * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fecdd3';
          ctx.beginPath();
          ctx.arc(cannonX, cannonY, pulseR * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (e.phasePopTimer > 0) {
          const popNorm = 1 - e.phasePopTimer / 0.38;
          ctx.save();
          ctx.globalAlpha = (1 - popNorm) * 0.75;
          ctx.strokeStyle = PALETTE.goldHighlight;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, spriteSpec.anchorYOffset, r + popNorm * 34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (spriteDrawn && e.kind === 'boss' && e.shellHp > 0) {
      const shellPct = Math.max(0.08, e.shellHp / Math.max(1, e.maxShellHp));
      ctx.strokeStyle = view.worldId === 6 ? '#3f6212' : '#78350f';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, spriteSpec.anchorYOffset * 0.35, r + 9, Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 1.9 * shellPct);
      ctx.stroke();
      ctx.strokeStyle = view.worldId === 4 ? '#2dd4bf' : '#d97706';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, spriteSpec.anchorYOffset * 0.35, r + 9, Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 1.9 * shellPct);
      ctx.stroke();
    }

    let bodyColor = cb ? def.cbColor : def.color;
    let accentColor = def.accentColor;
    if (flash) {
      bodyColor = '#ffffff';
      accentColor = '#ffffff';
    } else if (hpRatio < 0.35) {
      bodyColor = '#d9483b';
    } else if (hpRatio < 0.68) {
      bodyColor = '#c9a62c';
    }

    ctx.strokeStyle = PALETTE.enemyOutline;
    ctx.lineWidth = e.kind === 'boss' ? 3 : 2.3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (spriteDrawn) {
      // High-resolution sprite rendered above; preserve status rings & HP bar below
    } else if (e.kind === 'brocolis') {
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.ellipse(-6 - stride * 0.5, r - 1, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.ellipse(6 + stride * 0.5, r - 1, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flash ? '#ffffff' : '#a3d977';
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.85, -r * 0.1, -r * 0.58, -r * 0.35);
      ctx.lineTo(r * 0.58, -r * 0.35);
      ctx.quadraticCurveTo(r * 0.85, -r * 0.1, r * 0.72, r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(-r * 0.78, 1, 5.5, 4, -0.4, 0, Math.PI * 2);
      ctx.ellipse(r * 0.78, 1, 5.5, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const puffs: readonly [number, number, number][] = [
        [-r * 0.56, -r * 0.46, r * 0.45],
        [r * 0.56, -r * 0.46, r * 0.45],
        [-r * 0.28, -r * 0.68, r * 0.48],
        [r * 0.28, -r * 0.68, r * 0.48],
        [0, -r * 0.8, r * 0.5],
      ];
      ctx.fillStyle = accentColor;
      for (const [px, py, pr] of puffs) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (!flash) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(-r * 0.2, -r * 0.86, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }

      drawEnemyEyes(ctx, -r * 0.28, 1, r * 0.17, 'angry', '#ffffff', '#1b1b1b');
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, r * 0.4);
      ctx.quadraticCurveTo(-r * 0.05, r * 0.28, r * 0.24, r * 0.42);
      ctx.stroke();
    } else if (e.kind === 'jilo') {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(1, 1, r * 1.05, r * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!flash) {
        ctx.strokeStyle = 'rgba(27, 46, 12, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 1, r * 0.62, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.ellipse(r * 0.22, -r * 0.45, r * 0.45, r * 0.16, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = PALETTE.enemyOutline;
        ctx.lineWidth = 2.3;
      }

      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.56);
      ctx.lineTo(-r * 0.25, -r * 0.96);
      ctx.lineTo(r * 0.08, -r * 0.68);
      ctx.lineTo(r * 0.45, -r * 0.94);
      ctx.lineTo(r * 0.68, -r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.roundRect(-r * 1.24, -4, r * 0.56, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = e.telegraphTimer > 0 ? '#f0abfc' : '#bef264';
      ctx.beginPath();
      ctx.arc(-r * 1.24, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      drawEnemyEyes(ctx, -r * 0.24, -2, r * 0.17, 'narrow', '#ffffff', '#1b1b1b');
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-r * 0.42, -2, r * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = e.telegraphTimer > 0 ? 'rgba(232, 121, 249, 0.55)' : 'rgba(163, 230, 53, 0.35)';
      ctx.fill();
    } else if (e.kind === 'quiabo') {
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.arc(-5 - stride * 0.8, r * 0.9, 3.6, 0, Math.PI * 2);
      ctx.arc(5 + stride * 0.8, r * 0.9, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-r * 1.15, 2);
      ctx.quadraticCurveTo(-r * 0.3, -r * 0.95, r * 0.82, -r * 0.68);
      ctx.quadraticCurveTo(r * 1.05, 0, r * 0.72, r * 0.72);
      ctx.quadraticCurveTo(-r * 0.3, r * 0.85, -r * 1.15, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!flash) {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, -r * 0.18);
        ctx.quadraticCurveTo(0, -r * 0.55, r * 0.58, -r * 0.36);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.enemyOutline;
        ctx.lineWidth = 2.2;
      }
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(r * 0.45, -r * 0.65);
      ctx.lineTo(r * 1.08, -r * 1.05);
      ctx.lineTo(r * 0.8, -r * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawEnemyEyes(ctx, -r * 0.25, -2, r * 0.16, 'narrow', '#ffffff', '#1b1b1b');
      ctx.beginPath();
      ctx.arc(-r * 0.25, 3, r * 0.24, 0.1, Math.PI - 0.1);
      ctx.stroke();
    } else if (e.kind === 'couve_bomba') {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 1, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flash ? '#ffffff' : accentColor;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.ellipse(side * r * 0.72, 2, r * 0.36, r * 0.72, side * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-6, -r - 4, 12, 6, 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -r - 4);
      ctx.quadraticCurveTo(4, -r - 13, 10, -r - 11);
      ctx.stroke();

      const sparkR = e.telegraphTimer > 0 ? 5.8 + Math.sin(view.simTime * 28) * 1.8 : 4.2;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(10, -r - 11, sparkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(10, -r - 11, sparkR * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = PALETTE.enemyOutline;
      ctx.lineWidth = 2.2;
      drawEnemyEyes(ctx, -r * 0.18, 0, r * 0.18, 'angry', '#fef08a', '#7f1d1d');
    } else if (e.kind === 'espinafre') {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.quadraticCurveTo(r * 0.95, -r * 0.45, r * 0.82, r * 0.78);
      ctx.lineTo(r * 0.4, r * 0.48);
      ctx.lineTo(0, r * 0.92);
      ctx.lineTo(-r * 0.4, r * 0.48);
      ctx.lineTo(-r * 0.82, r * 0.78);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.45, 0, -r * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (!flash) {
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.85);
        ctx.lineTo(0, r * 0.42);
        ctx.moveTo(0, -r * 0.25);
        ctx.lineTo(-r * 0.45, -r * 0.45);
        ctx.moveTo(0, -r * 0.25);
        ctx.lineTo(r * 0.45, -r * 0.45);
        ctx.stroke();
      }

      const wispAngle = view.simTime * 3 + e.age;
      ctx.fillStyle = '#a7f3d0';
      ctx.beginPath();
      ctx.arc(Math.cos(wispAngle) * (r + 5), Math.sin(wispAngle) * 6, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -2, r * 0.18, r * 0.24, -0.2, 0, Math.PI * 2);
      ctx.ellipse(r * 0.14, -2, r * 0.18, r * 0.24, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bossId = view.worldId;
      const bossPalette = BOSS_PALETTES[bossId] ?? BOSS_PALETTES[1];
      const capeColor = bossPalette.cape;
      const bossBody = flash ? '#ffffff' : (bossPalette.body ?? bodyColor);
      const bossCrown = flash ? '#ffffff' : (bossPalette.crown ?? accentColor);

      if (bossId === 4) {
        ctx.globalAlpha = 0.86;
      }

      ctx.fillStyle = capeColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.35);
      ctx.lineTo(r * 1.05, -r * 0.25);
      ctx.lineTo(r * 1.15, r * 0.92);
      if (bossId === 4) {
        ctx.lineTo(r * 0.55, r * 0.7);
        ctx.lineTo(0, r * 0.96);
      }
      ctx.lineTo(-r * 0.55, r * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bossBody;
      ctx.beginPath();
      if (bossId === 3) {
        ctx.ellipse(0, 2, r * 0.84, r * 1.04, 0, 0, Math.PI * 2);
      } else if (bossId === 6) {
        ctx.ellipse(0, 3, r * 0.92, r * 1.02, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 2, r * 0.96, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      if (bossId === 2) {
        ctx.fillStyle = bossCrown;
        ctx.beginPath();
        ctx.arc(0, -r * 0.55, r * 0.65, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(0, -r * 0.45, r * 0.86, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.3);
        ctx.quadraticCurveTo(10, -r * 1.5, 14, -r * 1.28);
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(15, -r * 1.28, 5 + Math.sin(view.simTime * 18) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (bossId === 3) {
        ctx.fillStyle = bossCrown;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.72);
        ctx.lineTo(0, -r * 1.25);
        ctx.lineTo(r * 0.55, -r * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (bossId === 4) {
        ctx.fillStyle = bossCrown;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.32);
        ctx.lineTo(r * 0.78, -r * 0.48);
        ctx.lineTo(-r * 0.78, -r * 0.48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const wAng = view.simTime * 3.6;
        ctx.fillStyle = '#a7f3d0';
        ctx.beginPath();
        ctx.arc(Math.cos(wAng) * (r + 10), Math.sin(wAng) * 12, 4.5, 0, Math.PI * 2);
        ctx.arc(Math.cos(wAng + Math.PI) * (r + 10), Math.sin(wAng + Math.PI) * 12, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (bossId === 6) {
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath();
        ctx.arc(4, r * 0.24, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a3e635';
        ctx.beginPath();
        ctx.arc(-r * 1.05, -2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-r * 1.12, -16, 6, 8);
      } else {
        ctx.fillStyle = bossCrown;
        for (const [bx, by, br] of [
          [-r * 0.56, -r * 0.62, r * 0.38],
          [r * 0.56, -r * 0.62, r * 0.38],
          [-r * 0.22, -r * 0.84, r * 0.42],
          [r * 0.22, -r * 0.84, r * 0.42],
          [0, -r * 0.92, r * 0.44],
        ] as const) {
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = bossId === 5 ? '#f43f5e' : '#fbbf24';
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(side * r * 0.55, -r * 0.72);
          ctx.quadraticCurveTo(side * r * 1.15, -r * 1.1, side * r * 0.92, -r * 1.24);
          ctx.quadraticCurveTo(side * r * 0.78, -r * 0.95, side * r * 0.38, -r * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        if (bossId === 5) {
          ctx.fillStyle = PALETTE.goldHighlight;
          ctx.beginPath();
          ctx.moveTo(-14, -r * 0.95);
          ctx.lineTo(-10, -r * 1.26);
          ctx.lineTo(0, -r * 1.08);
          ctx.lineTo(10, -r * 1.26);
          ctx.lineTo(14, -r * 0.95);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.fillStyle = bossId === 3 ? '#1e293b' : '#4d7c0f';
      ctx.beginPath();
      ctx.roundRect(-r * (bossId === 3 ? 1.38 : 1.18), -6, r * (bossId === 3 ? 0.68 : 0.48), bossId === 3 ? 9 : 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = bossId === 4 ? '#2dd4bf' : bossId === 5 ? '#f43f5e' : '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(-r * 0.85, -r * 0.25, 11, 8, -0.3, 0, Math.PI * 2);
      ctx.ellipse(r * 0.85, -r * 0.25, 11, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (bossId !== 6) {
        ctx.fillStyle = '#6b3e26';
        ctx.beginPath();
        ctx.roundRect(-r * 0.82, r * 0.35, r * 1.64, 11, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.goldHighlight;
        ctx.beginPath();
        ctx.roundRect(-8, r * 0.32, 16, 15, 3);
        ctx.fill();
        ctx.stroke();
      }

      if (e.shellHp > 0) {
        const shellPct = Math.max(0.08, e.shellHp / Math.max(1, e.maxShellHp));
        ctx.strokeStyle = bossId === 6 ? '#3f6212' : '#78350f';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 2, r + 5, Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 1.9 * shellPct);
        ctx.stroke();
        ctx.strokeStyle = bossId === 4 ? '#2dd4bf' : '#d97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 2, r + 5, Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 1.9 * shellPct);
        ctx.stroke();
      }

      const eyePupil = bossId === 4 ? '#2dd4bf' : bossId === 6 ? '#84cc16' : '#dc2626';
      drawEnemyEyes(ctx, -r * 0.14, -4, r * 0.16, 'angry', '#fef08a', eyePupil);
      if (bossId === 3) {
        ctx.strokeStyle = PALETTE.goldHighlight;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-r * 0.35, -4, r * 0.24, 0, Math.PI * 2);
        ctx.stroke();
      } else if (bossId === 6) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(-r * 0.48, -11, r * 0.68, 13);
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-r * 0.34, r * 0.12, r * 0.48, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (e.isElite && e.kind !== 'boss' && !e.dying) {
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, spriteSpec.anchorYOffset * 0.4, r + 9, view.simTime * 2.5, view.simTime * 2.5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (e.shredTimer > 0) {
      ctx.strokeStyle = '#b8e829';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, spriteSpec.anchorYOffset * 0.4, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    if (!e.dying && e.hopTelegraphTimer > 0 && (view.laneCount ?? 3) > 1) {
      const laneYs = getActiveLaneYs(view.laneCount ?? 3);
      const targetY = laneYs[e.hopTargetLane] ?? e.y;
      const goingUp = targetY < e.y;
      const pulse = 0.65 + 0.35 * Math.abs(Math.sin(view.simTime * 16));
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.x - 16, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '400 14px "Lilita One", "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.2;
      const arrow = goingUp ? '▲' : '▼';
      const ay = e.y + (goingUp ? -r - 18 : r + 18);
      ctx.strokeText(arrow, e.x, ay);
      ctx.fillStyle = '#5eead4';
      ctx.fillText(arrow, e.x, ay);
      ctx.restore();
    }

    if (!e.dying && e.kind !== 'boss' && e.hp < e.maxHp) {
      const bw = r * 1.95;
      const barY = spriteDrawn
        ? e.y + motion.offsetY + spriteSpec.anchorYOffset - spriteSpec.targetHeight * 0.5 - 7
        : e.y - r - 12;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.52)';
      ctx.fillRect(e.x + motion.offsetX - bw / 2, barY, bw, 4.2);
      ctx.fillStyle = hpRatio < 0.35 ? '#ef4444' : '#84cc16';
      ctx.fillRect(e.x + motion.offsetX - bw / 2, barY, bw * hpRatio, 4.2);
      ctx.restore();
    }
  }
}

function drawEnemyEyes(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  y: number,
  eyeR: number,
  expression: 'angry' | 'narrow',
  scleraColor: string,
  pupilColor: string
): void {
  const lx = centerX - eyeR * 1.35;
  const rx = centerX + eyeR * 1.35;

  ctx.fillStyle = scleraColor;
  ctx.beginPath();
  ctx.arc(lx, y, eyeR, 0, Math.PI * 2);
  ctx.arc(rx, y, eyeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pupilColor;
  ctx.beginPath();
  ctx.arc(lx - eyeR * 0.25, y, eyeR * 0.52, 0, Math.PI * 2);
  ctx.arc(rx - eyeR * 0.25, y, eyeR * 0.52, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1b2410';
  ctx.lineWidth = Math.max(1.8, eyeR * 0.5);
  const dip = expression === 'angry' ? eyeR * 0.65 : eyeR * 0.35;
  ctx.beginPath();
  ctx.moveTo(lx - eyeR * 1.1, y - eyeR * 1.15);
  ctx.lineTo(lx + eyeR * 0.8, y - eyeR * 1.15 + dip);
  ctx.moveTo(rx + eyeR * 1.1, y - eyeR * 1.15);
  ctx.lineTo(rx - eyeR * 0.8, y - eyeR * 1.15 + dip);
  ctx.stroke();
}

export function renderFireModePickups(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  for (const pk of view.fireModePickups) {
    if (!pk.active) continue;
    const modeDef = HERO_FIRE_MODES[pk.modeId] ?? HERO_FIRE_MODES.cone;
    const bobY = Math.sin(pk.bobPhase) * 4;
    const blinkAlpha = pk.life < 2.5 ? 0.55 + 0.45 * Math.abs(Math.sin(view.simTime * 11)) : 1;

    const pkPt = battleToScreen(pk.x, pk.y);
    ctx.save();
    ctx.translate(pkPt.x, pkPt.y + bobY);
    ctx.globalAlpha = blinkAlpha;

    ctx.fillStyle = modeDef.accentColor;
    ctx.globalAlpha = blinkAlpha * 0.26;
    ctx.beginPath();
    ctx.arc(0, 0, pk.radius + 7 + Math.sin(view.simTime * 7) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = blinkAlpha;
    ctx.fillStyle = modeDef.accentColor;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-16, -15, 32, 30, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.icingWhite;
    ctx.beginPath();
    ctx.roundRect(-12, -12, 24, 5, 3);
    ctx.fill();

    ctx.font = '400 11px "Lilita One", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pk.modeId === 'cone' || pk.modeId === 'metralhadora' ? PALETTE.outlineInk : '#ffffff';
    ctx.fillText(modeDef.shortLabel.slice(0, 6).toUpperCase(), 0, 2);

    ctx.font = '400 10.5px "Lilita One", "Baloo 2", sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 3.2;
    ctx.strokeText('BÔNUS', 0, -21);
    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.fillText('BÔNUS', 0, -21);

    ctx.restore();
  }
}

export function renderLaneHazards(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  const heroX = view.heroX;
  const spawnX = view.enemySpawnX;
  const roadW = Math.max(80, spawnX - heroX - 18);
  const laneCount = view.laneCount ?? 3;
  const activeLaneYs = getActiveLaneYs(laneCount);
  const metrics = getIsoLaneTerraceMetrics(laneCount);
  const deckHalfLogicY = metrics.deckHalfH / BATTLE_ISO.yScale;

  const traceIsoZone = (x0: number, x1: number, yBack: number, yFront: number) => {
    const p0 = battleToScreen(x0, yBack);
    const p1 = battleToScreen(x1, yBack);
    const p2 = battleToScreen(x1, yFront);
    const p3 = battleToScreen(x0, yFront);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
  };

  if (view.waveMutator && view.waveMutator !== 'normal') {
    const t = view.reduceMotion ? 0 : view.simTime;
    ctx.save();
    for (let li = 0; li < activeLaneYs.length; li++) {
      const ly = activeLaneYs[li];
      const yBack = ly - deckHalfLogicY + 4;
      const yFront = ly + deckHalfLogicY - 4;
      if (view.waveMutator === 'acid_rain') {
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.28)';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 6; i++) {
          const rx = heroX + 24 + (((i * 88 + t * 54 + li * 41) % roadW) + roadW) % roadW;
          const ry = yBack + 8 + (((i * 29 + t * 80) % Math.max(20, yFront - yBack - 16)) + Math.max(20, yFront - yBack - 16)) % Math.max(20, yFront - yBack - 16);
          const rp = battleToScreen(rx, ry);
          ctx.beginPath();
          ctx.moveTo(rp.x, rp.y);
          ctx.lineTo(rp.x - 7, rp.y + 11);
          ctx.stroke();
        }
      } else if (view.waveMutator === 'turbo_march') {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 4; i++) {
          const cx = spawnX - 30 - (((i * 115 + t * 88 + li * 33) % roadW) + roadW) % roadW;
          const cp = battleToScreen(cx, ly);
          ctx.beginPath();
          ctx.moveTo(cp.x + 6, cp.y - 8);
          ctx.lineTo(cp.x, cp.y);
          ctx.lineTo(cp.x + 6, cp.y + 8);
          ctx.stroke();
        }
      } else if (view.waveMutator === 'bonus_shower') {
        ctx.fillStyle = 'rgba(255, 214, 59, 0.36)';
        for (let i = 0; i < 5; i++) {
          const sx = heroX + 32 + (((i * 96 + li * 47 + t * 24) % roadW) + roadW) % roadW;
          const sy = yBack + 8 + ((i * 23 + li * 19) % Math.max(16, yFront - yBack - 16));
          const sp = battleToScreen(sx, sy);
          const rad = 2.2 + (view.reduceMotion ? 0.5 : Math.abs(Math.sin(t * 4 + i)) * 1.4);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (view.waveMutator === 'iron_rind') {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 2;
        traceIsoZone(heroX + 8, heroX + roadW - 4, yBack, yFront);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  for (const hz of view.laneHazards) {
    if (!hz.active) continue;
    const ly = activeLaneYs[hz.laneIndex];
    if (typeof ly !== 'number') continue;
    const x0 = heroX - 16;
    const x1 = x0 + roadW * 0.45;
    const yBack = ly - deckHalfLogicY + 4;
    const yFront = ly + deckHalfLogicY - 4;

    ctx.save();
    if (hz.state === 'telegraph') {
      const pulse = 0.28 + 0.28 * Math.abs(Math.sin(view.simTime * 12));
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse * 0.45})`;
      traceIsoZone(x0, x1, yBack, yFront);
      ctx.fill();
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      traceIsoZone(x0 + 2, x1 - 2, yBack + 2, yFront - 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const warnPt = battleToScreen(heroX + 26, ly);
      drawCanvasWarningIcon(ctx, warnPt.x, warnPt.y, 13, '#fbbf24', PALETTE.outlineInk);
      ctx.font = '400 13px "Lilita One", "Baloo 2", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = PALETTE.outlineInk;
      ctx.lineWidth = 3.2;
      ctx.strokeText('SAIA DA FAIXA!', warnPt.x + 14, warnPt.y);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('SAIA DA FAIXA!', warnPt.x + 14, warnPt.y);
    } else {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
      traceIsoZone(x0, x1, yBack, yFront);
      ctx.fill();
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 2.5;
      traceIsoZone(x0 + 2, x1 - 2, yBack + 2, yFront - 2);
      ctx.stroke();

      ctx.fillStyle = '#65a30d';
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 1.6;
      for (let sx = heroX + 18; sx < heroX + roadW * 0.4; sx += 32) {
        const sp = battleToScreen(sx, ly);
        const bob = Math.sin(view.simTime * 10 + sx) * 4;
        ctx.beginPath();
        ctx.moveTo(sp.x - 6, sp.y + 8 + bob * 0.25);
        ctx.lineTo(sp.x, sp.y - 14 + bob * 0.5);
        ctx.lineTo(sp.x + 6, sp.y + 8 + bob * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function renderVitamins(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  for (const v of view.vitamins) {
    if (!v.active) continue;
    ctx.save();
    const speed = Math.hypot(v.vx, v.vy) || 1;
    const tailX = v.x - (v.vx / speed) * 18;
    const tailY = v.y - (v.vy / speed) * 18;
    const vPt = battleToScreen(v.x, v.y);
    const tailPt = battleToScreen(tailX, tailY);
    ctx.strokeStyle = v.reflected ? 'rgba(56, 189, 248, 0.72)' : 'rgba(244, 63, 94, 0.55)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailPt.x, tailPt.y);
    ctx.lineTo(vPt.x, vPt.y);
    ctx.stroke();

    ctx.translate(vPt.x, vPt.y);
    ctx.rotate(view.simTime * 7);
    ctx.fillStyle = v.reflected ? 'rgba(56, 189, 248, 0.45)' : 'rgba(244, 63, 94, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, v.radius + 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = v.reflected ? '#38bdf8' : '#a3e635';
    ctx.strokeStyle = v.reflected ? PALETTE.goldHighlight : '#881337';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, v.radius + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1.8, -1.8, v.radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderParticles(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  for (const pt of view.particles) {
    if (!pt.active) continue;
    const lifeNorm = Math.max(0, pt.life / pt.maxLife);
    const r = pt.size * (0.35 + 0.65 * lifeNorm);
    const ptPos = pt.y < BALANCE.BATTLE_LANE_BOTTOM + 24 ? battleToScreen(pt.x, pt.y) : { x: pt.x, y: pt.y };
    ctx.save();
    ctx.translate(ptPos.x, ptPos.y);
    ctx.rotate(pt.rot);
    ctx.globalAlpha = Math.min(1, lifeNorm * 1.15);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'rect') {
      ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
    } else if (pt.shape === 'star') {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.45);
      ctx.lineTo(r * 0.48, -r * 0.48);
      ctx.lineTo(r * 1.45, 0);
      ctx.lineTo(r * 0.48, r * 0.48);
      ctx.lineTo(0, r * 1.45);
      ctx.lineTo(-r * 0.48, r * 0.48);
      ctx.lineTo(-r * 1.45, 0);
      ctx.lineTo(-r * 0.48, -r * 0.48);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawSparkleStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#240d1e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.34;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function renderFloatingTexts(ctx: CanvasRenderingContext2D, view: CombatRenderView): void {
  const active = view.floatingTexts.filter((ft) => ft.active);
  if (active.length === 0) return;

  // Sort so shell/normal stay behind extra, crit, crit_extra, and callouts
  active.sort((a, b) => {
    const orderA = a.kind === 'callout' ? 5 : computeDamageNumberStyle(a.kind).drawOrder;
    const orderB = b.kind === 'callout' ? 5 : computeDamageNumberStyle(b.kind).drawOrder;
    return orderA - orderB;
  });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  for (const ft of active) {
    const ageNorm = ft.maxLife > 0 ? Math.max(0, Math.min(1, 1 - ft.life / ft.maxLife)) : 1;
    const { scaleMult, alpha } = computeFloatingTextRenderState(ft.kind, ageNorm);
    if (alpha <= 0.01) continue;

    const ftPos = ft.y < BALANCE.BATTLE_LANE_BOTTOM + 24 ? battleToScreen(ft.x, ft.y) : { x: ft.x, y: ft.y };
    const isCallout = ft.kind === 'callout';
    const size = Math.round((isCallout ? 14.5 : 16) * ft.scale);
    const strokeW = Math.max(isCallout ? 2.8 : 3.4, size * (isCallout ? 0.22 : 0.24));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(ftPos.x, ftPos.y);
    if (ft.rot !== 0) ctx.rotate(ft.rot);
    ctx.scale(scaleMult, scaleMult);
    ctx.font = `400 ${size}px "Lilita One", "Baloo 2", sans-serif`;

    // Crisp outer halo glow for bonus & critical hits
    if (ft.kind === 'crit' || ft.kind === 'crit_extra' || ft.kind === 'extra') {
      ctx.save();
      ctx.strokeStyle =
        ft.kind === 'crit_extra'
          ? 'rgba(255, 79, 154, 0.52)'
          : ft.kind === 'crit'
            ? 'rgba(255, 214, 59, 0.52)'
            : 'rgba(244, 114, 182, 0.42)';
      ctx.lineWidth = strokeW + 3.4;
      ctx.strokeText(ft.text, 0, 0);
      ctx.restore();
    }

    // Grounded espresso drop shadow for punchy contrast against bright pastel tiles
    ctx.fillStyle = 'rgba(24, 7, 16, 0.58)';
    ctx.fillText(ft.text, 1.5, 2.2);

    // Primary thick dark ink outline
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = strokeW;
    ctx.strokeText(ft.text, 0, 0);

    // Subtle cream rim accent on crit_extra hits
    if (ft.kind === 'crit_extra') {
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.strokeText(ft.text, 0, 0);
    }

    // Rich vertical gradient fill
    if (!isCallout && ft.secondaryColor && ft.secondaryColor !== ft.color) {
      const grad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
      grad.addColorStop(0, ft.color);
      grad.addColorStop(1, ft.secondaryColor);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = ft.color;
    }
    ctx.fillText(ft.text, 0, 0);

    // Tiny arcade sparkle on crit / crit_extra during impact burst
    if ((ft.kind === 'crit' || ft.kind === 'crit_extra') && ageNorm < 0.58) {
      const sp = 1 - ageNorm / 0.58;
      const offsetX = size * (ft.text.length * 0.34 + 0.25);
      drawSparkleStar(ctx, offsetX, -size * 0.38, 4.2 + sp * 3.0, '#fff7d6');
      if (ft.kind === 'crit_extra') {
        drawSparkleStar(ctx, -offsetX, size * 0.26, 3.2 + sp * 2.4, '#ff9ad5');
      }
    }

    ctx.restore();
  }
  ctx.restore();
}
