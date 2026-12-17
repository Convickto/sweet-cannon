import React from 'react';

interface FrostingDripTopProps {
  variant?: 'strawberry' | 'cream' | 'plum' | 'caramel';
  heightClass?: string;
}

const FROSTING_STYLES: Record<
  NonNullable<FrostingDripTopProps['variant']>,
  { fill: string; highlight: string; outline: string; sprinkles: readonly [string, string, string] }
> = {
  strawberry: {
    fill: '#ff77b7',
    highlight: '#ffd4e9',
    outline: '#3b1732',
    sprinkles: ['#ffd63b', '#45d9b8', '#fff5f8'],
  },
  cream: {
    fill: '#ffe9f3',
    highlight: '#ffffff',
    outline: '#3b1732',
    sprinkles: ['#ff4f9a', '#ffd63b', '#45d9b8'],
  },
  caramel: {
    fill: '#ffd66b',
    highlight: '#fff3c4',
    outline: '#3b1732',
    sprinkles: ['#ff5ca8', '#ffffff', '#45d9b8'],
  },
  plum: {
    fill: '#59234b',
    highlight: '#8b3e76',
    outline: '#1d0a19',
    sprinkles: ['#ffd63b', '#a3e635', '#ff77b7'],
  },
};

export const FrostingDripTop: React.FC<FrostingDripTopProps> = ({
  variant = 'strawberry',
  heightClass = 'h-4 sm:h-5',
}) => {
  const s = FROSTING_STYLES[variant];
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 right-0 z-10 overflow-hidden ${heightClass}`}
    >
      <svg
        viewBox="0 0 600 28"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <path
          d="M 0 0 L 600 0 L 600 13 Q 585 24 570 13 Q 555 4 540 16 Q 525 27 510 14 Q 495 5 480 13 Q 465 24 450 13 Q 435 4 420 17 Q 405 27 390 14 Q 375 4 360 13 Q 345 25 330 14 Q 315 5 300 16 Q 285 27 270 13 Q 255 4 240 14 Q 225 24 210 13 Q 195 5 180 16 Q 165 27 150 14 Q 135 5 120 13 Q 105 24 90 13 Q 75 5 60 16 Q 45 27 30 14 Q 15 5 0 13 Z"
          fill={s.fill}
          stroke={s.outline}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M 10 4 L 590 4"
          stroke={s.highlight}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Confectionery sugar sprinkles baked in */}
        <rect x="48" y="6" width="10" height="3.2" rx="1.6" fill={s.sprinkles[0]} transform="rotate(-14 53 7.6)" />
        <rect x="132" y="7" width="9" height="3.2" rx="1.6" fill={s.sprinkles[1]} transform="rotate(18 136 8.6)" />
        <rect x="216" y="6" width="10" height="3.2" rx="1.6" fill={s.sprinkles[2]} transform="rotate(-10 221 7.6)" />
        <rect x="312" y="7" width="10" height="3.2" rx="1.6" fill={s.sprinkles[0]} transform="rotate(16 317 8.6)" />
        <rect x="404" y="6" width="9" height="3.2" rx="1.6" fill={s.sprinkles[1]} transform="rotate(-18 408 7.6)" />
        <rect x="498" y="7" width="10" height="3.2" rx="1.6" fill={s.sprinkles[2]} transform="rotate(12 503 8.6)" />
        <circle cx="92" cy="9" r="2.1" fill={s.sprinkles[2]} />
        <circle cx="268" cy="8.5" r="2.1" fill={s.sprinkles[0]} />
        <circle cx="456" cy="9" r="2.1" fill={s.sprinkles[1]} />
        <circle cx="552" cy="8.5" r="2.1" fill={s.sprinkles[0]} />
      </svg>
    </div>
  );
};

interface CandyCornerGemsProps {
  tone?: 'gold' | 'berry';
  insetClass?: string;
}

export const CandyCornerGems: React.FC<CandyCornerGemsProps> = ({
  tone = 'gold',
  insetClass = 'inset-2.5',
}) => {
  const gemBg =
    tone === 'gold'
      ? 'bg-gradient-to-br from-[#fff5b8] via-[#ffd63b] to-[#d97706] border-[#3b1732]'
      : 'bg-gradient-to-br from-[#ffd4e9] via-[#ff5ca8] to-[#be185d] border-[#240d1e]';

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${insetClass} z-20`}>
      <span className={`absolute top-0 left-0 w-2.5 h-2.5 rounded-full border-[1.8px] shadow-xs ${gemBg}`} />
      <span className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-[1.8px] shadow-xs ${gemBg}`} />
      <span className={`absolute bottom-0 left-0 w-2.5 h-2.5 rounded-full border-[1.8px] shadow-xs ${gemBg}`} />
      <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-[1.8px] shadow-xs ${gemBg}`} />
    </div>
  );
};
