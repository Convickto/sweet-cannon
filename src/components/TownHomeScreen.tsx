import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  HelpCircle,
  Play,
  Settings,
  Sparkles,
  Star,
} from 'lucide-react';
import candyTownPanorama from '../assets/images/candy_town_panorama_1797767118701.jpg';
import { BALANCE } from '../game/balance';
import { STAGES, WORLDS } from '../game/catalog';
import { canClaimDailyReward, getTotalCampaignStars } from '../game/progression';
import { getStageById, xpRequiredForLevel } from '../game/rules';
import {
  getBuildingProgress,
  getCityLevel,
  getTownNotificationCounts,
  TOWN_BUILDINGS,
  type TownBuildingId,
} from '../game/town';
import type { DifficultyMode, SaveProgressData } from '../game/types';
import { BakeryCurrencyBar } from './CandyFrameDecorations';
import { PWAInstallButton } from './PWAInstallButton';
import { TownBuildingArt } from './TownBuildingArt';

interface TownHomeScreenProps {
  save: SaveProgressData;
  selectedStageId: string;
  mode: DifficultyMode;
  onStartPlay: () => void;
  onOpenBuilding: (buildingId: TownBuildingId) => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onClaimDaily: () => void;
  stageUpBuildingId?: TownBuildingId | null;
}

const MAX_CAMPAIGN_STARS = STAGES.length * 3;
const ROMAN_STAGE = { 1: 'I', 2: 'II', 3: 'III' } as const;

export const TownHomeScreen: React.FC<TownHomeScreenProps> = ({
  save,
  selectedStageId,
  mode,
  onStartPlay,
  onOpenBuilding,
  onOpenHowToPlay,
  onOpenSettings,
  onClaimDaily,
  stageUpBuildingId = null,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [panoramaFailed, setPanoramaFailed] = useState(false);

  const stage = getStageById(selectedStageId);
  const world = WORLDS.find((w) => w.id === stage.worldId) ?? WORLDS[0];
  const modeCfg = BALANCE.DIFFICULTY[mode];
  const cityLevel = useMemo(() => getCityLevel(save), [save]);
  const totalStars = useMemo(() => getTotalCampaignStars(save), [save]);
  const dailyAvailable = canClaimDailyReward(save);
  const xpNeeded = xpRequiredForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / xpNeeded) * 100));

  const notifications = useMemo(() => getTownNotificationCounts(save), [save]);

  const updateScrollArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 12);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  // Auto-center the town panorama on the central Confectionery Castle on load & viewport resize
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const centerOnCastle = () => {
      const targetLeft = Math.max(0, (el.scrollWidth - el.clientWidth) * 0.49);
      el.scrollLeft = targetLeft;
      updateScrollArrows();
    };
    const rafId = window.requestAnimationFrame(centerOnCastle);
    const tId = window.setTimeout(centerOnCastle, 120);
    window.addEventListener('resize', centerOnCastle);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(tId);
      window.removeEventListener('resize', centerOnCastle);
    };
  }, [updateScrollArrows]);

  const panBy = useCallback((delta: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = scrollRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st.active || !scrollRef.current) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 5) {
      st.moved = true;
    }
    scrollRef.current.scrollLeft = st.scrollLeft - dx;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleBuildingClick = (buildingId: TownBuildingId) => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    onOpenBuilding(buildingId);
  };

  return (
    <div
      data-testid="town-home-screen"
      className="fixed inset-0 z-20 overflow-hidden bg-gradient-to-b from-[#fce6b8] via-[#d7e89e] to-[#74a948]"
    >
      {/* Fullscreen Horizontally Pannable Candy Town Panorama */}
      <div
        ref={scrollRef}
        onScroll={updateScrollArrows}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full overflow-x-auto overflow-y-hidden touch-pan-x select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing"
      >
        {/* Inner stage strictly matches the 16:9 ratio of the panorama artwork */}
        <div
          className="relative h-full mx-auto"
          style={{ width: 'max(100vw, calc(100dvh * 1.7778))', minWidth: '100%' }}
        >
          {!panoramaFailed ? (
            <img
              src={candyTownPanorama}
              alt="Cidade da Confeitaria"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setPanoramaFailed(true)}
              className="absolute inset-0 w-full h-full object-fill pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-[#ffeec2] via-[#b8df82] to-[#6da24b]" />
          )}

          {/* Subtle warm top sunlight vignette so top HUD always reads effortlessly */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#2c110c]/45 via-[#2c110c]/15 to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#2c110c]/40 via-[#2c110c]/10 to-transparent pointer-events-none"
          />

          {/* 7 Interactive Evolving Buildings */}
          {TOWN_BUILDINGS.map((b) => {
            const prog = getBuildingProgress(b.id, save);
            const badgeCount = notifications[b.id] ?? 0;
            const isStageUp = stageUpBuildingId === b.id;
            const widthPct = Math.round(b.visualScale * 13.8 * 10) / 10;

            return (
              <button
                key={b.id}
                type="button"
                data-testid={`town-building-${b.id}`}
                aria-label={`${b.name}${b.hasVisualStages ? ` (${ROMAN_STAGE[prog.stage]})` : ''}${badgeCount > 0 ? `, ${badgeCount} novidade(s)` : ''}`}
                onClick={() => handleBuildingClick(b.id)}
                style={{
                  left: `${b.xPct}%`,
                  top: `${b.yPct}%`,
                  width: `${widthPct}%`,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-[66%] flex flex-col items-center cursor-pointer focus:outline-none transition-transform duration-200 hover:scale-[1.05] active:scale-[0.97] ${
                  b.id === 'castelo' ? 'z-20' : b.yPct > 60 ? 'z-30' : 'z-10'
                } ${isStageUp ? 'animate-bounce' : ''}`}
              >
                {/* Notification Badge */}
                {badgeCount > 0 && (
                  <span
                    data-testid={`town-badge-${b.id}`}
                    className="absolute top-1 right-[12%] z-30 min-w-[23px] h-[23px] px-1.5 rounded-full bg-gradient-to-b from-[#ff5c8a] to-[#dc1f77] border-2 border-[#fff7ee] shadow-[0_3px_0_#3b1912] text-white font-candy-num text-[11px] flex items-center justify-center animate-float"
                  >
                    {badgeCount}
                  </span>
                )}

                {/* Building Sprite / Illustration */}
                <div className="relative w-full aspect-[4/3.6] flex items-end justify-center pointer-events-none">
                  <TownBuildingArt
                    buildingId={b.id}
                    stage={prog.stage}
                    className="w-full h-full object-contain group-hover:brightness-[1.05] transition-[filter]"
                  />
                </div>

                {/* Wooden Signboard Plaque */}
                <div className="relative -mt-2 sm:-mt-3 z-20 flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl bakery-signboard text-[#fff7ee] whitespace-nowrap max-w-none group-hover:brightness-110 transition-[filter]">
                  <span className="font-candy text-[11px] sm:text-[13px] tracking-wide leading-none drop-shadow-[0_1.5px_0_#240c09]">
                    {b.shortLabel}
                  </span>
                  {b.hasVisualStages && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md font-candy text-[9.5px] leading-none border border-[#2c110c] ${
                        prog.stage === 3
                          ? 'bg-[#ffd63b] text-[#3b1912]'
                          : prog.stage === 2
                            ? 'bg-[#ff9ecd] text-[#3b1912]'
                            : 'bg-[#f6e4ca] text-[#5c2c1d]'
                      }`}
                    >
                      {b.id === 'castelo' ? `Nv.${cityLevel}` : `Est.${ROMAN_STAGE[prog.stage]}`}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle Edge Scroll Arrows (visible on mobile & narrower viewports) */}
      {canScrollLeft && (
        <button
          type="button"
          aria-label="Ver lado esquerdo da cidade"
          onClick={() => panBy(-280)}
          className="fixed left-2 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bakery-cocoa-pill text-[#ffe76b] flex items-center justify-center cursor-pointer hover:brightness-115 active:scale-95 transition-all"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          aria-label="Ver lado direito da cidade"
          onClick={() => panBy(280)}
          className="fixed right-2 top-1/2 -translate-y-1/2 z-40 w-10 h-10 rounded-full bakery-cocoa-pill text-[#ffe76b] flex items-center justify-center cursor-pointer hover:brightness-115 active:scale-95 transition-all"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}

      {/* Floating Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 flex items-center justify-between gap-1.5 px-2 pt-[max(8px,env(safe-area-inset-top))] sm:px-5 sm:pt-3.5 pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-3 bakery-cocoa-pill text-white px-2 sm:px-3 py-1.5 rounded-2xl pointer-events-auto min-w-0">
          {/* City Level Emblem */}
          <button
            type="button"
            onClick={() => onOpenBuilding('castelo')}
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group shrink-0"
            title="Abrir Castelo da Confeitaria"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-b from-[#ffe76b] via-[#fbbf24] to-[#d97706] border-2 border-[#2c110c] flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
              <span className="font-candy-num text-xs sm:text-sm text-[#3b1912]">{save.level}</span>
            </div>
            <div className="text-left hidden sm:block">
              <div className="font-display text-[10px] uppercase tracking-wider text-[#ffe4b5] font-extrabold leading-none">
                Nv.{save.level} · Vila {cityLevel}
              </div>
              <div className="w-16 sm:w-20 h-1.5 bg-[#240c09] border border-[#6e3928] rounded-full overflow-hidden mt-1">
                <div
                  className="h-full bg-gradient-to-r from-[#ff5ca8] to-[#ffd63b]"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </button>

          <span className="text-[#c88141]/45 hidden sm:inline" aria-hidden="true">|</span>
          <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          <span className="text-[#c88141]/45 hidden md:inline" aria-hidden="true">|</span>

          <button
            type="button"
            onClick={() => onOpenBuilding('observatorio')}
            className="hidden md:flex items-center gap-1 font-candy-num text-xs text-[#ffe76b] cursor-pointer hover:brightness-115"
            aria-label={`Estrelas da campanha: ${totalStars} de ${MAX_CAMPAIGN_STARS}`}
          >
            <Star className="w-4 h-4 fill-[#ffe76b] text-[#ffe76b]" />
            <span>
              {totalStars}/{MAX_CAMPAIGN_STARS}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0 pointer-events-auto">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onClaimDaily}
            className={`relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0 ${
              dailyAvailable
                ? 'candy-btn-gold animate-float'
                : 'bakery-cocoa-pill text-[#ffe4b5] hover:brightness-110'
            }`}
            aria-label="Recompensa diária"
          >
            <Gift className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Diária</span>
            {dailyAvailable && (
              <span className="px-1 py-0.2 rounded bg-[#dc2626] text-white font-candy text-[9px] border border-[#3b1912]">
                NOVO
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="home-howtoplay-btn"
            onClick={onOpenHowToPlay}
            aria-label="Como Jogar"
            className="p-2 rounded-xl bakery-cocoa-pill text-[#ffe4b5] hover:brightness-115 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
          >
            <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Configurações"
            className="p-2 rounded-xl bakery-cocoa-pill text-[#ffe4b5] hover:brightness-115 active:translate-y-0.5 transition-all cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* Fixed Bottom-Center "Portão Jogar Agora" Archway (Platform Badge Safe) */}
      <div className="fixed bottom-0 inset-x-0 z-40 flex flex-col items-center gap-1.5 px-3 platform-safe-bottom pointer-events-none">
        <button
          type="button"
          onClick={() => onOpenBuilding('observatorio')}
          className="pointer-events-auto candy-wafer-card px-3 py-1 rounded-xl flex items-center gap-2 text-xs font-display font-bold text-[#3b1912] hover:brightness-105 cursor-pointer max-w-[92vw]"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#dc1f77] shrink-0" />
          <span className="truncate">
            <strong className="font-candy text-[#dc1f77]">Fase {stage.id}</strong> · {world.name}
          </span>
          <span
            className="px-1.5 py-0.5 rounded-md text-[10px] font-candy text-white shrink-0"
            style={{ backgroundColor: modeCfg.badgeColor }}
          >
            {modeCfg.shortLabel}
          </span>
        </button>

        <button
          type="button"
          data-start="true"
          onClick={onStartPlay}
          className="pointer-events-auto candy-btn-pink flex items-center justify-center gap-2.5 px-8 sm:px-11 py-3 sm:py-3.5 rounded-2xl font-candy text-lg sm:text-2xl tracking-wide cursor-pointer whitespace-nowrap shadow-[0_6px_0_#3b1424,0_12px_28px_rgba(32,11,8,0.45)]"
        >
          <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current drop-shadow-[0_1.5px_0_#3b1424]" />
          <span className="drop-shadow-[0_1.5px_0_#3b1424]">Jogar Agora</span>
        </button>
      </div>
    </div>
  );
};
