import React, { useState } from 'react';
import { Award, BookOpen, Gift, HelpCircle, Map as MapIcon, Play, RotateCcw, ScrollText, Settings, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { BALANCE } from '../game/balance';
import { CANDIES, WORLDS } from '../game/catalog';
import { canClaimDailyReward, getNextProgressionGoal, getReadyAchievementsToClaim } from '../game/progression';
import { getStageById, xpRequiredForLevel } from '../game/rules';
import type { DifficultyMode, DialogueSpeakerId, SaveProgressData } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { CandyVectorIcon } from './CandyVectorIcon';
import { CharacterPortrait } from './CharacterPortrait';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  save: SaveProgressData;
  selectedStageId: string;
  mode: DifficultyMode;
  onSelectMode: (mode: DifficultyMode) => void;
  onStartPlay: () => void;
  onOpenWorlds: () => void;
  onOpenEvolution: () => void;
  onOpenArsenal: () => void;
  onOpenShop: () => void;
  onOpenAchievements: () => void;
  onOpenStory: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onClaimDaily: () => void;
  onResetSave: () => void;
}

const DIFFICULTY_OPTIONS: readonly { id: DifficultyMode; bonusLabel: string; hint: string }[] = [
  { id: 'sweet', bonusLabel: '1×', hint: 'Dificuldade padrão · 1× Pontos e Moedas' },
  { id: 'bitter', bonusLabel: '×1.35', hint: '+38% HP inimigo · 1,35× Pontos/Moedas · +1 Cristal na 1ª vitória' },
  { id: 'acidic', bonusLabel: '×1.75', hint: '+82% HP inimigo · 1,75× Pontos/Moedas · Cristais por fase' },
  { id: 'nightmare', bonusLabel: '×2.25', hint: '+130% HP inimigo · 2,25× Pontos/Moedas · Máximo de Cristais' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  selectedStageId,
  mode,
  onSelectMode,
  onStartPlay,
  onOpenWorlds,
  onOpenEvolution,
  onOpenArsenal,
  onOpenShop,
  onOpenAchievements,
  onOpenStory,
  onOpenHowToPlay,
  onOpenSettings,
  onClaimDaily,
  onResetSave,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);

  const dailyAvailable = canClaimDailyReward(save);
  const readyAchievementsCount = getReadyAchievementsToClaim(save).length;
  const stage = getStageById(selectedStageId);
  const world = WORLDS.find((w) => w.id === stage.worldId) ?? WORLDS[0];
  const leadEnemy = stage.enemyKinds[stage.enemyKinds.length - 1];
  const stageFoeSpeaker: DialogueSpeakerId =
    stage.isBossStage || leadEnemy === 'boss' || !leadEnemy
      ? (`boss_${stage.worldId}` as DialogueSpeakerId)
      : leadEnemy;
  const equippedCandy = CANDIES[save.equippedCandy];
  const xpNeeded = xpRequiredForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100));
  const nextGoal = getNextProgressionGoal(save);

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto overflow-x-hidden pointer-events-none">
      <div className="min-h-full w-full flex flex-col justify-between gap-2 sm:gap-3 px-2.5 py-2 sm:px-6 sm:py-5">
        {/* Top Safe Strip: wraps gracefully on narrow viewports so no button ever overflows off-screen */}
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto w-full">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 bg-[#3b1732]/90 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl border-2 border-[#6e315f] shadow-md max-w-full">
            <div>
              <div className="font-display text-[11px] uppercase tracking-wider text-pink-200 font-extrabold leading-none">
                Nível <span className="font-candy-num text-xs text-white">{save.level}</span>
              </div>
              <div className="w-16 sm:w-24 h-1.5 sm:h-2 bg-[#240d1e] rounded-full overflow-hidden mt-1">
                <div className="h-full bg-[#45d9b8]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
            <span className="text-pink-300/40" aria-hidden="true">·</span>
            <div className="text-xs sm:text-sm font-candy-num text-[#ffd63b]">
              {save.sugarCoins}{' '}
              <span className="font-display text-[11px] sm:text-xs font-bold text-amber-100">
                {save.sugarCoins === 1 ? 'Moeda' : 'Moedas'}
              </span>
            </div>
            <span className="text-pink-300/40" aria-hidden="true">·</span>
            <div className="text-xs sm:text-sm font-candy-num text-[#67e8d6]">
              {save.caramelCrystals}{' '}
              <span className="font-display text-[11px] sm:text-xs font-bold text-teal-100">
                {save.caramelCrystals === 1 ? 'Cristal' : 'Cristais'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 ml-auto">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onClaimDaily}
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl font-display font-extrabold text-xs sm:text-sm border-2 transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                dailyAvailable
                  ? 'bg-[#ffd63b] text-[#3b1732] border-[#3b1732] shadow-[0_3px_0_#3b1732] animate-float'
                  : 'bg-[#3b1732]/85 text-pink-100 border-[#6e315f]'
              }`}
              aria-label="Recompensa diária"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Diária</span>
              {dailyAvailable && (
                <span className="font-candy text-[10.5px] text-[#b91c1c]">NOVO</span>
              )}
            </button>

            <button
              type="button"
              data-testid="home-reset-btn"
              onClick={() => setConfirmWipe(true)}
              aria-label="Apagar todo o progresso"
              title="Apagar todo o progresso e voltar ao início"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#3b1732]/90 hover:bg-[#7f1d1d] text-pink-100 hover:text-white font-bold text-xs sm:text-sm border-2 border-[#6e315f] hover:border-red-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Zerar</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Configurações"
              className="p-2 sm:p-2.5 rounded-xl bg-[#3b1732]/90 hover:bg-[#522146] text-white border-2 border-[#6e315f] transition-colors cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Center Negative-Space Hero Title Lockup + Primary CTA */}
        <div className="flex flex-col items-center justify-center my-auto pt-1 sm:pt-10 text-center pointer-events-auto w-full max-w-xl mx-auto px-1">
          {/* Custom Inline SVG Title Lockup */}
          <svg
            viewBox="0 0 420 132"
            className="w-56 sm:w-80 md:w-[348px] max-w-full h-auto mb-1.5 sm:mb-3 drop-shadow-[0_6px_0_rgba(59,23,50,0.45)]"
            role="img"
            aria-label="Sweet Cannon: Candy Defense"
          >
            <rect x="26" y="14" width="368" height="74" rx="28" fill="#ff5ca8" stroke="#3b1732" strokeWidth="6" />
            <path
              d="M66,86 C72,102 86,102 92,86 M160,86 C168,108 184,108 192,86 M312,86 C318,100 330,100 336,86"
              fill="#ff5ca8"
              stroke="#3b1732"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <text
              x="210"
              y="60"
              textAnchor="middle"
              fill="#ffffff"
              stroke="#3b1732"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontFamily="'Lilita One', 'Baloo 2', sans-serif"
              fontWeight="400"
              fontSize="38"
            >
              SWEET CANNON
            </text>
            <rect x="98" y="88" width="224" height="32" rx="14" fill="#ffd63b" stroke="#3b1732" strokeWidth="4" />
            <text
              x="210"
              y="109"
              textAnchor="middle"
              fill="#3b1732"
              fontFamily="'Lilita One', 'Baloo 2', sans-serif"
              fontWeight="400"
              fontSize="17"
              letterSpacing="1.5"
            >
              CANDY DEFENSE
            </text>
          </svg>

          <div className="max-w-full bg-[#fffaf4]/95 px-3.5 py-2 sm:px-4 sm:py-2 rounded-2xl border-2 border-[#3b1732] candy-wafer-card mb-3 sm:mb-4 flex items-center gap-2.5 sm:gap-3">
            <CharacterPortrait
              speaker={stageFoeSpeaker}
              mood={stage.isBossStage ? 'angry' : 'creepy'}
              size={36}
            />
            <div className="min-w-0 text-left">
              <p className="text-xs sm:text-base font-candy text-[#3b1732] leading-snug">
                <span className="text-[#ff4f9a]">Fase {stage.id}</span>{' '}
                <span>{stage.name}</span>{' '}
                <span className="font-display text-[#6b3e5b] font-bold">· {world.name}</span>
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 font-display text-[11px] sm:text-xs font-bold text-[#6b3e5b] mt-0.5">
                <span className="inline-flex items-center gap-1 text-[#3b1732] font-extrabold">
                  <CandyVectorIcon
                    candyId={save.equippedCandy}
                    size={16}
                    colorblind={save.settings.colorblindMode}
                    className="shrink-0"
                  />
                  <span>{equippedCandy.name}</span>
                </span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span>
                  Objetivo: <span className="text-[#3b1732]">{stage.objectiveTitle}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Next Progression Goal Indicator */}
          <button
            type="button"
            data-testid="home-next-goal"
            onClick={onOpenWorlds}
            className={`max-w-full mb-2.5 px-3.5 py-1.5 rounded-xl border-2 text-left transition-transform active:scale-95 cursor-pointer flex items-center gap-2.5 shadow-sm ${
              nextGoal.readyToClaim
                ? 'bg-[#fef08a] border-[#3b1732] text-[#3b1732]'
                : 'bg-white/90 hover:bg-white border-[#3b1732]/75 text-[#3b1732]'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
            <div className="min-w-0 font-display text-[11px] sm:text-xs leading-tight">
              <span className="font-extrabold">{nextGoal.title}</span>
              <span className="text-[#6b3e5b] font-semibold ml-1.5 hidden sm:inline">· {nextGoal.subtitle}</span>
            </div>
          </button>

          {/* Difficulty Selector */}
          <div
            role="radiogroup"
            aria-label="Nível de dificuldade"
            data-testid="home-difficulty-selector"
            className="grid grid-cols-4 gap-1.5 p-1 bg-[#3b1732]/90 rounded-2xl border-2 border-[#6e315f] shadow-sm mb-3 sm:mb-3.5 max-w-full"
          >
            {DIFFICULTY_OPTIONS.map(({ id, bonusLabel, hint }) => {
              const cfg = BALANCE.DIFFICULTY[id];
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={hint}
                  data-testid={`home-difficulty-${id}`}
                  onClick={() => onSelectMode(id)}
                  className={`px-2 sm:px-3 py-1.5 rounded-xl text-[11.5px] sm:text-xs transition-all cursor-pointer flex flex-col items-center leading-tight whitespace-nowrap ${
                    active
                      ? 'text-white border border-white shadow-sm'
                      : 'text-pink-100/85 hover:bg-white/10 border border-transparent'
                  }`}
                  style={active ? { backgroundColor: cfg.badgeColor } : undefined}
                >
                  <span className="font-candy tracking-wide">{cfg.shortLabel}</span>
                  <span className="font-candy-num text-[9.5px] opacity-90">{bonusLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Primary Play CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onStartPlay}
            className="group flex items-center justify-center gap-2.5 sm:gap-3 px-8 py-3 sm:px-10 sm:py-3.5 rounded-2xl bg-gradient-to-b from-[#ff66ad] to-[#ff3b93] hover:from-[#ff78b8] hover:to-[#ff4f9a] active:translate-y-0.5 text-white font-candy text-xl sm:text-2xl border-4 border-[#3b1732] shadow-[0_6px_0_#3b1732,inset_0_3px_0_rgba(255,255,255,0.45)] transition-all cursor-pointer whitespace-nowrap shrink-0 mb-3 sm:mb-4"
          >
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
            <span>Jogar Agora</span>
          </button>

          {/* Secondary Action Row */}
          <nav aria-label="Menu principal" className="flex flex-wrap items-center justify-center gap-2 max-w-full">
            <button
              type="button"
              data-testid="home-worlds-btn"
              onClick={onOpenWorlds}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-4 h-4 text-[#ff4f9a]" />
              <span>Mapa e Fases</span>
            </button>

            <button
              type="button"
              onClick={onOpenEvolution}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#f59e0b]" />
              <span>Herói</span>
            </button>

            <button
              type="button"
              onClick={onOpenArsenal}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#14b8a6]" />
              <span>Arsenal</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#a855f7]" />
              <span>Loja</span>
            </button>

            <button
              type="button"
              data-testid="home-achievements-btn"
              onClick={onOpenAchievements}
              className={`flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                readyAchievementsCount > 0
                  ? 'bg-[#fef08a] hover:bg-[#fde047] text-[#3b1732]'
                  : 'bg-white hover:bg-pink-50 text-[#3b1732]'
              }`}
            >
              <Award className="w-4 h-4 text-[#eab308]" />
              <span>Conquistas</span>
              {readyAchievementsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#ff4f9a] text-white font-candy-num text-[10.5px]">
                  {readyAchievementsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="home-story-btn"
              onClick={onOpenStory}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-display font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScrollText className="w-4 h-4 text-[#ec4899]" />
              <span>História</span>
            </button>

            <button
              type="button"
              data-testid="home-howtoplay-btn"
              onClick={onOpenHowToPlay}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-[#fff0f6] hover:bg-pink-100 text-[#3b1732] font-display font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-4 h-4 text-[#ff4f9a]" />
              <span>Como Jogar</span>
            </button>
          </nav>
        </div>

        {/* Bottom Safe Margin Control Hint (Desktop Keyboard) */}
        <div className="hidden sm:flex justify-center pointer-events-none px-2">
          <div className="text-center font-display text-xs font-bold text-[#3b1732] bg-[#fff5f8]/85 border border-[#f2c4d7] px-3 py-1 rounded-xl shadow-xs">
            A/D ou ←/→ Canhão · W/S ou ↑/↓ Passarela · H Modo Herói · Espaço/Toque Atirar · Q Ultimate · P Pausar
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Full Progress Wipe */}
      {confirmWipe && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar reinício total do jogo"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#240d1e]/80 p-4 pointer-events-auto"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-24px)] flex flex-col bg-[#fff7f0] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative text-center">
            <FrostingDripTop variant="strawberry" heightClass="h-4" />
            <CandyCornerGems tone="gold" insetClass="inset-2.5" />
            <div className="overflow-y-auto overflow-x-hidden px-5 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-red-100 border-2 border-red-400 flex items-center justify-center mb-3">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="font-candy text-xl sm:text-2xl mb-2">
                Apagar todo o progresso?
              </h2>
              <p className="text-sm text-[#5b324e] leading-relaxed mb-5">
                Isso apaga todas as conquistas, melhorias, moedas, mundos desbloqueados, doces e modos de disparo, voltando o jogo para o início do zero.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                <button
                  type="button"
                  data-testid="confirm-wipe-btn"
                  onClick={() => {
                    setConfirmWipe(false);
                    onResetSave();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] cursor-pointer"
                >
                  Sim, apagar tudo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
