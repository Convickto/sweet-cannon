import React from 'react';
import {
  Castle,
  ChevronDown,
  ChevronUp,
  Coins,
  Crosshair,
  Flame,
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
  HeroControlMode,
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
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleAutoFire: () => void;
  onManualFire: () => void;
  onTriggerUltimate: () => void;
  onStepHeroLane: (direction: -1 | 1) => void;
  onSetHeroLane: (laneIndex: number | null) => void;
  onSetHeroControlMode: (mode: HeroControlMode) => void;
  onHeroManualShot: () => void;
  onHeroManualFireHeld: (held: boolean) => void;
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
    <header className="relative z-20 w-full shrink-0 bg-[#3b1732] border-b-2 border-[#6e315f] shadow-[0_3px_0_rgba(24,8,20,0.45)] px-2 pt-[max(4px,env(safe-area-inset-top))] pb-1 sm:px-4 sm:py-2 text-white">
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
                      <svg key={i} viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 drop-shadow-[0_1px_0_#1a0716]" aria-hidden="true">
                        <path
                          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                          fill={full ? '#ff3b7f' : '#240d1e'}
                          stroke={full ? '#fff0f6' : '#6e315f'}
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
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[11px] sm:text-xs font-display font-bold tabular-nums leading-none ${
                    castleLow
                      ? 'bg-red-950/75 border-rose-400/70 text-rose-200'
                      : 'bg-[#240d1e]/85 border-[#6e315f] text-[#67e8d6]'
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
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-display font-bold text-pink-200 tabular-nums leading-none whitespace-nowrap">
                <span>
                  {hud.stageId} · Onda {hud.waveIndex}/{hud.totalWaves}
                </span>
                <span
                  className="px-1.5 py-0.5 rounded font-candy text-[9.5px] tracking-wide text-white border border-black/25"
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
                <span className="truncate font-candy text-pink-100 tracking-wide">{hud.bossName}</span>
                <span className="font-candy-num text-[#ffd63b] shrink-0">F{hud.bossPhase}/3</span>
              </div>
              {hud.bossShell > 0 && (
                <div className="w-full h-1 sm:h-1.5 bg-[#210b1b] border border-[#6e315f]/60 rounded-full overflow-hidden mb-0.5">
                  <div className="h-full bg-[#c4a484]" style={{ width: `${bossShellPct}%` }} />
                </div>
              )}
              <div className="w-full h-1.5 sm:h-2 bg-[#210b1b] border border-[#6e315f]/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#ef4444] rounded-full transition-all duration-100"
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
                <span className="hidden sm:inline truncate text-pink-100">{hud.objectiveTitle}</span>
                <span className="font-candy-num text-[#ffd63b] truncate sm:shrink-0 mx-auto sm:mx-0">
                  {hud.objectiveProgressLabel}
                </span>
              </div>
              <div className="w-full h-1.5 sm:h-2 bg-[#210b1b] border border-[#6e315f]/70 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#45d9b8] rounded-full transition-all duration-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                  style={{ width: `${objectivePct}%` }}
                />
              </div>
            </div>
          )}

          {/* Mobile Row 1 Right: Coins badge */}
          <div className="flex sm:hidden items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#240d1e]/90 border border-[#6e315f] text-[11.5px] font-candy-num text-[#ffd63b] shrink-0">
            <Coins className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{sugarCoins.toLocaleString('pt-BR')}</span>
          </div>
        </div>

        {/* Mobile Row 2 / Desktop Right: Stage+Wave (mobile), Score, Coins (desktop), Controls */}
        <div className="flex items-center justify-between gap-1.5 sm:justify-end sm:gap-3 sm:order-3">
          {/* Mobile-only stage/wave/mode row */}
          <div className="flex sm:hidden items-center gap-1.5 text-[10.5px] font-display font-bold text-pink-200 tabular-nums leading-none whitespace-nowrap">
            <span>
              {hud.stageId} · Onda {hud.waveIndex}/{hud.totalWaves}
            </span>
            <span
              className="px-1.5 py-0.5 rounded font-candy text-[9.5px] tracking-wide text-white border border-black/25"
              style={{ backgroundColor: BALANCE.DIFFICULTY[hud.mode]?.badgeColor ?? '#ff5ca8' }}
            >
              {BALANCE.DIFFICULTY[hud.mode]?.shortLabel ?? 'Doce'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 ml-auto sm:ml-0">
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#240d1e]/90 border border-[#6e315f] text-xs text-[#ffd63b] font-candy-num"
              title={`${sugarCoins} Moedas`}
            >
              <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {sugarCoins.toLocaleString('pt-BR')}
            </span>

            <div className="text-right leading-none min-w-[40px] sm:min-w-[48px]">
              <div
                data-testid="hud-score"
                className="font-candy-num text-base sm:text-2xl text-[#ffd63b] drop-shadow-[0_2px_0_#1a0716] leading-none"
              >
                {Math.round(hud.score)}
              </div>
              {hud.combo > 1 ? (
                <div className="font-display text-[9.5px] sm:text-[10.5px] font-extrabold text-[#67e8d6] tabular-nums leading-none mt-0.5">
                  {hud.combo}× ({comboMult}x)
                </div>
              ) : (
                <div className="font-display text-[8.5px] sm:text-[9.5px] uppercase tracking-wider text-pink-200/85 font-bold leading-none mt-0.5">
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
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 text-white border-2 border-[#6e315f] shadow-[0_2px_0_#1a0716] transition-transform cursor-pointer"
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
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 text-white border-2 border-[#6e315f] shadow-[0_2px_0_#1a0716] transition-transform cursor-pointer"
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
                className="w-7 h-7 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-lg sm:rounded-xl bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 text-white border-2 border-[#6e315f] shadow-[0_2px_0_#1a0716] transition-transform cursor-pointer"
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

export const PlayfieldAlerts: React.FC<{
  hud: RunHudSnapshot;
  caption: string | null;
  onboardingCue?: OnboardingCue | null;
  activeTip?: MechanicTipDef | null;
  onDismissOnboarding?: () => void;
  onDismissTip?: () => void;
}> = ({ hud, caption, onboardingCue, activeTip, onDismissOnboarding, onDismissTip }) => {
  const mutatorLabel = getWaveMutatorLabel(hud.waveMutator);
  return (
    <>
      {(hud.heroHp <= 1 || hud.castleHp <= 1) && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none border-[6px] border-red-500/35" />
      )}

      {onboardingCue && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 w-[min(94%,470px)] pointer-events-none">
          <div
            role="status"
            data-testid="onboarding-cue-banner"
            className="pointer-events-auto flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl bg-[#3b1732]/95 border-2 border-[#ffd63b] shadow-[0_4px_0_rgba(24,8,20,0.55)] text-white"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-candy text-[10.5px] uppercase tracking-wider text-[#ffd63b] leading-none mb-0.5">
                <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Guia {onboardingCue.stepIndex}/{onboardingCue.totalSteps}</span>
              </div>
              <div className="font-candy text-xs sm:text-sm text-[#fff5f8] leading-tight">
                {onboardingCue.title}
              </div>
              <div className="font-display font-semibold text-[11px] text-pink-100/95 leading-snug mt-0.5">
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
                className="px-2.5 py-1.5 rounded-xl bg-[#240d1e] hover:bg-[#522146] text-pink-100 border border-[#6e315f] font-candy text-[11.5px] tracking-wide shrink-0 cursor-pointer whitespace-nowrap"
              >
                Pular
              </button>
            )}
          </div>
        </div>
      )}

      {!onboardingCue && activeTip && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 w-[min(94%,440px)] pointer-events-none">
          <div
            role="status"
            data-testid="mechanic-tip-banner"
            className="pointer-events-auto flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl bg-[#240d1e]/95 border-2 border-[#45d9b8] shadow-[0_4px_0_rgba(12,6,14,0.55)] text-white"
          >
            <div className="flex items-start gap-2 min-w-0">
              <Lightbulb className="w-4 h-4 text-[#ffd63b] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-candy text-xs sm:text-sm text-[#67e8d6] leading-tight">
                  {activeTip.title}
                </div>
                <div className="font-display font-semibold text-[11px] text-pink-100/95 leading-snug mt-0.5">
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
                className="p-1.5 rounded-lg bg-[#3b1732] hover:bg-[#522146] text-pink-100 border border-[#6e315f] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {(hud.dangerWarning || caption || mutatorLabel) && (
        <div className="absolute top-1.5 right-2 z-10 flex flex-col items-end gap-1 pointer-events-none max-w-[calc(100%-16px)]">
          {mutatorLabel && (
            <div
              data-testid="hud-wave-mutator"
              className="px-2.5 py-0.5 rounded-lg bg-[#3b1732]/92 text-[#ffd63b] border border-[#ffd63b]/65 font-candy text-[10.5px] sm:text-xs tracking-wide shadow-sm"
            >
              {mutatorLabel}
            </div>
          )}
          {hud.dangerWarning && (
            <div
              data-testid="hud-danger-warning"
              className="px-2.5 py-0.5 rounded-lg bg-red-600/95 text-white border border-rose-200/70 font-candy text-[10.5px] sm:text-xs tracking-wide shadow-sm"
            >
              Vegetal perto do herói!
            </div>
          )}
          {caption && (
            <div className="px-2 py-0.5 rounded-md bg-[#240d1e]/92 text-pink-100 font-display text-[10.5px] sm:text-[11.5px] font-bold">
              {caption}
            </div>
          )}
        </div>
      )}
    </>
  );
};

const HERO_MODE_LABELS: readonly { id: HeroControlMode; label: string; shortLabel: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', shortLabel: 'Auto', hint: 'Heroína automática (você foca no canhão)' },
  { id: 'assisted', label: 'Assistido', shortLabel: 'Assist.', hint: 'Híbrido: você interfere e ela volta após 3,2s' },
  { id: 'manual', label: 'Manual', shortLabel: 'Manual', hint: 'Controle total de faixa e disparo (+12% dano)' },
];

export const GameBottomDock: React.FC<
  Pick<
    GameHudProps,
    | 'hud'
    | 'sugarCoins'
    | 'idleFade'
    | 'colorblindMode'
    | 'onToggleAutoFire'
    | 'onManualFire'
    | 'onTriggerUltimate'
    | 'onStepHeroLane'
    | 'onSetHeroLane'
    | 'onSetHeroControlMode'
    | 'onHeroManualShot'
    | 'onHeroManualFireHeld'
    | 'onSwapCandySlot'
  >
> = ({
  hud,
  idleFade,
  colorblindMode = false,
  onToggleAutoFire,
  onManualFire,
  onTriggerUltimate,
  onStepHeroLane,
  onSetHeroLane,
  onSetHeroControlMode,
  onHeroManualShot,
  onHeroManualFireHeld,
  onSwapCandySlot,
}) => {
  const candy = CANDIES[hud.activeCandy];
  const shortCandyName = candy.name.split(' ')[0];
  const isHeroAuto = hud.heroControlMode === 'auto';
  const isHeroManual = hud.heroControlMode === 'manual';
  const isHolding = !isHeroManual && !hud.enemiesPresent && hud.heroReserveCount > 0;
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
  const maxLaneIdx = Math.max(0, laneCount - 1);
  const upDisabled =
    laneCount <= 1 || isHeroAuto || (isHeroManual ? hud.heroLaneIndex <= 0 : hud.heroManualLane === 0);
  const downDisabled =
    laneCount <= 1 ||
    isHeroAuto ||
    (isHeroManual ? hud.heroLaneIndex >= maxLaneIdx : hud.heroManualLane === maxLaneIdx);

  return (
    <footer
      className={`relative z-20 w-full shrink-0 bg-[#3b1732] border-t-2 border-[#6e315f] shadow-[0_-3px_0_rgba(24,8,20,0.4)] px-2 pt-1 pb-[max(4px,env(safe-area-inset-bottom))] sm:px-4 sm:py-2 text-white transition-opacity duration-300 ${
        idleFade ? 'opacity-90' : 'opacity-100'
      }`}
    >
      <div className="max-w-6xl mx-auto flex flex-col gap-1 sm:flex-row sm:flex-wrap xl:flex-nowrap sm:items-center sm:justify-between sm:gap-2">
        {/* Row 1 (Mobile) / Group 1 (Desktop): Hero Candy + Lane Switcher + 3-Mode Control Selector */}
        <div className="flex flex-nowrap items-center justify-between sm:justify-start gap-1.5 sm:gap-2 w-full sm:w-auto">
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
              className="flex items-center gap-1 min-w-0 shrink rounded-lg sm:rounded-xl bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 border-2 border-[#6e315f] px-1 py-0.5 pr-1.5 shadow-[0_2px_0_#1a0716] cursor-pointer"
            >
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-md sm:rounded-lg bg-[#fff5f8] border border-[#6e315f] flex items-center justify-center overflow-hidden shrink-0">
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
              <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-[#fff5f8]/80 border border-[#6e315f] flex items-center justify-center shrink-0 opacity-85">
                <CandyVectorIcon candyId={hud.secondaryCandy} size={13} colorblind={colorblindMode} />
              </div>
              <span className="font-display text-[11px] sm:text-xs font-extrabold leading-tight truncate max-w-[54px] sm:max-w-[96px] hidden min-[405px]:inline">
                <span className="sm:hidden">{shortCandyName}</span>
                <span className="hidden sm:inline">{candy.name} [Tab]</span>
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0 shrink">
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-[#fff5f8] border-2 border-[#6e315f] flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                <CandyVectorIcon candyId={hud.activeCandy} size={18} colorblind={colorblindMode} />
                {hud.candyCooldownNorm > 0.05 && hud.autoFire && (
                  <div
                    className="absolute inset-0 bg-black/45"
                    style={{ clipPath: `inset(${Math.round((1 - hud.candyCooldownNorm) * 100)}% 0 0 0)` }}
                  />
                )}
              </div>
              <span className="font-display text-[11px] sm:text-xs font-extrabold leading-tight truncate max-w-[56px] sm:max-w-[120px] hidden min-[375px]:inline">
                <span className="sm:hidden">{shortCandyName}</span>
                <span className="hidden sm:inline">{candy.name}</span>
              </span>
            </div>
          )}

          {/* Tactile Hero Lane Switcher */}
          <div data-testid="hud-hero-lane" className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hero-lane-up"
              disabled={upDisabled}
              aria-label="Mover herói para lane acima (Deslize ↑ ou W/↑)"
              title={isHeroAuto ? 'Modo Auto ativo — mude para Assistido ou Manual' : 'Lane acima [W/↑]'}
              onClick={(e) => {
                e.currentTarget.blur();
                onStepHeroLane(-1);
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center border-2 transition-transform ${
                upDisabled
                  ? 'bg-[#240d1e]/50 text-pink-200/30 border-[#572a4c]/50 cursor-not-allowed'
                  : 'bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 text-white border-[#6e315f] shadow-[0_2px_0_#1a0716] cursor-pointer'
              }`}
            >
              <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hero-lane-badge"
              disabled={isHeroAuto || isHeroManual}
              aria-label={
                isHeroManual
                  ? `Herói fixo na Lane ${hud.heroLaneIndex + 1} (Manual)`
                  : isHeroAuto
                    ? `Herói na Lane ${hud.heroLaneIndex + 1} (Auto)`
                    : hud.heroManualLane !== null
                      ? `Herói na Lane ${hud.heroLaneIndex + 1} (Assistido ${hud.heroManualReturnSec.toFixed(1)}s). Clique para voltar ao Auto [C]`
                      : `Herói na Lane ${hud.heroLaneIndex + 1} (Assistido)`
              }
              title={
                isHeroManual
                  ? 'Faixa travada em Manual — mude com W/S ou tocando na ponte'
                  : isHeroAuto
                    ? 'Modo Auto ativo'
                    : hud.heroManualLane !== null
                      ? `Retorna ao Auto em ${hud.heroManualReturnSec.toFixed(1)}s — clique para voltar agora [C]`
                      : 'Assistido — use W/S ou deslize ↑/↓ para interferir'
              }
              onClick={(e) => {
                e.currentTarget.blur();
                if (!isHeroAuto && !isHeroManual) {
                  onSetHeroLane(hud.heroManualLane !== null ? null : hud.heroLaneIndex);
                }
              }}
              className={`relative overflow-hidden h-8 sm:h-9 px-1.5 sm:px-2 rounded-lg sm:rounded-xl text-center leading-tight border-2 transition-transform min-w-[40px] sm:min-w-[46px] ${
                isHeroManual
                  ? 'bg-[#ffd63b] text-[#3b1732] border-[#fff7d6] shadow-[0_2px_0_#a16207]'
                  : hud.heroManualLane !== null
                    ? 'bg-[#ff4f9a] text-white border-[#fff0f6] shadow-[0_2px_0_#9d174d] cursor-pointer active:translate-y-0.5'
                    : 'bg-[#2a0f24] text-pink-100 border-[#6e315f] shadow-[0_2px_0_#1a0716]'
              }`}
            >
              <div className="font-candy-num text-[11.5px] sm:text-xs leading-none">
                {laneCount === 1 ? 'Única' : `L${hud.heroLaneIndex + 1}/${laneCount}`}
              </div>
              <div className="font-display text-[8px] sm:text-[8.5px] font-extrabold uppercase tracking-wider leading-tight opacity-95 tabular-nums">
                {isHeroManual
                  ? 'Fixo'
                  : hud.heroControlMode === 'assisted' && hud.heroManualLane !== null
                    ? `${hud.heroManualReturnSec.toFixed(1)}s`
                    : 'Auto'}
              </div>
              {heroManualReturnPct > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 h-[2.5px] bg-[#ffd63b] transition-all duration-100"
                  style={{ width: `${heroManualReturnPct}%` }}
                />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hero-lane-down"
              disabled={downDisabled}
              aria-label="Mover herói para lane abaixo (Deslize ↓ ou S/↓)"
              title={isHeroAuto ? 'Modo Auto ativo — mude para Assistido ou Manual' : 'Lane abaixo [S/↓]'}
              onClick={(e) => {
                e.currentTarget.blur();
                onStepHeroLane(1);
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center border-2 transition-transform ${
                downDisabled
                  ? 'bg-[#240d1e]/50 text-pink-200/30 border-[#572a4c]/50 cursor-not-allowed'
                  : 'bg-[#2a0f24] hover:bg-[#522146] active:translate-y-0.5 text-white border-[#6e315f] shadow-[0_2px_0_#1a0716] cursor-pointer'
              }`}
            >
              <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>

          {/* 3-Mode Hero Control Segmented Switcher */}
          <div
            role="group"
            aria-label="Modo de controle da heroína [H]"
            data-testid="hero-mode-selector"
            className="inline-flex items-center p-0.5 rounded-lg sm:rounded-xl bg-[#240d1e] border-2 border-[#6e315f] shrink-0"
          >
            {HERO_MODE_LABELS.map((item) => {
              const active = hud.heroControlMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  tabIndex={-1}
                  aria-pressed={active}
                  data-testid={`hero-mode-${item.id}`}
                  title={`${item.label} [H]: ${item.hint}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSetHeroControlMode(item.id);
                  }}
                  className={`h-7 sm:h-8 px-1.5 sm:px-2.5 rounded-md sm:rounded-lg font-display font-bold text-[10.5px] sm:text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? item.id === 'manual'
                        ? 'bg-[#ffd63b] text-[#3b1732] shadow-sm'
                        : item.id === 'assisted'
                          ? 'bg-[#ff4f9a] text-white shadow-sm'
                          : 'bg-[#45d9b8] text-[#134e4a] shadow-sm'
                      : 'text-pink-100/75 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2 (Mobile) / Group 2+3 (Desktop): Cannon Controls + Fire Mode + Hero Reserve + Ultimate */}
        <div
          data-testid="hud-fire-modes"
          className="flex flex-nowrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 w-full sm:w-auto sm:flex-1 xl:flex-initial"
        >
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="cannon-auto-toggle"
              aria-label={hud.autoFire ? 'Alternar Canhão para Disparo Manual [F]' : 'Alternar Canhão para Disparo Automático [F]'}
              title={
                hud.autoFire
                  ? 'Canhão Automático [F] — clique para acumular e disparar manualmente'
                  : 'Canhão Manual [F] — acumula munição no canhão até disparar'
              }
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAutoFire();
              }}
              className={`h-8 sm:h-10 px-2 sm:px-3 rounded-lg sm:rounded-xl border-2 flex items-center gap-1 sm:gap-1.5 font-display font-bold text-[11px] sm:text-xs transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
                hud.autoFire
                  ? 'bg-[#2a0f24] hover:bg-[#522146] text-pink-100 border-[#6e315f] shadow-[0_2px_0_#1a0716] sm:shadow-[0_3px_0_#1a0716]'
                  : 'bg-[#38bdf8] hover:bg-[#60c8fa] text-[#0f2544] border-[#e0f2fe] shadow-[0_2px_0_#0369a1] sm:shadow-[0_3px_0_#0369a1]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span>{hud.autoFire ? 'Auto [F]' : 'Manual'}</span>
            </button>

            {!hud.autoFire && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="cannon-manual-fire"
                aria-label={`Disparar salva acumulada do canhão (${hud.cannonReserveCount} de ${hud.cannonReserveMax}) [Espaço]`}
                title="Disparar salva acumulada [Espaço ou toque]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onManualFire();
                }}
                className={`relative overflow-hidden h-8 sm:h-10 px-2 sm:px-3 rounded-lg sm:rounded-xl border-2 flex items-center gap-1 sm:gap-1.5 font-display font-bold text-[11px] sm:text-xs transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  hud.cannonReserveCount > 0
                    ? 'bg-[#38bdf8] hover:bg-[#60c8fa] text-[#0f2544] border-[#e0f2fe] shadow-[0_2px_0_#0369a1] sm:shadow-[0_3px_0_#0369a1]'
                    : 'bg-[#240d1e]/90 hover:bg-[#522146] text-pink-100/80 border-[#6e315f] shadow-[0_2px_0_#1a0716]'
                }`}
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Canhão</span>
                <span
                  data-testid="hud-cannon-reserve"
                  className={`font-candy-num text-[11px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-md ${
                    hud.cannonReserveCount > 0 ? 'bg-[#0f2544]/15 text-[#0f2544]' : 'bg-[#3b1732] text-pink-200'
                  }`}
                >
                  {hud.cannonReserveCount}/{hud.cannonReserveMax}
                </span>
                {hud.cannonReserveCount < hud.cannonReserveMax && hud.cannonChargeNorm > 0.04 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 h-[3px] bg-[#ffd63b] transition-all duration-100"
                    style={{ width: `${Math.round(hud.cannonChargeNorm * 100)}%` }}
                  />
                )}
              </button>
            )}

            {isHeroManual && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hero-manual-fire"
                aria-label={`Atirar com a Heroína (${hud.heroReserveCount} de ${hud.heroReserveMax} doces, +12% dano) [Espaço]`}
                title="Toque rápido ou segure para disparar sua mochila (+12% dano)"
                onPointerDown={(e) => {
                  e.currentTarget.blur();
                  onHeroManualFireHeld(true);
                }}
                onPointerUp={() => onHeroManualFireHeld(false)}
                onPointerLeave={() => onHeroManualFireHeld(false)}
                onPointerCancel={() => onHeroManualFireHeld(false)}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (e.detail === 0) onHeroManualShot();
                }}
                className={`h-8 sm:h-10 px-2 sm:px-3 rounded-lg sm:rounded-xl border-2 flex items-center gap-1 sm:gap-1.5 font-candy text-[11.5px] sm:text-xs tracking-wide transition-transform active:translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  hud.heroReserveCount > 0
                    ? 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] border-[#fff7d6] shadow-[0_2px_0_#a16207] sm:shadow-[0_3px_0_#a16207]'
                    : 'bg-[#240d1e]/90 hover:bg-[#522146] text-pink-100/80 border-[#6e315f] shadow-[0_2px_0_#1a0716]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>Atirar</span>
                <span className="font-candy-num text-[11px] sm:text-xs px-1 sm:px-1.5 py-0.5 rounded-md bg-[#3b1732]/15">
                  {hud.heroReserveCount}/{hud.heroReserveMax}
                </span>
                <span className="hidden sm:inline font-display text-[10px] font-extrabold text-[#9d174d]">+12%</span>
              </button>
            )}
          </div>

          {/* Passive Hero Fire Mode Readout */}
          <div
            data-testid="fire-mode-status"
            title={
              isBonusFireMode
                ? `${activeModeDef.name}: ${hud.fireModeRemainingSec.toFixed(1)}s restantes`
                : 'Disparo Cadenciado padrão — colete bônus na ponte para ativar Cone, Metralha, Concentrado ou Fúria!'
            }
            className={`relative overflow-hidden h-8 sm:h-10 px-2 rounded-lg sm:rounded-xl flex items-center gap-1.5 flex-1 sm:flex-initial min-w-[82px] max-w-[140px] sm:max-w-[185px] ${
              isBonusFireMode
                ? 'text-[#3b1732] border-2 border-[#fff5f8] font-bold shadow-[0_2px_0_rgba(24,8,20,0.4)]'
                : 'bg-[#210b1b]/80 text-pink-100/85 border border-[#572a4c]/60'
            }`}
            style={isBonusFireMode ? { backgroundColor: activeModeDef.accentColor } : undefined}
          >
            <FireModePatternIcon modeId={hud.activeFireMode} />
            <div className="flex flex-col leading-none min-w-0">
              <span className="font-display text-[7.5px] sm:text-[8.5px] uppercase tracking-wider opacity-80 font-extrabold truncate">
                {isBonusFireMode ? 'Bônus Ativo' : 'Modo Tiro'}
              </span>
              <span className="font-candy text-[11px] sm:text-xs tracking-wide truncate">
                {isBonusFireMode
                  ? `${activeModeDef.shortLabel} · ${hud.fireModeRemainingSec.toFixed(1)}s`
                  : activeModeDef.shortLabel}
              </span>
            </div>
            {isBonusFireMode && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[3px] bg-[#3b1732]/75 transition-all duration-100"
                style={{ width: `${bonusPct}%` }}
              />
            )}
          </div>

          {/* Hero Reserve + Ultimate */}
          <div className="flex items-center gap-1.5 shrink-0 text-xs leading-none">
            <div
              className={`${
                isHeroManual ? 'hidden sm:flex' : 'flex'
              } items-center gap-1 sm:gap-1.5 font-display font-bold tabular-nums bg-[#210b1b]/80 border border-[#572a4c]/70 h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl`}
            >
              <Zap className="w-3.5 h-3.5 text-[#ffd63b] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline text-pink-200 font-bold">Heroína:</span>
              <span data-testid="hud-hero-reserve" className="text-[#ffd63b] font-candy-num text-[13px] sm:text-sm">
                {hud.heroReserveCount}/{hud.heroReserveMax}
              </span>
              <span
                data-testid="hud-hero-fire-status"
                className={`hidden min-[380px]:inline px-1.5 py-0.5 rounded font-display text-[9px] sm:text-[9.5px] font-extrabold whitespace-nowrap ${
                  isHeroManual
                    ? hud.heroReserveCount > 0
                      ? 'bg-[#ffd63b] text-[#3b1732]'
                      : 'bg-[#3b1732] text-pink-200'
                    : isHolding
                      ? 'bg-[#ffd63b] text-[#3b1732]'
                      : hud.enemiesPresent && hud.heroReserveCount > 0
                        ? 'bg-[#2dd4bf] text-[#134e4a]'
                        : 'bg-[#3b1732] text-pink-200'
                }`}
              >
                {isHeroManual
                  ? hud.heroReserveCount > 0
                    ? '+12%'
                    : 'Vazio'
                  : isHolding
                    ? 'Aguard.'
                    : hud.enemiesPresent && hud.heroReserveCount > 0
                      ? 'Atirando!'
                      : 'Pronto'}
              </span>
            </div>

            {hud.ultimateReady && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerUltimate();
                }}
                aria-label="Ativar Chuva de Estrelas [Q]"
                className="flex items-center gap-1 sm:gap-1.5 h-8 sm:h-9 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-[#ffd63b] hover:bg-[#ffe169] active:translate-y-0.5 text-[#3b1732] font-candy text-xs sm:text-sm tracking-wide border-2 border-[#fff7d6] shadow-[0_2px_0_#a16207] sm:shadow-[0_3px_0_#a16207] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="sm:hidden">[Q]</span>
                <span className="hidden sm:inline">Estrela [Q]</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};

