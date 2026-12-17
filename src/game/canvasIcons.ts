export function drawCanvasPadlockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 14,
  bodyColor = '#fbbf24',
  outlineColor = '#3b1732'
): void {
  const s = size / 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Metallic shackle arch
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, -2.5, 3.8, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = '#fff5f8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -2.5, 3.8, Math.PI, 0);
  ctx.stroke();

  // Lock body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-5.5, -1, 11, 8.5, 2.4);
  ctx.fill();
  ctx.stroke();

  // Keyhole
  ctx.fillStyle = outlineColor;
  ctx.beginPath();
  ctx.arc(0, 2.4, 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-0.7, 2.8, 1.4, 2.4);

  ctx.restore();
}

export function drawCanvasBoltIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 12,
  fillColor = '#ffd63b',
  outlineColor = '#3b1732'
): void {
  const s = size / 12;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(1.5, -6);
  ctx.lineTo(-4.2, 0.8);
  ctx.lineTo(-0.2, 0.8);
  ctx.lineTo(-1.8, 6);
  ctx.lineTo(4.4, -1.2);
  ctx.lineTo(0.2, -1.2);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
}

export function drawCanvasHourglassIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 11,
  fillColor = '#fff5f8',
  outlineColor = '#3b1732'
): void {
  const s = size / 12;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.lineTo(4, -5);
  ctx.lineTo(0.8, 0);
  ctx.lineTo(4, 5);
  ctx.lineTo(-4, 5);
  ctx.lineTo(-0.8, 0);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 1.9;
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-4.8, -5);
  ctx.lineTo(4.8, -5);
  ctx.moveTo(-4.8, 5);
  ctx.lineTo(4.8, 5);
  ctx.stroke();

  ctx.restore();
}

export function drawCanvasWarningIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 13,
  fillColor = '#fbbf24',
  outlineColor = '#3b1732'
): void {
  const s = size / 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(0, -6.5);
  ctx.lineTo(6.5, 5.5);
  ctx.lineTo(-6.5, 5.5);
  ctx.closePath();

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 2.2;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = outlineColor;
  ctx.fillRect(-0.85, -2.5, 1.7, 4.4);
  ctx.beginPath();
  ctx.arc(0, 3.6, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCanvasSwapArrowsIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size = 12,
  fillColor = '#ffd63b',
  outlineColor = '#3b1732'
): void {
  const s = size / 12;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Top arrow pointing right
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-4.5, -2.5);
  ctx.lineTo(4.2, -2.5);
  ctx.moveTo(1.8, -5);
  ctx.lineTo(4.6, -2.5);
  ctx.lineTo(1.8, 0);
  ctx.stroke();

  ctx.strokeStyle = fillColor;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Bottom arrow pointing left
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(4.5, 2.5);
  ctx.lineTo(-4.2, 2.5);
  ctx.moveTo(-1.8, 0);
  ctx.lineTo(-4.6, 2.5);
  ctx.lineTo(-1.8, 5);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.restore();
}
