import type { EnemyKind } from './types';

export const BROCOLIS_WALK_SHEET_URL = '/assets/aistudio/1797249204930_28d224b3.jpg';
export const BROCOLIS_WALK_FRAME_COUNT = 6;
export const JILO_WALK_SHEET_URL = '/assets/aistudio/jilo_walking_18e2f832.jpeg';
export const JILO_ATTACK_SHEET_URL = '/assets/aistudio/jilo_attack_2754aa91.jpeg';
export const JILO_SHEET_FRAME_COUNT = 6;

export type EnemySpriteKey =
  | 'brocolis_walk'
  | 'quiabo_idle'
  | 'quiabo_attack'
  | 'quiabo_hurt'
  | 'jilo_walk'
  | 'jilo_attack'
  | 'couve_bomba_idle'
  | 'couve_bomba_attack'
  | 'couve_bomba_hurt'
  | 'espinafre_idle'
  | 'espinafre_attack'
  | 'espinafre_hurt'
  | 'boss_1_phase1'
  | 'boss_1_phase2'
  | 'boss_1_phase3'
  | 'boss_2_phase1'
  | 'boss_2_phase2'
  | 'boss_2_phase3'
  | 'boss_3_phase1'
  | 'boss_3_phase2'
  | 'boss_3_phase3'
  | 'boss_4_phase1'
  | 'boss_4_phase2'
  | 'boss_4_phase3'
  | 'boss_5_phase1'
  | 'boss_5_phase2'
  | 'boss_5_phase3'
  | 'boss_6_phase1'
  | 'boss_6_phase2'
  | 'boss_6_phase3';

export type StaticEnemySpriteKey = Exclude<EnemySpriteKey, 'brocolis_walk' | 'jilo_walk' | 'jilo_attack'>;

export const ENEMY_SPRITE_URLS: Record<StaticEnemySpriteKey, string> = {
  quiabo_idle: '/assets/enemies/sprites/quiabo_idle.png',
  quiabo_attack: '/assets/enemies/sprites/quiabo_attack.png',
  quiabo_hurt: '/assets/enemies/sprites/quiabo_hurt.png',
  couve_bomba_idle: '/assets/enemies/sprites/couve_bomba_idle.png',
  couve_bomba_attack: '/assets/enemies/sprites/couve_bomba_attack.png',
  couve_bomba_hurt: '/assets/enemies/sprites/couve_bomba_hurt.png',
  espinafre_idle: '/assets/enemies/sprites/espinafre_idle.png',
  espinafre_attack: '/assets/enemies/sprites/espinafre_attack.png',
  espinafre_hurt: '/assets/enemies/sprites/espinafre_hurt.png',
  boss_1_phase1: '/assets/enemies/sprites/boss_1_phase1.png',
  boss_1_phase2: '/assets/enemies/sprites/boss_1_phase2.png',
  boss_1_phase3: '/assets/enemies/sprites/boss_1_phase3.png',
  boss_2_phase1: '/assets/enemies/sprites/boss_2_phase1.png',
  boss_2_phase2: '/assets/enemies/sprites/boss_2_phase2.png',
  boss_2_phase3: '/assets/enemies/sprites/boss_2_phase3.png',
  boss_3_phase1: '/assets/enemies/sprites/boss_3_phase1.png',
  boss_3_phase2: '/assets/enemies/sprites/boss_3_phase2.png',
  boss_3_phase3: '/assets/enemies/sprites/boss_3_phase3.png',
  boss_4_phase1: '/assets/enemies/sprites/boss_4_phase1.png',
  boss_4_phase2: '/assets/enemies/sprites/boss_4_phase2.png',
  // Boss 4 phase 3 reuses its dramatic armored hero portrait
  boss_4_phase3: '/assets/enemies/portraits/boss_4.png',
  boss_5_phase1: '/assets/enemies/sprites/boss_5_phase1.png',
  boss_5_phase2: '/assets/enemies/sprites/boss_5_phase2.png',
  boss_5_phase3: '/assets/enemies/sprites/boss_5_phase3.png',
  boss_6_phase1: '/assets/enemies/sprites/boss_6_phase1.png',
  boss_6_phase2: '/assets/enemies/sprites/boss_6_phase2.png',
  boss_6_phase3: '/assets/enemies/sprites/boss_6_phase3.png',
};

export const ENEMY_PORTRAIT_URLS: Record<
  'hero' | 'brocolis' | 'quiabo' | 'jilo' | 'couve_bomba' | 'espinafre' | 'boss_1' | 'boss_2' | 'boss_3' | 'boss_4' | 'boss_5' | 'boss_6',
  string
> = {
  hero: '/assets/enemies/portraits/hero.png',
  brocolis: '/assets/enemies/portraits/brocolis.png',
  quiabo: '/assets/enemies/portraits/quiabo.png',
  jilo: '/assets/enemies/portraits/jilo.png',
  couve_bomba: '/assets/enemies/portraits/couve_bomba.png',
  espinafre: '/assets/enemies/portraits/espinafre.png',
  boss_1: '/assets/enemies/portraits/boss_1.png',
  boss_2: '/assets/enemies/portraits/boss_2.png',
  boss_3: '/assets/enemies/portraits/boss_3.png',
  boss_4: '/assets/enemies/portraits/boss_4.png',
  boss_5: '/assets/enemies/portraits/boss_5.png',
  boss_6: '/assets/enemies/portraits/boss_6.png',
};

export interface EnemySpriteSelectionInput {
  kind: EnemyKind;
  worldId: number;
  radius: number;
  hpRatio: number;
  hitFlash: number;
  telegraphTimer: number;
  dying: boolean;
  age?: number;
  laneSeed?: number;
  vx?: number;
  recoilTimer?: number;
}

export interface EnemySpriteRenderSpec {
  key: EnemySpriteKey;
  fallbackKey: EnemySpriteKey;
  targetHeight: number;
  anchorYOffset: number;
  frameIndex: number;
}

export function selectEnemySpriteSpec(input: EnemySpriteSelectionInput): EnemySpriteRenderSpec {
  if (input.kind === 'boss') {
    const safeWorld = Math.max(1, Math.min(6, Math.round(input.worldId || 1)));
    const phase = input.hpRatio > 0.66 ? 1 : input.hpRatio > 0.33 ? 2 : 3;
    const key = `boss_${safeWorld}_phase${phase}` as EnemySpriteKey;
    const fallbackKey = `boss_${safeWorld}_phase1` as EnemySpriteKey;
    return {
      key,
      fallbackKey,
      targetHeight: Math.round(input.radius * 3.38),
      anchorYOffset: -input.radius * 0.40,
      frameIndex: 0,
    };
  }

  if (input.kind === 'brocolis') {
    const age = Math.max(0, input.age ?? 0);
    const seedOffset = ((input.laneSeed ?? 0) * 0.07) % BROCOLIS_WALK_FRAME_COUNT;
    const rawStep = Math.floor(age * 8.5 + seedOffset);
    const frameIndex =
      ((rawStep % BROCOLIS_WALK_FRAME_COUNT) + BROCOLIS_WALK_FRAME_COUNT) %
      BROCOLIS_WALK_FRAME_COUNT;
    return {
      key: 'brocolis_walk',
      fallbackKey: 'brocolis_walk',
      targetHeight: Math.round(input.radius * 4.25),
      anchorYOffset: -input.radius * 0.65,
      frameIndex,
    };
  }

  if (input.kind === 'jilo') {
    const isWalking = (input.vx ?? 0) > 1;
    if (isWalking) {
      const age = Math.max(0, input.age ?? 0);
      const seedOffset = ((input.laneSeed ?? 0) * 0.07) % JILO_SHEET_FRAME_COUNT;
      const rawStep = Math.floor(age * 8.5 + seedOffset);
      const frameIndex =
        ((rawStep % JILO_SHEET_FRAME_COUNT) + JILO_SHEET_FRAME_COUNT) %
        JILO_SHEET_FRAME_COUNT;
      return {
        key: 'jilo_walk',
        fallbackKey: 'jilo_walk',
        targetHeight: Math.round(input.radius * 4.35),
        anchorYOffset: -input.radius * 0.55,
        frameIndex,
      };
    }

    let frameIndex = 0;
    const recoilTimer = input.recoilTimer ?? 0;
    const telegraphTimer = input.telegraphTimer ?? 0;
    if (recoilTimer > 0) {
      const rp = Math.max(0, Math.min(1, 1 - recoilTimer / 0.22));
      frameIndex = rp < 0.38 ? 3 : rp < 0.82 ? 1 : 4;
    } else if (telegraphTimer > 0) {
      const tp = Math.max(0, Math.min(1, 1 - telegraphTimer / 0.65));
      frameIndex = tp < 0.45 ? 0 : tp < 0.85 ? 2 : 3;
    } else {
      const idleSeq = [0, 5, 4] as const;
      const age = Math.max(0, input.age ?? 0);
      frameIndex = idleSeq[Math.floor(age * 2.2) % idleSeq.length] ?? 0;
    }

    return {
      key: 'jilo_attack',
      fallbackKey: 'jilo_attack',
      targetHeight: Math.round(input.radius * 4.35),
      anchorYOffset: -input.radius * 0.55,
      frameIndex,
    };
  }

  let pose: 'idle' | 'attack' | 'hurt' = 'idle';
  if (input.dying || input.hitFlash > 0 || input.hpRatio < 0.35) {
    pose = 'hurt';
  } else if (input.telegraphTimer > 0) {
    pose = 'attack';
  }

  const key = `${input.kind}_${pose}` as EnemySpriteKey;
  const fallbackKey = `${input.kind}_idle` as EnemySpriteKey;
  const heightMult =
    input.kind === 'couve_bomba'
      ? 3.65
      : input.kind === 'quiabo'
        ? 3.6
        : 3.5;
  const anchorMult =
    input.kind === 'espinafre'
      ? -0.45
      : input.kind === 'couve_bomba'
        ? -0.40
        : -0.36;

  return {
    key,
    fallbackKey,
    targetHeight: Math.round(input.radius * heightMult),
    anchorYOffset: input.radius * anchorMult,
    frameIndex: 0,
  };
}

export interface EnemyMotionInput {
  kind: EnemyKind;
  worldId: number;
  age: number;
  vx: number;
  vy: number;
  laneSeed: number;
  hitFlash: number;
  telegraphTimer: number;
  recoilTimer: number;
  phasePopTimer: number;
  dying: boolean;
  reduceMotion: boolean;
}

export interface EnemyMotionTransform {
  offsetX: number;
  offsetY: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export function computeEnemyMotionTransform(input: EnemyMotionInput): EnemyMotionTransform {
  if (input.reduceMotion || input.dying) {
    return {
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
  }

  const t = input.age;
  const seed = input.laneSeed * 0.05;
  const hitNorm = input.hitFlash > 0 ? Math.min(1, input.hitFlash / 0.13) : 0;
  const recoilNorm = input.recoilTimer > 0 ? Math.min(1, input.recoilTimer / 0.22) : 0;
  const phasePopNorm = input.phasePopTimer > 0 ? Math.min(1, input.phasePopTimer / 0.38) : 0;

  let offsetX = 0;
  let offsetY = 0;
  let rotation = 0;
  let scaleX = 1;
  let scaleY = 1;

  if (input.kind === 'brocolis') {
    // Subtle grounded cadence synced to the 6-frame animated walk cycle
    const stride = Math.abs(Math.sin((t * 8.5 * Math.PI) / 3 + seed));
    offsetY = -stride * 1.4;
    rotation = Math.sin((t * 8.5 * Math.PI) / 6 + seed) * 0.014;
  } else if (input.kind === 'quiabo') {
    // Fast winged sprint + banking aligned with vertical zig-zag velocity
    const stride = Math.sin(t * 12.5 + seed);
    const bank = Math.max(-0.24, Math.min(0.24, input.vy * 0.0026));
    offsetY = -Math.abs(stride) * 6.0;
    rotation = bank - 0.08 + stride * 0.04;
    scaleX = 1.04 - Math.abs(stride) * 0.06;
    scaleY = 0.96 + Math.abs(stride) * 0.07;
  } else if (input.kind === 'jilo') {
    // Subtle cadence while walking; braced stance while aiming; sharp kickback on shot
    if (input.vx > 0) {
      const walk = Math.abs(Math.sin((t * 8.5 * Math.PI) / 3 + seed));
      offsetY = -walk * 1.4;
      rotation = Math.sin((t * 8.5 * Math.PI) / 6 + seed) * 0.015;
    } else {
      offsetY = 0.6 + Math.sin(t * 2.6 + seed) * 0.4;
      rotation = input.telegraphTimer > 0 ? -0.025 : 0;
    }
    if (recoilNorm > 0) {
      offsetX += recoilNorm * 7.5;
      rotation += recoilNorm * 0.14;
      scaleX *= 1 - recoilNorm * 0.06;
      scaleY *= 1 + recoilNorm * 0.06;
    }
  } else if (input.kind === 'couve_bomba') {
    // Pressurized fuse waddle that swells & jitters faster when rushing to detonate
    const charging = input.telegraphTimer > 0;
    const wobble = Math.abs(Math.sin(t * (charging ? 11.5 : 8.4) + seed));
    const swell = charging ? 0.095 : 0.045;
    const pulse = Math.sin(t * (charging ? 22 : 9) + seed) * swell;
    offsetY = -wobble * (charging ? 5.2 : 3.8);
    if (charging) {
      offsetX += Math.sin(t * 46) * 1.6;
    }
    rotation = (charging ? -0.11 : -0.04) + Math.sin(t * (charging ? 14 : 6.5) + seed) * 0.075;
    scaleX = 1 + pulse;
    scaleY = 1 - pulse * 0.65;
  } else if (input.kind === 'espinafre') {
    // Smooth ethereal hover + spooky sway
    const floatWave = Math.sin(t * 3.2 + seed);
    offsetY = floatWave * 6.5 - 3.5;
    rotation = Math.sin(t * 2.1 + seed) * 0.08 - 0.04;
    scaleX = 1 + floatWave * 0.04;
    scaleY = 1 - floatWave * 0.03;
  } else {
    // Boss: World 4 hovers eerily; armored bosses stomp heavily with telegraph lean & shot recoil
    const isSpectralBoss = input.worldId === 4;
    if (isSpectralBoss) {
      offsetY = Math.sin(t * 2.9) * 5.5 - 3.0;
      rotation = Math.sin(t * 2.0) * 0.055;
      scaleX = 1 + Math.sin(t * 2.9) * 0.035;
      scaleY = 1 - Math.sin(t * 2.9) * 0.03;
    } else {
      const step = Math.pow(Math.abs(Math.sin(t * 4.4)), 1.4);
      const land = 1 - step;
      offsetY = -step * 4.5;
      rotation = Math.sin(t * 2.2) * 0.035 - 0.025;
      scaleX = 1 + land * 0.05;
      scaleY = 1 - land * 0.045;
    }
    if (input.telegraphTimer > 0) {
      rotation -= 0.045;
      offsetX += Math.sin(t * 32) * 0.9;
    }
    if (recoilNorm > 0) {
      offsetX += recoilNorm * 9.0;
      rotation += recoilNorm * 0.08;
      scaleX *= 1 - recoilNorm * 0.06;
      scaleY *= 1 + recoilNorm * 0.06;
    }
    if (phasePopNorm > 0) {
      const pop = Math.sin(phasePopNorm * Math.PI) * 0.16;
      scaleX *= 1 + pop;
      scaleY *= 1 + pop;
    }
  }

  if (hitNorm > 0) {
    offsetX += hitNorm * 4.5;
    rotation += hitNorm * 0.08;
    scaleX *= 1 - hitNorm * 0.12;
    scaleY *= 1 + hitNorm * 0.14;
  }

  return { offsetX, offsetY, rotation, scaleX, scaleY };
}

interface LoadedEnemySprite {
  img: HTMLImageElement;
  ready: boolean;
  flashCanvas: HTMLCanvasElement | null;
}

interface SlicedEnemyFrame {
  canvas: HTMLCanvasElement;
  flashCanvas: HTMLCanvasElement | null;
  width: number;
  height: number;
  referenceHeight: number;
  anchorX: number;
  anchorY: number;
}

interface DarkStripSliceOptions {
  url: string;
  colsCount: number;
  bgMaxRgb: number;
  fringeMaxRgb: number;
  minComponentRatio: number;
  anchorMode: 'torso' | 'body_safe';
  useMedianRefHeight: boolean;
}

type AnimatedEnemyStripKey = 'brocolis_walk' | 'jilo_walk' | 'jilo_attack';

const ANIMATED_STRIP_SPECS: Record<AnimatedEnemyStripKey, DarkStripSliceOptions> = {
  brocolis_walk: {
    url: BROCOLIS_WALK_SHEET_URL,
    colsCount: BROCOLIS_WALK_FRAME_COUNT,
    bgMaxRgb: 26,
    fringeMaxRgb: 38,
    minComponentRatio: 0.12,
    anchorMode: 'torso',
    useMedianRefHeight: false,
  },
  jilo_walk: {
    url: JILO_WALK_SHEET_URL,
    colsCount: JILO_SHEET_FRAME_COUNT,
    bgMaxRgb: 28,
    fringeMaxRgb: 40,
    minComponentRatio: 0.08,
    anchorMode: 'body_safe',
    useMedianRefHeight: true,
  },
  jilo_attack: {
    url: JILO_ATTACK_SHEET_URL,
    colsCount: JILO_SHEET_FRAME_COUNT,
    bgMaxRgb: 26,
    fringeMaxRgb: 38,
    minComponentRatio: 0.004,
    anchorMode: 'body_safe',
    useMedianRefHeight: true,
  },
};

function isCoolNeutralDarkBackground(r: number, g: number, b: number, maxRgb: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  // Background is cool slate/black ([6,9,14] or [19,20,24]), whereas dark-green outlines/shadows have lowest blue (b < r - 2)
  return maxC <= maxRgb && maxC - minC <= 8 && b >= r - 2 && g <= r + 4;
}

export class EnemySpriteBank {
  private sprites = new Map<StaticEnemySpriteKey, LoadedEnemySprite>();
  private sheetStrips = new Map<AnimatedEnemyStripKey, SlicedEnemyFrame[]>();
  private initialized = false;
  private workQueue: (() => void)[] = [];
  private workScheduled = false;

  constructor() {
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;
    this.preloadAll();
  }

  private enqueueWork(task: () => void): void {
    this.workQueue.push(task);
    if (this.workScheduled) return;
    this.workScheduled = true;
    const pump = () => {
      const next = this.workQueue.shift();
      if (next) {
        next();
      }
      if (this.workQueue.length > 0) {
        window.setTimeout(pump, 16);
      } else {
        this.workScheduled = false;
      }
    };
    window.setTimeout(pump, 0);
  }

  private preloadAll(): void {
    if (this.initialized) return;
    this.initialized = true;

    (Object.entries(ENEMY_SPRITE_URLS) as [StaticEnemySpriteKey, string][]).forEach(([key, url]) => {
      const entry: LoadedEnemySprite = {
        img: new Image(),
        ready: false,
        flashCanvas: null,
      };
      entry.img.crossOrigin = 'anonymous';
      entry.img.onload = () => {
        entry.ready = true;
        this.enqueueWork(() => {
          entry.flashCanvas = this.buildFlashSilhouette(entry.img);
        });
      };
      entry.img.onerror = () => {
        entry.ready = false;
      };
      entry.img.src = url;
      this.sprites.set(key, entry);
    });

    (Object.entries(ANIMATED_STRIP_SPECS) as [AnimatedEnemyStripKey, DarkStripSliceOptions][]).forEach(
      ([key, opts]) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          this.enqueueWork(() => {
            try {
              const sliced = this.processDarkBgStrip(img, opts, key === 'jilo_attack');
              if (sliced.length === opts.colsCount) {
                this.sheetStrips.set(key, sliced);
              }
            } catch {
              // Keep graceful fallback if decoding fails
            }
          });
        };
        img.src = opts.url;
      }
    );
  }

  private buildFlashSilhouette(source: CanvasImageSource, explicitW?: number, explicitH?: number): HTMLCanvasElement | null {
    const img = source as HTMLImageElement;
    const canvasSource = source as HTMLCanvasElement;
    const w = explicitW ?? img.naturalWidth ?? canvasSource.width;
    const h = explicitH ?? img.naturalHeight ?? canvasSource.height;
    if (w <= 0 || h <= 0 || typeof document === 'undefined') return null;

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const cctx = c.getContext('2d');
    if (!cctx) return null;

    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(source, 0, 0);
    cctx.globalCompositeOperation = 'source-in';
    cctx.fillStyle = '#ffffff';
    cctx.fillRect(0, 0, w, h);
    cctx.globalCompositeOperation = 'source-over';
    return c;
  }

  private processDarkBgStrip(
    img: HTMLImageElement,
    opts: DarkStripSliceOptions,
    hasMuzzleGlow = false
  ): SlicedEnemyFrame[] {
    const { colsCount, bgMaxRgb, fringeMaxRgb, minComponentRatio, anchorMode, useMedianRefHeight } = opts;
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w <= 0 || h <= 0 || typeof document === 'undefined') return [];

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) return [];
    srcCtx.drawImage(img, 0, 0);

    const imgData = srcCtx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;

    // 1. Border-seeded BFS flood fill to strip ONLY exterior cool-neutral dark background
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const trySeed = (idx: number) => {
      if (bgMask[idx] === 1) return;
      const p = idx * 4;
      if (isCoolNeutralDarkBackground(data[p], data[p + 1], data[p + 2], bgMaxRgb)) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x);
      trySeed((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      trySeed(y * w);
      trySeed(y * w + (w - 1));
    }

    while (qHead < qTail) {
      const idx = queue[qHead++];
      const x = idx % w;
      const y = (idx / w) | 0;

      if (x > 0) trySeed(idx - 1);
      if (x < w - 1) trySeed(idx + 1);
      if (y > 0) trySeed(idx - w);
      if (y < h - 1) trySeed(idx + w);
    }

    // Clean soft alpha blending for dark-violet additive muzzle halo without touching Jiló's body
    if (hasMuzzleGlow) {
      const approxCell3Start = Math.round((3 * w) / colsCount) - 28;
      const haloRightBody = approxCell3Start + 62;
      const haloRightLower = approxCell3Start + 84;
      for (let y = 352; y < Math.min(h, 508); y++) {
        const maxX = y >= 462 ? haloRightLower : haloRightBody;
        for (let x = Math.max(0, approxCell3Start - 16); x < Math.min(w, maxX); x++) {
          const idx = y * w + x;
          if (bgMask[idx] === 1) continue;
          const p = idx * 4;
          const r = data[p], g = data[p + 1], b = data[p + 2];
          // Only re-alpha black-baked violet glow pixels (keep neutral gun metal / green skin untouched)
          if (g <= 62 && b > g + 5 && r >= g) {
            const gr = Math.max(0, r - 21);
            const gg = Math.max(0, g - 20);
            const gb = Math.max(0, b - 25);
            const strength = Math.max(gr, gb);
            if (strength <= 6) {
              bgMask[idx] = 1;
            } else if (strength < 120) {
              const alphaNorm = Math.pow((strength - 6) / 114, 1.15);
              data[p + 3] = Math.max(0, Math.min(255, Math.round(alphaNorm * 255)));
              const lift = 255 / Math.max(strength, 24);
              data[p] = Math.min(255, Math.round(gr * lift));
              data[p + 1] = Math.min(255, Math.round(gg * lift * 0.7));
              data[p + 2] = Math.min(255, Math.round(gb * lift));
            }
          }
        }
      }
    }

    // Soften outermost 1px anti-aliased fringe while keeping inner outlines solid
    const rampStart = Math.max(10, bgMaxRgb - 8);
    const rampSpan = Math.max(1, fringeMaxRgb - rampStart);
    for (let idx = 0; idx < total; idx++) {
      if (bgMask[idx] === 1) {
        data[idx * 4 + 3] = 0;
      } else {
        const x = idx % w;
        const y = (idx / w) | 0;
        const touchesBg =
          (x > 0 && bgMask[idx - 1] === 1) ||
          (x < w - 1 && bgMask[idx + 1] === 1) ||
          (y > 0 && bgMask[idx - w] === 1) ||
          (y < h - 1 && bgMask[idx + w] === 1);
        if (touchesBg) {
          const p = idx * 4;
          const r = data[p], g = data[p + 1], b = data[p + 2];
          const maxC = Math.max(r, g, b);
          const sat = maxC - Math.min(r, g, b);
          if (maxC <= fringeMaxRgb && sat <= 10 && b >= r - 2) {
            data[p + 3] = Math.max(0, Math.min(255, Math.round(((maxC - rampStart) / rampSpan) * 255)));
          }
        }
      }
    }

    srcCtx.putImageData(imgData, 0, 0);

    // 2. Locate empty vertical gutters between columns
    const nominalColW = w / colsCount;
    const cuts: number[] = [0];
    for (let c = 1; c < colsCount; c++) {
      const approxX = Math.round(c * nominalColW);
      const searchMin = Math.max(8, approxX - 65);
      const searchMax = Math.min(w - 8, approxX + 65);
      let bestX = approxX;
      let minScore = Infinity;

      for (let x = searchMin; x <= searchMax; x++) {
        let inkCount = 0;
        for (let y = 40; y < h - 40; y++) {
          if (hasMuzzleGlow && c === 3 && y >= 355 && y <= 505) continue;
          if (data[(y * w + x) * 4 + 3] > 28) inkCount++;
        }
        // For jilo_attack col 2->3, target the empty gap between Frame 2's back (~642) and Frame 3's flash core
        const targetX = hasMuzzleGlow && c === 3 ? approxX - 28 : approxX;
        const score = inkCount * 100 + Math.abs(x - targetX) * 0.25;
        if (score < minScore) {
          minScore = score;
          bestX = x;
        }
      }
      cuts.push(bestX);
    }
    cuts.push(w);

    interface RawCrop {
      canvas: HTMLCanvasElement;
      flashCanvas: HTMLCanvasElement | null;
      cropW: number;
      cropH: number;
      anchorX: number;
    }

    const rawCrops: RawCrop[] = [];
    const cropHeights: number[] = [];
    let maxCropH = 1;

    for (let c = 0; c < colsCount; c++) {
      const x0 = cuts[c];
      const x1 = cuts[c + 1];
      const cellW = Math.max(1, x1 - x0);

      // In jilo_attack Frame 2, strip only magenta/violet muzzle-flash bleed along the right border (keep white cuff & green leaf)
      if (hasMuzzleGlow && c === 2) {
        const trimL = Math.max(x0, x1 - 24);
        for (let y = 352; y < Math.min(h, 508); y++) {
          for (let x = trimL; x < x1; x++) {
            const p = (y * w + x) * 4;
            const r = data[p], g = data[p + 1], b = data[p + 2];
            if (
              data[p + 3] > 0 &&
              ((b > g + 22 && r > g + 16 && g < 110) || (g <= 38 && b > g + 10 && r >= g))
            ) {
              data[p + 3] = 0;
            }
          }
        }
      }

      const keepMask = this.extractSignificantComponentMask(data, w, x0, 0, cellW, h, minComponentRatio);

      let minX = x1;
      let maxX = x0;
      let minY = h;
      let maxY = 0;
      let hasPixels = false;

      for (let y = 0; y < h; y++) {
        for (let x = x0; x < x1; x++) {
          if (keepMask[y * cellW + (x - x0)] === 0) continue;
          if (data[(y * w + x) * 4 + 3] > 24) {
            hasPixels = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (!hasPixels || maxX <= minX || maxY <= minY) return [];

      const cropW = maxX - minX + 1;
      const cropH = maxY - minY + 1;
      cropHeights.push(cropH);
      if (cropH > maxCropH) maxCropH = cropH;

      // Center horizontally on character mass, excluding barrel/muzzle-flash band when requested
      let sumX = 0;
      let weightSum = 0;
      const upperEndY = minY + Math.floor(cropH * (anchorMode === 'body_safe' ? 0.46 : 0.62));
      const lowerStartY = minY + Math.floor(cropH * 0.76);
      for (let y = minY; y <= maxY; y++) {
        if (anchorMode === 'torso' && y > upperEndY) continue;
        if (anchorMode === 'body_safe' && y > upperEndY && y < lowerStartY) continue;
        for (let x = minX; x <= maxX; x++) {
          if (keepMask[y * cellW + (x - x0)] === 0) continue;
          const alpha = data[(y * w + x) * 4 + 3];
          if (alpha > 40) {
            sumX += (x - minX) * alpha;
            weightSum += alpha;
          }
        }
      }
      const anchorX = weightSum > 0 ? sumX / weightSum : cropW * 0.5;

      const pad = 2;
      const cellCanvas = document.createElement('canvas');
      cellCanvas.width = cropW + pad * 2;
      cellCanvas.height = cropH + pad * 2;
      const cellCtx = cellCanvas.getContext('2d');
      if (!cellCtx) return [];

      const outImg = cellCtx.createImageData(cropW, cropH);
      const outData = outImg.data;
      for (let py = 0; py < cropH; py++) {
        const sy = minY + py;
        for (let px = 0; px < cropW; px++) {
          const sx = minX + px;
          if (keepMask[sy * cellW + (sx - x0)] === 0) continue;
          const srcP = (sy * w + sx) * 4;
          const dstP = (py * cropW + px) * 4;
          outData[dstP] = data[srcP];
          outData[dstP + 1] = data[srcP + 1];
          outData[dstP + 2] = data[srcP + 2];
          outData[dstP + 3] = data[srcP + 3];
        }
      }
      cellCtx.putImageData(outImg, pad, pad);

      rawCrops.push({
        canvas: cellCanvas,
        flashCanvas: this.buildFlashSilhouette(cellCanvas, cellCanvas.width, cellCanvas.height),
        cropW,
        cropH,
        anchorX: anchorX + pad,
      });
    }

    const sortedHeights = [...cropHeights].sort((a, b) => a - b);
    const refHeight = useMedianRefHeight
      ? (sortedHeights[Math.floor(sortedHeights.length * 0.5)] ?? maxCropH)
      : maxCropH;

    const pad = 2;
    return rawCrops.map((crop) => ({
      canvas: crop.canvas,
      flashCanvas: crop.flashCanvas,
      width: crop.canvas.width,
      height: crop.canvas.height,
      referenceHeight: refHeight,
      anchorX: crop.anchorX,
      // Lock soles to the exact same floor baseline across all frames
      anchorY: crop.cropH - refHeight * 0.5 + pad,
    }));
  }

  private extractSignificantComponentMask(
    data: Uint8ClampedArray,
    sheetW: number,
    x0: number,
    y0: number,
    cellW: number,
    cellH: number,
    minComponentRatio: number
  ): Uint8Array {
    const cellTotal = cellW * cellH;
    const compIds = new Int32Array(cellTotal);
    const bfsQueue = new Int32Array(cellTotal);
    const areas: number[] = [0];
    let nextId = 1;

    for (let cy = 0; cy < cellH; cy++) {
      const sy = y0 + cy;
      for (let cx = 0; cx < cellW; cx++) {
        const localIdx = cy * cellW + cx;
        if (compIds[localIdx] !== 0) continue;
        if (data[(sy * sheetW + (x0 + cx)) * 4 + 3] <= 24) continue;

        const id = nextId++;
        compIds[localIdx] = id;
        let qHead = 0;
        let qTail = 0;
        bfsQueue[qTail++] = localIdx;

        while (qHead < qTail) {
          const cur = bfsQueue[qHead++];
          const px = cur % cellW;
          const py = (cur / cellW) | 0;

          if (px > 0) {
            const n = cur - 1;
            if (compIds[n] === 0 && data[((y0 + py) * sheetW + (x0 + px - 1)) * 4 + 3] > 24) {
              compIds[n] = id;
              bfsQueue[qTail++] = n;
            }
          }
          if (px < cellW - 1) {
            const n = cur + 1;
            if (compIds[n] === 0 && data[((y0 + py) * sheetW + (x0 + px + 1)) * 4 + 3] > 24) {
              compIds[n] = id;
              bfsQueue[qTail++] = n;
            }
          }
          if (py > 0) {
            const n = cur - cellW;
            if (compIds[n] === 0 && data[((y0 + py - 1) * sheetW + (x0 + px)) * 4 + 3] > 24) {
              compIds[n] = id;
              bfsQueue[qTail++] = n;
            }
          }
          if (py < cellH - 1) {
            const n = cur + cellW;
            if (compIds[n] === 0 && data[((y0 + py + 1) * sheetW + (x0 + px)) * 4 + 3] > 24) {
              compIds[n] = id;
              bfsQueue[qTail++] = n;
            }
          }
        }
        areas[id] = qTail;
      }
    }

    let maxArea = 0;
    for (let id = 1; id < areas.length; id++) {
      if (areas[id] > maxArea) maxArea = areas[id];
    }

    const keep = new Uint8Array(cellTotal);
    const minKeepArea = Math.max(35, maxArea * minComponentRatio);
    for (let i = 0; i < cellTotal; i++) {
      const id = compIds[i];
      if (id > 0 && areas[id] >= minKeepArea) {
        keep[i] = 1;
      }
    }
    return keep;
  }

  public drawSprite(
    ctx: CanvasRenderingContext2D,
    key: EnemySpriteKey,
    fallbackKey: EnemySpriteKey,
    x: number,
    y: number,
    targetHeight: number,
    alpha = 1,
    flashIntensity = 0,
    frameIndex = 0
  ): boolean {
    if (key in ANIMATED_STRIP_SPECS || fallbackKey in ANIMATED_STRIP_SPECS) {
      const primaryStrip = this.sheetStrips.get(key as AnimatedEnemyStripKey);
      const chosenStrip =
        primaryStrip && primaryStrip.length > 0
          ? primaryStrip
          : this.sheetStrips.get(fallbackKey as AnimatedEnemyStripKey) ??
            (key === 'jilo_walk'
              ? this.sheetStrips.get('jilo_attack')
              : key === 'jilo_attack'
                ? this.sheetStrips.get('jilo_walk')
                : undefined);
      if (!chosenStrip || chosenStrip.length === 0) return false;

      const idx =
        ((Math.floor(frameIndex) % chosenStrip.length) + chosenStrip.length) %
        chosenStrip.length;
      const frame = chosenStrip[idx];
      if (!frame) return false;

      const scale = targetHeight / Math.max(1, frame.referenceHeight);
      const drawW = frame.width * scale;
      const drawH = frame.height * scale;
      const dx = x - frame.anchorX * scale;
      const dy = y - frame.anchorY * scale;

      const needStateSave = alpha !== 1 || (flashIntensity > 0 && Boolean(frame.flashCanvas));
      if (needStateSave) {
        ctx.save();
        if (alpha !== 1) ctx.globalAlpha *= alpha;
        ctx.drawImage(frame.canvas, dx, dy, drawW, drawH);
        if (flashIntensity > 0 && frame.flashCanvas) {
          ctx.globalAlpha *= Math.min(0.85, flashIntensity);
          ctx.drawImage(frame.flashCanvas, dx, dy, drawW, drawH);
        }
        ctx.restore();
      } else {
        ctx.drawImage(frame.canvas, dx, dy, drawW, drawH);
      }
      return true;
    }

    const primary = this.sprites.get(key as StaticEnemySpriteKey);
    const chosen = primary?.ready
      ? primary
      : this.sprites.get(fallbackKey as StaticEnemySpriteKey);
    if (!chosen || !chosen.ready) return false;

    const iw = chosen.img.naturalWidth || chosen.img.width;
    const ih = chosen.img.naturalHeight || chosen.img.height;
    if (iw <= 0 || ih <= 0) return false;

    const scale = targetHeight / ih;
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = x - drawW * 0.5;
    const dy = y - drawH * 0.5;

    const needStateSave = alpha !== 1 || (flashIntensity > 0 && Boolean(chosen.flashCanvas));
    if (needStateSave) {
      ctx.save();
      if (alpha !== 1) ctx.globalAlpha *= alpha;
      ctx.drawImage(chosen.img, dx, dy, drawW, drawH);
      if (flashIntensity > 0 && chosen.flashCanvas) {
        ctx.globalAlpha *= Math.min(0.85, flashIntensity);
        ctx.drawImage(chosen.flashCanvas, dx, dy, drawW, drawH);
      }
      ctx.restore();
    } else {
      ctx.drawImage(chosen.img, dx, dy, drawW, drawH);
    }
    return true;
  }
}
