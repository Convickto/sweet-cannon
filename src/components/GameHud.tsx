import React from 'react';
import {
  Castle,
  Coins,
  Crosshair,
  Lightbulb,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { BALANCE } from '../game/balance';
import { CANDIES, HERO_FIRE_MODES } from '../game/catalog';
import { computeComboMultiplier, getWaveMutatorLabel } from '../game/rules';
import type {
  HeroFireModeId,
  MechanicTipDef,
  OnboardingCue,
  RunHudSnapshot,
} from '../game/types';
import { CandyVectorIcon } from './CandyVectorIcon';

export interface GameHudProps {
  hud: RunHudSnapshot;
  sugarCoins: number;
  muted: boolean;
  idleFade: boolean;
  caption: string | null;
  colorblindMode?: boolean;
  onboardingCue?: OnboardingCue | null;
  activeTip?: MechanicTipDef | null;
  hasTopBanner?: boolean;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onSwapCandySlot?: () => void;
  onDismissOnboarding?: () => void;
  onDismissTip?: () => void;
}

const FireModePatternIcon: React.FC<{ modeId: HeroFireModeId }> = ({ modeId }) => {
  switch (modeId) {
    case 'cadenciado':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
          <circle cx="5.5" cy="12" r="2.2" fill="currentColor" opacity="0.75" />
          <line x1="9" y1="12" x2="18.5" y2="12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14.5 8 L19.5 12 L14.5 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cone':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
          <circle cx="4.5" cy="12" r="2" fill="currentColor" />
          <line x1="6.5" y1="12" x2="18.5" y2="5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="6.5" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="6.5" y1="12" x2="18.5" y2="18.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="19" cy="5.5" r="1.8" fill="currentColor" />
          <circle cx="20.2" cy="12" r="2" fill="currentColor" />
          <circle cx="19" cy="18.5" r="1.8" fill="currentColor" />
        </svg>
      );
    case 'metralhadora':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
          <rect x="3" y="5.5" width="7" height="3.2" rx="1.6" fill="currentColor" />
          <rect x="13" y="5.5" width="8" height="3.2" rx="1.6" fill="currentColor" />
          <rect x="5" y="10.4" width="8" height="3.2" rx="1.6" fill="currentColor" />
          <rect x="15.5" y="10.4" width="5.5" height="3.2" rx="1.6" fill="currentColor" />
          <rect x="3" y="15.3" width="6.5" height="3.2" rx="1.6" fill="currentColor" />
          <rect x="12" y="15.3" width="9" height="3.2" rx="1.6" fill="currentColor" />
        </svg>
      );
    case 'concentrado':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
          <circle cx="7" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.7" />
          <circle cx="7" cy="12" r="2" fill="currentColor" />
          <line x1="9.5" y1="12" x2="19.5" y2="12" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M14.5 7 L20.5 12 L14.5 17" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'furia_doce':
      return (
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0" aria-hidden="true">
          <path d="M12 3 L14.6 8.6 L20.5 9.2 L16 13.3 L17.3 19.2 L12 16 L6.7 19.2 L8 13.3 L3.5 9.2 L9.4 8.6 Z" fill="currentColor" />
        </svg>
      );
  }
};

export const GameTopBar: React.FC<
  Pick<GameHudProps, 'hud' | 'sugarCoins' | 'muted' | 'onPause' | 'onRestart' | 'onToggleMute'>
> = ({ hud, sugarCoins, muted, onPause, onRestart, onToggleMute }) => {
  const comboMult = computeComboMultiplier(hud.combo);
  const bossHpPct = Math.max(0, Math.min(100, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)));
  const bossShellPct = Math.max(0, Math.min(100, Math.round((hud.bossShell / Math.max(1, hud.bossMaxShell)) * 100)));
  const objectivePct = Math.max(
    0,
    Math.min(100, Math.round((hud.objectiveProgress / Math.max(1, hud.objectiveTarget)) * 100))
  );
  const castleLow = hud.castleHp <= Math.max(1, Math.floor(hud.castleMaxHp * 0.35));
  const heroCritical = hud.heroHp <= 1;

  return (
    <header className="relative z-20 w-full shrink-0 bg-gradient-to-b from-[#4f241b] to-[#361611] border-b-3 border-[#85462f] shadow-[0_3px_0_rgba(24,7,6,0.55)] px-2 pt-[max(4px,env(safe-area-inset-top))] pb-1 sm:px-4 sm:py-2 text-white">
      <div className="max-w-6xl mx-auto flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {/* Mobile Row 1 / Desktop Left+Center+Coins */}
        <div className="flex items-center justify-between gap-1.5 sm:contents">
          {/* Left: Hearts, Castle HP & Stage/Wave */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0 sm:order-1">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <div
                  className={`flex items-center gap-0.5 ${heroCritical ? 'animate-pulse' : ''}`}
                  aria-label={`Vida do herói: ${hud.heroHp} de ${hud.heroMaxHp}`}
                >
                  {Array.from({ length: hud.heroMaxHp }).map((_, i) => {
                    const full = i < hud.heroHp;
                    return (
                      <svg key={i} viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 drop-shadow-[0_1px_0_#1c0907]" aria-hidden="true">
                        <path
                          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                          fill={full ? '#ff479b' : '#240c09'}
                          stroke={full ? '#fff7ee' : '#743927'}
                          strokeWidth="2"
                        />
                        {full && (
                          <path
                            d="M7.2 6.5c-1.1.3-1.8 1.2-1.8 2.2"
                            fill="none"
                            stroke="#ffd1e4"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                        )}
                      </svg>
                    );
                  })}
                </div>
                <span
                  data-testid="hud-castle-hp"
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[11px] sm:text-xs font-display font-bold tabular-nums leading-none ${
                    castleLow
                      ? 'bg-red-950/85 border-rose-400/75 text-rose-200'
                      : 'bg-[#240c09]/90 border-[#85462f] text-[#7dd3fc]'
                  }`}
                  title={
                    hud.castleHp < hud.castleMaxHp
                      ? `Castelo de Açúcar (Canudo Fortaleza repara +1 a cada ${hud.castleRepairTarget ?? 6} doces: ${hud.castleRepairProgress ?? 0}/${hud.castleRepairTarget ?? 6})`
                      : 'Castelo cheio (+15% dano nos disparos do Canudo Fortaleza)'
                  }
                >
                  <Castle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-candy-num text-[11.5px] sm:text-[13px]">
                    {hud.castleHp}/{hud.castleMaxHp}
                  </span>
                  {hud.castleHp < hud.castleMaxHp && (hud.castleRepairProgress ?? 0) > 0 && (
                    <span className="text-[9.5px] font-display font-extrabold text-[#ffd63b]">
                      +{hud.castleRepairProgress}/{hud.castleRepairTarget ?? 6}
                    </span>
                  )}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-display font-bold text-[#ffe4b5] tabular-nums leading-none whitespace-nowrap">
                <span>
                  {hud.stageId} · Onda {hud.waveIndex}/{hud.totalWaves}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded font-candy text-[9.5px] tracking-wide text-white border border-[#240c09]"
                  style={{ backgroundColor: BALANCE.DIFFICULTY[hud.mode]?.badgeColor ?? '#ff5ca8' }}
                >
                  {BALANCE.DIFFICULTY[hud.mode]?.shortLabel ?? 'Doce'}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Objective or Boss Meter */}
          {hud.bossActive ? (
            <div className="flex-1 min-w-0 max-w-[165px] sm:max-w-[260px] sm:order-2">
              <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-xs font-display font-bold leading-none mb-0.5 sm:mb-1">
                <span className="truncate font-candy text-[#ffe4b5] tracking-wide">{hud.bossName}</span>
                <span className="font-candy-num text-[#ffd63b] shrink-0">F{hud.bossPhase}/3</span>
              </div>
              {hud.bossShell > 0 && (
                <div className="w-full h-1 sm:h-1.5 bg-[#210b09] border border-[#743927]/75 rounded-full overflow-hidden mb-0.5">
                  <div className="h-full bg-[#e4ac74]" style={{ width: `${bossShellPct}%` }} />
                </div>
              )}
              <div className="w-full h-1.5 sm:h-2 bg-[#210b09] border border-[#743927]/85 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#dc2626] to-[#ff479b] rounded-full transition-all duration-100"
                  style={{ width: `${bossHpPct}%` }}
                />
              </div>
            </div>
          ) : (
            <div
              data-testid="hud-objective"
              className="flex-1 min-w-0 max-w-[160px] sm:max-w-[260px] sm:order-2"
              title={hud.objectiveTitle}
            >
              <div className="flex items-center justify-between gap-1.5 text-[10.5px] sm:text-xs font-display font-bold leading-none mb-0.5 sm:mb-1">
                <span className="hidden sm:inline truncate text-[#ffe4b5]">{hud.objectiveTitle}</span>
                <span className="font-candy-num text-[#ffd63b] truncate sm:shrink-0 mx-auto sm:mx-0">
                  {hud.objectiveProgressLabel}
                </span>
              </div>
              <div className="w-full h-1.5 sm:h-2 bg-[#210b09] border border-[#743927]/85 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#45d9b8] to-[#86efac] rounded-full transition-all duration-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                  style={{ width: `${objectivePct}%` }}
                />
              </div>
            </div>
          )}

          {/* Mobile Row 1 Right: Coins badge */}
          <div className="flex sm:hidden items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#240c09]/95 border border-[#85462f] text-[11.5px] font-candy-num text-[#ffd63b] shrink-0">
            <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{sugarCoins.toLocaleString('pt-BR')}</span>
          </div>
        </div>

        {/* Mobile Row 2 / Desktop Right: Stage+Wave (mobile), Score, Coins (desktop), Controls */}
        <div className="flex items-center justify-between gap-1.5 sm:justify-end sm:gap-3 sm:order-3">
          {/* Mobile-only stage/wave/mode row */}
          <div className="flex sm:hidden items-center gap-1.5 text-[10.5px] font-display font-bold text-[#ffe4b5] tabular-nums leading-none whitespace-nowrap">
            <span>
              {hud.stageId} · Onda {hud.waveIndex}/{hud.totalWaves}
            </span>
            <span
              className="px-1.5 py-0.5 rounded font-candy text-[9.5px] tracking-wide text-white border border-[#240c09]"
              style={{ backgroundColor: BALANCE.DIFFICULTY[hud.mode]?.badgeColor ?? '#ff5ca8' }}
            >
              {BALANCE.DIFFICULTY[hud.mode]?.shortLabel ?? 'Doce'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto sm:ml-0">
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#240c09]/90 border border-[#85462f] text-xs text-[#ffd63b] font-candy-num"
              title={`${sugarCoins} Moedas`}
            >
              <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {sugarCoins.toLocaleString('pt-BR')}
            </span>

            <div className="text-right leading-none min-w-[40px] sm:min-w-[48px]">
              <div
                data-testid="hud-score"
                className="font-candy-num text-base sm:text-2xl text-[#ffe76b] drop-shadow-[0_2px_0_#1c0907] leading-none"
              >
                {Math.round(hud.score)}
              </div>
              {hud.combo > 1 ? (
                <div className="font-display text-[9.5px] sm:text-[10.5px] font-extrabold text-[#67e8d6] tabular-nums leading-none mt-0.5">
                  {hud.combo}× ({comboMult}x)
                </div>
              ) : (
                <div className="font-display text-[8.5px] sm:text-[9.5px] uppercase tracking-wider text-[#f5d5b8]/85 font-bold leading-none mt-0.5">
                  Pontos
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                aria-label={muted ? 'Ativar som [M]' : 'Silenciar [M]'}
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#5b2b20] hover:bg-[#743927] active:translate-y-0.5 text-[#ffe4b5] border-2 border-[#85462f] shadow-[0_2px_0_#1c0907] transition-transform cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                aria-label="Reiniciar [R]"
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#5b2b20] hover:bg-[#743927] active:translate-y-0.5 text-[#ffe4b5] border-2 border-[#85462f] shadow-[0_2px_0_#1c0907] transition-transform cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                aria-label="Pausar [P]"
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#5b2b20] hover:bg-[#743927] active:translate-y-0.5 text-[#ffe4b5] border-2 border-[#85462f] shadow-[0_2px_0_#1c0907] transition-transform cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export const PlayfieldGuideStrip: React.FC<{
  onboardingCue?: OnboardingCue | null;
  activeTip?: MechanicTipDef | null;
  pausedForTip?: boolean;
  onDismissOnboarding?: () => void;
  onDismissTip?: () => void;
}> = ({ onboardingCue, activeTip, pausedForTip = false, onDismissOnboarding, onDismissTip }) => {
  if (!onboardingCue && !activeTip) return null;

  if (onboardingCue) {
    const showPausedBadge = pausedForTip && onboardingCue.actionRequired !== false;
    return (
      <div
        role="status"
        data-testid="onboarding-cue-banner"
        data-paused-tip={showPausedBadge ? '1' : '0'}
        className="absolute top-1.5 left-2 right-2 z-20 sm:top-2 sm:left-3 sm:right-auto sm:w-[380px] bg-[#2a110d]/80 sm:bg-[#331510]/94 border-2 border-[#fbbf24] rounded-xl sm:rounded-2xl shadow-[0_4px_0_rgba(24,7,6,0.5)] px-3 py-1.5 sm:px-3.5 sm:py-2.5 text-white flex items-center justify-between gap-2"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 leading-tight">
            <span className="inline-flex items-center gap-1 font-candy text-xs sm:text-[12.5px] uppercase tracking-wider text-[#ffd63b] shrink-0">
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
              <span>{onboardingCue.stepIndex}/{onboardingCue.totalSteps}</span>
            </span>
            <span className="font-candy text-[13.5px] sm:text-[16px] text-[#fff8ee] leading-tight">
              {onboardingCue.title}
            </span>
            {showPausedBadge && (
              <span
                data-testid="tip-pause-badge"
                className="px-1.5 py-0.2 rounded bg-[#ffd63b] text-[#3b1912] font-display font-extrabold text-[9.5px] uppercase tracking-wide shrink-0"
              >
                Pausado · Toque/Arraste
              </span>
            )}
          </div>
          <div className="font-display font-semibold text-[12px] sm:text-[13.5px] text-[#ffe4b5] leading-snug mt-0.5">
            {onboardingCue.subtitle}
          </div>
        </div>
        {onDismissOnboarding && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="onboarding-dismiss-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onDismissOnboarding();
            }}
            aria-label="Pular guia interativo"
            className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#5b2b20] hover:bg-[#743927] text-[#fff8ee] border border-[#c88141] font-candy text-[11.5px] sm:text-[12.5px] tracking-wide shrink-0 cursor-pointer whitespace-nowrap"
          >
            Pular
          </button>
        )}
      </div>
    );
  }

  if (!activeTip) return null;
  const showTipPaused = pausedForTip && Boolean(activeTip.actionRequired);

  return (
    <div
      role="status"
      data-testid="mechanic-tip-banner"
      data-paused-tip={showTipPaused ? '1' : '0'}
      className="absolute top-1.5 left-2 right-2 z-20 sm:top-2 sm:left-3 sm:right-auto sm:w-[376px] bg-[#24100d]/80 sm:bg-[#331510]/94 border-2 border-[#45d9b8] rounded-xl sm:rounded-2xl shadow-[0_4px_0_rgba(12,6,6,0.5)] px-3 py-1.5 sm:px-3.5 sm:py-2.5 text-white flex items-center justify-between gap-2"
    >
      <div className="flex items-start gap-2 min-w-0 flex-1">
        <Lightbulb className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#ffd63b] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-candy text-[13.5px] sm:text-[15.5px] text-[#67e8d6] leading-tight">
              {activeTip.title}
            </span>
            {showTipPaused && (
              <span
                data-testid="tip-pause-badge"
                className="px-1.5 py-0.2 rounded bg-[#ffd63b] text-[#3b1912] font-display font-extrabold text-[9.5px] uppercase tracking-wide shrink-0"
              >
                Pausado · Ação
              </span>
            )}
          </div>
          <div className="font-display font-semibold text-[12px] sm:text-[13.5px] text-[#ffe4b5] leading-snug mt-0.5">
            {activeTip.message}
          </div>
        </div>
      </div>
      {onDismissTip && (
        <button
          type="button"
          tabIndex={-1}
          data-testid="mechanic-tip-dismiss-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onDismissTip();
          }}
          aria-label="Fechar dica"
          className="p-1.5 rounded-lg bg-[#5b2b20] hover:bg-[#743927] text-[#ffe4b5] border border-[#85462f] shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export const PlayfieldAlerts: React.FC<{
  hud: RunHudSnapshot;
  caption: string | null;
  hasTopBanner?: boolean;
}> = ({ hud, caption, hasTopBanner = false }) => {
  const mutatorLabel = getWaveMutatorLabel(hud.waveMutator);
  return (
    <>
      {(hud.heroHp <= 1 || hud.castleHp <= 1) && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none border-[6px] border-red-500/35" />
      )}

      {(hud.dangerWarning || caption || mutatorLabel) && (
        <div
          className={`absolute right-2 z-10 flex flex-col items-end gap-1 pointer-events-none max-w-[calc(100%-16px)] ${
            hasTopBanner ? 'top-[76px] sm:top-1.5' : 'top-1.5'
          }`}
        >
          {mutatorLabel && (
            <div
              data-testid="hud-wave-mutator"
              className="px-2.5 py-0.5 rounded-lg bg-[#3a1914]/94 text-[#ffe76b] border border-[#c88141] font-candy text-[10.5px] sm:text-xs tracking-wide shadow-sm"
            >
              {mutatorLabel}
            </div>
          )}
          {hud.dangerWarning && (
            <div
              data-testid="hud-danger-warning"
              className="px-2.5 py-0.5 rounded-lg bg-red-600/95 text-white border border-rose-200/75 font-candy text-[10.5px] sm:text-xs tracking-wide shadow-sm"
            >
              Vegetal perto do herói!
            </div>
          )}
          {caption && (
            <div className="px-2 py-0.5 rounded-md bg-[#2a110d]/92 text-[#ffe4b5] font-display text-[10.5px] sm:text-[11.5px] font-bold">
              {caption}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export const GameBottomDock: React.FC<
  Pick<GameHudProps, 'hud' | 'idleFade' | 'colorblindMode' | 'onSwapCandySlot'>
> = ({ hud, idleFade, colorblindMode = false, onSwapCandySlot }) => {
  const candy = CANDIES[hud.activeCandy];
  const shortCandyName = candy.name.split(' ')[0];
  const isHeroAuto = hud.heroControlMode === 'auto';
  const isHeroManual = hud.heroControlMode === 'manual';
  const heroManualReturnPct =
    hud.heroControlMode === 'assisted' && hud.heroManualLane !== null && hud.heroManualReturnMaxSec > 0
      ? Math.max(0, Math.min(100, Math.round((hud.heroManualReturnSec / hud.heroManualReturnMaxSec) * 100)))
      : 0;
  const activeModeDef = HERO_FIRE_MODES[hud.activeFireMode] ?? HERO_FIRE_MODES.cadenciado;
  const isBonusFireMode = hud.activeFireMode !== 'cadenciado' && hud.fireModeRemainingSec > 0;
  const bonusPct =
    isBonusFireMode && hud.fireModeMaxSec > 0
      ? Math.max(0, Math.min(100, Math.round((hud.fireModeRemainingSec / hud.fireModeMaxSec) * 100)))
      : 0;
  const laneCount = hud.laneCount ?? 3;
  const laneTag = laneCount === 1 ? 'Única' : `L${hud.heroLaneIndex + 1}/${laneCount}`;
  const modeTag = isHeroManual
    ? 'Manual'
    : hud.heroControlMode === 'assisted' && hud.heroManualLane !== null
      ? `${hud.heroManualReturnSec.toFixed(1)}s`
      : isHeroAuto
        ? 'Auto'
        : 'Assist.';

  return (
    <footer
      className={`relative z-20 w-full shrink-0 bg-gradient-to-t from-[#361611] to-[#4f241b] border-t-3 border-[#85462f] shadow-[0_-3px_0_rgba(24,7,6,0.45)] px-2 py-1 pb-[max(4px,env(safe-area-inset-bottom))] sm:px-4 sm:py-1.5 text-white transition-opacity duration-300 ${
        idleFade ? 'opacity-90' : 'opacity-100'
      }`}
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Left: Candy Swap */}
        {hud.secondaryCandy && onSwapCandySlot ? (
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-candy-swap"
            title={`Trocar para ${CANDIES[hud.secondaryCandy]?.name ?? 'outro doce'} [Tab]`}
            aria-label={`Trocar doce tático (Slot ${hud.activeCandySlot ?? 1} ativo) [Tab]`}
            onClick={(e) => {
              e.currentTarget.blur();
              onSwapCandySlot();
            }}
            className="flex items-center gap-1 min-w-0 shrink rounded-lg sm:rounded-xl bg-[#2a110d] hover:bg-[#5b2b20] active:translate-y-0.5 border-2 border-[#c88141] px-1.5 py-0.5 shadow-[0_2px_0_#1c0907] cursor-pointer"
          >
            <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-[#fff8ee] border border-[#85462f] flex items-center justify-center overflow-hidden shrink-0">
              <CandyVectorIcon candyId={hud.activeCandy} size={18} colorblind={colorblindMode} />
              {hud.candyCooldownNorm > 0.05 && hud.autoFire && (
                <div
                  className="absolute inset-0 bg-black/45"
                  style={{ clipPath: `inset(${Math.round((1 - hud.candyCooldownNorm) * 100)}% 0 0 0)` }}
                />
              )}
              <span className="absolute -bottom-0.5 -right-0.5 px-1 rounded bg-[#ff4f9a] font-candy-num text-[8.5px] text-white leading-tight">
                {hud.activeCandySlot ?? 1}
              </span>
            </div>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-[#fff8ee]/85 border border-[#85462f] flex items-center justify-center shrink-0 opacity-85">
              <CandyVectorIcon candyId={hud.secondaryCandy} size={13} colorblind={colorblindMode} />
            </div>
            <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#ffe4b5] leading-tight truncate max-w-[60px] sm:max-w-[105px] hidden min-[380px]:inline">
              <span className="sm:hidden">{shortCandyName}</span>
              <span className="hidden sm:inline">{candy.name} [Tab]</span>
            </span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0 shrink">
            <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#fff8ee] border-2 border-[#c88141] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
              <CandyVectorIcon candyId={hud.activeCandy} size={18} colorblind={colorblindMode} />
              {hud.candyCooldownNorm > 0.05 && hud.autoFire && (
                <div
                  className="absolute inset-0 bg-black/45"
                  style={{ clipPath: `inset(${Math.round((1 - hud.candyCooldownNorm) * 100)}% 0 0 0)` }}
                />
              )}
            </div>
            <span className="font-display text-[11px] sm:text-xs font-extrabold text-[#ffe4b5] leading-tight truncate max-w-[72px] sm:max-w-[125px] hidden min-[380px]:inline">
              <span className="sm:hidden">{shortCandyName}</span>
              <span className="hidden sm:inline">{candy.name}</span>
            </span>
          </div>
        )}

        {/* Right: Minimalist passive status readouts */}
        <div data-testid="hud-fire-modes" className="flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">
          <div
            data-testid="hero-lane-badge"
            title="Toque na Jujuba para alternar Auto / Assistido / Manual (ou deslize ↑/↓ na câmara para trocar de faixa)"
            className={`relative overflow-hidden h-7 sm:h-8 px-2 rounded-lg border flex items-center gap-1.5 shrink-0 ${
              isHeroManual
                ? 'bg-[#ffd63b] text-[#3b1912] border-[#fff7d6]'
                : hud.heroControlMode === 'assisted'
                  ? 'bg-[#240c09]/92 text-[#ffd4e9] border-[#ff6fb4]/70'
                  : 'bg-[#240c09]/92 text-[#67e8d6] border-[#45d9b8]/60'
            }`}
          >
            <span className="font-candy-num text-[11px] sm:text-xs leading-none">{laneTag}</span>
            <span className="font-display text-[9.5px] sm:text-[10.5px] font-extrabold uppercase tracking-wide leading-none opacity-95">
              {modeTag}
            </span>
            {heroManualReturnPct > 0 && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[2px] bg-[#ffd63b] transition-all duration-100"
                style={{ width: `${heroManualReturnPct}%` }}
              />
            )}
          </div>

          {!hud.autoFire && (
            <div
              data-testid="hud-cannon-reserve"
              title="Canhão Manual: toque na câmara para disparar salva ou arraste com 2 dedos para voltar ao Auto [F]"
              className={`relative overflow-hidden h-7 sm:h-8 px-2 rounded-lg border flex items-center gap-1 font-candy-num text-[11px] sm:text-xs shrink-0 ${
                hud.cannonReserveCount > 0
                  ? 'bg-[#38bdf8] text-[#0f2544] border-[#e0f2fe]'
                  : 'bg-[#240c09]/92 text-sky-200 border-sky-400/50'
              }`}
            >
              <Crosshair className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>
                {hud.cannonReserveCount}/{hud.cannonReserveMax}
              </span>
              {hud.cannonReserveCount < hud.cannonReserveMax && hud.cannonChargeNorm > 0.04 && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-[2px] bg-[#ffd63b] transition-all duration-100"
                  style={{ width: `${Math.round(hud.cannonChargeNorm * 100)}%` }}
                />
              )}
            </div>
          )}

          <div
            data-testid="fire-mode-status"
            title={
              isBonusFireMode
                ? `${activeModeDef.name}: ${hud.fireModeRemainingSec.toFixed(1)}s restantes`
                : 'Disparo Cadenciado padrão'
            }
            className={`relative overflow-hidden h-7 sm:h-8 px-2 rounded-lg flex items-center gap-1 min-w-0 shrink ${
              isBonusFireMode
                ? 'text-[#3b1912] border border-[#fff5f8] font-bold shadow-sm'
                : 'bg-[#240c09]/85 text-[#f5d5b8] border border-[#743927]/70 hidden min-[430px]:flex'
            }`}
            style={isBonusFireMode ? { backgroundColor: activeModeDef.accentColor } : undefined}
          >
            <FireModePatternIcon modeId={hud.activeFireMode} />
            <span className="font-candy text-[10.5px] sm:text-xs tracking-wide truncate max-w-[92px]">
              {isBonusFireMode
                ? `${activeModeDef.shortLabel} ${hud.fireModeRemainingSec.toFixed(1)}s`
                : activeModeDef.shortLabel}
            </span>
            {isBonusFireMode && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[2px] bg-[#3b1912]/75 transition-all duration-100"
                style={{ width: `${bonusPct}%` }}
              />
            )}
          </div>

          <div
            title="Reserva de doces na mochila da Heroína"
            className="flex items-center gap-1 font-display font-bold tabular-nums bg-[#240c09]/90 border border-[#85462f] h-7 sm:h-8 px-2 rounded-lg shrink-0"
          >
            <Zap className="w-3.5 h-3.5 text-[#ffd63b] shrink-0" aria-hidden="true" />
            <span data-testid="hud-hero-reserve" className="text-[#ffd63b] font-candy-num text-[12px] sm:text-[13px]">
              {hud.heroReserveCount}/{hud.heroReserveMax}
            </span>
            {isHeroManual && hud.heroReserveCount > 0 && (
              <span className="hidden sm:inline font-display text-[9.5px] font-extrabold text-[#ffd63b]">
                +12%
              </span>
            )}
          </div>

          {hud.ultimateReady && (
            <div
              data-testid="hud-ultimate-cue"
              title="Chuva de Estrelas pronta! Toque com 2 dedos, toque na Estrela do Castelo ou aperte [Q]"
              className="flex items-center gap-1 h-7 sm:h-8 px-2 rounded-lg bg-[#ffd63b]/20 text-[#ffd63b] border border-[#ffd63b]/70 font-candy text-[10.5px] sm:text-xs tracking-wide whitespace-nowrap shrink-0 animate-pulse"
            >
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">2 Dedos</span>
              <span className="hidden sm:inline">Estrela [Q]</span>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
