import React from 'react';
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
  X,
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
import type { DifficultyMode, SaveProgressData, StageObjectiveKind } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { EnemyVectorIcon } from './EnemyVectorIcon';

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
  const activeStage = getStageById(selectedStageId);
  const activeWorld = WORLDS.find((w) => w.id === activeStage.worldId) ?? WORLDS[0];
  const worldStages = STAGES.filter((s) => s.worldId === activeWorld.id).sort(
    (a, b) => a.stageInWorld - b.stageInWorld
  );

  const highestOrder = save.highestStageOrderUnlocked ?? 1;
  const isStageUnlocked = activeStage.order <= highestOrder;
  const prevStage = activeStage.order > 1 ? STAGES.find((s) => s.order === activeStage.order - 1) : null;

  const totalCampaignStars = STAGES.reduce((acc, st) => acc + (save.stageStars?.[st.id] ?? 0), 0);
  const maxCampaignStars = STAGES.length * 3;
  const readyMilestone = getReadyStarMilestones(save)[0] ?? null;
  const nextMilestone = getNextStarMilestone(save);
  const activeWorldStars = getWorldStarsSum(save, activeWorld.id);
  const worldMasteryReady = canClaimWorldMastery(save, activeWorld.id);
  const worldMasteryClaimed = Boolean(save.worldMasteryClaimed?.[activeWorld.id]);
  const worldMasteryDef = WORLD_MASTERY_REWARDS[activeWorld.id];
  const challengesCleared = getDifficultyCompletionCount(save);
  const starTargets = getStageStarTargets(activeStage.id, mode);
  const ObjectiveIcon = OBJECTIVE_ICONS[activeStage.objectiveKind];
  const bestStageScore = save.stageBestScores?.[activeStage.id] ?? 0;

  // Build SVG path points across the 3 nodes inside viewBox 0..100 x 0..64
  const p1 = worldStages[0]?.mapNodePos ?? { xPct: 18, yPct: 68 };
  const p2 = worldStages[1]?.mapNodePos ?? { xPct: 50, yPct: 34 };
  const p3 = worldStages[2]?.mapNodePos ?? { xPct: 82, yPct: 58 };
  const trailPath = `M ${p1.xPct} ${p1.yPct * 0.64} Q ${(p1.xPct + p2.xPct) / 2} ${Math.min(p1.yPct, p2.yPct) * 0.45} ${p2.xPct} ${p2.yPct * 0.64} T ${p3.xPct} ${p3.yPct * 0.64}`;

  const handleSelectWorld = (worldId: number) => {
    const stagesInWorld = STAGES.filter((s) => s.worldId === worldId).sort(
      (a, b) => a.stageInWorld - b.stageInWorld
    );
    if (stagesInWorld.length === 0) return;
    // Prefer latest unlocked stage in that world, or first stage if locked
    const unlockedInWorld = stagesInWorld.filter((s) => s.order <= highestOrder);
    const target =
      unlockedInWorld.length > 0
        ? unlockedInWorld[unlockedInWorld.length - 1]
        : stagesInWorld[0];
    onSelectStage(target.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mapa de Mundos e Missões"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/82 p-2 sm:p-4"
    >
      <div
        data-testid="modal-worlds"
        className="w-full max-w-5xl max-h-[calc(100dvh-20px)] sm:max-h-[92dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-3.5 pt-6 pb-3.5 sm:px-6 sm:pt-7 sm:pb-6">
        {/* Modal Header */}
        <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 mb-3.5">
          <div className="min-w-0">
            <h2 className="font-candy text-xl sm:text-3xl leading-tight">
              Mapa de Mundos & Missões
            </h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b]">
              Escolha a fase, conheça os inimigos e cumpra o objetivo primário além da defesa do herói
            </p>
          </div>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ffd63b] border-2 border-[#3b1732] font-display font-bold text-xs sm:text-sm tabular-nums"
              aria-label={`Estrelas da campanha: ${totalCampaignStars} de ${maxCampaignStars}`}
            >
              <Star className="w-4 h-4 fill-[#3b1732] text-[#3b1732]" />
              <span>
                {totalCampaignStars}/{maxCampaignStars}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar mapa"
              className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Top Bar: World Selector Strip + Difficulty Toggle */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 mb-4">
          <div
            className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 flex-1"
            role="tablist"
            aria-label="Mundos"
          >
            {WORLDS.map((w) => {
              const worldStageList = STAGES.filter((s) => s.worldId === w.id);
              const firstOrder = worldStageList[0]?.order ?? 1;
              const worldUnlocked = firstOrder <= highestOrder;
              const worldStarsSum = worldStageList.reduce(
                (acc, st) => acc + (save.stageStars?.[st.id] ?? 0),
                0
              );
              const selected = w.id === activeWorld.id;

              return (
                <button
                  key={w.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`world-tab-${w.id}`}
                  onClick={() => handleSelectWorld(w.id)}
                  className={`flex flex-col items-center justify-center px-1.5 py-2 rounded-xl border-2 text-center transition-colors cursor-pointer min-w-0 ${
                    selected
                      ? 'bg-[#ff4f9a] text-white border-[#3b1732] shadow-[0_3px_0_#3b1732]'
                      : worldUnlocked
                        ? 'bg-white hover:bg-pink-50 text-[#3b1732] border-[#3b1732]'
                        : 'bg-[#eadce6] text-[#6b5364] border-[#9e8597]'
                  }`}
                >
                  <div className="flex items-center gap-1 font-display font-bold text-xs sm:text-sm leading-none">
                    <EnemyVectorIcon
                      kind="boss"
                      bossWorldId={w.id}
                      size={22}
                      locked={!worldUnlocked}
                      colorblind={save.settings.colorblindMode}
                    />
                    {!worldUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                    <span>M{w.id}</span>
                  </div>
                  <span className="text-[10px] font-semibold truncate w-full mt-0.5 opacity-95 hidden sm:block">
                    {w.name.split(' ')[0]}
                  </span>
                  <span className="text-[10px] font-bold tabular-nums opacity-90 mt-0.5">
                    ★ {worldStarsSum}/9
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:inline-flex items-center gap-1 p-1 bg-[#f2e2d5] rounded-2xl border-2 border-[#d4b69e] shrink-0">
            {(
              [
                { id: 'sweet', label: 'Doce' },
                { id: 'bitter', label: 'Amargo ×1.35' },
                { id: 'acidic', label: 'Ácido ×1.75' },
                { id: 'nightmare', label: 'Pesadelo ×2.25' },
              ] as const
            ).map(({ id, label }) => {
              const cfg = BALANCE.DIFFICULTY[id];
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`worldmap-difficulty-${id}`}
                  onClick={() => onSelectMode(id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'text-white shadow' : 'text-[#5b324e] hover:bg-white/60'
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
          className="mb-3.5 rounded-2xl border-2 border-[#3b1732] bg-[#fffbeb] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Gift className="w-5 h-5 text-[#d97706] shrink-0" />
            <div className="text-xs leading-snug min-w-0">
              {readyMilestone ? (
                <span className="font-bold text-[#92400e]">
                  Baú {readyMilestone.starsRequired}★ desbloqueado: {readyMilestone.title}! (+{readyMilestone.rewardCoins} Moedas · +{readyMilestone.rewardCrystals} {readyMilestone.rewardCrystals === 1 ? 'Cristal' : 'Cristais'})
                </span>
              ) : nextMilestone ? (
                <span className="font-semibold text-[#78350f]">
                  Próximo Baú de Estrelas: <strong className="tabular-nums">{totalCampaignStars}/{nextMilestone.starsRequired}★</strong> — {nextMilestone.title} (+{nextMilestone.rewardCrystals} {nextMilestone.rewardCrystals === 1 ? 'Cristal' : 'Cristais'})
                </span>
              ) : (
                <span className="font-bold text-[#166534]">
                  Todos os Baús de Estrelas conquistados ({totalCampaignStars}/54★)!
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <span className="text-[11px] font-bold text-[#6b3e5b] bg-white px-2.5 py-1 rounded-xl border border-[#e6d1c3] tabular-nums">
              Desafios: {challengesCleared}/72
            </span>
            {readyMilestone && (
              <button
                type="button"
                data-testid="claim-star-milestone-btn"
                onClick={() => onClaimStarMilestone(readyMilestone.id)}
                className="px-3 py-1.5 rounded-xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-bold text-xs border-2 border-[#3b1732] shadow-[0_2px_0_#3b1732] cursor-pointer whitespace-nowrap"
              >
                Resgatar Baú {readyMilestone.starsRequired}★
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Interactive Map + Stage Briefing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* LEFT: Biome Stage Trail Map */}
          <div className="lg:col-span-7 flex flex-col justify-between bg-white rounded-2xl border-3 border-[#3b1732] overflow-hidden">
            {/* Biome Map Stage Canvas */}
            <div
              className="relative flex-1 w-full min-h-[290px] sm:min-h-[400px] overflow-hidden border-b-3 border-[#3b1732]"
              style={{
                background: `linear-gradient(180deg, ${activeWorld.skyTop} 0%, ${activeWorld.skyBottom} 74%, ${activeWorld.groundColor} 100%)`,
              }}
            >
              {/* Decorative Biome Scenery SVG */}
              <svg
                viewBox="0 0 100 64"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {/* Soft clouds */}
                <circle cx="16" cy="11" r="6" fill={activeWorld.cloudColor} opacity="0.55" />
                <circle cx="22" cy="12" r="4.5" fill={activeWorld.cloudColor} opacity="0.55" />
                <circle cx="72" cy="10" r="6.5" fill={activeWorld.cloudColor} opacity="0.5" />
                <circle cx="78" cy="11.5" r="4.5" fill={activeWorld.cloudColor} opacity="0.5" />

                {/* Crystal / Confectionery landmarks */}
                <polygon
                  points="8,52 13,34 18,52"
                  fill={activeWorld.crystalColor}
                  opacity="0.28"
                />
                <polygon
                  points="85,54 91,31 97,54"
                  fill={activeWorld.crystalColor}
                  opacity="0.32"
                />

                {/* Rolling caramel/syrup horizon */}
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

                {/* Caramel Trail connecting Stage X-1 -> X-2 -> X-3 */}
                <path
                  d={trailPath}
                  fill="none"
                  stroke="#3b1732"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d={trailPath}
                  fill="none"
                  stroke="#f5c06d"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="3 2.5"
                />
              </svg>

              {/* Top-left World Banner inside Map */}
              <div className="relative z-10 inline-flex items-center gap-2 m-3 px-3 py-1.5 rounded-xl bg-white/92 border-2 border-[#3b1732] shadow-sm">
                <span className="font-display font-bold text-xs sm:text-sm text-[#ff4f9a]">
                  Mundo {activeWorld.id}
                </span>
                <span aria-hidden="true" className="text-[#cbb6c5]">·</span>
                <span className="font-display font-bold text-xs sm:text-sm text-[#3b1732]">
                  {activeWorld.name}
                </span>
              </div>

              {/* Interactive Numbered Stage Nodes */}
              {worldStages.map((st) => {
                const stUnlocked = st.order <= highestOrder;
                const stStars = save.stageStars?.[st.id] ?? 0;
                const isSelected = st.id === activeStage.id;
                const clampedXPct = Math.max(18, Math.min(79, st.mapNodePos.xPct));

                return (
                  <button
                    key={st.id}
                    type="button"
                    data-testid={`stage-node-${st.id}`}
                    aria-label={`Fase ${st.id}: ${st.name}${st.isBossStage ? ' (Chefe)' : ''}${
                      !stUnlocked ? ' (Bloqueada)' : ''
                    }`}
                    onClick={() => onSelectStage(st.id)}
                    style={{
                      left: `${clampedXPct}%`,
                      top: `${st.mapNodePos.yPct}%`,
                    }}
                    className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer focus:outline-none ${
                      isSelected ? 'scale-105' : 'hover:scale-105'
                    } transition-transform`}
                  >
                    {/* Node Circle / Boss Crest */}
                    <div className="relative">
                      {st.isBossStage && (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#ffd63b] border-2 border-[#3b1732] rounded-lg px-1 py-0.5 shadow-sm">
                          <Crown className="w-3.5 h-3.5 text-[#3b1732]" />
                        </div>
                      )}
                      <div
                        className={`w-12 h-12 sm:w-15 sm:h-15 rounded-2xl border-3 border-[#3b1732] flex flex-col items-center justify-center font-display font-bold shadow-[0_4px_0_#3b1732] ${
                          isSelected
                            ? 'bg-[#ff4f9a] text-white ring-4 ring-[#ffd63b]'
                            : stUnlocked
                              ? st.isBossStage
                                ? 'bg-[#ffe4e6] text-[#3b1732]'
                                : 'bg-[#ffd63b] text-[#3b1732]'
                              : 'bg-[#e7d6e2] text-[#4c3446]'
                        }`}
                      >
                        <span className="text-xs sm:text-base leading-none tabular-nums inline-flex items-center gap-0.5">
                          {!stUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                          {st.id}
                        </span>
                        <span className="text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider opacity-85 mt-0.5">
                          {st.isBossStage ? 'Chefe' : `${st.wavesCount} Ondas`}
                        </span>
                      </div>
                    </div>

                    {/* Stage Label + Stars + Mini Enemy Icons */}
                    <div
                      className={`mt-1.5 px-1.5 sm:px-2 py-1 rounded-xl border-2 border-[#3b1732] shadow-sm text-center max-w-[112px] sm:max-w-[154px] ${
                        isSelected ? 'bg-[#3b1732] text-white' : 'bg-white/95 text-[#3b1732]'
                      }`}
                    >
                      <div className="text-[9.5px] sm:text-[11px] font-bold leading-tight truncate">
                        {st.name}
                      </div>
                      <div className="flex items-center justify-center gap-1 mt-0.5">
                        <div className="flex items-center gap-0.5" aria-label={`${stStars} de 3 estrelas`}>
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                                s <= stStars
                                  ? 'fill-[#f59e0b] text-[#f59e0b]'
                                  : isSelected
                                    ? 'text-pink-200/35'
                                    : 'text-[#cbb6c5]'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center -space-x-1" aria-hidden="true">
                          {st.enemyKinds.slice(0, 3).map((ek) => (
                            <EnemyVectorIcon
                              key={ek}
                              kind={ek}
                              size={15}
                              colorblind={save.settings.colorblindMode}
                            />
                          ))}
                          {st.isBossStage && (
                            <EnemyVectorIcon
                              kind="boss"
                              bossWorldId={activeWorld.id}
                              size={16}
                              colorblind={save.settings.colorblindMode}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Map Legend & Biome Summary + 9★ World Mastery Chest */}
            <div className="p-3 sm:p-4 bg-[#fff9f3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5b324e]">
              <p className="font-medium leading-snug">{activeWorld.subtitle}</p>
              <div className="flex flex-wrap items-center gap-2 shrink-0 font-bold text-[#3b1732] tabular-nums">
                {worldMasteryReady && worldMasteryDef ? (
                  <button
                    type="button"
                    data-testid="claim-world-mastery-btn"
                    onClick={() => onClaimWorldMastery(activeWorld.id)}
                    className="px-2.5 py-1 rounded-xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] border-2 border-[#3b1732] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Resgatar Maestria 9★ (+{worldMasteryDef.rewardCoins}M · +{worldMasteryDef.rewardCrystals}C)
                  </button>
                ) : worldMasteryClaimed ? (
                  <span className="px-2 py-0.5 rounded-lg bg-[#dcfce7] text-[#166534] border border-[#86efac]">
                    Maestria 9★ Resgatada
                  </span>
                ) : (
                  <span>Maestria M{activeWorld.id}: {activeWorldStars}/9★</span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Selected Stage Mission Briefing, Enemies & Boss */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3 bg-white rounded-2xl border-3 border-[#3b1732] p-4 sm:p-5">
            <div className="space-y-3">
              {/* Stage Header */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#ff4f9a]">
                    Fase {activeStage.id} · {OBJECTIVE_BADGE_LABELS[activeStage.objectiveKind]}
                  </span>
                  <span className="text-xs font-bold text-[#6b3e5b] tabular-nums">
                    Recorde: {bestStageScore}
                  </span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold leading-tight">
                  {activeStage.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#5b324e] mt-0.5">{activeStage.subtitle}</p>
              </div>

              {/* Primary Objective Card */}
              <div className="rounded-2xl bg-[#fff4f8] border-2 border-[#3b1732] p-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#ff4f9a] text-white border-2 border-[#3b1732] flex items-center justify-center shrink-0">
                    <ObjectiveIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#9d174d]">
                      Objetivo Primário
                    </div>
                    <div className="font-display font-bold text-sm sm:text-base text-[#3b1732]">
                      {activeStage.objectiveTitle}
                    </div>
                    <p className="text-xs text-[#5b324e] mt-0.5 leading-snug">
                      {activeStage.objectiveDescription}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-[#f2c4d7] flex items-center gap-1.5 text-[11px] font-semibold text-[#6b3e5b]">
                  <Castle className="w-3.5 h-3.5 text-[#ff4f9a] shrink-0" />
                  <span>
                    Defesa dupla: defenda o Herói e o Castelo de Açúcar ({activeStage.castleMaxHp} integridade).
                  </span>
                </div>
              </div>

              {/* 3-Star Criteria Preview & 4-Difficulty Badges */}
              <div className="rounded-2xl bg-[#fffaf5] border-2 border-[#e6d1c3] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#6b3e5b]">
                  <span>Estrelas ({BALANCE.DIFFICULTY[mode].shortLabel})</span>
                  <span>Modos desta Fase</span>
                </div>
                <div className="text-[11px] text-[#3b1732] space-y-0.5 leading-snug">
                  <div><strong>★1:</strong> Concluir {activeStage.objectiveTitle}</div>
                  <div><strong>★2:</strong> {starTargets.star2Label}</div>
                  <div><strong>★3:</strong> {starTargets.star3Label}</div>
                </div>
                <div className="grid grid-cols-4 gap-1 pt-1 border-t border-[#e6d1c3]">
                  {(['sweet', 'bitter', 'acidic', 'nightmare'] as const).map((dm) => {
                    const earned = save.stageDifficultyStars?.[`${activeStage.id}:${dm}`] ?? 0;
                    const cfg = BALANCE.DIFFICULTY[dm];
                    return (
                      <div
                        key={dm}
                        className="rounded-lg bg-white border border-[#e6d1c3] px-1.5 py-1 text-center"
                      >
                        <div className="text-[9.5px] font-bold truncate" style={{ color: cfg.badgeColor }}>
                          {cfg.shortLabel}
                        </div>
                        <div className="text-[10.5px] font-extrabold text-[#3b1732] tabular-nums">
                          {earned}/3★
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Enemy Roster for Selected Stage */}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#6b3e5b] mb-2">
                  Inimigos desta Fase ({activeStage.enemyKinds.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                  {activeStage.enemyKinds.map((kind) => {
                    const def = ENEMIES[kind];
                    return (
                      <div
                        key={kind}
                        className="flex items-center gap-2.5 p-2 rounded-xl bg-[#fffaf5] border-2 border-[#e6d1c3]"
                      >
                        <div className="rounded-xl bg-[#fff0f6] border border-[#f2c4d7] p-1 shrink-0">
                          <EnemyVectorIcon
                            kind={kind}
                            size={40}
                            colorblind={save.settings.colorblindMode}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs sm:text-sm text-[#3b1732] truncate">
                            {def.name}
                          </div>
                          <div className="text-[11px] font-semibold text-[#6b3e5b] truncate">
                            {def.roleLabel}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Stage Boss Preview OR Mission Stats */}
              {activeStage.isBossStage ? (
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#fdf2f8] border-2 border-[#3b1732]">
                  <div className="rounded-2xl bg-[#240d1e] border-2 border-[#3b1732] p-1 shrink-0">
                    <EnemyVectorIcon
                      kind="boss"
                      bossWorldId={activeWorld.id}
                      size={60}
                      colorblind={save.settings.colorblindMode}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#be185d]">
                      Chefão do Mundo {activeWorld.id}
                    </div>
                    <div className="font-display font-bold text-base text-[#3b1732] truncate">
                      {activeWorld.bossName}
                    </div>
                    <div className="text-xs text-[#6b3e5b]">
                      {activeWorld.bossTitle} · {activeWorld.bossMaxHp} HP · {activeWorld.bossShellArmor} Casca
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[#fffaf5] border-2 border-[#e6d1c3] p-2">
                    <div className="text-[10px] font-semibold text-[#6b3e5b]">Ondas</div>
                    <div className="font-display font-bold text-sm tabular-nums">
                      {activeStage.wavesCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#fffaf5] border-2 border-[#e6d1c3] p-2">
                    <div className="text-[10px] font-semibold text-[#6b3e5b]">Castelo</div>
                    <div className="font-display font-bold text-sm tabular-nums">
                      {activeStage.castleMaxHp} HP
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#fffaf5] border-2 border-[#e6d1c3] p-2">
                    <div className="text-[10px] font-semibold text-[#6b3e5b]">Bônus</div>
                    <div className="font-display font-bold text-sm text-[#d97706] tabular-nums">
                      +{activeStage.rewardCoinsBonus}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Play Action Footer */}
            <div className="pt-2">
              <button
                type="button"
                data-testid="start-stage-btn"
                disabled={!isStageUnlocked}
                onClick={() => onPlayStage(activeStage.id)}
                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl font-display font-bold text-base border-3 border-[#3b1732] whitespace-nowrap ${
                  isStageUnlocked
                    ? 'bg-[#ff4f9a] hover:bg-[#ff68a8] text-white shadow-[0_4px_0_#3b1732] cursor-pointer active:translate-y-0.5'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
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
      </div>
    </div>
  );
};
