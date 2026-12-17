import type { CandyId, GameScreenState, HeroFireModeId } from './types';

export const HERO_SPRITE_SHEET_URL = '/assets/hero-chef-sheet.jpg';
export const HERO_JUMP_SHEET_URL =
  '/assets/aistudio/Saltando_para_cima_Saltando_para_baixo_d324b94d.jpeg';

export type HeroSpriteSheetId = 'main' | 'jump';

export interface HeroSpriteSelectionInput {
  screenState: GameScreenState;
  isHurt: boolean;
  isMoving: boolean;
  isShooting: boolean;
  shotProgress: number;
  reserveCount: number;
  fireMode: HeroFireModeId;
  candyId: CandyId;
  simTime: number;
  bonusCelebrateTimer: number;
  moveSpeed?: number;
  movePhase?: number;
  jumpDir?: -1 | 0 | 1;
  jumpProgress?: number;
}

export interface HeroSpriteFrameCoords {
  sheet: HeroSpriteSheetId;
  row: number;
  col: number;
}

/**
 * Pure frame selector mapping the hero's sprite sheets:
 * - 'main' (3x6): idle, candy/lollipop/chocolate throwing, run/step, hurt, victory cheer
 * - 'jump' (2x6):
 *   - Row 0: SALTANDO PARA CIMA (6 frames: crouch anticipation -> launch -> rising -> apex tuck -> descent -> reach)
 *   - Row 1: SALTANDO PARA BAIXO (6 frames: step-off -> air joy -> fast drop -> pre-land -> squash land -> recovery)
 */
export function selectHeroSpriteFrame(input: HeroSpriteSelectionInput): HeroSpriteFrameCoords {
  if (input.bonusCelebrateTimer > 0) {
    const toggle = Math.floor(input.simTime * 6) % 2;
    return toggle === 0
      ? { sheet: 'main', row: 2, col: 0 }
      : { sheet: 'main', row: 1, col: 5 };
  }

  if (input.isHurt) {
    return { sheet: 'main', row: 1, col: 4 };
  }

  const jumpDir = input.jumpDir ?? 0;
  if (jumpDir !== 0 && input.screenState === 'playing') {
    const jp = Math.max(0, Math.min(0.999, input.jumpProgress ?? 0));
    const col = Math.min(5, Math.floor(jp * 6));
    return {
      sheet: 'jump',
      row: jumpDir < 0 ? 0 : 1,
      col,
    };
  }

  if (input.screenState === 'title') {
    const phase = Math.floor(input.simTime * 1.4) % 4;
    if (phase === 0) return { sheet: 'main', row: 0, col: 0 };
    if (phase === 1) return { sheet: 'main', row: 2, col: 5 };
    if (phase === 2) return { sheet: 'main', row: 1, col: 5 };
    return { sheet: 'main', row: 2, col: 0 };
  }

  if (input.isShooting) {
    const p = Math.max(0, Math.min(0.999, input.shotProgress));
    const usesHeavyRow =
      input.fireMode === 'concentrado' ||
      input.candyId === 'chocolate_quente' ||
      input.candyId === 'bala_goma' ||
      input.candyId === 'doce_leite';
    const usesLollipopRow =
      input.fireMode === 'furia_doce' ||
      input.candyId === 'pirulito' ||
      input.candyId === 'estrela_acucar' ||
      input.candyId === 'macaron_prisma' ||
      input.candyId === 'suspiro_relampago';

    if (usesHeavyRow) {
      if (p < 0.28) return { sheet: 'main', row: 2, col: 1 };
      if (p < 0.65) return { sheet: 'main', row: 2, col: 2 };
      return { sheet: 'main', row: 2, col: 3 };
    }

    if (usesLollipopRow) {
      if (p < 0.25) return { sheet: 'main', row: 1, col: 1 };
      if (p < 0.62) return { sheet: 'main', row: 1, col: 2 };
      return { sheet: 'main', row: 1, col: 3 };
    }

    if (input.fireMode === 'cone') {
      if (p < 0.3) return { sheet: 'main', row: 0, col: 2 };
      return { sheet: 'main', row: 0, col: 4 };
    }

    if (input.fireMode === 'metralhadora') {
      const rapid = Math.floor(input.simTime * 18) % 2;
      return rapid === 0
        ? { sheet: 'main', row: 0, col: 3 }
        : { sheet: 'main', row: 0, col: 4 };
    }

    // Standard 'cadenciado'
    if (p < 0.22) return { sheet: 'main', row: 0, col: 1 };
    if (p < 0.48) return { sheet: 'main', row: 0, col: 2 };
    if (p < 0.78) return { sheet: 'main', row: 0, col: 3 };
    return { sheet: 'main', row: 0, col: 4 };
  }

  if (input.isMoving) {
    const runFrame = Math.floor(input.simTime * 10) % 2;
    return runFrame === 0
      ? { sheet: 'main', row: 0, col: 5 }
      : { sheet: 'main', row: 2, col: 4 };
  }

  if (input.reserveCount > 0) {
    return { sheet: 'main', row: 0, col: 0 };
  }

  return Math.floor(input.simTime * 1.2) % 2 === 0
    ? { sheet: 'main', row: 2, col: 5 }
    : { sheet: 'main', row: 0, col: 0 };
}

export interface SlicedSpriteFrame {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  contentHeight: number;
  referenceHeight: number;
  anchorX: number;
  anchorY: number;
}

interface SheetSliceOptions {
  rowsCount: number;
  colsCount: number;
  singleSubjectPerCell: boolean;
  useRowReferenceHeight: boolean;
  anchorYRatio: number;
  cutBandTopFrac: number;
}

function isNearWhiteBackground(r: number, g: number, b: number): boolean {
  return r >= 234 && g >= 234 && b >= 234 && Math.max(r, g, b) - Math.min(r, g, b) <= 24;
}

/**
 * Loads and processes the Chibi Chef sprite sheets:
 * - Main combat/idle sheet (3x6)
 * - Directional lane-jump sheet (2x6: SALTANDO PARA CIMA / SALTANDO PARA BAIXO)
 * Strips exterior white backgrounds via border-seeded BFS flood fill, isolates the
 * primary character component from header labels/motion ticks, and normalizes jump
 * scaling against each row's upright reference height.
 */
export class HeroSpriteSheet {
  private sheets: Record<HeroSpriteSheetId, (SlicedSpriteFrame | null)[][]> = {
    main: [],
    jump: [],
  };
  private loadedSheets: Record<HeroSpriteSheetId, boolean> = {
    main: false,
    jump: false,
  };
  private loadingStarted = false;
  private processingQueue: (() => void)[] = [];
  private processingScheduled = false;

  constructor(
    mainUrl: string = HERO_SPRITE_SHEET_URL,
    jumpUrl: string = HERO_JUMP_SHEET_URL
  ) {
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;
    this.loadAllSheets(mainUrl, jumpUrl);
  }

  public isReady(): boolean {
    return this.loadedSheets.main;
  }

  public isJumpReady(): boolean {
    return this.loadedSheets.jump;
  }

  private loadAllSheets(mainUrl: string, jumpUrl: string): void {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    this.loadSheet('main', mainUrl, {
      rowsCount: 3,
      colsCount: 6,
      singleSubjectPerCell: false,
      useRowReferenceHeight: false,
      anchorYRatio: 0.62,
      cutBandTopFrac: 0.04,
    });

    this.loadSheet('jump', jumpUrl, {
      rowsCount: 2,
      colsCount: 6,
      singleSubjectPerCell: true,
      useRowReferenceHeight: true,
      anchorYRatio: 0.58,
      cutBandTopFrac: 0.24,
    });
  }

  private enqueueProcessing(task: () => void): void {
    this.processingQueue.push(task);
    if (this.processingScheduled) return;
    this.processingScheduled = true;
    const pump = () => {
      const next = this.processingQueue.shift();
      if (next) {
        next();
      }
      if (this.processingQueue.length > 0) {
        window.setTimeout(pump, 16);
      } else {
        this.processingScheduled = false;
      }
    };
    window.setTimeout(pump, 0);
  }

  private loadSheet(id: HeroSpriteSheetId, url: string, opts: SheetSliceOptions): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.enqueueProcessing(() => {
        try {
          this.sheets[id] = this.processImage(img, opts);
          this.loadedSheets[id] = this.sheets[id].length === opts.rowsCount;
        } catch {
          this.loadedSheets[id] = false;
        }
      });
    };
    img.onerror = () => {
      this.loadedSheets[id] = false;
    };
    img.src = url;
  }

  private processImage(
    img: HTMLImageElement,
    opts: SheetSliceOptions
  ): (SlicedSpriteFrame | null)[][] {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (w <= 0 || h <= 0) return [];

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    if (!srcCtx) return [];
    srcCtx.drawImage(img, 0, 0);

    const imgData = srcCtx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const total = w * h;

    // 1. Border + row-gutter BFS flood fill to mark ONLY exterior white background pixels
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const trySeed = (idx: number) => {
      if (bgMask[idx] === 1) return;
      const p = idx * 4;
      if (isNearWhiteBackground(data[p], data[p + 1], data[p + 2])) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      trySeed(x);
      trySeed((h - 1) * w + x);
      for (let r = 1; r < opts.rowsCount; r++) {
        trySeed(Math.floor((r * h) / opts.rowsCount) * w + x);
      }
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

    // Apply alpha removal + soft edge feather on immediate anti-aliased fringe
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
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          const sat =
            Math.max(data[p], data[p + 1], data[p + 2]) -
            Math.min(data[p], data[p + 1], data[p + 2]);
          if (lum > 218 && sat < 26) {
            data[p + 3] = Math.max(0, Math.min(255, Math.round((245 - lum) * 7)));
          }
        }
      }
    }

    srcCtx.putImageData(imgData, 0, 0);

    // 2. Segment rows and locate the vertical ink valleys per row
    const { rowsCount, colsCount } = opts;
    const rowHeight = h / rowsCount;
    const nominalColW = w / colsCount;
    const result: (SlicedSpriteFrame | null)[][] = [];

    for (let r = 0; r < rowsCount; r++) {
      const yStart = Math.floor(r * rowHeight);
      const yEnd = Math.floor((r + 1) * rowHeight);
      const cutYStart = Math.min(yEnd - 4, yStart + Math.floor(rowHeight * opts.cutBandTopFrac));
      const rowFrames: (SlicedSpriteFrame | null)[] = [];

      const cuts: number[] = [0];
      for (let c = 1; c < colsCount; c++) {
        const approxX = Math.round(c * nominalColW);
        const searchMin = Math.max(8, approxX - 80);
        const searchMax = Math.min(w - 8, approxX + 80);
        let bestX = approxX;
        let minScore = Infinity;

        for (let x = searchMin; x <= searchMax; x++) {
          let inkCount = 0;
          for (let y = cutYStart; y < yEnd - 4; y++) {
            if (data[(y * w + x) * 4 + 3] > 35) {
              inkCount++;
            }
          }
          const score = inkCount * 100 + Math.abs(x - approxX) * 0.25;
          if (score < minScore) {
            minScore = score;
            bestX = x;
          }
        }
        cuts.push(bestX);
      }
      cuts.push(w);

      for (let c = 0; c < colsCount; c++) {
        const x0 = cuts[c];
        const x1 = cuts[c + 1];
        const cellW = Math.max(1, x1 - x0);
        const cellH = Math.max(1, yEnd - yStart);

        let keepMask: Uint8Array | null = null;
        if (opts.singleSubjectPerCell) {
          keepMask = this.extractPrimarySubjectMask(data, w, x0, yStart, cellW, cellH);
        }

        let minX = x1;
        let maxX = x0;
        let minY = yEnd;
        let maxY = yStart;
        let hasPixels = false;

        for (let y = yStart; y < yEnd; y++) {
          for (let x = x0; x < x1; x++) {
            if (keepMask && keepMask[(y - yStart) * cellW + (x - x0)] === 0) continue;
            if (data[(y * w + x) * 4 + 3] > 24) {
              hasPixels = true;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (!hasPixels || maxX <= minX || maxY <= minY) {
          rowFrames.push(null);
          continue;
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;

        const lowerStartY = minY + Math.floor(cropH * 0.58);
        let sumX = 0;
        let weightSum = 0;
        for (let y = lowerStartY; y <= maxY; y++) {
          for (let x = minX; x <= maxX; x++) {
            if (keepMask && keepMask[(y - yStart) * cellW + (x - x0)] === 0) continue;
            const alpha = data[(y * w + x) * 4 + 3];
            if (alpha > 45) {
              sumX += (x - minX) * alpha;
              weightSum += alpha;
            }
          }
        }

        const anchorX = weightSum > 0 ? sumX / weightSum : cropW * 0.5;
        const anchorY = cropH * opts.anchorYRatio;

        const pad = 2;
        const cellCanvas = document.createElement('canvas');
        cellCanvas.width = cropW + pad * 2;
        cellCanvas.height = cropH + pad * 2;
        const cellCtx = cellCanvas.getContext('2d');
        if (!cellCtx) {
          rowFrames.push(null);
          continue;
        }
        cellCtx.imageSmoothingEnabled = true;
        cellCtx.imageSmoothingQuality = 'high';

        if (keepMask) {
          const outImg = cellCtx.createImageData(cropW, cropH);
          const outData = outImg.data;
          for (let py = 0; py < cropH; py++) {
            const sy = minY + py;
            for (let px = 0; px < cropW; px++) {
              const sx = minX + px;
              if (keepMask[(sy - yStart) * cellW + (sx - x0)] === 0) continue;
              const srcP = (sy * w + sx) * 4;
              const dstP = (py * cropW + px) * 4;
              outData[dstP] = data[srcP];
              outData[dstP + 1] = data[srcP + 1];
              outData[dstP + 2] = data[srcP + 2];
              outData[dstP + 3] = data[srcP + 3];
            }
          }
          cellCtx.putImageData(outImg, pad, pad);
        } else {
          cellCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
        }

        rowFrames.push({
          canvas: cellCanvas,
          width: cellCanvas.width,
          height: cellCanvas.height,
          contentHeight: cropH,
          referenceHeight: cropH,
          anchorX: anchorX + pad,
          anchorY: anchorY + pad,
        });
      }

      if (opts.useRowReferenceHeight) {
        const heights = rowFrames
          .filter((f): f is SlicedSpriteFrame => f !== null)
          .map((f) => f.contentHeight)
          .sort((a, b) => a - b);
        if (heights.length > 0) {
          const refHeight =
            heights[Math.min(heights.length - 1, Math.floor((heights.length - 1) * 0.75))];
          for (const frame of rowFrames) {
            if (frame) frame.referenceHeight = refHeight;
          }
        }
      }

      result.push(rowFrames);
    }

    return result;
  }

  /**
   * Isolates the primary character connected component inside a cell, cleanly stripping
   * header letters ("SALTANDO PARA CIMA/BAIXO") and stray exterior motion ticks.
   */
  private extractPrimarySubjectMask(
    data: Uint8ClampedArray,
    sheetW: number,
    x0: number,
    y0: number,
    cellW: number,
    cellH: number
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
        const alpha = data[(sy * sheetW + (x0 + cx)) * 4 + 3];
        if (alpha <= 24) continue;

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
    const minKeepArea = Math.max(120, maxArea * 0.15);
    for (let i = 0; i < cellTotal; i++) {
      const id = compIds[i];
      if (id > 0 && areas[id] >= minKeepArea) {
        keep[i] = 1;
      }
    }
    return keep;
  }

  public drawFrame(
    ctx: CanvasRenderingContext2D,
    sheet: HeroSpriteSheetId,
    row: number,
    col: number,
    x: number,
    y: number,
    targetHeight: number,
    scaleX = 1,
    scaleY = 1,
    alpha = 1
  ): boolean {
    if (!this.loadedSheets.main) return false;
    const chosenSheet = this.loadedSheets[sheet] ? sheet : 'main';
    const frameGrid = this.sheets[chosenSheet];
    const frame =
      chosenSheet === sheet
        ? frameGrid[row]?.[col] ?? this.sheets.main[0]?.[0]
        : this.sheets.main[0]?.[5] ?? this.sheets.main[0]?.[0];
    if (!frame) return false;

    const scale = targetHeight / Math.max(1, frame.referenceHeight);
    const drawW = frame.width * scale;
    const drawH = frame.height * scale;

    ctx.save();
    ctx.translate(x, y);
    if (scaleX !== 1 || scaleY !== 1) {
      ctx.scale(scaleX, scaleY);
    }
    if (alpha !== 1) {
      ctx.globalAlpha *= alpha;
    }
    ctx.drawImage(
      frame.canvas,
      -frame.anchorX * scale,
      -frame.anchorY * scale,
      drawW,
      drawH
    );
    ctx.restore();
    return true;
  }
}
