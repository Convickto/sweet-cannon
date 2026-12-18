import React, { useCallback, useMemo } from 'react';
import {
  Castle,
  Crown,
  Flame,
  Gift,
  Lock,
  Play,
  Shield,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { BALANCE } from '../game/balance';
import { ENEMIES, STAGES, WORLD_MASTERY_REWARDS, WORLDS } from '../game/catalog';
import {
  canClaimWorldMastery,
  getDifficultyCompletionCount,
  getNextStarMilestone,
  getReadyStarMilestones,
  getWorldStarsSum,
} from '../game/progression';
import { getStageById, getStageStarTargets } from '../game/rules';
import type {
  DifficultyMode,
  SaveProgressData,
  StageDefinition,
  StageObjectiveKind,
  WorldDefinition,
} from '../game/types';
import { CandyCloseButton } from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';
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
  { id: 'sweet', label: 'Doce' },
  { id: 'bitter', label: 'Amargo ×1.35' },
  { id: 'acidic', label: 'Ácido ×1.75' },
  { id: 'nightmare', label: 'Pesadelo ×2.25' },
];

const DIFFICULTY_KEYS: readonly DifficultyMode[] = ['sweet', 'bitter', 'acidic', 'nightmare'];
const MAX_CAMPAIGN_STARS = STAGES.length * 3;
const STAR_INDICES = [1, 2, 3] as const;

const WorldTabButton: React.FC<{
  world: WorldDefinition;
  worldUnlocked: boolean;
  worldStarsSum: number;
  selected: boolean;
  colorblind: boolean;
  onSelectWorld: (worldId: number) => void;
}> = React.memo(({ world, worldUnlocked, worldStarsSum, selected, colorblind, onSelectWorld }) => (
  <button
    type="button"
    role="tab"
    aria-selected={selected}
    data-testid={`world-tab-${world.id}`}
    onClick={() => onSelectWorld(world.id)}
    className={`flex flex-col items-center justify-center px-1.5 py-2 rounded-xl text-center transition-all cursor-pointer min-w-0 ${
      selected
        ? 'candy-btn-pink'
        : worldUnlocked
          ? 'candy-btn-cream'
          : 'candy-btn-locked opacity-80'
    }`}
  >
    <div className="flex items-center gap-1 font-candy text-xs sm:text-sm leading-none">
      <EnemyVectorIcon
        kind="boss"
        bossWorldId={world.id}
        size={22}
        locked={!worldUnlocked}
        colorblind={colorblind}
      />
      {!worldUnlocked && <Lock className="w-3 h-3 shrink-0" />}
      <span>M{world.id}</span>
    </div>
    <span className="text-[10px] font-display font-bold truncate w-full mt-0.5 opacity-95 hidden sm:block">
      {world.name.split(' ')[0]}
    </span>
    <span className="text-[10px] font-candy-num opacity-90 mt-0.5">★ {worldStarsSum}/9</span>
  </button>
));
WorldTabButton.displayName = 'WorldTabButton';

const StageNodePin: React.FC<{
  stage: StageDefinition;
  worldId: number;
  unlocked: boolean;
  stars: number;
  selected: boolean;
  colorblind: boolean;
  onSelect: (stageId: string) => void;
}> = React.memo(({ stage, worldId, unlocked, stars, selected, colorblind, onSelect }) => {
  const clampedXPct = Math.max(18, Math.min(79, stage.mapNodePos.xPct));

  return (
    <button
      type="button"
      data-testid={`stage-node-${stage.id}`}
      aria-label={`Fase ${stage.id}: ${stage.name}${stage.isBossStage ? ' (Chefe)' : ''}${
        !unlocked ? ' (Bloqueada)' : ''
      }`}
      onClick={() => onSelect(stage.id)}
      style={{
        left: `${clampedXPct}%`,
        top: `${stage.mapNodePos.yPct}%`,
      }}
      className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer focus:outline-none ${
        selected ? 'scale-105' : 'hover:scale-105'
      } transition-transform`}
    >
      <div className="relative">
        {stage.isBossStage && (
          <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#ffd63b] border-2 border-[#3b1912] rounded-lg px-1 py-0.5 shadow-sm">
            <Crown className="w-3.5 h-3.5 text-[#3b1912]" />
          </div>
        )}
        <div
          className={`w-12 h-12 sm:w-15 sm:h-15 rounded-2xl border-3 border-[#3b1912] flex flex-col items-center justify-center font-candy shadow-[0_4px_0_#3b1912] ${
            selected
              ? 'bg-gradient-to-b from-[#ff74b8] to-[#dc1f77] text-white ring-4 ring-[#ffe76b]'
              : unlocked
                ? stage.isBossStage
                  ? 'bg-[#ffe4e6] text-[#3b1912]'
                  : 'bg-gradient-to-b from-[#ffe76b] to-[#f59e0b] text-[#3b1912]'
                : 'bg-[#e7d6e2] text-[#4c3446]'
          }`}
        >
          <span className="text-xs sm:text-base leading-none tabular-nums inline-flex items-center gap-0.5">
            {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
            {stage.id}
          </span>
          <span className="text-[8.5px] sm:text-[9px] font-display font-extrabold uppercase tracking-wider opacity-90 mt-0.5">
            {stage.isBossStage ? 'Chefe' : `${stage.wavesCount} Ondas`}
          </span>
        </div>
      </div>

      <div
        className={`mt-1.5 px-1.5 sm:px-2 py-1 rounded-xl border-2 border-[#3b1912] shadow-sm text-center max-w-[112px] sm:max-w-[154px] ${
          selected ? 'bg-[#3b1912] text-white' : 'bg-[#fff8ee]/95 text-[#3b1912]'
        }`}
      >
        <div className="text-[9.5px] sm:text-[11px] font-display font-extrabold leading-tight truncate">
          {stage.name}
        </div>
        <div className="flex items-center justify-center gap-1 mt-0.5">
          <div className="flex items-center gap-0.5" aria-label={`${stars} de 3 estrelas`}>
            {STAR_INDICES.map((s) => (
              <Star
                key={s}
                className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                  s <= stars
                    ? 'fill-[#f59e0b] text-[#f59e0b]'
                    : selected
                      ? 'text-pink-200/35'
                      : 'text-[#cbb6c5]'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center -space-x-1" aria-hidden="true">
            {stage.enemyKinds.slice(0, 3).map((ek) => (
              <EnemyVectorIcon key={ek} kind={ek} size={15} colorblind={colorblind} />
            ))}
            {stage.isBossStage && (
              <EnemyVectorIcon
                kind="boss"
                bossWorldId={worldId}
                size={16}
                colorblind={colorblind}
              />
            )}
          </div>
        </div>
      </div>
    </button>
  );
});
StageNodePin.displayName = 'StageNodePin';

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

  const trailPath = useMemo(() => {
    const p1 = worldStages[0]?.mapNodePos ?? { xPct: 18, yPct: 68 };
    const p2 = worldStages[1]?.mapNodePos ?? { xPct: 50, yPct: 34 };
    const p3 = worldStages[2]?.mapNodePos ?? { xPct: 82, yPct: 58 };
    return `M ${p1.xPct} ${p1.yPct * 0.64} Q ${(p1.xPct + p2.xPct) / 2} ${Math.min(p1.yPct, p2.yPct) * 0.45} ${p2.xPct} ${p2.yPct * 0.64} T ${p3.xPct} ${p3.yPct * 0.64}`;
  }, [worldStages]);

  const worldTabStats = useMemo(
    () =>
      WORLDS.map((w) => {
        const list = STAGES_BY_WORLD.get(w.id) ?? [];
        return {
          world: w,
          unlocked: (list[0]?.order ?? 1) <= highestOrder,
          starsSum: list.reduce((acc, st) => acc + (save.stageStars?.[st.id] ?? 0), 0),
        };
      }),
    [highestOrder, save.stageStars]
  );

  const handleSelectWorld = useCallback(
    (worldId: number) => {
      const stagesInWorld = STAGES_BY_WORLD.get(worldId) ?? [];
      if (stagesInWorld.length === 0) return;
      const unlockedInWorld = stagesInWorld.filter((s) => s.order <= highestOrder);
      const target =
        unlockedInWorld.length > 0
          ? unlockedInWorld[unlockedInWorld.length - 1]
          : stagesInWorld[0];
      onSelectStage(target.id);
    },
    [highestOrder, onSelectStage]
  );

  return (
    <CandyModalShell
      ariaLabel="Mapa de Mundos e Missões"
      testId="modal-worlds"
      maxWidthClass="max-w-5xl"
      paddingClass="p-2 sm:p-4"
      surface="wafer"
      frosting="strawberry"
      onClose={onClose}
    >
      <div className="overflow-y-auto overflow-x-hidden px-3.5 pt-7 pb-4 sm:px-6 sm:pt-8 sm:pb-6">
        {/* Modal Header */}
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 mb-4">
          <div className="bakery-biscuit-plaque px-4 py-2 rounded-2xl min-w-0">
            <h2 className="font-candy text-xl sm:text-3xl leading-tight text-[#3b1912]">
              Mapa de Mundos & Missões
            </h2>
            <p className="text-xs sm:text-sm font-display font-bold text-[#5c2c1d]">
              Escolha a fase, conheça os inimigos e cumpra o objetivo primário
            </p>
          </div>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <div
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bakery-cocoa-pill font-candy text-xs sm:text-sm text-[#ffe76b] tabular-nums"
              aria-label={`Estrelas da campanha: ${totalCampaignStars} de ${MAX_CAMPAIGN_STARS}`}
            >
              <Star className="w-4 h-4 fill-[#ffe76b] text-[#ffe76b]" />
              <span>
                {totalCampaignStars}/{MAX_CAMPAIGN_STARS}
              </span>
            </div>
            <CandyCloseButton onClick={onClose} ariaLabel="Fechar mapa" />
          </div>
        </div>

        {/* World Selector Strip + Difficulty Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 mb-4">
          <div
            className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 flex-1"
            role="tablist"
            aria-label="Mundos"
          >
            {worldTabStats.map(({ world, unlocked, starsSum }) => (
              <WorldTabButton
                key={world.id}
                world={world}
                worldUnlocked={unlocked}
                worldStarsSum={starsSum}
                selected={world.id === activeWorld.id}
                colorblind={save.settings.colorblindMode}
                onSelectWorld={handleSelectWorld}
              />
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:inline-flex items-center gap-1 p-1.5 bakery-cocoa-pill rounded-2xl shrink-0">
            {DIFFICULTY_OPTIONS.map(({ id, label }) => {
              const cfg = BALANCE.DIFFICULTY[id];
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`worldmap-difficulty-${id}`}
                  onClick={() => onSelectMode(id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-candy transition-all cursor-pointer whitespace-nowrap ${
                    active ? 'text-white border border-[#ffe76b] shadow-sm' : 'text-[#f5d5b8] hover:bg-white/10'
                  }`}
                  style={active ? { backgroundColor: cfg.badgeColor } : undefined}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Star Milestones & 72-Challenge Mastery Strip */}
        <div
          data-testid="worldmap-milestones-bar"
          className="mb-4 rounded-2xl candy-wafer-card px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#ffd63b] border-2 border-[#4a2216] flex items-center justify-center shrink-0">
              <Gift className="w-4.5 h-4.5 text-[#3b1912]" />
            </div>
            <div className="text-xs leading-snug min-w-0 font-display">
              {readyMilestone ? (
                <span className="font-extrabold text-[#92400e]">
                  Baú {readyMilestone.starsRequired}★ desbloqueado: {readyMilestone.title}! (+
                  {readyMilestone.rewardCoins} Moedas · +{readyMilestone.rewardCrystals}{' '}
                  {readyMilestone.rewardCrystals === 1 ? 'Cristal' : 'Cristais'})
                </span>
              ) : nextMilestone ? (
                <span className="font-bold text-[#5c2c1d]">
                  Próximo Baú de Estrelas:{' '}
                  <strong className="tabular-nums text-[#3b1912]">
                    {totalCampaignStars}/{nextMilestone.starsRequired}★
                  </strong>{' '}
                  — {nextMilestone.title} (+{nextMilestone.rewardCrystals}{' '}
                  {nextMilestone.rewardCrystals === 1 ? 'Cristal' : 'Cristais'})
                </span>
              ) : (
                <span className="font-extrabold text-[#166534]">
                  Todos os Baús de Estrelas conquistados ({totalCampaignStars}/54★)!
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <span className="text-[11px] font-candy-num text-[#3b1912] bg-[#fff7ea] px-2.5 py-1 rounded-xl border-2 border-[#c88141]">
              Desafios: {challengesCleared}/72
            </span>
            {readyMilestone && (
              <button
                type="button"
                data-testid="claim-star-milestone-btn"
                onClick={() => onClaimStarMilestone(readyMilestone.id)}
                className="candy-btn-gold px-3.5 py-1.5 rounded-xl font-candy text-xs cursor-pointer whitespace-nowrap"
              >
                Resgatar Baú {readyMilestone.starsRequired}★
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Interactive Map + Stage Briefing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT: Biome Stage Trail Map */}
          <div className="lg:col-span-7 flex flex-col justify-between bakery-parchment-sheet rounded-3xl overflow-hidden">
            <div
              className="relative flex-1 w-full min-h-[290px] sm:min-h-[400px] overflow-hidden border-b-3 border-[#4a2216]"
              style={{
                background: `linear-gradient(180deg, ${activeWorld.skyTop} 0%, ${activeWorld.skyBottom} 74%, ${activeWorld.groundColor} 100%)`,
              }}
            >
              <svg
                viewBox="0 0 100 64"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle cx="16" cy="11" r="6" fill={activeWorld.cloudColor} opacity="0.55" />
                <circle cx="22" cy="12" r="4.5" fill={activeWorld.cloudColor} opacity="0.55" />
                <circle cx="72" cy="10" r="6.5" fill={activeWorld.cloudColor} opacity="0.5" />
                <circle cx="78" cy="11.5" r="4.5" fill={activeWorld.cloudColor} opacity="0.5" />

                <polygon points="8,52 13,34 18,52" fill={activeWorld.crystalColor} opacity="0.28" />
                <polygon points="85,54 91,31 97,54" fill={activeWorld.crystalColor} opacity="0.32" />

                <path
                  d="M 0 50 Q 25 43 50 49 T 100 47 L 100 64 L 0 64 Z"
                  fill={activeWorld.groundColor}
                  opacity="0.88"
                />
                <path
                  d="M 0 54 Q 32 49 64 55 T 100 52"
                  fill="none"
                  stroke={activeWorld.syrupColor}
                  strokeWidth="2.2"
                  opacity="0.45"
                />

                <path d={trailPath} fill="none" stroke="#3b1912" strokeWidth="4.4" strokeLinecap="round" />
                <path
                  d={trailPath}
                  fill="none"
                  stroke="#f5c06d"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="3 2.5"
                />
              </svg>

              <div className="relative z-10 inline-flex items-center gap-2 m-3 px-3 py-1.5 rounded-xl bakery-cocoa-pill text-white">
                <span className="font-candy text-xs sm:text-sm text-[#ff88c0]">
                  Mundo {activeWorld.id}
                </span>
                <span aria-hidden="true" className="text-[#c88141]">
                  ·
                </span>
                <span className="font-candy text-xs sm:text-sm text-[#fff8ee]">
                  {activeWorld.name}
                </span>
              </div>

              {worldStages.map((st) => (
                <StageNodePin
                  key={st.id}
                  stage={st}
                  worldId={activeWorld.id}
                  unlocked={st.order <= highestOrder}
                  stars={save.stageStars?.[st.id] ?? 0}
                  selected={st.id === activeStage.id}
                  colorblind={save.settings.colorblindMode}
                  onSelect={onSelectStage}
                />
              ))}
            </div>

            <div className="p-3 sm:p-4 bg-[#faebd6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5c2c1d]">
              <p className="font-display font-semibold leading-snug">{activeWorld.subtitle}</p>
              <div className="flex flex-wrap items-center gap-2 shrink-0 font-bold text-[#3b1912] tabular-nums">
                {worldMasteryReady && worldMasteryDef ? (
                  <button
                    type="button"
                    data-testid="claim-world-mastery-btn"
                    onClick={() => onClaimWorldMastery(activeWorld.id)}
                    className="candy-btn-gold px-3 py-1 rounded-xl text-xs font-candy cursor-pointer whitespace-nowrap"
                  >
                    Resgatar Maestria 9★ (+{worldMasteryDef.rewardCoins}M · +
                    {worldMasteryDef.rewardCrystals}C)
                  </button>
                ) : worldMasteryClaimed ? (
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#dcfce7] text-[#166534] border border-[#16a34a]">
                    Maestria 9★ Resgatada
                  </span>
                ) : (
                  <span className="font-candy-num">
                    Maestria M{activeWorld.id}: {activeWorldStars}/9★
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Selected Stage Mission Briefing, Enemies & Boss */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3 bakery-parchment-sheet rounded-3xl p-4 sm:p-5">
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-candy uppercase tracking-wider text-[#dc1f77]">
                    Fase {activeStage.id} · {OBJECTIVE_BADGE_LABELS[activeStage.objectiveKind]}
                  </span>
                  <span className="text-xs font-candy-num text-[#5c2c1d]">
                    Recorde: {bestStageScore}
                  </span>
                </div>
                <h3 className="font-candy text-xl sm:text-2xl text-[#3b1912] leading-tight">
                  {activeStage.name}
                </h3>
                <p className="text-xs sm:text-sm font-display font-medium text-[#6c3f31] mt-0.5">
                  {activeStage.subtitle}
                </p>
              </div>

              {/* Primary Objective Card */}
              <div className="rounded-2xl candy-wafer-card p-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl candy-btn-pink flex items-center justify-center shrink-0">
                    <ObjectiveIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#be185d]">
                      Objetivo Primário
                    </div>
                    <div className="font-candy text-sm sm:text-base text-[#3b1912]">
                      {activeStage.objectiveTitle}
                    </div>
                    <p className="text-xs text-[#5c2c1d] mt-0.5 leading-snug font-display font-medium">
                      {activeStage.objectiveDescription}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#c88141]/30 flex items-center gap-1.5 text-[11px] font-display font-bold text-[#6c3f31]">
                  <Castle className="w-3.5 h-3.5 text-[#dc1f77] shrink-0" />
                  <span>
                    Defesa dupla: defenda o Herói e o Castelo de Açúcar ({activeStage.castleMaxHp}{' '}
                    integridade).
                  </span>
                </div>
              </div>

              {/* 3-Star Criteria Preview & 4-Difficulty Badges */}
              <div className="rounded-2xl bg-[#fff8ee] border-2 border-[#c88141] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-candy uppercase tracking-wider text-[#6c3f31]">
                  <span>Estrelas ({BALANCE.DIFFICULTY[mode].shortLabel})</span>
                  <span>Modos desta Fase</span>
                </div>
                <div className="text-[11px] font-display font-semibold text-[#3b1912] space-y-0.5 leading-snug">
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
                <div className="grid grid-cols-4 gap-1 pt-1 border-t border-[#c88141]/35">
                  {DIFFICULTY_KEYS.map((dm) => {
                    const earned = save.stageDifficultyStars?.[`${activeStage.id}:${dm}`] ?? 0;
                    const cfg = BALANCE.DIFFICULTY[dm];
                    return (
                      <div
                        key={dm}
                        className="rounded-lg bg-white border border-[#c88141]/60 px-1.5 py-1 text-center"
                      >
                        <div
                          className="text-[9.5px] font-candy truncate"
                          style={{ color: cfg.badgeColor }}
                        >
                          {cfg.shortLabel}
                        </div>
                        <div className="text-[10.5px] font-candy-num text-[#3b1912]">
                          {earned}/3★
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Enemy Roster */}
              <div>
                <div className="text-xs font-candy uppercase tracking-wider text-[#6c3f31] mb-2">
                  Inimigos desta Fase ({activeStage.enemyKinds.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                  {activeStage.enemyKinds.map((kind) => {
                    const def = ENEMIES[kind];
                    return (
                      <div
                        key={kind}
                        className="flex items-center gap-2.5 p-2 rounded-xl candy-wafer-card"
                      >
                        <div className="rounded-xl bg-[#fff0f6] border border-[#c88141] p-1 shrink-0">
                          <EnemyVectorIcon
                            kind={kind}
                            size={38}
                            colorblind={save.settings.colorblindMode}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-xs sm:text-sm text-[#3b1912] truncate">
                            {def.name}
                          </div>
                          <div className="text-[11px] font-semibold text-[#6c3f31] truncate">
                            {def.roleLabel}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {activeStage.isBossStage ? (
                <div className="flex items-center gap-3 p-3 rounded-2xl bakery-cocoa-pill text-white">
                  <div className="rounded-2xl bg-[#240c09] border-2 border-[#ffd63b] p-1 shrink-0">
                    <EnemyVectorIcon
                      kind="boss"
                      bossWorldId={activeWorld.id}
                      size={56}
                      colorblind={save.settings.colorblindMode}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-candy uppercase tracking-wider text-[#ff88c0]">
                      Chefão do Mundo {activeWorld.id}
                    </div>
                    <div className="font-candy text-base text-[#ffe76b] truncate">
                      {activeWorld.bossName}
                    </div>
                    <div className="text-xs font-display text-[#f5d5b8]">
                      {activeWorld.bossTitle} · {activeWorld.bossMaxHp} HP ·{' '}
                      {activeWorld.bossShellArmor} Casca
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl candy-wafer-card p-2">
                    <div className="text-[10px] font-display font-bold text-[#6c3f31]">Ondas</div>
                    <div className="font-candy-num text-sm text-[#3b1912]">
                      {activeStage.wavesCount}
                    </div>
                  </div>
                  <div className="rounded-xl candy-wafer-card p-2">
                    <div className="text-[10px] font-display font-bold text-[#6c3f31]">Castelo</div>
                    <div className="font-candy-num text-sm text-[#3b1912]">
                      {activeStage.castleMaxHp} HP
                    </div>
                  </div>
                  <div className="rounded-xl candy-wafer-card p-2">
                    <div className="text-[10px] font-display font-bold text-[#6c3f31]">Bônus</div>
                    <div className="font-candy-num text-sm text-[#d97706]">
                      +{activeStage.rewardCoinsBonus}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                data-testid="start-stage-btn"
                disabled={!isStageUnlocked}
                onClick={() => onPlayStage(activeStage.id)}
                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-candy text-base sm:text-lg whitespace-nowrap ${
                  isStageUnlocked
                    ? 'candy-btn-pink cursor-pointer'
                    : 'candy-btn-locked cursor-not-allowed'
                }`}
              >
                {isStageUnlocked ? (
                  <>
                    <Play className="w-5 h-5 fill-current shrink-0" />
                    <span>Iniciar Fase {activeStage.id}</span>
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
      </div>
    </CandyModalShell>
  );
};
