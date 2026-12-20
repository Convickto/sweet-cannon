import { BALANCE } from '../balance';
import { drawCanvasBoltIcon, drawCanvasHourglassIcon } from '../canvasIcons';
import { CANDIES, HERO_FIRE_MODES } from '../catalog';
import { selectHeroSpriteFrame } from '../heroSprites';
import { battleToScreen, computeStorageCapacities } from '../rules';
import { CANNON_SKIN_PALETTES, CHAMBER_GEOMETRY, PALETTE } from '../theme';
import type { CannonAndHeroRenderView } from './renderTypes';

export function renderChibiHero(
  ctx: CanvasRenderingContext2D,
  view: CannonAndHeroRenderView
): void {
  const t = view.simTime;
  const isHurt = view.heroHurtTimer > 0;
  const isShooting = view.heroShotTimer > 0;
  const hurtNorm = isHurt ? view.heroHurtTimer / view.heroHurtDuration : 0;
  const shotNorm = isShooting ? view.heroShotTimer / view.heroShotDuration : 0;

  const isJumping = view.heroJumpDir !== 0 && view.screenState === 'playing';
  const jumpArc = isJumping ? Math.sin(Math.max(0, Math.min(1, view.heroJumpProgress)) * Math.PI) : 0;
  const jumpAirOffsetY = isJumping ? -jumpArc * (view.heroJumpDir < 0 ? 12 : 7) : 0;

  const breath = Math.sin(t * 2.5);
  const bob = isJumping ? 0 : Math.sin(t * 2.2) * 2.4;
  const crestBob = Math.sin(t * 2.5 - 0.85) * 1.8;
  const nozzleIdleSway = Math.sin(t * 3.1) * 1.4;

  const hurtOffsetX = isHurt ? -Math.sin(hurtNorm * Math.PI) * view.heroHurtKnockback : 0;
  const heroPt = battleToScreen(view.heroX, view.heroY);
  // Shift sprite origin upward so the hero's feet & ground shadow (local y = +26) sit dead-center on the lane.
  const HERO_FOOT_OFFSET_Y = 26;
  const x = heroPt.x - view.heroRecoil * 4.5 + hurtOffsetX;
  const y = heroPt.y - HERO_FOOT_OFFSET_Y + bob + jumpAirOffsetY;
  const fatFactor = view.heroHp >= 3 ? 1.12 : view.heroHp === 2 ? 0.94 : view.heroHp === 1 ? 0.78 : 0.64;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(view.heroTilt);

  const shadowScale = isJumping ? 1 - jumpArc * 0.28 : 1;
  ctx.fillStyle = `rgba(130, 50, 90, ${isJumping ? 0.22 - jumpArc * 0.08 : 0.22})`;
  ctx.beginPath();
  ctx.ellipse(
    0,
    26 - bob * 0.45 - jumpAirOffsetY * 0.85,
    22 * fatFactor * view.heroSquashX * shadowScale,
    5.5 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const breathSx = 1 + breath * 0.025;
  const breathSy = 1 - breath * 0.025;
  const activeModeDef = HERO_FIRE_MODES[view.activeFireMode] ?? HERO_FIRE_MODES.cadenciado;

  if (view.screenState === 'playing' && view.activeFireMode !== 'cadenciado') {
    ctx.save();
    ctx.globalAlpha = 0.34 + 0.16 * Math.sin(t * 9);
    ctx.strokeStyle = activeModeDef.accentColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const shotProgress = isShooting && view.heroShotDuration > 0 ? 1 - shotNorm : 0;
  const moveSpeed = Math.abs(view.heroVy);
  const isMoving = moveSpeed > 28;
  const frameCoords = selectHeroSpriteFrame({
    screenState: view.screenState,
    isHurt,
    isMoving,
    isShooting,
    shotProgress,
    reserveCount: view.heroAmmoQueueLength,
    fireMode: view.activeFireMode,
    candyId: view.equippedCandy,
    simTime: t,
    bonusCelebrateTimer: view.bonusCelebrateTimer,
    moveSpeed,
    movePhase: view.heroMovePhase,
    jumpDir: view.heroJumpDir,
    jumpProgress: view.heroJumpProgress,
  });

  ctx.save();
  ctx.scale(view.heroSquashX * breathSx, view.heroSquashY * breathSy);

  const spriteDrawn = view.heroSpriteSheet.drawFrame(
    ctx,
    frameCoords.sheet,
    frameCoords.row,
    frameCoords.col,
    2,
    8,
    86,
    1,
    1,
    1
  );

  if (spriteDrawn) {
    if (isHurt) {
      ctx.fillStyle = `rgba(255, 52, 92, ${hurtNorm * 0.34})`;
      ctx.beginPath();
      ctx.arc(0, -4, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    if (view.heroMuzzleFlash > 0) {
      ctx.globalAlpha = view.heroMuzzleFlash * 0.85;
      ctx.fillStyle =
        view.heroShotStyle === 'special'
          ? PALETTE.goldHighlight
          : view.heroShotStyle === 'heavy'
            ? '#ff9f43'
            : activeModeDef.accentColor;
      const flashR =
        (view.heroShotStyle === 'heavy' ? 14 : view.heroShotStyle === 'special' ? 16 : 10) *
        view.heroMuzzleFlash;
      ctx.beginPath();
      ctx.arc(32, -2, flashR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  } else {
    ctx.restore();
    ctx.scale(0.82 * view.heroSquashX * breathSx, 0.82 * view.heroSquashY * breathSy);

    if (isShooting && view.heroShotStyle === 'special') {
      ctx.globalAlpha = shotNorm * 0.55;
      ctx.strokeStyle = PALETTE.goldHighlight;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -2, 34 + (1 - shotNorm) * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (isHurt) {
      ctx.globalAlpha = hurtNorm;
      ctx.fillStyle = '#bae6fd';
      const d = (1 - hurtNorm) * 22;
      ctx.beginPath();
      ctx.arc(-20 - d * 0.6, -24 - d * 0.4, 3.2, 0, Math.PI * 2);
      ctx.arc(16 + d * 0.4, -28 - d * 0.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = isHurt ? '#ff8fa3' : '#ffccd9';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 11, 22 * fatFactor, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    let nozzleX = 11;
    const nozzleY = 5 + nozzleIdleSway;
    let nozzleAngle = Math.sin(t * 2.2) * 0.05;
    let nozzleScaleX = 1;
    let nozzleScaleY = 1;
    if (isHurt) {
      nozzleAngle = -0.35 * hurtNorm;
      nozzleX = 9;
    } else if (isShooting) {
      const kick = Math.sin(shotNorm * Math.PI);
      if (view.heroShotStyle === 'heavy') {
        nozzleX = 11 - kick * 4.5;
        nozzleAngle = -kick * 0.22;
        nozzleScaleX = 0.85;
        nozzleScaleY = 1.24;
      } else if (view.heroShotStyle === 'special') {
        nozzleX = 11 + kick * 2;
        nozzleAngle = -kick * 0.14;
        nozzleScaleX = 1.15;
        nozzleScaleY = 1.15;
      } else {
        nozzleX = 11 + kick * 3;
        nozzleAngle = kick * 0.12;
        nozzleScaleX = 1.12;
        nozzleScaleY = 0.9;
      }
    }
    ctx.translate(nozzleX, nozzleY);
    ctx.rotate(nozzleAngle);
    ctx.scale(nozzleScaleX, nozzleScaleY);

    ctx.fillStyle = isShooting && view.heroShotStyle === 'special' ? PALETTE.goldHighlight : PALETTE.strawberryAccent;
    ctx.beginPath();
    ctx.roundRect(0, -5.5, 18, 11, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.icingWhite;
    ctx.beginPath();
    ctx.roundRect(14, -6.5, 5, 13, 2.5);
    ctx.fill();
    ctx.stroke();

    if (view.heroMuzzleFlash > 0) {
      ctx.globalAlpha = view.heroMuzzleFlash * 0.82;
      ctx.fillStyle = view.heroShotStyle === 'special' ? PALETTE.goldHighlight : view.heroShotStyle === 'heavy' ? '#ff9f43' : '#ffe082';
      const flashR = (view.heroShotStyle === 'heavy' ? 14 : view.heroShotStyle === 'special' ? 15 : 10) * view.heroMuzzleFlash;
      ctx.beginPath();
      ctx.arc(24, 0, flashR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(2, 10, 12 * fatFactor, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const headOffsetY = isHurt ? 2.5 * hurtNorm : isShooting && view.heroShotStyle === 'heavy' ? -1.5 * shotNorm : 0;
    ctx.save();
    ctx.translate(0, headOffsetY);

    ctx.fillStyle = '#ffe5d4';
    ctx.beginPath();
    ctx.arc(0, -13, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(crestBob * 0.45, -crestBob * 0.35);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -31, 8.5, 0, Math.PI * 2);
    ctx.arc(0, -35, 10, 0, Math.PI * 2);
    ctx.arc(6, -31, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (view.heroHp === 1 && !isHurt) {
      const dropY = -20 + ((t * 14) % 8);
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(-13, dropY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const blinking = view.heroBlinkTimer < 0.13;
    ctx.fillStyle = PALETTE.outlineInk;
    ctx.strokeStyle = PALETTE.outlineInk;
    if (isHurt) {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -16);
      ctx.lineTo(1, -13);
      ctx.lineTo(-4, -10);
      ctx.moveTo(12, -16);
      ctx.lineTo(7, -13);
      ctx.lineTo(12, -10);
      ctx.stroke();
    } else if (isShooting && view.heroShotStyle === 'heavy') {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-1, -12, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(9, -12, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (blinking) {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -13);
      ctx.lineTo(2, -13);
      ctx.moveTo(6, -13);
      ctx.lineTo(12, -13);
      ctx.stroke();
    } else {
      const eyeR = isShooting && view.heroShotStyle === 'special' ? 3.1 : 2.6;
      ctx.beginPath();
      ctx.arc(-1, -13, eyeR, 0, Math.PI * 2);
      ctx.arc(9, -13, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isShooting && view.heroShotStyle === 'special' ? PALETTE.goldHighlight : '#ffffff';
      ctx.beginPath();
      ctx.arc(-0.5, -14, 1.1, 0, Math.PI * 2);
      ctx.arc(9.5, -14, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    const cheekR = isShooting && view.heroShotStyle === 'light' ? 3.2 : 2.6;
    ctx.fillStyle = isHurt ? '#fb7185' : '#ff7eb3';
    ctx.beginPath();
    ctx.arc(-6, -8, cheekR, 0, Math.PI * 2);
    ctx.arc(13, -8, cheekR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (isHurt || view.heroHp === 0) {
      ctx.arc(4, -3.5, 3.8, Math.PI * 1.05, Math.PI * 1.95);
    } else if (isShooting && view.heroShotStyle === 'heavy') {
      ctx.ellipse(4, -5.5, 2.6, 2.0, 0, 0, Math.PI * 2);
    } else if (isShooting && view.heroShotStyle === 'special') {
      ctx.arc(4, -7, 4.5, 0, Math.PI);
    } else {
      ctx.arc(4, -7, 3.8, 0.1, Math.PI - 0.1);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (view.heroCalloutTimer > 0 && view.heroCallout) {
    const alpha = Math.min(1, view.heroCalloutTimer / 0.28);
    ctx.globalAlpha = alpha;
    ctx.font = '800 14px "Baloo 2", sans-serif';
    const tw = ctx.measureText(view.heroCallout).width + 18;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(24, -49, tw, 23, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.outlineInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(view.heroCallout, 24 + tw / 2, -37.5);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  if (view.screenState === 'playing' && view.heroAmmoQueueLength > 0) {
    const enemiesPresent = view.hasActiveEnemiesOnScreen;
    const isManualWaiting = view.heroControlMode === 'manual';
    const modeDef = HERO_FIRE_MODES[view.activeFireMode] ?? HERO_FIRE_MODES.cadenciado;
    const countText = String(view.heroAmmoQueueLength);
    const badgeX = heroPt.x - 4;
    const badgeY = Math.max(92, y - 48);
    ctx.save();
    ctx.font = '400 12.5px "Lilita One", "Baloo 2", sans-serif';
    const textW = ctx.measureText(countText).width;
    const bw = Math.max(44, textW + 25);
    ctx.fillStyle = isManualWaiting
      ? PALETTE.goldHighlight
      : enemiesPresent
        ? modeDef.accentColor
        : PALETTE.goldHighlight;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(badgeX - bw / 2, badgeY - 10, bw, 20, 9);
    ctx.fill();
    ctx.stroke();

    const iconX = badgeX - bw / 2 + 11;
    if (enemiesPresent || isManualWaiting) {
      drawCanvasBoltIcon(ctx, iconX, badgeY, 10, PALETTE.icingWhite, PALETTE.outlineInk);
    } else {
      drawCanvasHourglassIcon(ctx, iconX, badgeY, 10, PALETTE.icingWhite, PALETTE.outlineInk);
    }

    const useDarkText =
      isManualWaiting ||
      !enemiesPresent ||
      view.activeFireMode === 'cone' ||
      view.activeFireMode === 'metralhadora';
    ctx.fillStyle = useDarkText ? PALETTE.outlineInk : '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(countText, iconX + 8, badgeY + 0.5);
    ctx.restore();
  }

  if (view.screenState === 'playing' && view.heroControlMode) {
    const modeLabel =
      view.heroControlMode === 'manual'
        ? 'MANUAL'
        : view.heroControlMode === 'assisted'
          ? 'ASSIST.'
          : 'AUTO';
    const badgeColor =
      view.heroControlMode === 'manual'
        ? '#ffd63b'
        : view.heroControlMode === 'assisted'
          ? '#ff4f9a'
          : '#45d9b8';
    const textColor = view.heroControlMode === 'assisted' ? '#ffffff' : PALETTE.outlineInk;
    ctx.save();
    ctx.font = '800 10.5px "Nunito", "Baloo 2", sans-serif';
    const bw = Math.max(44, ctx.measureText(modeLabel).width + 12);
    const by = heroPt.y + 10;
    ctx.fillStyle = badgeColor;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(heroPt.x - bw / 2, by - 8, bw, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(modeLabel, heroPt.x, by + 0.4);
    ctx.restore();
  }
}

export function renderCannonPlatform(
  ctx: CanvasRenderingContext2D,
  view: CannonAndHeroRenderView
): void {
  const railLeft = BALANCE.CANNON_MIN_X - 38;
  const railRight = BALANCE.CANNON_MAX_X + 38;
  const railWidth = railRight - railLeft;
  const topY = BALANCE.CANNON_Y + 21;
  const pillarH = 18;
  const girderY = topY + 18 + pillarH - 2;
  const girderH = 12;
  const lowerSillY = girderY + girderH + 34;
  const leftEdge = view.battleLeft;
  const rightEdge = view.battleRight;
  const fullW = rightEdge - leftEdge;

  ctx.save();

  const underTop = girderY + girderH;
  const underBottom = Math.max(1080, view.logicalViewHeight + 140);
  const underGrad = ctx.createLinearGradient(0, underTop, 0, underTop + 140);
  underGrad.addColorStop(0, '#461e36');
  underGrad.addColorStop(1, '#2b1122');
  ctx.fillStyle = underGrad;
  ctx.fillRect(leftEdge - 8, underTop, fullW + 16, underBottom - underTop);

  ctx.fillStyle = 'rgba(24, 8, 18, 0.42)';
  ctx.fillRect(leftEdge - 8, underTop, fullW + 16, 8);

  ctx.fillStyle = 'rgba(28, 10, 22, 0.45)';
  ctx.strokeStyle = 'rgba(130, 74, 48, 0.35)';
  ctx.lineWidth = 2;
  for (const [bx, bw] of [
    [148, 146],
    [346, 146],
  ] as const) {
    ctx.beginPath();
    ctx.roundRect(bx, lowerSillY + 16, bw, 96, [bw * 0.45, bw * 0.45, 0, 0]);
    ctx.fill();
    ctx.stroke();
  }

  const gearAngle = view.cannonX * 0.012 + view.simTime * 0.28;
  for (const [gx, gy, gr, dir] of [
    [221, topY + 26, 13, 1],
    [418, topY + 26, 13, -1],
  ] as const) {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(gearAngle * dir);
    ctx.fillStyle = '#b47738';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    for (let ti = 0; ti < 8; ti++) {
      ctx.save();
      ctx.rotate((ti * Math.PI) / 4);
      ctx.fillRect(-2.5, -gr - 3.5, 5, 6);
      ctx.strokeRect(-2.5, -gr - 3.5, 5, 6);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4a2237';
    ctx.beginPath();
    ctx.arc(0, 0, gr * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = '#8b4c2c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let tx = railLeft + 18; tx < railRight - 28; tx += 92) {
    ctx.beginPath();
    ctx.moveTo(tx, underTop + 2);
    ctx.lineTo(tx + 46, lowerSillY);
    ctx.moveTo(tx + 92, underTop + 2);
    ctx.lineTo(tx + 46, lowerSillY);
    ctx.stroke();
  }

  ctx.fillStyle = '#6c3824';
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2;
  ctx.fillRect(leftEdge - 6, lowerSillY, fullW + 12, 10);
  ctx.strokeRect(leftEdge - 6, lowerSillY, fullW + 12, 10);

  const girderGrad = ctx.createLinearGradient(0, girderY, 0, girderY + girderH);
  girderGrad.addColorStop(0, '#a6623d');
  girderGrad.addColorStop(1, '#5c311f');
  ctx.fillStyle = girderGrad;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.2;
  ctx.fillRect(leftEdge - 6, girderY, fullW + 12, girderH);
  ctx.strokeRect(leftEdge - 6, girderY, fullW + 12, girderH);

  ctx.fillStyle = '#d99b4e';
  for (let grx = Math.ceil((leftEdge + 12) / 46) * 46; grx < rightEdge - 10; grx += 46) {
    ctx.beginPath();
    ctx.arc(grx, girderY + girderH / 2, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const px of CHAMBER_GEOMETRY.PILLAR_XS) {
    ctx.fillStyle = '#5c311f';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.fillRect(px - 13, underTop, 26, underBottom - underTop);
    ctx.strokeRect(px - 13, underTop, 26, underBottom - underTop);

    ctx.fillStyle = '#d97742';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(px - 11, topY + 18, 22, pillarH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px - 11, topY + 18, 22, pillarH, 4);
    ctx.clip();
    ctx.fillStyle = PALETTE.icingWhite;
    for (let sy = topY + 18; sy < topY + 18 + pillarH; sy += 14) {
      ctx.beginPath();
      ctx.moveTo(px - 14, sy);
      ctx.lineTo(px + 14, sy + 8);
      ctx.lineTo(px + 14, sy + 14);
      ctx.lineTo(px - 14, sy + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(59, 23, 50, 0.22)';
    ctx.fillRect(px - 10, topY + 20, 20, 5);

    ctx.fillStyle = PALETTE.brassTrim;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 15, topY + 18, 30, 7, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6b3e26';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 17, girderY - 5, 34, 8, 3.5);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#e8a864';
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(railLeft, topY + 3, railWidth, 21, 9);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(railLeft + 2, topY + 5, railWidth - 4, 17, 7);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
  ctx.lineWidth = 1.2;
  for (let wx = railLeft - 20; wx < railRight + 20; wx += 18) {
    ctx.beginPath();
    ctx.moveTo(wx, topY + 22);
    ctx.lineTo(wx + 16, topY + 4);
    ctx.moveTo(wx, topY + 4);
    ctx.lineTo(wx + 16, topY + 22);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(92, 42, 30, 0.28)';
  ctx.fillRect(railLeft, topY + 18, railWidth, 6);
  ctx.restore();

  ctx.fillStyle = PALETTE.goldHighlight;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.3;
  for (let rx = railLeft + 22; rx <= railRight - 22; rx += 46) {
    ctx.beginPath();
    ctx.arc(rx, topY + 14.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = PALETTE.icingWhite;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(railLeft - 4, topY - 2, railWidth + 8, 8, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.icingWhite;
  for (let dx = railLeft + 18; dx <= railRight - 18; dx += 34) {
    ctx.beginPath();
    ctx.arc(dx, topY + 6.5, 4.5, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.fillStyle = PALETTE.brassTrim;
  ctx.fillRect(railLeft + 4, topY - 1, railWidth - 8, 2.5);

  const markers: readonly { x: number; color: string }[] = [
    { x: 122, color: PALETTE.strawberryAccent },
    { x: 320, color: '#2dd4bf' },
    { x: 516, color: '#f59e0b' },
  ];
  for (const mk of markers) {
    const aligned = Math.abs(view.cannonX - mk.x) < 26;
    ctx.fillStyle = aligned ? mk.color : 'rgba(59, 23, 50, 0.25)';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(mk.x - 14, topY + 1, 28, 4.5, 2.2);
    ctx.fill();
    ctx.stroke();
  }

  for (const side of [-1, 1] as const) {
    const bx = side < 0 ? railLeft + 4 : railRight - 4;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(bx - 6, topY - 19, 12, 21, 5);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx - 6, topY - 19, 12, 21, 5);
    ctx.clip();
    ctx.fillStyle = '#ff4f9a';
    ctx.fillRect(bx - 6, topY - 15, 12, 4.5);
    ctx.fillRect(bx - 6, topY - 6, 12, 4.5);
    ctx.restore();

    ctx.fillStyle = PALETTE.goldHighlight;
    ctx.beginPath();
    ctx.arc(bx, topY - 21, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function renderConfectionerCannon(
  ctx: CanvasRenderingContext2D,
  view: CannonAndHeroRenderView
): void {
  const x = view.cannonX;
  const y = BALANCE.CANNON_Y + view.cannonRecoil * 5.5;
  const wheelAngle = view.cannonX * 0.085;
  const isReady = view.fireCooldown <= 0.04;
  const skinColors = CANNON_SKIN_PALETTES[view.equippedSkin];

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.86 * view.cannonSquash, 0.86 * (2 - view.cannonSquash));

  ctx.fillStyle = 'rgba(59, 23, 50, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 23.5, 34, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (view.muzzleFlash > 0) {
    ctx.save();
    ctx.translate(0, -37);
    ctx.globalAlpha = view.muzzleFlash * 0.85;
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    const spikes = 6;
    const outerR = 20 * view.muzzleFlash;
    const innerR = 9 * view.muzzleFlash;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const sx = Math.cos(ang) * rad;
      const sy = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 7 * view.muzzleFlash, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const side of [-1, 1] as const) {
    const cx = side * 22;
    ctx.fillStyle = PALETTE.icingWhite;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - 5.5, -10, 11, 18, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = side < 0 ? skinColors.barrel : isReady ? PALETTE.mintAccent : PALETTE.brassTrim;
    ctx.beginPath();
    ctx.roundRect(cx - 3.5, -4, 7, 10, 3);
    ctx.fill();

    ctx.fillStyle = skinColors.trim;
    ctx.beginPath();
    ctx.roundRect(cx - 4.5, -13, 9, 4, 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.lineTo(-13.5, -26);
  ctx.lineTo(13.5, -26);
  ctx.lineTo(18, 8);
  ctx.closePath();
  ctx.fillStyle = skinColors.barrel;
  ctx.fill();

  ctx.save();
  ctx.clip();

  ctx.fillStyle = skinColors.stripe;
  ctx.globalAlpha = 0.28;
  for (let sy = -28; sy < 14; sy += 13) {
    ctx.beginPath();
    ctx.moveTo(-20, sy);
    ctx.lineTo(20, sy + 9);
    ctx.lineTo(20, sy + 13.5);
    ctx.lineTo(-20, sy + 4.5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = skinColors.dark;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(6, -28, 14, 38);
  ctx.fillStyle = skinColors.light;
  ctx.globalAlpha = 0.48;
  ctx.fillRect(-11, -26, 4.5, 34);
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = PALETTE.darkInterior;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -32.5, 16.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skinColors.trim;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-19, -32, 38, 8.5, 4.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.roundRect(-13, -30.2, 10, 2.2, 1.1);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (view.equippedSkin === 'caramel_gold') {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -23.5);
    ctx.quadraticCurveTo(-7, -16, -4, -23.5);
    ctx.quadraticCurveTo(0, -18, 4, -23.5);
    ctx.quadraticCurveTo(8, -15, 11, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (view.equippedSkin === 'berry_royal') {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-7, -23.5);
    ctx.lineTo(-4, -28);
    ctx.lineTo(0, -24.5);
    ctx.lineTo(4, -28);
    ctx.lineTo(7, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (view.equippedSkin === 'golden_chef') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8, -28, 16, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -21, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (view.equippedSkin === 'ruby_royal') {
    ctx.fillStyle = '#ffe4e6';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.lineTo(6, -23.5);
    ctx.lineTo(0, -18);
    ctx.lineTo(-6, -23.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (view.equippedSkin === 'crystal_void') {
    ctx.fillStyle = '#67e8f9';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7, -23.5);
    ctx.lineTo(0, -30);
    ctx.lineTo(7, -23.5);
    ctx.lineTo(0, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (view.equippedSkin === 'aurora_pastel') {
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? 6.4 : 2.9;
      const px = Math.cos(ang) * rad;
      const py = -23.5 + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = '#6b3e26';
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-27, 4, 54, 13, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skinColors.trim;
  ctx.beginPath();
  ctx.roundRect(-25, 4, 50, 4.5, 2.5);
  ctx.fill();

  ctx.fillStyle = skinColors.hub;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-9, 9.5, 18, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  const suffix = view.colorblindMode ? 'cb' : 'std';
  const equippedSprite = view.candySprites.get(`${view.equippedCandy}_${suffix}`);

  ctx.fillStyle = skinColors.trim;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -9.5, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.icingWhite;
  ctx.strokeStyle = PALETTE.outlineInk;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -9.5, 10.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (equippedSprite) {
    ctx.drawImage(equippedSprite, -9.5, -19, 19, 19);
  } else {
    const candyColor = view.colorblindMode
      ? CANDIES[view.equippedCandy].cbColor
      : CANDIES[view.equippedCandy].color;
    ctx.fillStyle = candyColor;
    ctx.beginPath();
    ctx.arc(0, -9.5, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -9.5, 8.2, Math.PI * 1.15, Math.PI * 1.62);
  ctx.stroke();

  for (const wx of [-19, 19]) {
    const wy = 14;
    const r = 10.5;

    ctx.fillStyle = skinColors.wheel;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(wx, wy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.icingWhite;
    ctx.beginPath();
    ctx.arc(wx, wy, r - 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.6;
    for (let s = 0; s < 4; s++) {
      const ang = wheelAngle + (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(ang) * (r - 3.6), wy + Math.sin(ang) * (r - 3.6));
      ctx.stroke();
    }

    ctx.fillStyle = skinColors.hub;
    ctx.strokeStyle = PALETTE.outlineInk;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(wx, wy, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (view.screenState === 'playing' && (!view.autoFire || view.cannonAmmoReserve > 0)) {
    const caps = computeStorageCapacities(view.evolutionRanks);
    const reserveText = `${view.cannonAmmoReserve}/${caps.cannonMax}`;
    const displayLabel = view.autoFire ? reserveText : `MAN ${reserveText}`;
    const full = view.cannonAmmoReserve >= caps.cannonMax;
    const pillW = Math.max(58, displayLabel.length * 8.2 + 18);
    ctx.fillStyle = full ? PALETTE.goldHighlight : PALETTE.outlineInk;
    ctx.strokeStyle = full ? PALETTE.outlineInk : PALETTE.mintAccent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-pillW / 2, 26, pillW, 21, 8);
    ctx.fill();
    ctx.stroke();

    if (!full && view.cannonChargeProgress > 0.05) {
      ctx.fillStyle = PALETTE.mintAccent;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2 + 4, 43.5, Math.max(3, (pillW - 8) * view.cannonChargeProgress), 2.2, 1.1);
      ctx.fill();
    }

    ctx.font = '400 13.5px "Lilita One", "Baloo 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = full ? PALETTE.outlineInk : '#ffffff';
    ctx.fillText(displayLabel, 0, 36.5);
  }

  ctx.restore();
}
