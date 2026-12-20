import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Castle,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  Gift,
  Home,
  Lock,
  Play,
  Shield,
  Sparkles,
  Star,
  Target,
  X,
} from 'lucide-react';
import globalMapArchipelago from '../assets/images/global_map_archipelago_1797767119120.jpg';
import { BALANCE } from '../game/balance';
import { ENEMIES, STAGES, WORLD_MASTERY_REWARDS, WORLDS } from '../game/catalog';
import {
  canClaimWorldMastery,
  getDifficultyCompletionCount,
  getNextStarMilestone,
  getReadyStarMilestones,
  getWorldStarsSum,
} from '../game/progression';
import { getStageById, getStageLaneCount, getStageStarTargets } from '../game/rules';
import type {
  DifficultyMode,
  SaveProgressData,
  StageObjectiveKind,
} from '../game/types';
import { CandyCloseButton } from './CandyFrameDecorations';
import { EnemyVectorIcon } from './EnemyVectorIcon';
import { STAGE_BY_ORDER, STAGES_BY_WORLD } from './modalHelpers';

interface WorldMapModalProps {
  save: SaveProgressData;
  selectedStageId: string;
  mode: DifficultyMode;
  onSelectMode: (mode: DifficultyMode) => void;
  onSelectStage: (stageId: string) => void;
  onPlayStage: (stageId: string) => void;
  onClaimStarMilestone: (milestoneId: string) => void;
  onClaimWorldMastery: (worldId: number) => void;
  onClose: () => void;
}

const WORLD_ISLAND_COORDS: Record<number, { xPct: number; yPct: number }> = {
  1: { xPct: 20, yPct: 25 },
  2: { xPct: 50.5, yPct: 16.5 },
  3: { xPct: 80.5, yPct: 26 },
  4: { xPct: 20.5, yPct: 72 },
  5: { xPct: 50.5, yPct: 76.5 },
  6: { xPct: 80.5, yPct: 71 },
};

const OBJECTIVE_ICONS: Record<StageObjectiveKind, React.FC<{ className?: string }>> = {
  protect_castle: Shield,
  purify_bridge: Sparkles,
  seal_portal: Target,
  charge_oven: Flame,
  defeat_boss: Crown,
};

const OBJECTIVE_BADGE_LABELS: Record<StageObjectiveKind, string> = {
  protect_castle: 'Defesa do Castelo',
  purify_bridge: 'Purificação da Ponte',
  seal_portal: 'Ataque ao Portal',
  charge_oven: 'Energia dos Funis',
  defeat_boss: 'Batalha de Chefe',
};

const DIFFICULTY_OPTIONS: readonly { id: DifficultyMode; label: string }[] = [
  { id: 'sweet', label: 'Doce 1×' },
  { id: 'bitter', label: 'Amargo ×1.35' },
  { id: 'acidic', label: 'Ácido ×1.75' },
  { id: 'nightmare', label: 'Pesadelo ×2.25' },
];

const DIFFICULTY_KEYS: readonly DifficultyMode[] = ['sweet', 'bitter', 'acidic', 'nightmare'];
const MAX_CAMPAIGN_STARS = STAGES.length * 3;
const STAR_INDICES = [1, 2, 3] as const;

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  save,
  selectedStageId,
  mode,
  onSelectMode,
  onSelectStage,
  onPlayStage,
  onClaimStarMilestone,
  onClaimWorldMastery,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const activeStage = useMemo(() => getStageById(selectedStageId), [selectedStageId]);
  const activeWorld = useMemo(
    () => WORLDS.find((w) => w.id === activeStage.worldId) ?? WORLDS[0],
    [activeStage.worldId]
  );
  const worldStages = STAGES_BY_WORLD.get(activeWorld.id) ?? [];

  const highestOrder = save.highestStageOrderUnlocked ?? 1;
  const isStageUnlocked = activeStage.order <= highestOrder;
  const prevStage = activeStage.order > 1 ? STAGE_BY_ORDER.get(activeStage.order - 1) : undefined;

  const { totalCampaignStars, readyMilestone, nextMilestone, challengesCleared } = useMemo(
    () => ({
      totalCampaignStars: STAGES.reduce((acc, st) => acc + (save.stageStars?.[st.id] ?? 0), 0),
      readyMilestone: getReadyStarMilestones(save)[0] ?? null,
      nextMilestone: getNextStarMilestone(save),
      challengesCleared: getDifficultyCompletionCount(save),
    }),
    [save]
  );

  const activeWorldStars = useMemo(
    () => getWorldStarsSum(save, activeWorld.id),
    [save, activeWorld.id]
  );
  const worldMasteryReady = useMemo(
    () => canClaimWorldMastery(save, activeWorld.id),
    [save, activeWorld.id]
  );
  const worldMasteryClaimed = Boolean(save.worldMasteryClaimed?.[activeWorld.id]);
  const worldMasteryDef = WORLD_MASTERY_REWARDS[activeWorld.id];
  const starTargets = useMemo(
    () => getStageStarTargets(activeStage.id, mode),
    [activeStage.id, mode]
  );
  const ObjectiveIcon = OBJECTIVE_ICONS[activeStage.objectiveKind];
  const bestStageScore = save.stageBestScores?.[activeStage.id] ?? 0;
  const stageLanes = getStageLaneCount(activeStage);

  const updateScrollArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 12);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const center = () => {
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) * 0.5);
      updateScrollArrows();
    };
    const rafId = window.requestAnimationFrame(center);
    window.addEventListener('resize', updateScrollArrows);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateScrollArrows);
    };
  }, [updateScrollArrows]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (drawerOpen) {
        setDrawerOpen(false);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [drawerOpen, onClose]);

  const handleOpenWorld = useCallback(
    (worldId: number) => {
      const stagesInWorld = STAGES_BY_WORLD.get(worldId) ?? [];
      if (stagesInWorld.length === 0) return;
      const unlockedInWorld = stagesInWorld.filter((s) => s.order <= highestOrder);
      const target =
        unlockedInWorld.length > 0
          ? unlockedInWorld[unlockedInWorld.length - 1]
          : stagesInWorld[0];
      onSelectStage(target.id);
      setDrawerOpen(true);
    },
    [highestOrder, onSelectStage]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mapa Global dos 6 Mundos"
      data-testid="modal-worlds"
      className="fixed inset-0 z-30 flex flex-col bg-[#1b6e78] overflow-hidden"
    >
      {/* Fullscreen Pannable Archipelago Canvas */}
      <div
        ref={scrollRef}
        onScroll={updateScrollArrows}
        className="relative flex-1 w-full overflow-x-auto overflow-y-hidden touch-pan-x select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          className="relative h-full mx-auto"
          style={{ width: 'max(100vw, calc(100dvh * 1.68))', minWidth: '100%' }}
        >
          {!mapFailed ? (
            <img
              src={globalMapArchipelago}
              alt="Mapa Global de Sweet Cannon"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setMapFailed(true)}
              className="absolute inset-0 w-full h-full object-fill pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-[#3ec2c9] to-[#166d79]" />
          )}

          {/* Subtle top/bottom contrast gradients */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#170907]/55 to-transparent pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#170907]/55 to-transparent pointer-events-none"
          />

          {/* Central Town Island Shortcut */}
          <button
            type="button"
            data-testid="map-return-town-btn"
            onClick={onClose}
            style={{ left: '50%', top: '49%' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-1 cursor-pointer group focus:outline-none hover:scale-105 active:scale-95 transition-transform"
          >
            <div className="px-3 py-1.5 rounded-2xl candy-btn-gold flex items-center gap-1.5 font-candy text-xs sm:text-sm shadow-[0_4px_0_#3b1912]">
              <Home className="w-4 h-4 shrink-0" />
              <span>Cidade</span>
            </div>
          </button>

          {/* 6 World Biome Island Cards */}
          {WORLDS.map((w) => {
            const list = STAGES_BY_WORLD.get(w.id) ?? [];
            const unlocked = (list[0]?.order ?? 1) <= highestOrder;
            const starsSum = getWorldStarsSum(save, w.id);
            const coords = WORLD_ISLAND_COORDS[w.id] ?? { xPct: 50, yPct: 50 };
            const isSelected = w.id === activeWorld.id;
            const masteryReady = canClaimWorldMastery(save, w.id);

            return (
              <button
                key={w.id}
                type="button"
                data-testid={`world-tab-${w.id}`}
                onClick={() => handleOpenWorld(w.id)}
                style={{ left: `${coords.xPct}%`, top: `${coords.yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 w-[148px] sm:w-[186px] rounded-2xl p-2 flex flex-col items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 ${
                  !unlocked
                    ? 'bg-[#3b3340]/90 border-[3px] border-[#261f29] text-[#e7d6e2] shadow-[0_5px_0_#1e1721]'
                    : isSelected
                      ? 'bg-gradient-to-b from-[#fffdf4] to-[#ffe6b0] border-[3px] border-[#ff4f9a] ring-3 ring-[#ffe76b] shadow-[0_6px_0_#3b1912]'
                      : 'bakery-parchment-sheet shadow-[0_5px_0_#3b1912]'
                }`}
              >
                {masteryReady && (
                  <span className="absolute -top-2.5 -right-2 px-1.5 py-0.5 rounded-lg bg-[#ffd63b] border-2 border-[#3b1912] font-candy text-[9.5px] text-[#3b1912] animate-float">
                    9★ Baú!
                  </span>
                )}

                <div
                  className={`w-full px-2 py-0.5 rounded-lg font-candy text-[10px] sm:text-[11px] leading-tight text-center ${
                    unlocked ? 'bg-[#5e2c1d] text-[#ffe76b]' : 'bg-[#251f29] text-[#c7b9ce]'
                  }`}
                >
                  M{w.id} · {w.name}
                </div>

                <div className="relative flex items-center justify-center my-0.5">
                  <EnemyVectorIcon
                    kind="boss"
                    bossWorldId={w.id}
                    size={40}
                    locked={!unlocked}
                    colorblind={save.settings.colorblindMode}
                  />
                  {!unlocked && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <Lock className="w-5 h-5 text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)]" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-1 font-candy-num text-[11px]">
                  <Star
                    className={`w-3.5 h-3.5 ${
                      starsSum >= 9
                        ? 'fill-[#f59e0b] text-[#f59e0b]'
                        : unlocked
                          ? 'fill-[#fbbf24] text-[#d97706]'
                          : 'text-[#8b7a94]'
                    }`}
                  />
                  <span className={unlocked ? 'text-[#3b1912]' : 'text-[#d8cbdf]'}>
                    {starsSum}/9
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edge pan arrows on narrow viewports */}
      {canScrollLeft && (
        <button
          type="button"
          aria-label="Mover mapa para a esquerda"
          onClick={() => scrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
          className="fixed left-2 top-1/2 -translate-y-1/2 z-35 w-9 h-9 rounded-full bakery-cocoa-pill text-[#ffe76b] flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          aria-label="Mover mapa para a direita"
          onClick={() => scrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
          className="fixed right-2 top-1/2 -translate-y-1/2 z-35 w-9 h-9 rounded-full bakery-cocoa-pill text-[#ffe76b] flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      {/* Top Floating Bar */}
      <header className="fixed top-0 inset-x-0 z-40 flex flex-wrap items-center justify-between gap-2 px-2.5 pt-[max(8px,env(safe-area-inset-top))] sm:px-5 sm:pt-3 pointer-events-none">
        <div className="bakery-biscuit-plaque px-3.5 py-1.5 rounded-2xl pointer-events-auto">
          <h2 className="font-candy text-base sm:text-2xl leading-none text-[#3b1912]">
            Mapa Global
          </h2>
          <p className="text-[10px] sm:text-xs font-display font-bold text-[#5c2c1d] mt-0.5 hidden sm:block">
            Toque em uma ilha para escolher a fase · Desafios {challengesCleared}/72
          </p>
        </div>

        <div className="flex items-center gap-2 ml-auto pointer-events-auto">
          {/* Star Chest Chip */}
          {readyMilestone ? (
            <button
              type="button"
              data-testid="claim-star-milestone-btn"
              onClick={() => onClaimStarMilestone(readyMilestone.id)}
              className="candy-btn-gold px-3 py-1.5 rounded-xl font-candy text-xs flex items-center gap-1.5 cursor-pointer animate-float"
            >
              <Gift className="w-4 h-4 shrink-0" />
              <span>Abrir Baú {readyMilestone.starsRequired}★</span>
            </button>
          ) : nextMilestone ? (
            <div
              data-testid="worldmap-milestones-bar"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl candy-wafer-card text-xs font-display font-bold text-[#3b1912]"
            >
              <Gift className="w-4 h-4 text-[#d97706] shrink-0" />
              <span>
                Próximo Baú: <strong>{totalCampaignStars}/{nextMilestone.starsRequired}★</strong>
              </span>
            </div>
          ) : null}

          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bakery-cocoa-pill font-candy text-xs sm:text-sm text-[#ffe76b] tabular-nums"
            aria-label={`Estrelas da campanha: ${totalCampaignStars} de ${MAX_CAMPAIGN_STARS}`}
          >
            <Star className="w-4 h-4 fill-[#ffe76b] text-[#ffe76b]" />
            <span>
              {totalCampaignStars}/{MAX_CAMPAIGN_STARS}
            </span>
          </div>
          <CandyCloseButton onClick={onClose} ariaLabel="Fechar mapa" />
        </div>
      </header>

      {/* Bottom Floating Difficulty Selector (Platform Badge Safe) */}
      <div className="fixed bottom-0 inset-x-0 z-40 flex justify-center px-2.5 platform-safe-bottom pointer-events-none">
        <div className="pointer-events-auto grid grid-cols-4 gap-1 p-1.5 bakery-cocoa-pill rounded-2xl max-w-xl w-full shadow-[0_6px_20px_rgba(23,9,7,0.45)]">
          {DIFFICULTY_OPTIONS.map(({ id, label }) => {
            const cfg = BALANCE.DIFFICULTY[id];
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`worldmap-difficulty-${id}`}
                onClick={() => onSelectMode(id)}
                className={`px-1.5 sm:px-2.5 py-1.5 rounded-xl font-candy transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-center sm:gap-1 leading-tight whitespace-nowrap ${
                  active ? 'text-white border border-[#ffe76b] shadow-sm' : 'text-[#f5d5b8] hover:bg-white/10'
                }`}
                style={active ? { backgroundColor: cfg.badgeColor } : undefined}
              >
                <span className="text-[10.5px] sm:text-xs">{cfg.shortLabel}</span>
                <span className="text-[9.5px] sm:text-[11px] opacity-90 tabular-nums">
                  {id === 'sweet' ? '1×' : label.split(' ').slice(1).join(' ')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Selection Drawer when an Island is clicked */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#180705]/65 p-2 sm:p-4 platform-safe-bottom"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            data-testid="world-stage-drawer"
            className="w-full max-w-2xl max-h-[calc(100dvh-28px-var(--platform-badge-inset))] bakery-parchment-sheet rounded-3xl overflow-hidden flex flex-col candy-modal-frame"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#faebd6] border-b-2 border-[#c88141] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <EnemyVectorIcon
                  kind="boss"
                  bossWorldId={activeWorld.id}
                  size={40}
                  locked={activeWorldStars === 0 && (worldStages[0]?.order ?? 1) > highestOrder}
                  colorblind={save.settings.colorblindMode}
                />
                <div className="min-w-0">
                  <div className="font-candy text-base sm:text-xl text-[#3b1912] truncate">
                    Mundo {activeWorld.id} · {activeWorld.name}
                  </div>
                  <div className="text-[11px] font-display font-bold text-[#6c3f31] truncate">
                    {activeWorld.subtitle} · {activeWorldStars}/9★
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar painel do mundo"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-xl candy-btn-cream cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-3">
              {/* World Mastery 9-star bar */}
              {worldMasteryReady && worldMasteryDef ? (
                <button
                  type="button"
                  data-testid="claim-world-mastery-btn"
                  onClick={() => onClaimWorldMastery(activeWorld.id)}
                  className="w-full candy-btn-gold py-2 px-3 rounded-xl font-candy text-xs sm:text-sm cursor-pointer"
                >
                  Resgatar Maestria 9★ (+{worldMasteryDef.rewardCoins} Moedas · +
                  {worldMasteryDef.rewardCrystals} Cristais)
                </button>
              ) : worldMasteryClaimed ? (
                <div className="text-center text-xs font-candy text-[#166534] bg-[#dcfce7] border border-[#16a34a] py-1.5 rounded-xl">
                  Maestria 9★ deste mundo já foi resgatada!
                </div>
              ) : null}

              {/* 3 Stage Selector Strip */}
              <div className="grid grid-cols-3 gap-2">
                {worldStages.map((st) => {
                  const unlocked = st.order <= highestOrder;
                  const stars = save.stageStars?.[st.id] ?? 0;
                  const selected = st.id === activeStage.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      data-testid={`stage-node-${st.id}`}
                      onClick={() => onSelectStage(st.id)}
                      className={`p-2 rounded-2xl border-2 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                        selected
                          ? 'candy-btn-pink'
                          : unlocked
                            ? 'candy-btn-cream'
                            : 'candy-btn-locked opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-1 font-candy text-xs sm:text-sm">
                        {!unlocked && <Lock className="w-3 h-3" />}
                        {st.isBossStage && <Crown className="w-3.5 h-3.5 text-[#ffd63b]" />}
                        <span>{st.id}</span>
                      </div>
                      <span className="text-[10px] font-display font-bold truncate w-full text-center opacity-95">
                        {st.name}
                      </span>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        {STAR_INDICES.map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= stars
                                ? 'fill-[#ffd63b] text-[#d97706]'
                                : selected
                                  ? 'text-white/40'
                                  : 'text-[#c8b299]'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Stage Briefing */}
              <div className="rounded-2xl candy-wafer-card p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl candy-btn-pink flex items-center justify-center shrink-0">
                      <ObjectiveIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-candy uppercase tracking-wider text-[#dc1f77]">
                        {OBJECTIVE_BADGE_LABELS[activeStage.objectiveKind]} · {stageLanes} {stageLanes === 1 ? 'Pista' : 'Pistas'}
                      </div>
                      <div className="font-candy text-sm sm:text-base text-[#3b1912] truncate">
                        {activeStage.objectiveTitle}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-candy-num text-[#5c2c1d]">
                    Recorde: {bestStageScore}
                  </div>
                </div>

                <p className="text-xs font-display font-medium text-[#5c2c1d]">
                  {activeStage.objectiveDescription}
                </p>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-display font-bold text-[#6c3f31]">
                  <span className="inline-flex items-center gap-1">
                    <Castle className="w-3.5 h-3.5 text-[#dc1f77]" />
                    Castelo {activeStage.castleMaxHp} HP
                  </span>
                  <span>·</span>
                  <span>{activeStage.wavesCount} Ondas</span>
                  <span>·</span>
                  <span>+{activeStage.rewardCoinsBonus} Moedas bônus</span>
                </div>

                {/* Star Criteria */}
                <div className="rounded-xl bg-[#fff8ee] border border-[#c88141] p-2 text-[11px] font-display font-semibold text-[#3b1912] space-y-0.5">
                  <div>
                    <strong>★1:</strong> Concluir {activeStage.objectiveTitle}
                  </div>
                  <div>
                    <strong>★2:</strong> {starTargets.star2Label}
                  </div>
                  <div>
                    <strong>★3:</strong> {starTargets.star3Label}
                  </div>
                </div>

                {/* Enemy Badges + 4 Difficulty Mastery */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {activeStage.enemyKinds.map((kind) => (
                      <div
                        key={kind}
                        title={ENEMIES[kind].name}
                        className="rounded-lg bg-[#fff0f6] border border-[#c88141] p-0.5"
                      >
                        <EnemyVectorIcon
                          kind={kind}
                          size={28}
                          colorblind={save.settings.colorblindMode}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {DIFFICULTY_KEYS.map((dm) => {
                      const earned = save.stageDifficultyStars?.[`${activeStage.id}:${dm}`] ?? 0;
                      const cfg = BALANCE.DIFFICULTY[dm];
                      return (
                        <div
                          key={dm}
                          className="rounded-md bg-white border border-[#c88141]/60 px-1.5 py-0.5 text-center"
                        >
                          <div className="text-[8.5px] font-candy" style={{ color: cfg.badgeColor }}>
                            {cfg.shortLabel}
                          </div>
                          <div className="text-[9.5px] font-candy-num text-[#3b1912]">{earned}/3</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="start-stage-btn"
                disabled={!isStageUnlocked}
                onClick={() => onPlayStage(activeStage.id)}
                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-candy text-base sm:text-lg ${
                  isStageUnlocked ? 'candy-btn-pink cursor-pointer' : 'candy-btn-locked cursor-not-allowed'
                }`}
              >
                {isStageUnlocked ? (
                  <>
                    <Play className="w-5 h-5 fill-current shrink-0" />
                    <span>Iniciar Fase {activeStage.id} ({BALANCE.DIFFICULTY[mode].shortLabel})</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Complete a Fase {prevStage?.id ?? 'anterior'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
