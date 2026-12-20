import React, { useEffect, useState } from 'react';
import arsenalFactoryArt from '../assets/images/arsenal_factory_art_1797767121181.jpg';
import castleStage1Art from '../assets/images/castle_stage_1_1797767119300.jpg';
import castleStage3Art from '../assets/images/castle_stage_3_1797767118945.jpg';
import heroGalleryArt from '../assets/images/hero_gallery_art_1797767119655.jpg';
import type { BuildingVisualStage, TownBuildingId } from '../game/town';

const cutoutCache = new Map<string, string>();
const cutoutPending = new Map<string, Promise<string>>();

function removeUniformCreamBorder(src: string): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = cutoutPending.get(src);
  if (pending) return pending;

  const task = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        // Average the 4 corner pixels as the background reference color
        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
        let br = 0;
        let bg = 0;
        let bb = 0;
        for (const ci of corners) {
          br += d[ci];
          bg += d[ci + 1];
          bb += d[ci + 2];
        }
        br /= 4;
        bg /= 4;
        bb /= 4;

        const total = w * h;
        const visited = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const colorDist = (idx: number): number => {
          const p = idx * 4;
          const dr = d[p] - br;
          const dg = d[p + 1] - bg;
          const db = d[p + 2] - bb;
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const HARD_TOL = 28;
        const SOFT_TOL = 46;

        const tryPush = (idx: number) => {
          if (visited[idx]) return;
          const dist = colorDist(idx);
          if (dist <= SOFT_TOL) {
            visited[idx] = 1;
            if (dist <= HARD_TOL) {
              queue[tail++] = idx;
            }
          }
        };

        // Seed BFS from all 4 outer edges
        for (let x = 0; x < w; x++) {
          tryPush(x);
          tryPush((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
          tryPush(y * w);
          tryPush(y * w + (w - 1));
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          d[p + 3] = 0;

          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) tryPush(idx - 1);
          if (x < w - 1) tryPush(idx + 1);
          if (y > 0) tryPush(idx - w);
          if (y < h - 1) tryPush(idx + w);
        }

        // Feather soft-tolerance boundary pixels cleanly
        for (let i = 0; i < total; i++) {
          if (!visited[i]) continue;
          const p = i * 4;
          if (d[p + 3] === 0) continue;
          const dist = colorDist(i);
          if (dist > HARD_TOL && dist <= SOFT_TOL) {
            const alpha = Math.round(((dist - HARD_TOL) / (SOFT_TOL - HARD_TOL)) * 255);
            d[p + 3] = Math.min(d[p + 3], alpha);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, dataUrl);
        resolve(dataUrl);
      } catch {
        resolve(src);
      } finally {
        cutoutPending.delete(src);
      }
    };
    img.onerror = () => {
      cutoutPending.delete(src);
      resolve(src);
    };
    img.src = src;
  });

  cutoutPending.set(src, task);
  return task;
}

interface CutoutSpriteImgProps {
  src: string;
  alt: string;
  className?: string;
}

export const CutoutSpriteImg: React.FC<CutoutSpriteImgProps> = ({ src, alt, className = '' }) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => cutoutCache.get(src) ?? src);

  useEffect(() => {
    let active = true;
    const cached = cutoutCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    void removeUniformCreamBorder(src).then((out) => {
      if (active) setResolvedSrc(out);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={false}
      className={className}
    />
  );
};

interface TownBuildingArtProps {
  buildingId: TownBuildingId;
  stage: BuildingVisualStage;
  className?: string;
}

const ObservatorySvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 152 150" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="obsWafer" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#eab679" />
        <stop offset="48%" stopColor="#f5cfa0" />
        <stop offset="100%" stopColor="#c98443" />
      </linearGradient>
      <linearGradient id="obsDome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f8d49e" />
        <stop offset="100%" stopColor="#cb8948" />
      </linearGradient>
      <linearGradient id="obsPink" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffb3d9" />
        <stop offset="100%" stopColor="#e86ca8" />
      </linearGradient>
      <linearGradient id="obsBrass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffea85" />
        <stop offset="60%" stopColor="#e59e24" />
        <stop offset="100%" stopColor="#b06a11" />
      </linearGradient>
    </defs>
    <ellipse cx="76" cy="130" rx="46" ry="11" fill="#4a261a" opacity="0.22" />
    {/* Stone pedestal steps */}
    <ellipse cx="76" cy="126" rx="34" ry="8" fill="#d9a066" stroke="#4a261a" strokeWidth="2.2" />
    {/* Tapered wafer tower body */}
    <path d="M44 126 L53 66 L99 66 L108 126 Z" fill="url(#obsWafer)" stroke="#4a261a" strokeWidth="2.4" strokeLinejoin="round" />
    {/* Delicate wafer crosshatch */}
    <g stroke="#96562a" strokeWidth="1.2" opacity="0.48">
      <line x1="51" y1="80" x2="101" y2="80" />
      <line x1="49" y1="95" x2="103" y2="95" />
      <line x1="46" y1="110" x2="106" y2="110" />
      <line x1="62" y1="66" x2="57" y2="126" />
      <line x1="76" y1="66" x2="76" y2="126" />
      <line x1="90" y1="66" x2="95" y2="126" />
    </g>
    {/* Glowing arched tower windows */}
    <path d="M56 90 L56 80 Q60 75 64 80 L64 90 Z" fill="#ffe794" stroke="#4a261a" strokeWidth="1.8" />
    <path d="M88 90 L88 80 Q92 75 96 80 L96 90 Z" fill="#ffe794" stroke="#4a261a" strokeWidth="1.8" />
    {/* Wooden arched door with brass handle */}
    <path d="M65 126 L65 104 Q76 93 87 104 L87 126 Z" fill="#6b3826" stroke="#4a261a" strokeWidth="2.2" />
    <path d="M68 126 L68 106 Q76 97 84 106 L84 126 Z" fill="none" stroke="#9b5c3d" strokeWidth="1.2" />
    <circle cx="81" cy="115" r="2" fill="#ffe066" stroke="#4a261a" strokeWidth="0.8" />
    {/* Cute rolled map scrolls & berry bush */}
    <circle cx="38" cy="118" r="8" fill="#77b84c" stroke="#4a261a" strokeWidth="1.8" />
    <circle cx="44" cy="122" r="6" fill="#90cf60" stroke="#4a261a" strokeWidth="1.6" />
    <circle cx="36" cy="117" r="1.8" fill="#ff5f8d" />
    <rect x="96" y="114" width="18" height="8" rx="4" fill="#fff2cf" stroke="#4a261a" strokeWidth="1.9" transform="rotate(14 105 118)" />
    <rect x="93" y="107" width="17" height="7" rx="3.5" fill="#ffe2a3" stroke="#4a261a" strokeWidth="1.8" transform="rotate(-12 101 110)" />
    {/* Cream icing balcony collar */}
    <path d="M44 65 Q76 74 108 65 Q108 58 76 58 Q44 58 44 65 Z" fill="#fff6e6" stroke="#4a261a" strokeWidth="2.2" />
    {/* Rounded wafer dome */}
    <path d="M48 62 Q48 26 76 26 Q104 26 104 62 Q76 68 48 62 Z" fill="url(#obsDome)" stroke="#4a261a" strokeWidth="2.4" />
    <path d="M56 38 Q76 46 96 38" fill="none" stroke="#a05e2e" strokeWidth="1.2" opacity="0.45" />
    {/* Soft pink frosting dome cap */}
    <path d="M50 47 Q60 35 76 45 Q90 34 102 46 Q96 27 76 27 Q57 27 50 47 Z" fill="url(#obsPink)" stroke="#4a261a" strokeWidth="2.1" strokeLinejoin="round" />
    <ellipse cx="66" cy="33" rx="6" ry="2.5" fill="#fff5fa" opacity="0.65" transform="rotate(-15 66 33)" />
    {/* Brass telescope angled toward sky */}
    <g transform="rotate(-24 90 36)">
      <rect x="68" y="23" width="46" height="14" rx="4.5" fill="url(#obsBrass)" stroke="#4a261a" strokeWidth="2.2" />
      <rect x="78" y="23" width="4" height="14" fill="#a86414" opacity="0.45" />
      <rect x="103" y="20" width="12" height="20" rx="3.5" fill="url(#obsBrass)" stroke="#4a261a" strokeWidth="2.2" />
      <ellipse cx="114" cy="30" rx="3.2" ry="8" fill="#7be8f6" stroke="#4a261a" strokeWidth="1.8" />
      <ellipse cx="113" cy="27" rx="1.2" ry="3" fill="#e6fbff" opacity="0.9" />
    </g>
    {/* Delicate golden star charm */}
    <path d="M50 22 L52.3 26.8 L57.5 27.5 L53.7 31.1 L54.6 36.2 L50 33.7 L45.4 36.2 L46.3 31.1 L42.5 27.5 L47.7 26.8 Z" fill="#ffe76b" stroke="#4a261a" strokeWidth="1.7" />
  </svg>
);

const ShopForgeSvg: React.FC<{ stage: BuildingVisualStage; className?: string }> = ({ stage, className }) => (
  <svg viewBox="0 0 164 146" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="shopWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff7e8" />
        <stop offset="100%" stopColor="#ebd1b2" />
      </linearGradient>
      <linearGradient id="shopRoof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cf7847" />
        <stop offset="100%" stopColor="#944726" />
      </linearGradient>
      <linearGradient id="forgeStone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#5e6d88" />
        <stop offset="100%" stopColor="#354159" />
      </linearGradient>
      <linearGradient id="crysBlue" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#aaf0ff" />
        <stop offset="100%" stopColor="#1ca7e8" />
      </linearGradient>
      <linearGradient id="crysPink" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffc2e2" />
        <stop offset="100%" stopColor="#db4695" />
      </linearGradient>
      <linearGradient id="forgeFire" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stopColor="#ff6b26" />
        <stop offset="65%" stopColor="#ffbe33" />
        <stop offset="100%" stopColor="#fff4a3" />
      </linearGradient>
    </defs>
    <ellipse cx="82" cy="126" rx="62" ry="12" fill="#4a261a" opacity="0.22" />
    {/* Right Crystal Forge Annex */}
    <rect x="92" y="68" width="50" height="52" rx="5" fill="url(#forgeStone)" stroke="#4a261a" strokeWidth="2.3" />
    <path d="M92 84 H142 M92 100 H142 M108 68 V84 M126 84 V100 M104 100 V120" stroke="#283144" strokeWidth="1.2" opacity="0.55" />
    {/* Glowing arched furnace */}
    <path d="M101 120 L101 95 Q117 80 133 95 L133 120 Z" fill="#6b3826" stroke="#4a261a" strokeWidth="2.1" />
    <path d="M106 120 L106 98 Q117 87 128 98 L128 120 Z" fill="url(#forgeFire)" opacity={stage >= 2 ? 0.98 : 0.85} />
    {/* Crystal cluster on forge roof */}
    <polygon points="100,70 110,36 121,70" fill="url(#crysBlue)" stroke="#4a261a" strokeWidth="2.1" strokeLinejoin="round" />
    <polygon points="118,70 129,43 138,70" fill="url(#crysPink)" stroke="#4a261a" strokeWidth="2.1" strokeLinejoin="round" />
    {stage >= 2 && (
      <polygon points="107,70 119,22 130,70" fill="url(#crysBlue)" stroke="#4a261a" strokeWidth="2.1" strokeLinejoin="round" />
    )}
    {stage === 3 && (
      <>
        <polygon points="90,71 99,38 107,71" fill="#d8b4fe" stroke="#4a261a" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="119" cy="19" r="5" fill="#fff9c4" opacity="0.95" />
      </>
    )}
    <line x1="110" y1="40" x2="108" y2="62" stroke="#ffffff" strokeWidth="1.8" opacity="0.65" strokeLinecap="round" />
    {/* Left Storybook Bakery Shop */}
    <rect x="20" y="64" width="76" height="58" rx="5" fill="url(#shopWall)" stroke="#4a261a" strokeWidth="2.4" />
    {/* Cozy timber framing */}
    <rect x="20" y="64" width="6" height="58" fill="#8b5031" stroke="#4a261a" strokeWidth="1.6" />
    <rect x="90" y="64" width="6" height="58" fill="#8b5031" stroke="#4a261a" strokeWidth="1.6" />
    {/* Gingerbread shingled roof */}
    <polygon points="11,68 58,24 105,68" fill="url(#shopRoof)" stroke="#4a261a" strokeWidth="2.4" strokeLinejoin="round" />
    {/* Wavy cream frosting drip */}
    <path d="M18 66 Q29 53 41 64 Q58 40 75 64 Q87 53 98 66 L85 50 Q71 36 58 27 Q45 36 31 50 Z" fill="#fff8ee" stroke="#4a261a" strokeWidth="2" strokeLinejoin="round" />
    {/* Candy-striped awning */}
    <rect x="22" y="72" width="72" height="15" rx="3" fill="#ff73b4" stroke="#4a261a" strokeWidth="2.1" />
    <path d="M35 72 L31 87 M49 72 L46 87 M63 72 L61 87 M77 72 L76 87" stroke="#fff9f2" strokeWidth="4.2" />
    <rect x="22" y="72" width="72" height="15" rx="3" fill="none" stroke="#4a261a" strokeWidth="2.1" />
    {/* Warm glowing bakery display window */}
    <rect x="29" y="92" width="30" height="20" rx="4" fill="#ffe79e" stroke="#4a261a" strokeWidth="2" />
    <circle cx="38" cy="102" r="3.8" fill="#ff66a8" stroke="#4a261a" strokeWidth="1.1" />
    <circle cx="49" cy="102" r="3.8" fill="#34d399" stroke="#4a261a" strokeWidth="1.1" />
    <line x1="29" y1="108" x2="59" y2="108" stroke="#8b5031" strokeWidth="2.2" />
    {/* Wooden shop door */}
    <path d="M66 122 L66 95 Q76 88 86 95 L86 122 Z" fill="#6f3b27" stroke="#4a261a" strokeWidth="2.1" />
    <circle cx="81" cy="109" r="1.9" fill="#ffe066" />
    {/* Tiny sidewalk pot plant */}
    <rect x="14" y="112" width="10" height="10" rx="2" fill="#d9874c" stroke="#4a261a" strokeWidth="1.6" />
    <circle cx="19" cy="108" r="5" fill="#77b84c" stroke="#4a261a" strokeWidth="1.5" />
    {stage >= 2 && (
      <path d="M58 17 L60.3 21.8 L65.5 22.5 L61.7 26 L62.6 31 L58 28.6 L53.4 31 L54.3 26 L50.5 22.5 L55.7 21.8 Z" fill="#ffe76b" stroke="#4a261a" strokeWidth="1.7" />
    )}
    {stage === 3 && (
      <path d="M22 65 Q58 60 94 65" fill="none" stroke="#ffd63b" strokeWidth="2.5" opacity="0.8" />
    )}
  </svg>
);

const HistoryHallSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 148 136" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="histStone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff7e6" />
        <stop offset="100%" stopColor="#e8cfa8" />
      </linearGradient>
      <linearGradient id="histRoof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#eab070" />
        <stop offset="100%" stopColor="#b56c32" />
      </linearGradient>
    </defs>
    <ellipse cx="74" cy="120" rx="54" ry="11" fill="#4a261a" opacity="0.22" />
    {/* Stepped marble/wafer plinth */}
    <rect x="20" y="110" width="108" height="9" rx="2.5" fill="#e6b67d" stroke="#4a261a" strokeWidth="2.1" />
    <rect x="24" y="103" width="100" height="8" rx="2" fill="#f3cfa0" stroke="#4a261a" strokeWidth="1.9" />
    {/* Main hall facade */}
    <rect x="28" y="52" width="92" height="51" rx="2" fill="url(#histStone)" stroke="#4a261a" strokeWidth="2.3" />
    {/* Arched glowing library windows */}
    <path d="M40 84 L40 68 Q45 62 50 68 L50 84 Z" fill="#ffe794" stroke="#4a261a" strokeWidth="1.7" />
    <path d="M98 84 L98 68 Q103 62 108 68 L108 84 Z" fill="#ffe794" stroke="#4a261a" strokeWidth="1.7" />
    {/* Sculpted fluted columns */}
    {[30, 52, 88, 110].map((cx) => (
      <g key={cx}>
        <rect x={cx} y="56" width="8" height="47" fill="#fff4e0" stroke="#4a261a" strokeWidth="1.8" />
        <rect x={cx - 1.5} y="54" width="11" height="4" rx="1.2" fill="#f0c88c" stroke="#4a261a" strokeWidth="1.5" />
      </g>
    ))}
    {/* Grand arched oak double door */}
    <path d="M64 103 L64 78 Q74 68 84 78 L84 103 Z" fill="#6d3a26" stroke="#4a261a" strokeWidth="2.1" />
    <line x1="74" y1="73" x2="74" y2="103" stroke="#4a261a" strokeWidth="1.6" />
    <circle cx="71" cy="91" r="1.4" fill="#ffe066" />
    <circle cx="77" cy="91" r="1.4" fill="#ffe066" />
    {/* Classical triangular pediment */}
    <polygon points="16,54 74,20 132,54" fill="url(#histRoof)" stroke="#4a261a" strokeWidth="2.4" strokeLinejoin="round" />
    <polygon points="32,50 74,26 116,50" fill="#fbe6c4" stroke="#4a261a" strokeWidth="1.8" strokeLinejoin="round" />
    {/* Tiny strawberry storybook emblem in pediment */}
    <rect x="64" y="36" width="20" height="12" rx="2.5" fill="#ff74b8" stroke="#4a261a" strokeWidth="1.8" />
    <line x1="74" y1="36" x2="74" y2="48" stroke="#fff9f0" strokeWidth="1.8" />
    {/* Golden roof finial */}
    <circle cx="74" cy="17" r="5" fill="#ffe76b" stroke="#4a261a" strokeWidth="1.9" />
  </svg>
);

const MuralBoardSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 152 138" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="muralCork" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e8b882" />
        <stop offset="100%" stopColor="#c9894c" />
      </linearGradient>
      <linearGradient id="muralGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff199" />
        <stop offset="55%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#c87b0a" />
      </linearGradient>
    </defs>
    <ellipse cx="76" cy="122" rx="54" ry="11" fill="#4a261a" opacity="0.22" />
    {/* Wooden bulletin posts with little shingle awning roof */}
    <rect x="24" y="42" width="10" height="76" rx="3" fill="#7c4128" stroke="#4a261a" strokeWidth="2.1" />
    <rect x="82" y="42" width="10" height="76" rx="3" fill="#7c4128" stroke="#4a261a" strokeWidth="2.1" />
    {/* Board frame */}
    <rect x="16" y="34" width="84" height="58" rx="7" fill="#8d492d" stroke="#4a261a" strokeWidth="2.3" />
    <rect x="23" y="41" width="70" height="44" rx="4" fill="url(#muralCork)" stroke="#4a261a" strokeWidth="1.9" />
    {/* Mini scalloped roof cap over board */}
    <path d="M12 37 L22 25 H94 L104 37 Z" fill="#c97240" stroke="#4a261a" strokeWidth="2.2" strokeLinejoin="round" />
    <path d="M16 37 Q28 31 40 37 Q58 30 76 37 Q88 31 100 37" fill="#fff7ec" stroke="#4a261a" strokeWidth="1.6" />
    {/* Pinned quest parchment notes */}
    <rect x="28" y="47" width="17" height="19" rx="2" fill="#fffaf0" stroke="#4a261a" strokeWidth="1.5" transform="rotate(-6 36 56)" />
    <rect x="51" y="46" width="18" height="20" rx="2" fill="#ffeaf2" stroke="#4a261a" strokeWidth="1.5" transform="rotate(4 60 56)" />
    <rect x="73" y="49" width="15" height="18" rx="2" fill="#e6f6ff" stroke="#4a261a" strokeWidth="1.5" transform="rotate(-4 80 58)" />
    <line x1="31" y1="54" x2="41" y2="53" stroke="#b08e6e" strokeWidth="1.3" />
    <line x1="55" y1="54" x2="64" y2="55" stroke="#c88ca4" strokeWidth="1.3" />
    <circle cx="36" cy="48" r="2.2" fill="#e11d48" />
    <circle cx="60" cy="48" r="2.2" fill="#f59e0b" />
    <circle cx="80" cy="50" r="2.2" fill="#16a34a" />
    {/* Golden trophy on wafer pedestal */}
    <rect x="97" y="90" width="34" height="28" rx="4" fill="#eab87e" stroke="#4a261a" strokeWidth="2.2" />
    <rect x="94" y="88" width="40" height="6" rx="2.5" fill="#f7d5a8" stroke="#4a261a" strokeWidth="1.9" />
    <path d="M103 57 H125 L120 79 Q114 87 108 79 Z" fill="url(#muralGold)" stroke="#4a261a" strokeWidth="2.2" />
    <path d="M103 61 Q94 61 95 69 Q96 75 104 74" fill="none" stroke="#c97d0b" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M125 61 Q134 61 133 69 Q132 75 124 74" fill="none" stroke="#c97d0b" strokeWidth="2.6" strokeLinecap="round" />
    <rect x="110" y="80" width="8" height="8" fill="#d97706" stroke="#4a261a" strokeWidth="1.7" />
    <path d="M114 39 L116.4 44 L122 44.8 L118 48.4 L119 54 L114 51.3 L109 54 L110 48.4 L106 44.8 L111.6 44 Z" fill="#ffe76b" stroke="#4a261a" strokeWidth="1.7" />
  </svg>
);

export const TownBuildingArt: React.FC<TownBuildingArtProps> = ({
  buildingId,
  stage,
  className = 'w-full h-full object-contain',
}) => {
  if (buildingId === 'castelo') {
    const castleSrc = stage >= 3 ? castleStage3Art : castleStage1Art;
    return (
      <div className="relative w-full h-full flex items-end justify-center">
        {stage >= 2 && (
          <div
            aria-hidden="true"
            className="absolute inset-x-4 bottom-3 top-6 rounded-full bg-[#ffe76b]/25 blur-xl pointer-events-none"
          />
        )}
        <CutoutSpriteImg
          src={castleSrc}
          alt="Castelo da Confeitaria"
          className={`${className} drop-shadow-[0_6px_0_rgba(63,28,22,0.35)] transition-transform duration-300`}
        />
        {stage === 2 && (
          <div
            aria-hidden="true"
            className="absolute top-[10%] left-1/2 -translate-x-1/2 flex items-center gap-1 pointer-events-none"
          >
            <span className="inline-block w-3 h-3 rounded-full bg-[#ffe76b] border-2 border-[#3f1c16] shadow-xs" />
            <span className="inline-block w-4 h-4 rounded-full bg-[#ff74b8] border-2 border-[#3f1c16] shadow-xs" />
            <span className="inline-block w-3 h-3 rounded-full bg-[#ffe76b] border-2 border-[#3f1c16] shadow-xs" />
          </div>
        )}
      </div>
    );
  }

  if (buildingId === 'arsenal') {
    return (
      <div className="relative w-full h-full flex items-end justify-center">
        {stage >= 2 && (
          <div
            aria-hidden="true"
            className="absolute inset-x-5 bottom-3 top-8 rounded-full bg-[#ff74b8]/20 blur-lg pointer-events-none"
          />
        )}
        <CutoutSpriteImg
          src={arsenalFactoryArt}
          alt="Arsenal de Doces"
          className={`${className} drop-shadow-[0_5px_0_rgba(63,28,22,0.32)]`}
        />
      </div>
    );
  }

  if (buildingId === 'heroi') {
    return (
      <div className="relative w-full h-full flex items-end justify-center">
        {stage >= 2 && (
          <div
            aria-hidden="true"
            className="absolute inset-x-5 bottom-3 top-8 rounded-full bg-[#f59e0b]/20 blur-lg pointer-events-none"
          />
        )}
        <CutoutSpriteImg
          src={heroGalleryArt}
          alt="Galeria do Herói"
          className={`${className} drop-shadow-[0_5px_0_rgba(63,28,22,0.32)]`}
        />
      </div>
    );
  }

  if (buildingId === 'loja_forja') {
    return <ShopForgeSvg stage={stage} className={className} />;
  }

  if (buildingId === 'observatorio') {
    return <ObservatorySvg className={className} />;
  }

  if (buildingId === 'historia') {
    return <HistoryHallSvg className={className} />;
  }

  return <MuralBoardSvg className={className} />;
};
