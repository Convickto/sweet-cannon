import React from 'react';
import { Award, BookOpen, Gift, HelpCircle, Map as MapIcon, Play, ScrollText, Settings, ShoppingBag, Sparkles } from 'lucide-react';
import { BALANCE } from '../game/balance';
import { CANDIES, WORLDS } from '../game/catalog';
import { canClaimDailyReward, getNextProgressionGoal, getReadyAchievementsToClaim } from '../game/progression';
import { getStageById, xpRequiredForLevel } from '../game/rules';
import type { DifficultyMode, DialogueSpeakerId, SaveProgressData } from '../game/types';
import { BakeryCurrencyBar } from './CandyFrameDecorations';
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
}) => {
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
      <div className="min-h-full w-full flex flex-col justify-between gap-2 sm:gap-3 px-2.5 pt-2 sm:px-6 sm:pt-5 platform-safe-bottom">
        {/* Top Safe Strip: Cocoa status bar + Daily + Settings */}
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto w-full">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 bakery-cocoa-pill text-white px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-2xl max-w-full">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-[#ffe76b] via-[#fbbf24] to-[#d97706] border-2 border-[#2c110c] flex items-center justify-center shrink-0 shadow-xs">
                <span className="font-candy-num text-xs sm:text-sm text-[#3b1912]">{save.level}</span>
              </div>
              <div>
                <div className="font-display text-[10px] uppercase tracking-wider text-[#ffe4b5] font-extrabold leading-none">
                  Nível {save.level}
                </div>
                <div className="w-14 sm:w-20 h-1.5 sm:h-2 bg-[#240c09] border border-[#6e3928] rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff5ca8] to-[#ffd63b]"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>
            <span className="text-[#c88141]/45 hidden sm:inline" aria-hidden="true">|</span>
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 ml-auto">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onClaimDaily}
              className={`relative flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl font-candy text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                dailyAvailable
                  ? 'candy-btn-gold animate-float'
                  : 'bakery-cocoa-pill text-[#ffe4b5] hover:brightness-110'
              }`}
              aria-label="Recompensa diária"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Diária</span>
              {dailyAvailable && (
                <span className="px-1.5 py-0.2 rounded bg-[#dc2626] text-white font-candy text-[9.5px] border border-[#3b1912]">
                  NOVO
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Configurações"
              className="p-2 sm:p-2.5 rounded-xl bakery-cocoa-pill text-[#ffe4b5] hover:brightness-115 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Center Negative-Space Hero Title Lockup + Primary CTA */}
        <div className="flex flex-col items-center justify-center my-auto pt-1 sm:pt-8 text-center pointer-events-auto w-full max-w-xl mx-auto px-1">
          {/* Custom Inline SVG Bakery Signboard Title Lockup */}
          <svg
            viewBox="0 0 440 148"
            className="w-60 sm:w-84 md:w-[372px] max-w-full h-auto mb-1.5 sm:mb-3 drop-shadow-[0_8px_0_rgba(42,17,13,0.52)]"
            role="img"
            aria-label="Sweet Cannon: Candy Defense"
          >
            {/* Chocolate Signboard Base */}
            <rect x="22" y="20" width="396" height="82" rx="28" fill="#5e2c1d" stroke="#2c110c" strokeWidth="6" />
            <rect x="30" y="28" width="380" height="66" rx="22" fill="#7c3b27" stroke="#c88141" strokeWidth="2.5" />
            {/* Strawberry Frosting Canopy with Drips & Sprinkles */}
            <path
              d="M28 46 Q28 14 60 14 L380 14 Q412 14 412 46 Q392 58 372 44 Q352 32 332 48 Q312 62 292 45 Q272 32 252 47 Q232 60 212 45 Q192 32 172 48 Q152 62 132 45 Q112 32 92 47 Q72 60 52 45 Q38 35 28 46 Z"
              fill="#ff6fb4"
              stroke="#2c110c"
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <path d="M52 22 L388 22" stroke="#ffd4e9" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
            {/* Confectionery Sprinkles */}
            <rect x="68" y="23" width="14" height="4.5" rx="2" fill="#ffd63b" transform="rotate(-15 75 25)" />
            <rect x="148" y="25" width="13" height="4.5" rx="2" fill="#45d9b8" transform="rotate(14 154 27)" />
            <rect x="235" y="22" width="14" height="4.5" rx="2" fill="#fff7ee" transform="rotate(-10 242 24)" />
            <rect x="322" y="24" width="14" height="4.5" rx="2" fill="#ffd63b" transform="rotate(16 329 26)" />
            <circle cx="110" cy="31" r="3" fill="#fff7ee" />
            <circle cx="285" cy="30" r="3" fill="#38bdf8" />
            <circle cx="372" cy="29" r="3" fill="#fff7ee" />

            {/* Thick Outlined Bakery Title */}
            <text
              x="220"
              y="74"
              textAnchor="middle"
              fill="#fff9f0"
              stroke="#2c110c"
              strokeWidth="8"
              paintOrder="stroke fill"
              fontFamily="'Lilita One', 'Baloo 2', sans-serif"
              fontWeight="400"
              fontSize="40"
            >
              SWEET CANNON
            </text>

            {/* Caramel Biscuit Ribbon Banner */}
            <rect x="98" y="96" width="244" height="34" rx="15" fill="#fbbf24" stroke="#2c110c" strokeWidth="4.5" />
            <rect x="104" y="100" width="232" height="10" rx="6" fill="#fef08a" opacity="0.55" />
            <text
              x="220"
              y="119"
              textAnchor="middle"
              fill="#3b1912"
              fontFamily="'Lilita One', 'Baloo 2', sans-serif"
              fontWeight="400"
              fontSize="17"
              letterSpacing="1.6"
            >
              CANDY DEFENSE
            </text>
          </svg>

          {/* Warm Parchment Stage Briefing Card */}
          <div className="max-w-full candy-wafer-card px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl mb-2.5 sm:mb-3.5 flex items-center gap-2.5 sm:gap-3">
            <CharacterPortrait
              speaker={stageFoeSpeaker}
              mood={stage.isBossStage ? 'angry' : 'creepy'}
              size={38}
            />
            <div className="min-w-0 text-left">
              <p className="text-xs sm:text-base font-candy text-[#3b1912] leading-snug">
                <span className="text-[#dc1f77]">Fase {stage.id}</span>{' '}
                <span>{stage.name}</span>{' '}
                <span className="font-display text-[#6c3f31] font-bold">· {world.name}</span>
              </p>
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 font-display text-[11px] sm:text-xs font-bold text-[#6c3f31] mt-0.5">
                <span className="inline-flex items-center gap-1 text-[#3b1912] font-extrabold">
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
                  Objetivo: <span className="text-[#3b1912]">{stage.objectiveTitle}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Next Progression Goal Biscuit Plaque */}
          <button
            type="button"
            data-testid="home-next-goal"
            onClick={onOpenWorlds}
            className={`max-w-full mb-2.5 px-3.5 py-1.5 rounded-xl text-left transition-transform active:scale-95 cursor-pointer flex items-center gap-2.5 ${
              nextGoal.readyToClaim
                ? 'candy-btn-gold'
                : 'candy-wafer-card hover:brightness-[1.02] text-[#3b1912]'
            }`}
          >
            <Sparkles className="w-4 h-4 text-[#d97706] shrink-0" />
            <div className="min-w-0 font-display text-[11px] sm:text-xs leading-tight">
              <span className="font-extrabold">{nextGoal.title}</span>
              <span className="text-[#6c3f31] font-semibold ml-1.5 hidden sm:inline">· {nextGoal.subtitle}</span>
            </div>
          </button>

          {/* Cocoa Tray Difficulty Selector */}
          <div
            role="radiogroup"
            aria-label="Nível de dificuldade"
            data-testid="home-difficulty-selector"
            className="grid grid-cols-4 gap-1.5 p-1.5 bakery-cocoa-pill rounded-2xl mb-3 sm:mb-3.5 max-w-full"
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
                      ? 'text-white border-2 border-[#ffe76b] shadow-[0_2px_0_#240c09]'
                      : 'text-[#f5d5b8] hover:bg-white/10 border-2 border-transparent'
                  }`}
                  style={active ? { backgroundColor: cfg.badgeColor } : undefined}
                >
                  <span className="font-candy tracking-wide">{cfg.shortLabel}</span>
                  <span className="font-candy-num text-[9.5px] opacity-95">{bonusLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Primary Play CTA (Glossy 3D Strawberry Button) */}
          <button
            type="button"
            data-start="true"
            onClick={onStartPlay}
            className="candy-btn-pink group flex items-center justify-center gap-2.5 sm:gap-3 px-9 py-3 sm:px-11 sm:py-3.5 rounded-2xl font-candy text-xl sm:text-2xl tracking-wide transition-all cursor-pointer whitespace-nowrap shrink-0 mb-3 sm:mb-4"
          >
            <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current drop-shadow-[0_1.5px_0_#3b1424]" />
            <span className="drop-shadow-[0_1.5px_0_#3b1424]">Jogar Agora</span>
          </button>

          {/* Secondary Action Row (Warm Cream & Gold 3D Buttons) */}
          <nav aria-label="Menu principal" className="flex flex-wrap items-center justify-center gap-2 max-w-full">
            <button
              type="button"
              data-testid="home-worlds-btn"
              onClick={onOpenWorlds}
              className="candy-btn-cream flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-4 h-4 text-[#dc1f77]" />
              <span>Mapa e Fases</span>
            </button>

            <button
              type="button"
              onClick={onOpenEvolution}
              className="candy-btn-gold flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#7c2d12]" />
              <span>Herói</span>
            </button>

            <button
              type="button"
              onClick={onOpenArsenal}
              className="candy-btn-cream flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#0d9488]" />
              <span>Arsenal</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="candy-btn-cream flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#9333ea]" />
              <span>Loja</span>
            </button>

            <button
              type="button"
              data-testid="home-achievements-btn"
              onClick={onOpenAchievements}
              className={`flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0 ${
                readyAchievementsCount > 0 ? 'candy-btn-gold' : 'candy-btn-cream'
              }`}
            >
              <Award className="w-4 h-4 text-[#d97706]" />
              <span>Conquistas</span>
              {readyAchievementsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#dc1f77] text-white font-candy-num text-[10.5px]">
                  {readyAchievementsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="home-story-btn"
              onClick={onOpenStory}
              className="candy-btn-cream flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <ScrollText className="w-4 h-4 text-[#db2777]" />
              <span>História</span>
            </button>

            <button
              type="button"
              data-testid="home-howtoplay-btn"
              onClick={onOpenHowToPlay}
              className="candy-btn-cream flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-4 h-4 text-[#dc1f77]" />
              <span>Como Jogar</span>
            </button>
          </nav>
        </div>

        {/* Bottom Safe Margin Control Hint (Desktop Keyboard) */}
        <div className="hidden sm:flex justify-center pointer-events-none px-2">
          <div className="text-center font-display text-xs font-bold text-[#ffe4b5] bakery-cocoa-pill px-4 py-1 rounded-xl">
            A/D ou ←/→ Canhão · W/S ou ↑/↓ Passarela · H Modo Herói · Espaço/Toque Atirar · Q Ultimate · P Pausar
          </div>
        </div>
      </div>
    </div>
  );
};
