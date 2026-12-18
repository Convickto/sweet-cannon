import React from 'react';
import { X } from 'lucide-react';

interface FrostingDripTopProps {
  variant?: 'strawberry' | 'cream' | 'plum' | 'caramel' | 'chocolate';
  heightClass?: string;
}

const FROSTING_STYLES: Record<
  NonNullable<FrostingDripTopProps['variant']>,
  { fill: string; highlight: string; outline: string; sprinkles: readonly [string, string, string] }
> = {
  strawberry: {
    fill: '#ff6fb4',
    highlight: '#ffd4e9',
    outline: '#3f1c16',
    sprinkles: ['#ffd63b', '#38bdf8', '#fff7ee'],
  },
  cream: {
    fill: '#fff1e6',
    highlight: '#ffffff',
    outline: '#3f1c16',
    sprinkles: ['#ff4f9a', '#ffd63b', '#45d9b8'],
  },
  caramel: {
    fill: '#f5b041',
    highlight: '#ffeb99',
    outline: '#3f1c16',
    sprinkles: ['#ff5ca8', '#ffffff', '#45d9b8'],
  },
  plum: {
    fill: '#59234b',
    highlight: '#8b3e76',
    outline: '#1d0a19',
    sprinkles: ['#ffd63b', '#a3e635', '#ff77b7'],
  },
  chocolate: {
    fill: '#6e3220',
    highlight: '#a65b3d',
    outline: '#2b100d',
    sprinkles: ['#ffd63b', '#ff6fb4', '#7dd3fc'],
  },
};

export const FrostingDripTop: React.FC<FrostingDripTopProps> = ({
  variant = 'strawberry',
  heightClass = 'h-5 sm:h-6',
}) => {
  const s = FROSTING_STYLES[variant];
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 right-0 z-10 overflow-hidden ${heightClass}`}
    >
      <svg
        viewBox="0 0 600 32"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <path
          d="M 0 0 L 600 0 L 600 15 Q 585 28 570 15 Q 555 5 540 19 Q 525 30 510 15 Q 495 5 480 15 Q 465 27 450 15 Q 435 5 420 19 Q 405 30 390 15 Q 375 5 360 15 Q 345 27 330 15 Q 315 5 300 19 Q 285 30 270 15 Q 255 5 240 15 Q 225 27 210 15 Q 195 5 180 19 Q 165 30 150 15 Q 135 5 120 15 Q 105 27 90 15 Q 75 5 60 19 Q 45 30 30 15 Q 15 5 0 15 Z"
          fill={s.fill}
          stroke={s.outline}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M 10 4.5 L 590 4.5"
          stroke={s.highlight}
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Confectionery sugar sprinkles baked in */}
        <rect x="46" y="6.5" width="11" height="3.5" rx="1.75" fill={s.sprinkles[0]} transform="rotate(-14 51 8)" />
        <rect x="132" y="7.5" width="10" height="3.5" rx="1.75" fill={s.sprinkles[1]} transform="rotate(18 137 9)" />
        <rect x="216" y="6" width="11" height="3.5" rx="1.75" fill={s.sprinkles[2]} transform="rotate(-10 221 8)" />
        <rect x="312" y="7.5" width="11" height="3.5" rx="1.75" fill={s.sprinkles[0]} transform="rotate(16 317 9)" />
        <rect x="404" y="6" width="10" height="3.5" rx="1.75" fill={s.sprinkles[1]} transform="rotate(-18 409 8)" />
        <rect x="498" y="7.5" width="11" height="3.5" rx="1.75" fill={s.sprinkles[2]} transform="rotate(12 503 9)" />
        <circle cx="92" cy="9.5" r="2.3" fill={s.sprinkles[2]} />
        <circle cx="268" cy="9" r="2.3" fill={s.sprinkles[0]} />
        <circle cx="456" cy="9.5" r="2.3" fill={s.sprinkles[1]} />
        <circle cx="552" cy="9" r="2.3" fill={s.sprinkles[0]} />
      </svg>
    </div>
  );
};

interface CandyCornerGemsProps {
  tone?: 'gold' | 'berry' | 'frosted';
  insetClass?: string;
}

export const CandyCornerGems: React.FC<CandyCornerGemsProps> = ({
  tone = 'gold',
  insetClass = 'inset-2.5',
}) => {
  if (tone === 'frosted') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute ${insetClass} z-20`}>
        <span className="absolute top-0 left-0 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#ffd4e9] via-[#ff6fb4] to-[#be185d] border-2 border-[#3f1c16] shadow-xs" />
        <span className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#ffd4e9] via-[#ff6fb4] to-[#be185d] border-2 border-[#3f1c16] shadow-xs" />
        <span className="absolute bottom-0 left-0 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fff5b8] via-[#ffd63b] to-[#d97706] border-2 border-[#3f1c16] shadow-xs" />
        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#fff5b8] via-[#ffd63b] to-[#d97706] border-2 border-[#3f1c16] shadow-xs" />
      </div>
    );
  }

  const gemBg =
    tone === 'gold'
      ? 'bg-gradient-to-br from-[#fff5b8] via-[#ffd63b] to-[#d97706] border-[#3f1c16]'
      : 'bg-gradient-to-br from-[#ffd4e9] via-[#ff5ca8] to-[#be185d] border-[#240d1e]';

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute ${insetClass} z-20`}>
      <span className={`absolute top-0 left-0 w-3 h-3 rounded-full border-2 shadow-xs ${gemBg}`} />
      <span className={`absolute top-0 right-0 w-3 h-3 rounded-full border-2 shadow-xs ${gemBg}`} />
      <span className={`absolute bottom-0 left-0 w-3 h-3 rounded-full border-2 shadow-xs ${gemBg}`} />
      <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 shadow-xs ${gemBg}`} />
    </div>
  );
};

interface CandyCloseButtonProps {
  onClick: () => void;
  ariaLabel: string;
  testId?: string;
}

export const CandyCloseButton: React.FC<CandyCloseButtonProps> = ({
  onClick,
  ariaLabel,
  testId,
}) => (
  <button
    type="button"
    data-testid={testId}
    onClick={onClick}
    aria-label={ariaLabel}
    className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full border-3 border-[#3f1c16] bg-gradient-to-b from-[#ff88c0] via-[#ff4b8b] to-[#d81b60] text-white shadow-[0_3px_0_#3f1c16,inset_0_2px_0_rgba(255,255,255,0.65)] hover:brightness-105 active:translate-y-0.5 flex items-center justify-center cursor-pointer shrink-0 transition-all"
  >
    <span
      aria-hidden="true"
      className="absolute inset-1 rounded-full border border-white/45 pointer-events-none"
    />
    <X className="w-5 h-5 stroke-[3] drop-shadow-[0_1.5px_0_#3f1c16]" />
  </button>
);

interface BakeryCurrencyBarProps {
  coins: number;
  crystals: number;
  compact?: boolean;
}

export const BakeryCurrencyBar: React.FC<BakeryCurrencyBarProps> = ({
  coins,
  crystals,
  compact = false,
}) => (
  <div className="inline-flex flex-wrap items-center gap-2">
    <div
      className={`bakery-cocoa-pill rounded-full flex items-center gap-1.5 text-white ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1 text-xs sm:text-sm'
      }`}
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#ffd63b" stroke="#4a2216" strokeWidth="2" />
        <circle cx="12" cy="12" r="7" fill="#f59e0b" />
        <path d="M12 7 L13.5 10.2 L17 10.6 L14.4 13 L15 16.4 L12 14.7 L9 16.4 L9.6 13 L7 10.6 L10.5 10.2 Z" fill="#fff7cc" />
      </svg>
      <span className="font-candy-num text-[#ffe373] tracking-wide">{coins.toLocaleString('pt-BR')}</span>
      <span className="font-display font-bold text-amber-100/90 text-[11px] hidden sm:inline">
        {coins === 1 ? 'Moeda' : 'Moedas'}
      </span>
    </div>

    <div
      className={`bakery-cocoa-pill rounded-full flex items-center gap-1.5 text-white ${
        compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1 text-xs sm:text-sm'
      }`}
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
        <polygon points="12,2 20,9 17,21 7,21 4,9" fill="#38bdf8" stroke="#260e0a" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="12,2 20,9 12,12 4,9" fill="#bae6fd" opacity="0.75" />
        <polygon points="12,12 17,21 7,21" fill="#ec4899" opacity="0.55" />
      </svg>
      <span className="font-candy-num text-[#93f5e8] tracking-wide">{crystals}</span>
      <span className="font-display font-bold text-teal-100/90 text-[11px] hidden sm:inline">
        {crystals === 1 ? 'Cristal' : 'Cristais'}
      </span>
    </div>
  </div>
);

interface CandyRibbonHeaderProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}

export const CandyRibbonHeader: React.FC<CandyRibbonHeaderProps> = ({
  title,
  subtitle,
  icon,
}) => (
  <div className="flex flex-col items-center text-center mb-3.5">
    <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bakery-biscuit-plaque">
      {icon && <span className="shrink-0">{icon}</span>}
      <h3 className="font-candy text-base sm:text-xl text-[#3b1912] tracking-wide uppercase">
        {title}
      </h3>
    </div>
    {subtitle && (
      <p className="text-xs font-display font-semibold text-[#6c3f31] mt-1.5">
        {subtitle}
      </p>
    )}
  </div>
);
