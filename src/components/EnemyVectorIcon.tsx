import React from 'react';
import { ENEMIES } from '../game/catalog';
import type { EnemyKind } from '../game/types';

interface EnemyVectorIconProps {
  kind: EnemyKind;
  bossWorldId?: number;
  size?: number;
  colorblind?: boolean;
  locked?: boolean;
  className?: string;
}

function getEnemyPortraitUrl(kind: EnemyKind, bossWorldId: number): string {
  if (kind === 'boss') {
    const clampedWorld = Math.max(1, Math.min(6, Math.round(bossWorldId || 1)));
    return `/assets/enemies/portraits/boss_${clampedWorld}.png`;
  }
  return `/assets/enemies/portraits/${kind}.png`;
}

function getIconSizeClass(size: number): string {
  if (size <= 18) return 'w-4 h-4';
  if (size <= 26) return 'w-6 h-6';
  if (size <= 36) return 'w-9 h-9';
  if (size <= 44) return 'w-10.5 h-10.5';
  if (size <= 56) return 'w-14 h-14';
  return 'w-16 h-16';
}

export const EnemyVectorIcon: React.FC<EnemyVectorIconProps> = ({
  kind,
  bossWorldId = 1,
  size = 36,
  locked = false,
  className = '',
}) => {
  const def = ENEMIES[kind];
  const src = getEnemyPortraitUrl(kind, bossWorldId);
  const sizeClass = getIconSizeClass(size);

  return (
    <span
      role="img"
      aria-label={locked ? 'Inimigo bloqueado' : def.name}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
    >
      <img
        src={src}
        alt={locked ? '' : def.name}
        draggable={false}
        className={`w-full h-full object-contain drop-shadow-[0_1px_2px_rgba(24,8,20,0.4)] ${
          locked ? 'brightness-0 contrast-200 opacity-70' : ''
        }`}
      />
      {locked && (
        <span
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center font-display font-bold text-[#f9a8d4] text-xs drop-shadow"
        >
          ?
        </span>
      )}
    </span>
  );
};
