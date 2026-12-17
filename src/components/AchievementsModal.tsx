import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Crown,
  Gift,
  Lock,
  Sparkles,
  Stamp,
  Trophy,
  X,
} from 'lucide-react';
import { BALANCE } from '../game/balance';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_TRACKS,
  GLOBAL_LEADERBOARD_SEED,
  SHOP_ITEMS,
} from '../game/catalog';
import {
  canClaimDailyReward,
  getAchievementProgress,
  getAchievementRewardLabels,
  getActiveMissionsForSave,
  getReadyAchievementsToClaim,
  getTrackMuralState,
} from '../game/progression';
import type {
  AchievementDef,
  AchievementTier,
  AchievementTrackId,
  SaveProgressData,
} from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { CandyVectorIcon } from './CandyVectorIcon';

interface AchievementsModalProps {
  save: SaveProgressData;
  onClaimAchievement: (achievementId: string) => void;
  onClaimMission: (missionId: string) => void;
  onClaimDaily: () => void;
  onClose: () => void;
}

const TIER_LABEL: Record<AchievementTier, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
  diamante: 'Diamante',
};

const TIER_BADGE_STYLE: Record<AchievementTier, string> = {
  bronze: 'bg-[#fef3c7] text-[#92400e] border-[#d97706]/50',
  prata: 'bg-[#f1f5f9] text-[#334155] border-[#64748b]/50',
  ouro: 'bg-[#fef08a] text-[#854d0e] border-[#ca8a04]',
  diamante: 'bg-[#e0f2fe] text-[#075985] border-[#0284c7]',
};

function getTeaserHint(ach: AchievementDef): string {
  if (ach.rewardSkinId) return 'Recompensa final inclui Visual Exclusivo de Canhão';
  if (ach.rewardCandyId) return 'Recompensa inclui Novo Doce Especial no Arsenal';
  if (ach.rewardEvoNode) return 'Recompensa inclui Melhoria Permanente do Herói';
  if (ach.rewardBoosts) return 'Recompensa inclui Ferramentas de Batalha e Cristais';
  return 'Recompensa inclui Moedas de Açúcar e Cristais';
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  onClaimAchievement,
  onClaimMission,
  onClaimDaily,
  onClose,
}) => {
  const readyList = useMemo(() => getReadyAchievementsToClaim(save), [save]);
  const [tab, setTab] = useState<'achievements' | 'missions' | 'ranking'>('achievements');
  const [selectedTrack, setSelectedTrack] = useState<AchievementTrackId>(
    () => readyList[0]?.track ?? ACHIEVEMENT_TRACKS[0].id
  );
  const [justStampedId, setJustStampedId] = useState<string | null>(null);

  const claimedCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => Boolean(save.achievementsClaimed?.[a.id])).length,
    [save.achievementsClaimed]
  );
  const overallPct = Math.round((claimedCount / Math.max(1, ACHIEVEMENTS.length)) * 100);

  const dailyAvailable = canClaimDailyReward(save);
  const activeMissions = getActiveMissionsForSave(save);

  const trackDef = ACHIEVEMENT_TRACKS.find((t) => t.id === selectedTrack) ?? ACHIEVEMENT_TRACKS[0];
  const muralState = getTrackMuralState(save, selectedTrack);
  const active = muralState.active;
  const activeProg = active ? getAchievementProgress(save, active.id) : null;
  const activeReady = Boolean(active && save.achievementsUnlocked[active.id]);
  const activePct = activeProg
    ? Math.round((activeProg.current / Math.max(1, activeProg.target)) * 100)
    : 100;

  const combinedLeaderboard = [...GLOBAL_LEADERBOARD_SEED, ...save.localHighScores]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((e, idx) => ({ ...e, rank: idx + 1 }));

  const handleStamp = (achievementId: string) => {
    setJustStampedId(achievementId);
    onClaimAchievement(achievementId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mural de Conquistas, Missões e Ranking"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-achievements"
        className="w-full max-w-4xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="caramel" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl">Mural da Confeitaria</h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] tabular-nums">
              Selos carimbados: {claimedCount}/{ACHIEVEMENTS.length} ({overallPct}%) · Sequência de login:{' '}
              {save.loginStreak} {save.loginStreak === 1 ? 'dia' : 'dias'}
            </p>
          </div>
          <button
            type="button"
            data-testid="close-achievements-btn"
            onClick={onClose}
            aria-label="Fechar mural"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="flex flex-wrap sm:inline-flex items-center gap-1.5 p-1.5 bg-[#f2e2d5] rounded-2xl border-2 border-[#d4b69e] mb-4 w-full sm:w-auto">
          <button
            type="button"
            data-testid="tab-achievements"
            onClick={() => setTab('achievements')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
              tab === 'achievements' ? 'bg-[#ff4f9a] text-white' : 'text-[#5b324e]'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              Mural ({claimedCount}/{ACHIEVEMENTS.length})
            </span>
            {readyList.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-[#ffd63b] text-[#3b1732] text-[10px] font-extrabold tabular-nums">
                {readyList.length}
              </span>
            )}
          </button>
          <button
            type="button"
            data-testid="tab-missions"
            onClick={() => setTab('missions')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
              tab === 'missions' ? 'bg-[#ff4f9a] text-white' : 'text-[#5b324e]'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Missões & Diária</span>
          </button>
          <button
            type="button"
            data-testid="tab-ranking"
            onClick={() => setTab('ranking')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer ${
              tab === 'ranking' ? 'bg-[#ff4f9a] text-white' : 'text-[#5b324e]'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Ranking</span>
          </button>
        </div>

        {tab === 'achievements' && (
          <div className="space-y-4">
            {/* Overall Mural Progress + Ready Alert */}
            <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#6b3e5b] mb-1.5">
                  <span>Progresso Geral do Livro de Selos</span>
                  <span className="tabular-nums text-[#3b1732]">
                    {claimedCount}/{ACHIEVEMENTS.length} carimbados
                  </span>
                </div>
                <div className="h-2.5 bg-[#f2e2d5] rounded-full overflow-hidden border border-[#d4b69e]">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff5ca8] via-[#ffb830] to-[#45d9b8] transition-all duration-300"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>
              </div>

              {readyList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTrack(readyList[0].track)}
                  className="px-3.5 py-2 rounded-xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-bold text-xs border-2 border-[#3b1732] shadow-[0_2px_0_#3b1732] flex items-center justify-center gap-1.5 cursor-pointer shrink-0 tabular-nums"
                >
                  <Stamp className="w-4 h-4 shrink-0" />
                  <span>
                    {readyList.length === 1
                      ? '1 selo pronto para carimbar'
                      : `${readyList.length} selos prontos para carimbar`}
                  </span>
                </button>
              )}
            </div>

            {/* 5 Sequential Track Tabs */}
            <div
              className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              role="tablist"
              aria-label="Trilhas do Mural de Conquistas"
            >
              {ACHIEVEMENT_TRACKS.map((track, idx) => {
                const state = getTrackMuralState(save, track.id);
                const selected = selectedTrack === track.id;
                const doneAll = state.claimed.length === state.totalCount;
                const spanFullMobile = idx === ACHIEVEMENT_TRACKS.length - 1 && ACHIEVEMENT_TRACKS.length % 2 === 1;
                return (
                  <button
                    key={track.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    data-testid={`mural-track-${track.id}`}
                    onClick={() => setSelectedTrack(track.id)}
                    className={`relative rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-h-[72px] ${
                      spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      selected
                        ? 'bg-[#3b1732] text-white border-[#3b1732] shadow-[0_3px_0_#ff4f9a]'
                        : 'bg-white hover:bg-[#fff2e6] text-[#3b1732] border-[#3b1732]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 w-full">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/20"
                        style={{ backgroundColor: track.accentColor }}
                        aria-hidden="true"
                      />
                      <span
                        className={`text-[11px] font-extrabold tabular-nums ${
                          selected ? 'text-[#ffd63b]' : 'text-[#6b3e5b]'
                        }`}
                      >
                        {state.claimed.length}/{state.totalCount}
                      </span>
                    </div>
                    <div className="font-display font-bold text-xs sm:text-[13px] leading-tight">
                      {track.title}
                    </div>
                    {state.readyCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#b45309] bg-[#fef08a] px-1.5 py-0.5 rounded-md w-fit">
                        <Stamp className="w-3 h-3" />
                        <span>Carimbar!</span>
                      </span>
                    )}
                    {doneAll && state.readyCount === 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#166534] bg-[#dcfce7] px-1.5 py-0.5 rounded-md w-fit">
                        <Crown className="w-3 h-3" />
                        <span>Completa</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Framed Recipe Board for Selected Track */}
            <div
              data-testid="mural-track-board"
              className="rounded-3xl border-3 border-[#3b1732] bg-[#fcf0e1] p-4 sm:p-5 space-y-4 shadow-inner"
            >
              {/* Track Header + Sequential Medallion Trail (Steps 1..9) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#3b1732]/15 pb-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#3b1732] shrink-0"
                      style={{ backgroundColor: trackDef.accentColor }}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-lg sm:text-xl font-bold">{trackDef.title}</h3>
                  </div>
                  <p className="text-xs text-[#5b324e] mt-0.5">{trackDef.subtitle}</p>
                </div>

                {/* 9-Step Medallion Progression Trail */}
                <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap" aria-label="Sequência de etapas da trilha">
                  {Array.from({ length: muralState.totalCount }, (_, i) => {
                    const stepNum = i + 1;
                    const claimedCountInTrack = muralState.claimed.length;
                    const isStamped = stepNum <= claimedCountInTrack;
                    const isCurrent = stepNum === claimedCountInTrack + 1;
                    const isNextTease = stepNum === claimedCountInTrack + 2;
                    return (
                      <div
                        key={stepNum}
                        title={
                          isStamped
                            ? `Etapa ${stepNum}: Carimbada`
                            : isCurrent
                              ? `Etapa ${stepNum}: Em andamento`
                              : isNextTease
                                ? `Etapa ${stepNum}: Próxima receita`
                                : `Etapa ${stepNum}: Selada`
                        }
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center text-[10px] sm:text-[11px] font-extrabold tabular-nums transition-all ${
                          isStamped
                            ? 'bg-[#4ade80] border-[#3b1732] text-[#052e16]'
                            : isCurrent
                              ? activeReady
                                ? 'bg-[#ff4f9a] border-[#3b1732] text-white ring-2 ring-[#ffd63b]'
                                : 'bg-white border-[#ff4f9a] text-[#ff4f9a]'
                              : isNextTease
                                ? 'bg-[#f5e1cc] border-[#a87f5a] text-[#6b3e5b]'
                                : 'bg-[#e7d4be] border-[#c4a78b] text-[#8d6b4f]'
                        }`}
                      >
                        {isStamped ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : stepNum}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 1. ACTIVE REVEALED GOAL CARD */}
              {active ? (
                <div
                  key={active.id}
                  data-testid="mural-active-card"
                  className={`rounded-2xl border-3 p-4 sm:p-5 transition-all ${
                    activeReady
                      ? 'bg-[#fffbeb] border-[#d97706] shadow-[0_5px_0_#d97706]'
                      : 'bg-white border-[#3b1732] shadow-[0_4px_0_#3b1732]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-[#3b1732] text-white tabular-nums">
                        Etapa {active.orderInTrack} de {muralState.totalCount}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${
                          TIER_BADGE_STYLE[active.tier]
                        }`}
                      >
                        {TIER_LABEL[active.tier]}
                      </span>
                      {active.secret && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#f3e8ff] text-[#6b21a8] border border-[#c084fc]">
                          Receita Especial
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-extrabold tabular-nums text-[#6b3e5b]">
                      {activeReady ? 'Pronta para carimbar!' : `${activeProg?.current ?? 0}/${activeProg?.target ?? active.target}`}
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-center gap-3">
                        {active.rewardCandyId && (
                          <div className="w-14 h-14 rounded-2xl bg-[#fff5f8] border-2 border-[#f2c4d7] flex items-center justify-center shrink-0">
                            <CandyVectorIcon
                              candyId={active.rewardCandyId}
                              size={44}
                              colorblind={save.settings.colorblindMode}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-display text-xl font-bold text-[#3b1732] leading-tight">
                            {active.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-[#5b324e] mt-0.5">{active.description}</p>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-3 bg-[#f2e2d5] rounded-full overflow-hidden border border-[#d4b69e]">
                          <div
                            className={`h-full transition-all duration-300 ${
                              activeReady ? 'bg-[#eab308]' : 'bg-[#ff4f9a]'
                            }`}
                            style={{ width: `${activeReady ? 100 : activePct}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#3b1732] tabular-nums shrink-0">
                          {activeReady ? 100 : activePct}%
                        </span>
                      </div>

                      {/* Equivalent Multi-Pillar Rewards Preview */}
                      <div className="pt-1">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#6b3e5b] mb-1.5 flex items-center gap-1">
                          <Gift className="w-3.5 h-3.5 text-[#ff4f9a]" />
                          <span>Prêmios desta Etapa</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {getAchievementRewardLabels(active).map((label) => (
                            <span
                              key={label}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#fff5f8] border border-[#f2c4d7] text-xs font-bold text-[#3b1732]"
                            >
                              <Sparkles className="w-3 h-3 text-[#f59e0b] shrink-0" />
                              <span>{label}</span>
                            </span>
                          ))}
                          {active.rewardSkinId && (
                            <span
                              className="w-4 h-4 rounded-full border-2 border-[#3b1732] inline-block"
                              style={{
                                backgroundColor:
                                  SHOP_ITEMS.find((s) => s.targetId === active.rewardSkinId)?.accentColor ??
                                  '#fbbf24',
                              }}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action CTA */}
                    <div className="shrink-0 flex flex-col items-stretch sm:items-end justify-center">
                      {activeReady ? (
                        <button
                          type="button"
                          data-testid={`claim-achievement-${active.id}`}
                          onClick={() => handleStamp(active.id)}
                          className="px-5 py-3 rounded-2xl bg-[#ffd63b] hover:bg-[#ffe169] active:translate-y-0.5 text-[#3b1732] font-display font-bold text-sm sm:text-base border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <Stamp className="w-5 h-5 shrink-0" />
                          <span>Carimbar & Resgatar</span>
                        </button>
                      ) : (
                        <div className="px-4 py-2.5 rounded-xl bg-[#f7ebe0] border-2 border-[#d4b69e] text-xs font-bold text-[#6b3e5b] text-center tabular-nums">
                          Faltam {Math.max(0, (activeProg?.target ?? active.target) - (activeProg?.current ?? 0))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-3 border-[#16a34a] bg-[#f0fdf4] p-5 text-center space-y-1.5">
                  <Crown className="w-8 h-8 text-[#eab308] mx-auto" />
                  <h4 className="font-display text-xl font-bold text-[#166534]">
                    Trilha {trackDef.title} Completa!
                  </h4>
                  <p className="text-xs sm:text-sm text-[#15803d]">
                    Todos os {muralState.totalCount} selos desta coleção foram carimbados e seus prêmios conquistados.
                  </p>
                </div>
              )}

              {/* 2. NEXT STEP TEASER (Partially Veiled) */}
              {muralState.nextTeaser && (
                <div
                  data-testid="mural-next-teaser"
                  className="rounded-2xl border-2 border-dashed border-[#a87f5a] bg-[#f7e7d4]/80 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#e7cfb4] border-2 border-[#a87f5a] flex items-center justify-center shrink-0 text-[#6b3e5b]">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8d5b34] tabular-nums">
                        Próxima Receita · Etapa {muralState.nextTeaser.orderInTrack} ({TIER_LABEL[muralState.nextTeaser.tier]})
                      </div>
                      <div className="font-display font-bold text-sm sm:text-base text-[#5b324e]">
                        Carimbe a etapa atual para revelar esta receita
                      </div>
                      <p className="text-xs text-[#6b3e5b]">{getTeaserHint(muralState.nextTeaser)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. SEALED MYSTERY MEDALLIONS (Remaining future steps) */}
              {muralState.mysteryList.length > 0 && (
                <div className="rounded-2xl border border-[#d4b69e] bg-[#f3e1cc]/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#6b3e5b]">
                    Receitas Seladas no Pergaminho:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {muralState.mysteryList.map((m) => (
                      <span
                        key={m.id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#e6cfb5] text-[#6b3e5b] text-[11px] font-bold border border-[#c4a78b] tabular-nums"
                      >
                        <Lock className="w-3 h-3" />
                        <span>Etapa {m.orderInTrack}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. STAMPED / CLAIMED HISTORY FOR THIS TRACK */}
              {muralState.claimed.length > 0 && (
                <div className="pt-1 space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h4 className="font-display font-bold text-sm sm:text-base text-[#3b1732] tabular-nums">
                      Selos Carimbados ({muralState.claimed.length})
                    </h4>
                    <span className="text-[11px] font-semibold text-[#6b3e5b]">
                      Recompensas já creditadas na sua conta
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {muralState.claimed.map((ach) => {
                      const freshlyStamped = justStampedId === ach.id;
                      return (
                        <div
                          key={ach.id}
                          className={`rounded-2xl border-2 p-3 flex items-start justify-between gap-3 bg-[#fefce8] ${
                            freshlyStamped ? 'border-[#ff4f9a] shadow-md' : 'border-[#eab308]/80'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400e] tabular-nums">
                              Etapa {ach.orderInTrack} · {TIER_LABEL[ach.tier]}
                            </div>
                            <h5 className="font-display font-bold text-sm sm:text-base text-[#3b1732] leading-tight">
                              {ach.title}
                            </h5>
                            <p className="text-[11px] text-[#5b324e] mt-0.5">{ach.description}</p>
                            <div className="text-[11px] font-bold text-[#9a6700] mt-1">
                              {getAchievementRewardLabels(ach).join(' · ')}
                            </div>
                          </div>
                          <div
                            className="w-8 h-8 rounded-full bg-[#ffd63b] border-2 border-[#3b1732] text-[#3b1732] flex items-center justify-center shrink-0"
                            aria-label="Selo Carimbado"
                          >
                            <Check className="w-4 h-4" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'missions' && (
          <div className="space-y-5">
            {/* 7-Day Login Streak Calendar */}
            <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base sm:text-lg">Calendário de Login Doce</h3>
                  <p className="text-xs text-[#6b3e5b]">Entre diariamente para ganhar Moedas e Cristais</p>
                </div>
                <button
                  type="button"
                  disabled={!dailyAvailable}
                  onClick={onClaimDaily}
                  className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm border-2 border-[#3b1732] whitespace-nowrap shrink-0 ${
                    dailyAvailable
                      ? 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {dailyAvailable ? 'Resgatar Hoje' : 'Resgatado Hoje'}
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const done = day <= save.loginStreak && !dailyAvailable ? true : day < save.loginStreak;
                  const crystals = day === 7 ? 2 : day >= 4 ? 1 : 0;
                  return (
                    <div
                      key={day}
                      className={`rounded-xl border-2 p-2 text-center text-xs font-bold tabular-nums ${
                        done ? 'bg-[#dcfce7] border-[#16a34a] text-[#166534]' : 'bg-[#fff5f8] border-[#f2c4d7]'
                      }`}
                    >
                      <div>Dia {day}</div>
                      <div className="text-[11px] mt-0.5">{60 + day * 25}M</div>
                      {crystals > 0 && (
                        <div className="text-[10px] text-[#b45309] font-extrabold">+{crystals}C</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Rotating Missions List */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h3 className="font-display font-bold text-base">Desafios Ativos</h3>
                <span className="text-xs font-semibold text-[#6b3e5b]">
                  4 missões diárias rotativas · 1 épica semanal
                </span>
              </div>
              {activeMissions.map((m) => {
                const prog = Math.min(m.target, save.missionProgress[m.id] ?? 0);
                const claimed = Boolean(save.missionsClaimed[m.id]);
                const ready = prog >= m.target && !claimed;

                return (
                  <div
                    key={m.id}
                    className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[#ff4f9a]">
                        {m.isWeekly ? 'Missão Semanal Épica' : 'Missão Diária'}
                      </div>
                      <h4 className="font-display font-bold text-base break-words">{m.title}</h4>
                      <div className="mt-1.5 flex items-center gap-3">
                        <div className="flex-1 h-2.5 bg-[#f2e2d5] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#45d9b8]"
                            style={{ width: `${Math.round((prog / m.target) * 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums shrink-0">
                          {prog}/{m.target}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onClaimMission(m.id)}
                      className={`w-full sm:w-auto px-4 py-2 rounded-xl font-bold text-xs border-2 border-[#3b1732] text-center shrink-0 tabular-nums ${
                        claimed
                          ? 'bg-[#dcfce7] text-[#166534]'
                          : ready
                            ? 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {claimed
                        ? 'Resgatada'
                        : m.rewardCrystals
                          ? `Resgatar (${m.rewardCoins}M + ${m.rewardCrystals}C)`
                          : `Resgatar (${m.rewardCoins}M)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'ranking' && (
          <div className="bg-white rounded-2xl border-2 border-[#3b1732] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f2e2d5] text-[#3b1732] font-bold">
                  <tr>
                    <th className="py-2.5 px-2 sm:py-3 sm:px-4">#</th>
                    <th className="py-2.5 px-2 sm:py-3 sm:px-4">Confeiteiro</th>
                    <th className="py-2.5 px-1.5 sm:py-3 sm:px-4">Mundo</th>
                    <th className="py-2.5 px-1.5 sm:py-3 sm:px-4">Modo</th>
                    <th className="py-2.5 px-2 sm:py-3 sm:px-4 text-right">Pontos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3b1732]/10">
                  {combinedLeaderboard.map((entry, idx) => (
                    <tr
                      key={`${entry.name}-${idx}`}
                      className={entry.isPlayer ? 'bg-[#fff0f6] font-bold' : ''}
                    >
                      <td className="py-2 px-2 sm:py-2.5 sm:px-4 tabular-nums">{entry.rank}</td>
                      <td className="py-2 px-2 sm:py-2.5 sm:px-4 max-w-[115px] sm:max-w-none truncate">{entry.name}</td>
                      <td className="py-2 px-1.5 sm:py-2.5 sm:px-4 tabular-nums whitespace-nowrap">M{entry.world}</td>
                      <td className="py-2 px-1.5 sm:py-2.5 sm:px-4 whitespace-nowrap">
                        {BALANCE.DIFFICULTY[entry.mode]?.shortLabel ?? 'Doce'}
                      </td>
                      <td className="py-2 px-2 sm:py-2.5 sm:px-4 text-right font-mono-num font-bold whitespace-nowrap">
                        {entry.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
