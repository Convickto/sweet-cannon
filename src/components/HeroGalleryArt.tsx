import React from 'react';
import type { EvolutionBranch, SpecializationId } from '../game/types';

interface HeroBakeryShowcaseBannerProps {
  level: number;
  xp: number;
  xpNeeded: number;
}

export const HeroBakeryShowcaseBanner: React.FC<HeroBakeryShowcaseBannerProps> = React.memo(({
  level,
  xp,
  xpNeeded,
}) => {
  const xpPct = Math.max(4, Math.min(100, Math.round((xp / Math.max(1, xpNeeded)) * 100)));

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_216px] gap-2.5 items-stretch mb-4">
      {/* User-Provided Illustrated Hero Bakery Cover */}
      <div className="relative w-full aspect-[2.14/1] rounded-2xl border-3 border-[#2b100d] overflow-hidden shadow-[0_6px_0_rgba(24,7,6,0.45)] bg-[#3d1c15]">
        <img
          src="/assets/aistudio/Screenshot_2026-12-18-12-26-44-299_com.google.android.googlequicksearchbox-edit_81758d8c.jpg"
          alt="Chef Jujuba na padaria real com o Canhão de Doces"
          draggable={false}
          className="absolute inset-x-0 -top-[6.5%] w-full h-[107%] object-cover object-center select-none pointer-events-none block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#240c09]/50 to-transparent"
        />
      </div>

      {/* Hanging Wooden Level & XP Plaque */}
      <div className="rounded-2xl bakery-signboard px-3.5 py-2.5 md:px-4 md:py-4 text-center text-white relative flex md:flex-col items-center justify-between md:justify-center gap-3">
        <div className="flex md:flex-col items-center gap-2.5 md:gap-2 shrink-0">
          <div className="text-[10px] md:text-[11px] font-display font-extrabold uppercase tracking-wider text-[#ffe4b5]">
            Nível do Herói
          </div>
          <div className="relative w-10 h-10 md:w-14 md:h-14 rounded-full bg-gradient-to-b from-[#ffe76b] via-[#fbbf24] to-[#d97706] border-[2.5px] border-[#2c110c] shadow-[0_3px_0_#240c09] flex items-center justify-center">
            <span className="font-candy-num text-lg md:text-2xl text-[#3b1912] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              {level}
            </span>
          </div>
        </div>

        <div className="flex-1 md:flex-initial w-full space-y-1.5">
          <div className="relative w-full h-5 rounded-full bg-[#240c09] border-2 border-[#743927] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ff5ca8] via-[#ff7cc8] to-[#ffd63b] transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center font-display text-[10px] font-extrabold text-white drop-shadow-[0_1px_1px_#1c0907] tabular-nums">
              {xp} / {xpNeeded} XP
            </span>
          </div>
          <div className="hidden md:flex items-center justify-center gap-1.5 text-[11px] font-display font-bold text-[#ffebc6]">
            <span className="w-2 h-2 rounded-full bg-[#4ade80] border border-[#052e16]" aria-hidden="true" />
            <span>Chef Jujuba</span>
          </div>
        </div>
      </div>
    </div>
  );
});
HeroBakeryShowcaseBanner.displayName = 'HeroBakeryShowcaseBanner';

export const SpecializationArtwork: React.FC<{ specId: SpecializationId }> = React.memo(({ specId }) => {
  switch (specId) {
    case 'spec_alchemist':
      return (
        <svg viewBox="0 0 88 88" className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-br from-[#581c87] via-[#7e22ce] to-[#3b0764] shadow-[0_3px_0_rgba(59,25,18,0.3)]" aria-hidden="true">
          {/* Funnel Potion Flask + Gear */}
          <circle cx="44" cy="64" r="14" fill="#94a3b8" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="44" cy="64" r="6" fill="#475569" stroke="#1e293b" strokeWidth="2" />
          <circle cx="44" cy="44" r="21" fill="#e879f9" fillOpacity="0.28" stroke="#fde047" strokeWidth="2.5" />
          <path d="M27 46 Q44 54 61 46 A18 18 0 0 1 27 46 Z" fill="#ff4f9a" />
          <rect x="37" y="15" width="14" height="10" rx="3" fill="#d97706" stroke="#3b1912" strokeWidth="2.2" />
          <circle cx="24" cy="28" r="5" fill="#45d9b8" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="65" cy="30" r="5" fill="#ffd63b" stroke="#3b1912" strokeWidth="1.8" />
          <path d="M35 34 Q40 28 48 31" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
        </svg>
      );
    case 'spec_sentinel':
      return (
        <svg viewBox="0 0 88 88" className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-b from-[#bae6fd] via-[#e0f2fe] to-[#86efac] shadow-[0_3px_0_rgba(59,25,18,0.3)]" aria-hidden="true">
          {/* Sugar Cookie Castle */}
          <rect x="18" y="38" width="52" height="36" rx="4" fill="#f7c89c" stroke="#3b1912" strokeWidth="2.5" />
          <rect x="12" y="28" width="16" height="46" rx="3" fill="#f3b27a" stroke="#3b1912" strokeWidth="2.5" />
          <rect x="60" y="28" width="16" height="46" rx="3" fill="#f3b27a" stroke="#3b1912" strokeWidth="2.5" />
          {/* Pink Frosting Roofs */}
          <polygon points="10,29 20,13 30,29" fill="#ff5ca8" stroke="#3b1912" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="58,29 68,13 78,29" fill="#ff5ca8" stroke="#3b1912" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="34,38 44,20 54,38" fill="#ffd63b" stroke="#3b1912" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Arched Castle Gate */}
          <path d="M36 74 L36 55 Q44 47 52 55 L52 74 Z" fill="#7c3f23" stroke="#3b1912" strokeWidth="2.4" />
          <circle cx="44" cy="44" r="5" fill="#45d9b8" stroke="#3b1912" strokeWidth="1.8" />
        </svg>
      );
    case 'spec_gunslinger':
      return (
        <svg viewBox="0 0 88 88" className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#b45309] shadow-[0_3px_0_rgba(59,25,18,0.3)]" aria-hidden="true">
          {/* Caramel Gunslinger Candy Cannon & Star Burst */}
          <circle cx="44" cy="44" r="28" fill="#fff7cc" fillOpacity="0.25" />
          <polygon points="44,12 51,32 72,32 55,44 62,64 44,52 26,64 33,44 16,32 37,32" fill="#ffe76b" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
          <g transform="translate(22, 34) rotate(-14)">
            <rect x="0" y="6" width="38" height="16" rx="7" fill="#ff4f9a" stroke="#3b1912" strokeWidth="2.4" />
            <circle cx="34" cy="14" r="6" fill="#38bdf8" stroke="#3b1912" strokeWidth="2" />
          </g>
        </svg>
      );
  }
});
SpecializationArtwork.displayName = 'SpecializationArtwork';

export const EvolutionNodeArtwork: React.FC<{
  nodeId: string;
  branch: EvolutionBranch;
  maxed: boolean;
  locked: boolean;
}> = React.memo(({ nodeId, branch, maxed, locked }) => {
  const bg = locked
    ? 'from-[#e2e8f0] to-[#cbd5e1]'
    : maxed
      ? 'from-[#bbf7d0] to-[#4ade80]'
      : branch === 'docura'
        ? 'from-[#ffe4ef] to-[#ff9fd0]'
        : branch === 'gordura'
          ? 'from-[#fef3c7] to-[#fbbf24]'
          : 'from-[#ccfbf1] to-[#5eead4]';

  return (
    <div
      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-b ${bg} flex items-center justify-center shrink-0 shadow-[0_2px_0_rgba(59,25,18,0.28)] ${
        locked ? 'grayscale-[65%] opacity-75' : ''
      }`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-8 h-8 sm:w-9 sm:h-9">
        {nodeId === 'doc_power' && (
          <>
            <polygon points="24,6 38,20 24,42 10,20" fill="#ff4f9a" stroke="#3b1912" strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="24,6 38,20 24,24 10,20" fill="#ffd1e6" opacity="0.7" />
          </>
        )}
        {nodeId === 'doc_cadence' && (
          <>
            <rect x="8" y="16" width="24" height="14" rx="5" fill="#ffd63b" stroke="#3b1912" strokeWidth="2.5" />
            <polygon points="32,12 42,23 32,34" fill="#ff4f9a" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
          </>
        )}
        {nodeId === 'doc_crit' && (
          <>
            <polygon points="24,5 29,17 42,18 32,26 36,39 24,32 12,39 16,26 6,18 19,17" fill="#f59e0b" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="24" cy="23" r="4" fill="#fff7cc" />
          </>
        )}
        {nodeId === 'doc_magazine' && (
          <>
            <circle cx="24" cy="24" r="15" fill="#fff5f8" stroke="#3b1912" strokeWidth="2.6" />
            <circle cx="24" cy="15" r="3.2" fill="#ff4f9a" stroke="#3b1912" strokeWidth="1.5" />
            <circle cx="32" cy="28" r="3.2" fill="#ffd63b" stroke="#3b1912" strokeWidth="1.5" />
            <circle cx="16" cy="28" r="3.2" fill="#45d9b8" stroke="#3b1912" strokeWidth="1.5" />
          </>
        )}
        {nodeId === 'doc_overdrive' && (
          <>
            <path d="M12 10 L36 10 L28 24 L28 38 L20 38 L20 24 Z" fill="#a855f7" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="24" cy="16" r="4" fill="#ffd63b" />
          </>
        )}
        {nodeId === 'gor_shield' && (
          <>
            <path d="M10 34 Q10 14 24 14 Q38 14 38 34 Z" fill="#f59e0b" stroke="#3b1912" strokeWidth="2.6" />
            <path d="M13 18 Q24 10 35 18 Q30 22 24 20 Q18 22 13 18 Z" fill="#7c3f23" stroke="#3b1912" strokeWidth="2" />
          </>
        )}
        {nodeId === 'gor_castle_wall' && (
          <>
            <rect x="10" y="16" width="28" height="22" rx="3" fill="#e4ac74" stroke="#3b1912" strokeWidth="2.5" />
            <rect x="10" y="10" width="7" height="8" fill="#e4ac74" stroke="#3b1912" strokeWidth="2.2" />
            <rect x="20.5" y="10" width="7" height="8" fill="#e4ac74" stroke="#3b1912" strokeWidth="2.2" />
            <rect x="31" y="10" width="7" height="8" fill="#e4ac74" stroke="#3b1912" strokeWidth="2.2" />
          </>
        )}
        {nodeId === 'gor_regen' && (
          <>
            <path d="M24 38 L10 24 A8.5 8.5 0 0 1 24 14 A8.5 8.5 0 0 1 38 24 Z" fill="#7c3f23" stroke="#3b1912" strokeWidth="2.5" />
            <path d="M21 21 H27 M24 18 V24" stroke="#ffd63b" strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}
        {nodeId === 'gor_vitamin' && (
          <>
            <path d="M24 7 L38 14 V25 C38 33 24 41 24 41 C24 41 10 33 10 25 V14 Z" fill="#ff77b7" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M16 17 L30 29" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {nodeId === 'ast_funnel' && (
          <>
            <polygon points="9,11 39,11 28,25 28,37 20,37 20,25" fill="#14b8a6" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="24" cy="17" r="3" fill="#ffd63b" />
          </>
        )}
        {nodeId === 'ast_magnet' && (
          <>
            <path d="M14 14 V26 A10 10 0 0 0 34 26 V14" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
            <rect x="10.5" y="10" width="7" height="6" rx="1.5" fill="#e2e8f0" stroke="#3b1912" strokeWidth="1.8" />
            <rect x="30.5" y="10" width="7" height="6" rx="1.5" fill="#e2e8f0" stroke="#3b1912" strokeWidth="1.8" />
          </>
        )}
        {nodeId === 'ast_xp' && (
          <>
            <rect x="10" y="9" width="28" height="30" rx="5" fill="#8b4513" stroke="#3b1912" strokeWidth="2.5" />
            <rect x="15" y="14" width="18" height="20" rx="2" fill="#fff7ea" />
            <polygon points="24,17 26,22 31,22 27,25 28.5,30 24,27 19.5,30 21,25 17,22 22,22" fill="#ffd63b" stroke="#3b1912" strokeWidth="1.4" />
          </>
        )}
        {nodeId === 'ast_storage' && (
          <>
            <rect x="13" y="15" width="22" height="24" rx="4" fill="#38bdf8" stroke="#3b1912" strokeWidth="2.5" />
            <path d="M13 18 Q24 7 35 18 Z" fill="#ffd63b" stroke="#3b1912" strokeWidth="2.4" />
          </>
        )}
        {nodeId === 'ast_bonus_dur' && (
          <>
            <circle cx="24" cy="25" r="14" fill="#fff7ea" stroke="#3b1912" strokeWidth="2.5" />
            <path d="M24 17 V25 L30 28" fill="none" stroke="#ff4f9a" strokeWidth="3" strokeLinecap="round" />
            <rect x="20" y="7" width="8" height="4" rx="1.5" fill="#ffd63b" stroke="#3b1912" strokeWidth="1.8" />
          </>
        )}
        {nodeId === 'ast_crystal_luck' && (
          <>
            <polygon points="24,6 37,19 31,40 17,40 11,19" fill="#38bdf8" stroke="#3b1912" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="24,6 37,19 24,24 11,19" fill="#bae6fd" opacity="0.8" />
            <polygon points="24,24 31,40 17,40" fill="#ec4899" opacity="0.55" />
          </>
        )}
      </svg>
    </div>
  );
});
EvolutionNodeArtwork.displayName = 'EvolutionNodeArtwork';
