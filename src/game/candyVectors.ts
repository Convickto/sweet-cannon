import { CANDIES } from './catalog';
import type { CandyId } from './types';

export type CandyShapeCategory =
  | 'gumdrop'
  | 'wrapped_candy'
  | 'gummy_bear'
  | 'lollipop'
  | 'chocolate_bar'
  | 'cake_slice'
  | 'gummy_worm'
  | 'crystal_star'
  | 'meringue_kiss'
  | 'prism_macaron';

export interface CandyVisualSpec {
  id: CandyId;
  shape: CandyShapeCategory;
  worldVisualScale: number;
  spinMode: 'none' | 'gentle_tilt' | 'spin' | 'align_velocity';
}

export const CANDY_VISUAL_META: Record<CandyId, CandyVisualSpec> = {
  jujuba: {
    id: 'jujuba',
    shape: 'gumdrop',
    worldVisualScale: 3.1,
    spinMode: 'gentle_tilt',
  },
  chiclete: {
    id: 'chiclete',
    shape: 'wrapped_candy',
    worldVisualScale: 3.3,
    spinMode: 'spin',
  },
  bala_goma: {
    id: 'bala_goma',
    shape: 'gummy_bear',
    worldVisualScale: 3.25,
    spinMode: 'gentle_tilt',
  },
  pirulito: {
    id: 'pirulito',
    shape: 'lollipop',
    worldVisualScale: 3.35,
    spinMode: 'spin',
  },
  chocolate_quente: {
    id: 'chocolate_quente',
    shape: 'chocolate_bar',
    worldVisualScale: 3.2,
    spinMode: 'gentle_tilt',
  },
  doce_leite: {
    id: 'doce_leite',
    shape: 'cake_slice',
    worldVisualScale: 3.3,
    spinMode: 'none',
  },
  azedinha: {
    id: 'azedinha',
    shape: 'gummy_worm',
    worldVisualScale: 3.3,
    spinMode: 'align_velocity',
  },
  estrela_acucar: {
    id: 'estrela_acucar',
    shape: 'crystal_star',
    worldVisualScale: 3.1,
    spinMode: 'spin',
  },
  suspiro_relampago: {
    id: 'suspiro_relampago',
    shape: 'meringue_kiss',
    worldVisualScale: 3.25,
    spinMode: 'gentle_tilt',
  },
  macaron_prisma: {
    id: 'macaron_prisma',
    shape: 'prism_macaron',
    worldVisualScale: 3.3,
    spinMode: 'spin',
  },
};

const OUTLINE = '#3b1732';

/**
 * Draws a realistic, multi-layered vector candy centered inside a `size x size` square.
 * Used both for the game engine's offscreen sprite atlas and UI icon canvases.
 */
export function drawCandyVector(
  ctx: CanvasRenderingContext2D,
  candyId: CandyId,
  size: number,
  colorblind = false
): void {
  const def = CANDIES[candyId];
  const primary = colorblind ? def.cbColor : def.color;
  const cx = size / 2;
  const cy = size / 2;
  const u = size / 100; // normalized 100x100 coordinate unit

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(u, u);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (candyId) {
    case 'jujuba':
      drawGumdrop(ctx, primary, def.rimColor, colorblind);
      break;
    case 'chiclete':
      drawWrappedCandy(ctx, primary, def.rimColor, colorblind);
      break;
    case 'bala_goma':
      drawGummyBear(ctx, primary, colorblind);
      break;
    case 'pirulito':
      drawLollipop(ctx, primary, def.rimColor);
      break;
    case 'chocolate_quente':
      drawChocolateBar(ctx, primary, colorblind);
      break;
    case 'doce_leite':
      drawCakeSlice(ctx, primary, colorblind);
      break;
    case 'azedinha':
      drawGummyWorm(ctx, primary, colorblind);
      break;
    case 'estrela_acucar':
      drawCrystalStar(ctx, primary);
      break;
    case 'suspiro_relampago':
      drawMeringueKiss(ctx, primary, def.rimColor, colorblind);
      break;
    case 'macaron_prisma':
      drawPrismMacaron(ctx, primary, def.rimColor, colorblind);
      break;
  }

  ctx.restore();
}

/** 1. Jujuba Clássica: translucent dome gumdrop encrusted with sugar crystals */
function drawGumdrop(
  ctx: CanvasRenderingContext2D,
  primary: string,
  rimColor: string,
  colorblind: boolean
): void {
  // Soft ambient base shadow
  ctx.fillStyle = 'rgba(59, 23, 50, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const buildDome = () => {
    ctx.beginPath();
    ctx.moveTo(-29, 22);
    ctx.bezierCurveTo(-32, 4, -22, -32, 0, -34);
    ctx.bezierCurveTo(22, -32, 32, 4, 29, 22);
    ctx.bezierCurveTo(27, 32, -27, 32, -29, 22);
    ctx.closePath();
  };

  // Translucent jelly radial fill
  const grad = ctx.createRadialGradient(-8, -14, 4, 0, 4, 40);
  grad.addColorStop(0, rimColor);
  grad.addColorStop(0.45, primary);
  grad.addColorStop(1, colorblind ? '#8f3400' : '#a81252');

  buildDome();
  ctx.fillStyle = grad;
  ctx.fill();

  // Inner jelly subsurface glow near bottom center
  ctx.save();
  buildDome();
  ctx.clip();

  const innerGlow = ctx.createRadialGradient(0, 18, 2, 0, 14, 24);
  innerGlow.addColorStop(0, 'rgba(255, 240, 248, 0.72)');
  innerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = innerGlow;
  ctx.fillRect(-34, -10, 68, 45);

  // Glossy curved highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-10, -14, 6, 13, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(-16, -2, 3, 0, Math.PI * 2);
  ctx.fill();

  // Sparkling white sugar crystal flecks
  const crystals: Array<[number, number, number]> = [
    [-16, 14, 2.4], [-8, 22, 2.1], [5, 19, 2.5], [17, 13, 2.3],
    [-4, 4, 2.0], [11, 2, 2.2], [-19, 3, 2.1], [2, -11, 2.2],
    [15, -10, 2.0], [-9, -22, 1.9], [7, -23, 2.1], [21, 21, 2.0],
    [-21, 20, 2.0], [13, 24, 2.1],
  ];
  for (const [sx, sy, sr] of crystals) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(sx * 0.25);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(-sr / 2, -sr / 2, sr, sr);
    ctx.restore();
  }
  ctx.restore();

  // Crisp outline
  buildDome();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4.2;
  ctx.stroke();
}

/** 2. Chiclete Elástico: iconic wrapped striped candy (🍬) */
function drawWrappedCandy(
  ctx: CanvasRenderingContext2D,
  primary: string,
  rimColor: string,
  colorblind: boolean
): void {
  ctx.save();
  ctx.rotate(-0.42);

  // Left & Right crinkled foil wrapper tails
  for (const dir of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(dir * 18, -4);
    ctx.lineTo(dir * 42, -19);
    ctx.quadraticCurveTo(dir * 45, -7, dir * 39, 0);
    ctx.quadraticCurveTo(dir * 45, 7, dir * 42, 19);
    ctx.lineTo(dir * 18, 4);
    ctx.closePath();

    const tailGrad = ctx.createLinearGradient(dir * 18, -16, dir * 42, 16);
    tailGrad.addColorStop(0, colorblind ? '#9f7aea' : '#ffb3de');
    tailGrad.addColorStop(0.5, rimColor);
    tailGrad.addColorStop(1, primary);
    ctx.fillStyle = tailGrad;
    ctx.fill();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.8;
    ctx.stroke();

    // Wrapper crease folds
    ctx.strokeStyle = 'rgba(59, 23, 50, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dir * 22, -1);
    ctx.lineTo(dir * 38, -9);
    ctx.moveTo(dir * 22, 1);
    ctx.lineTo(dir * 37, 8);
    ctx.stroke();
  }

  // Plump oval striped candy body
  const bodyRx = 23;
  const bodyRy = 18;
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyRx, bodyRy, 0, 0, Math.PI * 2);

  const bodyGrad = ctx.createRadialGradient(-6, -6, 3, 0, 0, 24);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.35, primary);
  bodyGrad.addColorStop(1, colorblind ? '#3b1d70' : '#c22575');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Diagonal candy swirl stripes clipped inside body
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  for (let sx = -28; sx <= 28; sx += 14) {
    ctx.beginPath();
    ctx.moveTo(sx, -22);
    ctx.lineTo(sx + 6, -22);
    ctx.lineTo(sx - 6, 22);
    ctx.lineTo(sx - 12, 22);
    ctx.closePath();
    ctx.fill();
  }

  // Bottom shading inside candy
  const shade = ctx.createLinearGradient(0, -18, 0, 18);
  shade.addColorStop(0, 'rgba(255,255,255,0.2)');
  shade.addColorStop(0.65, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(59,23,50,0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(-26, -22, 52, 44);
  ctx.restore();

  // Outer candy contour
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyRx, bodyRy, 0, 0, Math.PI * 2);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Wrapper neck twist rings
  for (const dir of [-1, 1] as const) {
    ctx.fillStyle = primary;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(dir * 20 - 3, -7, 6, 14, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy specular arc
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-6, -8, 10, 4.2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** 3. Bala de Goma Explosiva: realistic translucent Gummy Bear (Ursinho de Goma) */
function drawGummyBear(
  ctx: CanvasRenderingContext2D,
  primary: string,
  colorblind: boolean
): void {
  const buildBearSilhouette = () => {
    ctx.beginPath();
    // Top of head between ears
    ctx.moveTo(-10, -30);
    // Left ear
    ctx.bezierCurveTo(-20, -40, -29, -30, -21, -20);
    // Left cheek to left arm
    ctx.bezierCurveTo(-24, -12, -21, -4, -18, -2);
    ctx.bezierCurveTo(-30, -2, -32, 12, -20, 14);
    // Left hip to left foot
    ctx.bezierCurveTo(-22, 22, -26, 36, -13, 37);
    ctx.bezierCurveTo(-6, 38, -5, 31, -4, 29);
    // Bottom crotch to right foot
    ctx.quadraticCurveTo(0, 28, 4, 29);
    ctx.bezierCurveTo(5, 31, 6, 38, 13, 37);
    ctx.bezierCurveTo(26, 36, 22, 22, 20, 14);
    // Right arm to right cheek
    ctx.bezierCurveTo(32, 12, 30, -2, 18, -2);
    ctx.bezierCurveTo(21, -4, 24, -12, 21, -20);
    // Right ear
    ctx.bezierCurveTo(29, -30, 20, -40, 10, -30);
    // Crown of head
    ctx.quadraticCurveTo(0, -34, -10, -30);
    ctx.closePath();
  };

  // Translucent gummy gradient
  const gummyGrad = ctx.createRadialGradient(-4, -8, 4, 0, 4, 44);
  gummyGrad.addColorStop(0, colorblind ? '#fff9a6' : '#ffd17a');
  gummyGrad.addColorStop(0.5, primary);
  gummyGrad.addColorStop(1, colorblind ? '#b59a00' : '#c74c00');

  buildBearSilhouette();
  ctx.fillStyle = gummyGrad;
  ctx.fill();

  // Inner jelly light refraction (belly & snout)
  ctx.save();
  buildBearSilhouette();
  ctx.clip();

  const bellyGlow = ctx.createRadialGradient(0, 14, 2, 0, 12, 16);
  bellyGlow.addColorStop(0, 'rgba(255, 250, 220, 0.8)');
  bellyGlow.addColorStop(1, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = bellyGlow;
  ctx.beginPath();
  ctx.ellipse(0, 12, 14, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Molded gummy snout
  ctx.fillStyle = 'rgba(255, 245, 210, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -10, 8.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Molded subtle jelly eyes & nose
  ctx.fillStyle = 'rgba(115, 32, 0, 0.72)';
  ctx.beginPath();
  ctx.arc(-7, -18, 2.3, 0, Math.PI * 2);
  ctx.arc(7, -18, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, -11.5, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glossy gelatin speculars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-6, -24, 5.5, 3, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-18, -28, 3, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-20, 4, 4, 2.5, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-13, 30, 3.5, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(5, 8, 4.5, 7, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fill();
  ctx.restore();

  buildBearSilhouette();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();
}

/** 4. Pirulito Perfurante: classic Swirl Lollipop (🍭) with stick */
function drawLollipop(
  ctx: CanvasRenderingContext2D,
  primary: string,
  rimColor: string
): void {
  ctx.save();
  ctx.rotate(0.32);

  // Paper lollipop stick
  const stickGrad = ctx.createLinearGradient(-4, 14, 4, 14);
  stickGrad.addColorStop(0, '#fffdf9');
  stickGrad.addColorStop(0.65, '#f2e6d8');
  stickGrad.addColorStop(1, '#d9c2ab');
  ctx.fillStyle = stickGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(-4.5, 10, 9, 34, 4.5);
  ctx.fill();
  ctx.stroke();

  const cy = -10;
  const r = 30;

  // Candy disc base
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = rimColor;
  ctx.fill();

  // Swirl alternating wedges + spiral clipped inside lollipop head
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // 4 curved swirl arms
  ctx.fillStyle = primary;
  for (let i = 0; i < 4; i++) {
    const baseAngle = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    for (let step = 0; step <= 16; step++) {
      const f = step / 16;
      const ang = baseAngle + f * 1.4;
      const rad = f * r * 1.2;
      ctx.lineTo(Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    }
    for (let step = 16; step >= 0; step--) {
      const f = step / 16;
      const ang = baseAngle + Math.PI / 4 + f * 1.4;
      const rad = f * r * 1.2;
      ctx.lineTo(Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 3D spherical rim shading
  const rimGrad = ctx.createRadialGradient(-6, cy - 8, r * 0.25, 0, cy, r);
  rimGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
  rimGrad.addColorStop(0.75, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(1, 'rgba(59, 23, 50, 0.28)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(-r, cy - r, r * 2, r * 2);

  // Glossy candy glass highlight arc
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, cy, r - 7, -Math.PI * 0.82, -Math.PI * 0.3);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.beginPath();
  ctx.arc(-14, cy - 16, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Crisp outer contour
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.restore();
}

/** 5. Chocolate Quente: 3D segmented Chocolate Bar (🍫) with foil wrapper cuff */
function drawChocolateBar(
  ctx: CanvasRenderingContext2D,
  primary: string,
  colorblind: boolean
): void {
  ctx.save();
  ctx.rotate(-0.2);

  const w = 48;
  const h = 68;
  const x0 = -w / 2;
  const y0 = -h / 2;

  // Chocolate bar slab
  ctx.beginPath();
  ctx.roundRect(x0, y0, w, h, 5);
  ctx.fillStyle = colorblind ? '#a64400' : '#592c18';
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  // 2x3 raised beveled chocolate squares
  const cols = 2;
  const rows = 3;
  const pad = 4.5;
  const gap = 3.5;
  const sqW = (w - pad * 2 - gap) / cols;
  const sqH = (h - pad * 2 - gap * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx = x0 + pad + c * (sqW + gap);
      const sy = y0 + pad + r * (sqH + gap);

      // Base square
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sqW, sqH, 2.5);
      ctx.fill();

      // Top-left bright bevel
      ctx.fillStyle = colorblind ? '#f59e0b' : '#b8724b';
      ctx.beginPath();
      ctx.moveTo(sx + 1.5, sy + sqH - 2);
      ctx.lineTo(sx + 1.5, sy + 1.5);
      ctx.lineTo(sx + sqW - 2, sy + 1.5);
      ctx.lineTo(sx + sqW - 4.5, sy + 4.5);
      ctx.lineTo(sx + 4.5, sy + 4.5);
      ctx.lineTo(sx + 4.5, sy + sqH - 4.5);
      ctx.closePath();
      ctx.fill();

      // Bottom-right dark bevel
      ctx.fillStyle = 'rgba(40, 14, 6, 0.55)';
      ctx.beginPath();
      ctx.moveTo(sx + sqW - 1.5, sy + 2);
      ctx.lineTo(sx + sqW - 1.5, sy + sqH - 1.5);
      ctx.lineTo(sx + 2, sy + sqH - 1.5);
      ctx.lineTo(sx + 4.5, sy + sqH - 4.5);
      ctx.lineTo(sx + sqW - 4.5, sy + sqH - 4.5);
      ctx.lineTo(sx + sqW - 4.5, sy + 4.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Partially unwrapped foil & crimson paper wrapper cuff at bottom
  const wrapY = 4;
  // Inner gold/silver foil rim
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 - 2, wrapY);
  ctx.lineTo(x0 + w * 0.48, wrapY + 5);
  ctx.lineTo(x0 + w + 2, wrapY - 4);
  ctx.lineTo(x0 + w + 2, wrapY + 11);
  ctx.lineTo(x0 - 2, wrapY + 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer red/berry wrapper sleeve
  const wrapGrad = ctx.createLinearGradient(x0, wrapY + 6, x0 + w, y0 + h);
  wrapGrad.addColorStop(0, '#ff4f79');
  wrapGrad.addColorStop(0.5, '#e11d48');
  wrapGrad.addColorStop(1, '#9f1239');
  ctx.fillStyle = wrapGrad;
  ctx.beginPath();
  ctx.moveTo(x0 - 2.5, wrapY + 6);
  ctx.lineTo(x0 + w + 2.5, wrapY + 2);
  ctx.lineTo(x0 + w + 2.5, y0 + h + 2);
  ctx.quadraticCurveTo(0, y0 + h + 3, x0 - 2.5, y0 + h + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Gloss shine on wrapper
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(x0 + 6, wrapY + 10, 7, 17);

  ctx.restore();
}

/** 6. Doce de Leite Magnético: 3D layered Cake Slice (🍰) with frosting drip & cherry */
function drawCakeSlice(
  ctx: CanvasRenderingContext2D,
  primary: string,
  colorblind: boolean
): void {
  // Soft plate shadow
  ctx.fillStyle = 'rgba(59, 23, 50, 0.18)';
  ctx.beginPath();
  ctx.ellipse(2, 34, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back frosted crust wall (right side perspective)
  ctx.fillStyle = colorblind ? '#9c4e79' : '#a85a1c';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(22, -10);
  ctx.lineTo(32, -2);
  ctx.lineTo(30, 26);
  ctx.lineTo(18, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main triangular golden sponge slice face
  const buildSponge = () => {
    ctx.beginPath();
    ctx.moveTo(-32, 24);
    ctx.lineTo(-32, -4);
    ctx.lineTo(24, -10);
    ctx.lineTo(24, 28);
    ctx.closePath();
  };

  const spongeGrad = ctx.createLinearGradient(0, -10, 0, 28);
  spongeGrad.addColorStop(0, '#ffe49e');
  spongeGrad.addColorStop(1, '#f4bc60');
  buildSponge();
  ctx.fillStyle = spongeGrad;
  ctx.fill();

  // Filling layers clipped inside sponge
  ctx.save();
  buildSponge();
  ctx.clip();

  // Thick creamy doce de leite filling stripe
  ctx.fillStyle = primary;
  ctx.fillRect(-34, 6, 62, 8.5);
  ctx.fillStyle = 'rgba(255, 245, 225, 0.5)';
  ctx.fillRect(-34, 6, 62, 2.5);

  // Subtle sponge crumb texture dots
  ctx.fillStyle = 'rgba(180, 100, 30, 0.25)';
  for (const [dx, dy] of [[-20, 0], [-6, -2], [10, 1], [-14, 19], [4, 21], [16, 17]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  buildSponge();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Top creamy frosting + caramel drip
  ctx.beginPath();
  ctx.moveTo(-34, -4);
  ctx.quadraticCurveTo(-8, -24, 31, -12);
  ctx.lineTo(32, -2);
  ctx.bezierCurveTo(22, 4, 14, -4, 6, 2);
  ctx.bezierCurveTo(-4, 8, -14, -4, -23, 3);
  ctx.bezierCurveTo(-29, 6, -33, 2, -34, -4);
  ctx.closePath();

  const topGrad = ctx.createLinearGradient(-30, -20, 28, 0);
  topGrad.addColorStop(0, '#fff7e8');
  topGrad.addColorStop(0.55, '#fde0b6');
  topGrad.addColorStop(1, primary);
  ctx.fillStyle = topGrad;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.stroke();

  // Whipped cream rosette + cherry on top
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(2, -17, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cherry stem
  ctx.strokeStyle = '#3f6212';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(2, -28);
  ctx.quadraticCurveTo(6, -38, 13, -38);
  ctx.stroke();

  // Glossy cherry
  const cherryGrad = ctx.createRadialGradient(-1, -29, 1, 2, -26, 9);
  cherryGrad.addColorStop(0, '#ff85a1');
  cherryGrad.addColorStop(0.45, '#e11d48');
  cherryGrad.addColorStop(1, '#881337');
  ctx.fillStyle = cherryGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(2, -26, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cherry specular dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-1, -29, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

/** 7. Azedinha Cítrica: Two-Tone Sour Gummy Worm (Minhoquinha de Goma Ácida) */
function drawGummyWorm(
  ctx: CanvasRenderingContext2D,
  primary: string,
  colorblind: boolean
): void {
  const pathPoints: Array<[number, number]> = [
    [-30, 12],
    [-14, -18],
    [12, 16],
    [30, -10],
  ];

  const drawSpine = () => {
    ctx.beginPath();
    ctx.moveTo(pathPoints[0][0], pathPoints[0][1]);
    ctx.bezierCurveTo(-22, -22, -2, -22, 0, 0);
    ctx.bezierCurveTo(2, 20, 22, 20, pathPoints[3][0], pathPoints[3][1]);
  };

  // Outer dark outline stroke
  drawSpine();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 24;
  ctx.stroke();

  // Two-tone translucent gummy body gradient
  const wormGrad = ctx.createLinearGradient(-32, 0, 32, 0);
  wormGrad.addColorStop(0, primary);
  wormGrad.addColorStop(0.48, primary);
  wormGrad.addColorStop(0.54, colorblind ? '#f0e442' : '#ff9f1c');
  wormGrad.addColorStop(1, colorblind ? '#f0e442' : '#ff5400');

  drawSpine();
  ctx.strokeStyle = wormGrad;
  ctx.lineWidth = 17;
  ctx.stroke();

  // Segmented gummy rib rings & sour sugar sparkle
  const segments: Array<[number, number]> = [
    [-22, -4], [-13, -15], [-3, -8], [3, 6], [13, 14], [23, 4],
  ];
  for (const [sx, sy] of segments) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(sx, sy - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy inner highlight ribbon along spine
  drawSpine();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Sour sugar crystal speckles
  const crystals: Array<[number, number]> = [
    [-27, 8], [-19, -11], [-9, -17], [1, 1], [10, 14], [20, 10], [28, -8],
    [-15, -3], [16, 4], [24, -13],
  ];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  for (const [cx, cy] of crystals) {
    ctx.fillRect(cx - 1.2, cy - 1.2, 2.4, 2.4);
  }

  // Tiny cute eye on leading head
  ctx.fillStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(31, -13, 2, 0, Math.PI * 2);
  ctx.fill();
}

/** 8. Estrela de Açúcar: faceted 3D Rock Candy Sugar Star */
function drawCrystalStar(
  ctx: CanvasRenderingContext2D,
  primary: string
): void {
  const outerR = 37;
  const innerR = 17;
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
  }

  // Crisp 4-point sugar crystal sparkles around the star
  const glints: Array<[number, number, number]> = [
    [-32, -26, 5.5],
    [34, -22, 4.5],
    [28, 30, 5.0],
    [-30, 26, 4.0],
  ];
  ctx.fillStyle = '#fffbeb';
  for (const [gx, gy, gs] of glints) {
    ctx.beginPath();
    ctx.moveTo(gx, gy - gs);
    ctx.quadraticCurveTo(gx, gy, gx + gs, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy + gs);
    ctx.quadraticCurveTo(gx, gy, gx - gs, gy);
    ctx.quadraticCurveTo(gx, gy, gx, gy - gs);
    ctx.fill();
  }

  // Faceted triangles from center apex to edge segments
  for (let i = 0; i < 10; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % 10];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();

    // Alternate bright / medium / deep crystal facets for 3D gem effect
    const facetPalette = [
      '#fff8c9',
      primary,
      '#f59e0b',
      '#fde047',
      '#d97706',
    ];
    ctx.fillStyle = facetPalette[i % facetPalette.length];
    ctx.fill();
  }

  // Outer outline
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.closePath();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner bright crystal core
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
  ctx.fill();
}

/** 9. Suspiro Relâmpago: swirled sky-blue & lemon meringue kiss with electric sugar arcs */
function drawMeringueKiss(
  ctx: CanvasRenderingContext2D,
  primary: string,
  rimColor: string,
  colorblind: boolean
): void {
  // Subtle base shadow
  ctx.fillStyle = 'rgba(59, 23, 50, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const buildMeringue = () => {
    ctx.beginPath();
    ctx.moveTo(-29, 20);
    ctx.bezierCurveTo(-34, 8, -24, -4, -18, -10);
    ctx.bezierCurveTo(-18, -22, -6, -32, 3, -38);
    ctx.bezierCurveTo(2, -26, 17, -20, 20, -8);
    ctx.bezierCurveTo(30, 0, 32, 14, 27, 22);
    ctx.bezierCurveTo(20, 32, -22, 32, -29, 20);
    ctx.closePath();
  };

  const grad = ctx.createRadialGradient(-8, -14, 4, 0, 6, 40);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, primary);
  grad.addColorStop(1, colorblind ? '#0369a1' : '#0284c7');

  buildMeringue();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  buildMeringue();
  ctx.clip();

  // Piping swirl folds
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 12);
  ctx.quadraticCurveTo(0, 4, 26, 14);
  ctx.moveTo(-18, -2);
  ctx.quadraticCurveTo(2, -8, 20, 0);
  ctx.stroke();

  // Specular highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-9, -6, 4.5, 11, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  buildMeringue();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Electric lemon sparks around kiss
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-34, -8);
  ctx.lineTo(-27, -14);
  ctx.lineTo(-31, -20);
  ctx.moveTo(31, -12);
  ctx.lineTo(37, -18);
  ctx.lineTo(32, -24);
  ctx.stroke();
}

/** 10. Macaron Prisma: iridescent French macaron with creamy mint filling and prism flecks */
function drawPrismMacaron(
  ctx: CanvasRenderingContext2D,
  primary: string,
  rimColor: string,
  colorblind: boolean
): void {
  ctx.save();
  ctx.rotate(-0.18);

  // Bottom shell
  ctx.fillStyle = primary;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(-30, 8, 60, 18, 9);
  ctx.fill();
  ctx.stroke();

  // Whipped mint prism cream filling
  const creamGrad = ctx.createLinearGradient(-32, 0, 32, 0);
  creamGrad.addColorStop(0, '#a7f3d0');
  creamGrad.addColorStop(0.5, rimColor);
  creamGrad.addColorStop(1, '#bae6fd');
  ctx.fillStyle = creamGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.roundRect(-32, -3, 64, 14, 7);
  ctx.fill();
  ctx.stroke();

  // Top domed macaron shell
  const topGrad = ctx.createRadialGradient(-8, -18, 4, 0, -10, 36);
  topGrad.addColorStop(0, '#fbcfe8');
  topGrad.addColorStop(0.45, primary);
  topGrad.addColorStop(1, colorblind ? '#86198f' : '#be185d');
  ctx.fillStyle = topGrad;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-30, -3);
  ctx.bezierCurveTo(-31, -28, 31, -28, 30, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glossy shell highlight & prism stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-10, -14, 10, 4, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(14, -14, 2.5, 0, Math.PI * 2);
  ctx.arc(-18, -9, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

