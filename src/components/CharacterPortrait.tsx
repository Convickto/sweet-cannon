import React from 'react';
import type { DialogueMood, DialogueSpeakerId } from '../game/types';

interface CharacterPortraitProps {
  speaker: DialogueSpeakerId;
  mood?: DialogueMood;
  size?: number;
  className?: string;
}

const PORTRAIT_IMAGE_URLS: Record<DialogueSpeakerId, string> = {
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

const SPEAKER_BACKGROUNDS: Record<DialogueSpeakerId, string> = {
  hero: 'bg-gradient-to-br from-[#ffe4f0] via-[#ffd0e6] to-[#ffc2dd]',
  brocolis: 'bg-gradient-to-br from-[#ecfccb] via-[#d9f99d] to-[#bef264]',
  quiabo: 'bg-gradient-to-br from-[#f7fee7] via-[#ecfccb] to-[#d9f99d]',
  jilo: 'bg-gradient-to-br from-[#f3e8ff] via-[#e9d5ff] to-[#d8b4fe]',
  couve_bomba: 'bg-gradient-to-br from-[#ffedd5] via-[#fed7aa] to-[#fdba74]',
  espinafre: 'bg-gradient-to-br from-[#134e4a] via-[#0f3f3c] to-[#042f2e]',
  boss_1: 'bg-gradient-to-br from-[#3b0764] via-[#4c1d95] to-[#1e1b4b]',
  boss_2: 'bg-gradient-to-br from-[#7c2d12] via-[#9a3412] to-[#431407]',
  boss_3: 'bg-gradient-to-br from-[#312e81] via-[#4c1d95] to-[#1e1b4b]',
  boss_4: 'bg-gradient-to-br from-[#042f2e] via-[#115e59] to-[#022c22]',
  boss_5: 'bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#450a0a]',
  boss_6: 'bg-gradient-to-br from-[#052e16] via-[#14532d] to-[#022c22]',
};

const MOOD_FRAME_CLASSES: Record<DialogueMood, string> = {
  confident: 'ring-2 ring-[#ffd63b]/70',
  angry: 'ring-2 ring-[#ef4444]/85',
  alert: 'ring-2 ring-[#f97316]/85',
  creepy: 'ring-2 ring-[#84cc16]/75',
  hurt: 'ring-2 ring-[#f43f5e]/90 brightness-90 saturate-75',
  defeated: 'ring-2 ring-slate-400/70 grayscale-[45%] opacity-85',
  victorious: 'ring-2 ring-[#ffd63b] brightness-105 saturate-115',
  funny: 'ring-2 ring-[#ff5ca8]/80',
};

function getPortraitSizeClass(size: number): string {
  if (size <= 38) return 'w-9 h-9';
  if (size <= 46) return 'w-11 h-11';
  if (size <= 58) return 'w-14 h-14';
  if (size <= 62) return 'w-15 h-15';
  if (size <= 68) return 'w-16 h-16';
  if (size <= 78) return 'w-19 h-19';
  return 'w-21 h-21';
}

const TROOP_SPEAKERS = new Set<DialogueSpeakerId>([
  'brocolis',
  'quiabo',
  'jilo',
  'couve_bomba',
  'espinafre',
]);

function resolveSpeakerPortraitSrc(speaker: DialogueSpeakerId, mood: DialogueMood): string {
  if (TROOP_SPEAKERS.has(speaker)) {
    if (mood === 'hurt' || mood === 'defeated') {
      return `/assets/enemies/sprites/${speaker}_hurt.png`;
    }
    if (mood === 'angry' || mood === 'alert') {
      return `/assets/enemies/sprites/${speaker}_attack.png`;
    }
  }
  return PORTRAIT_IMAGE_URLS[speaker];
}

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  speaker,
  mood = 'confident',
  size = 76,
  className = '',
}) => {
  const src = resolveSpeakerPortraitSrc(speaker, mood);
  const bgClass = SPEAKER_BACKGROUNDS[speaker];
  const moodClass = MOOD_FRAME_CLASSES[mood] ?? '';
  const sizeClass = getPortraitSizeClass(size);
  const isHero = speaker === 'hero';
  const imgFilterClass =
    mood === 'defeated'
      ? 'grayscale-[55%] opacity-80 -rotate-3'
      : mood === 'hurt'
        ? 'brightness-90 contrast-110 rotate-2'
        : mood === 'angry'
          ? 'contrast-110 saturate-125 scale-[1.03]'
          : mood === 'creepy'
            ? 'contrast-110'
            : mood === 'victorious'
              ? 'scale-[1.04]'
              : '';

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center overflow-hidden rounded-2xl border-3 border-[#3b1732] shadow-sm select-none ${sizeClass} ${bgClass} ${moodClass} ${className}`}
      aria-hidden="true"
    >
      <img
        src={src}
        alt=""
        draggable={false}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).src = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="%234c1d95"/><text x="32" y="38" font-size="28" fill="%23ffd63b" text-anchor="middle" font-family="sans-serif">${speaker.substring(0, 1).toUpperCase()}</text></svg>`;
        }}
        className={`w-full h-full object-contain p-1 transition-transform drop-shadow-[0_2px_4px_rgba(24,8,20,0.45)] ${
          isHero ? 'scale-[1.04]' : ''
        } ${imgFilterClass}`}
      />
    </div>
  );
};
