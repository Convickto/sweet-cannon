import React, { useCallback, useMemo, useState } from 'react';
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
} from 'lucide-react';
import { BALANCE } from '../game/balance';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_TRACKS,
  GLOBAL_LEADERBOARD_SEED,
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
  AchievementTrackDef,
  AchievementTrackId,
  SaveProgressData,
} from '../game/types';
import { CandyCloseButton } from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';
import { CandyVectorIcon } from './CandyVectorIcon';
import { SKIN_ACCENT_BY_ID } from './modalHelpers';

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
  bronze: 'bg-[#fef3c7] text-[#92400e] border-[#d97706]',
  prata: 'bg-[#f1f5f9] text-[#334155] border-[#64748b]',
  ouro: 'bg-[#fef08a] text-[#854d0e] border-[#ca8a04]',
  diamante: 'bg-[#e0f2fe] text-[#075985] border-[#0284c7]',
};

const CALENDAR_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

function getTeaserHint(ach: AchievementDef): string {
  if (ach.rewardSkinId) return 'Recompensa final inclui Visual Exclusivo de Canhão';
  if (ach.rewardCandyId) return 'Recompensa inclui Novo Doce Especial no Arsenal';
  if (ach.rewardEvoNode) return 'Recompensa inclui Melhoria Permanente do Herói';
  if (ach.rewardBoosts) return 'Recompensa inclui Ferramentas de Batalha e Cristais';
  return 'Recompensa inclui Moedas de Açúcar e Cristais';
}

const TrackTabButton: React.FC<{
  track: AchievementTrackDef;
  claimedCount: number;
  totalCount: number;
  readyCount: number;
  selected: boolean;
  spanFullMobile: boolean;
  onSelect: (trackId: AchievementTrackId) => void;
}> = React.memo(
  ({ track, claimedCount, totalCount, readyCount, selected, spanFullMobile, onSelect }) => {
    const doneAll = claimedCount === totalCount;
    return (
      <button
        type="button"
        role="tab"
        aria-selected={selected}
        data-testid={`mural-track-${track.id}`}
        onClick={() => onSelect(track.id)}
        className={`relative rounded-2xl border-2 p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 min-h-[72px] ${
          spanFullMobile ? 'col-span-2 sm:col-span-1' : ''
        } ${
          selected
            ? 'bakery-cocoa-pill text-white border-[#3f1c16] shadow-[0_3px_0_#ff4b8b]'
            : 'candy-wafer-card hover:brightness-[1.02] text-[#3b1912]'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5 w-full">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/25"
            style={{ backgroundColor: track.accentColor }}
            aria-hidden="true"
          />
          <span
            className={`text-[11px] font-extrabold tabular-nums ${
              selected ? 'text-[#ffe76b]' : 'text-[#6c3f31]'
            }`}
          >
            {claimedCount}/{totalCount}
          </span>
        </div>
        <div className="font-display font-bold text-xs sm:text-[13px] leading-tight">
          {track.title}
        </div>
        {readyCount > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#78350f] bg-[#fef08a] px-1.5 py-0.5 rounded-md w-fit">
            <Stamp className="w-3 h-3" />
            <span>Carimbar!</span>
          </span>
        )}
        {doneAll && readyCount === 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#14532d] bg-[#dcfce7] px-1.5 py-0.5 rounded-md w-fit">
            <Crown className="w-3 h-3" />
            <span>Completa</span>
          </span>
        )}
      </button>
    );
  }
);
TrackTabButton.displayName = 'TrackTabButton';

const StampedAchievementCard: React.FC<{
  achievement: AchievementDef;
  freshlyStamped: boolean;
}> = React.memo(({ achievement, freshlyStamped }) => (
  <div
    className={`rounded-2xl border-2 p-3 flex items-start justify-between gap-3 bg-[#fefce8] ${
      freshlyStamped ? 'border-[#ff4b8b] shadow-md' : 'border-[#eab308]/80'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#92400e] tabular-nums">
        Etapa {achievement.orderInTrack} · {TIER_LABEL[achievement.tier]}
      </div>
      <h5 className="font-display font-bold text-sm sm:text-base text-[#3b1912] leading-tight">
        {achievement.title}
      </h5>
      <p className="text-[11px] text-[#6c3f31] mt-0.5">{achievement.description}</p>
      <div className="text-[11px] font-bold text-[#9a6700] mt-1">
        {getAchievementRewardLabels(achievement).join(' · ')}
      </div>
    </div>
    <div
      className="w-8 h-8 rounded-full bg-[#ffd63b] border-2 border-[#3f1c16] text-[#3b1912] flex items-center justify-center shrink-0"
      aria-label="Selo Carimbado"
    >
      <Check className="w-4 h-4" />
    </div>
  </div>
));
StampedAchievementCard.displayName = 'StampedAchievementCard';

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

  const dailyAvailable = useMemo(() => canClaimDailyReward(save), [save]);
  const activeMissions = useMemo(() => getActiveMissionsForSave(save), [save]);

  const trackStates = useMemo(
    () =>
      new Map(
        ACHIEVEMENT_TRACKS.map((track) => [track.id, getTrackMuralState(save, track.id)])
      ),
    [save]
  );

  const trackDef = useMemo(
    () => ACHIEVEMENT_TRACKS.find((t) => t.id === selectedTrack) ?? ACHIEVEMENT_TRACKS[0],
    [selectedTrack]
  );
  const muralState = trackStates.get(selectedTrack) ?? getTrackMuralState(save, selectedTrack);
  const active = muralState.active;
  const activeProg = useMemo(
    () => (active ? getAchievementProgress(save, active.id) : null),
    [save, active]
  );
  const activeReady = Boolean(active && save.achievementsUnlocked[active.id]);
  const activePct = activeProg
    ? Math.round((activeProg.current / Math.max(1, activeProg.target)) * 100)
    : 100;

  const combinedLeaderboard = useMemo(
    () =>
      [...GLOBAL_LEADERBOARD_SEED, ...save.localHighScores]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)
        .map((e, idx) => ({ ...e, rank: idx + 1 })),
    [save.localHighScores]
  );

  const handleStamp = useCallback(
    (achievementId: string) => {
      setJustStampedId(achievementId);
      onClaimAchievement(achievementId);
    },
    [onClaimAchievement]
  );

  return (
    <CandyModalShell
      ariaLabel="Mural de Conquistas, Missões e Ranking"
      testId="modal-achievements"
      maxWidthClass="max-w-4xl"
      roundedClass="rounded-[28px]"
      paddingClass="p-2 sm:p-4"
      backdropClassName="bg-[#180705]/82 backdrop-blur-[2px]"
      surface="wood"
      frosting="caramel"
      frostingHeightClass="h-4 sm:h-5"
      gemInsetClass="inset-2"
      onClose={onClose}
    >
      {/* Header */}
      <div className="relative z-10 px-4 pt-6 pb-3 sm:px-6 sm:pt-7 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-2xl items-center justify-center shrink-0 bakery-biscuit-plaque">
            <Award className="w-6 h-6 text-[#9a3412]" />
          </div>
          <div className="min-w-0">
            <div className="inline-block bakery-signboard px-3.5 py-1 rounded-2xl">
              <h2 className="font-candy text-xl sm:text-2xl text-white text-stroke-sm tracking-wide leading-none">
                MURAL DA CONFEITARIA
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs font-display font-bold text-[#ffebc6] mt-1 tabular-nums">
              Selos carimbados: {claimedCount}/{ACHIEVEMENTS.length} ({overallPct}%) · Sequência:{' '}
              {save.loginStreak} {save.loginStreak === 1 ? 'dia' : 'dias'}
            </p>
          </div>
        </div>

        <CandyCloseButton
          testId="close-achievements-btn"
          onClick={onClose}
          ariaLabel="Fechar mural"
        />
      </div>

      {/* Segmented Cocoa Tabs */}
      <div className="relative z-10 px-4 sm:px-6 pb-3 shrink-0">
        <div className="bakery-cocoa-pill p-1.5 rounded-2xl flex flex-wrap sm:inline-flex items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            data-testid="tab-achievements"
            onClick={() => setTab('achievements')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-candy tracking-wide cursor-pointer transition-all ${
              tab === 'achievements' ? 'candy-btn-pink' : 'text-[#ffebc6] hover:bg-white/10'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">
              Mural ({claimedCount}/{ACHIEVEMENTS.length})
            </span>
            {readyList.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-md bg-[#ffe76b] text-[#3b1912] text-[10px] font-extrabold tabular-nums">
                {readyList.length}
              </span>
            )}
          </button>
          <button
            type="button"
            data-testid="tab-missions"
            onClick={() => setTab('missions')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-candy tracking-wide cursor-pointer transition-all ${
              tab === 'missions' ? 'candy-btn-pink' : 'text-[#ffebc6] hover:bg-white/10'
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>Missões & Diária</span>
          </button>
          <button
            type="button"
            data-testid="tab-ranking"
            onClick={() => setTab('ranking')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-candy tracking-wide cursor-pointer transition-all ${
              tab === 'ranking' ? 'candy-btn-pink' : 'text-[#ffebc6] hover:bg-white/10'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>Ranking</span>
          </button>
        </div>
      </div>

      {/* Scrollable Parchment Sheet */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="bakery-parchment-sheet rounded-3xl p-3.5 sm:p-5">
          {tab === 'achievements' && (
            <div className="space-y-4">
              {/* Overall Mural Progress + Ready Alert */}
              <div className="candy-wafer-card rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#6c3f31] mb-1.5">
                    <span>Progresso Geral do Livro de Selos</span>
                    <span className="tabular-nums text-[#3b1912]">
                      {claimedCount}/{ACHIEVEMENTS.length} carimbados
                    </span>
                  </div>
                  <div className="h-3 bg-[#f2dfc6] rounded-full overflow-hidden border border-[#b4764c]">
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
                    className="candy-btn-gold px-3.5 py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0 tabular-nums"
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
                  const state = trackStates.get(track.id);
                  return (
                    <TrackTabButton
                      key={track.id}
                      track={track}
                      claimedCount={state?.claimed.length ?? 0}
                      totalCount={state?.totalCount ?? 0}
                      readyCount={state?.readyCount ?? 0}
                      selected={selectedTrack === track.id}
                      spanFullMobile={
                        idx === ACHIEVEMENT_TRACKS.length - 1 &&
                        ACHIEVEMENT_TRACKS.length % 2 === 1
                      }
                      onSelect={setSelectedTrack}
                    />
                  );
                })}
              </div>

              {/* Framed Recipe Board for Selected Track */}
              <div
                data-testid="mural-track-board"
                className="rounded-3xl border-[2.5px] border-[#4a2216] bg-[#fff5e4] p-4 sm:p-5 space-y-4 shadow-inner"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-[#b4764c]/30 pb-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#4a2216] shrink-0"
                        style={{ backgroundColor: trackDef.accentColor }}
                        aria-hidden="true"
                      />
                      <h3 className="font-candy text-lg sm:text-xl text-[#3b1912]">
                        {trackDef.title}
                      </h3>
                    </div>
                    <p className="text-xs font-semibold text-[#6c3f31] mt-0.5">{trackDef.subtitle}</p>
                  </div>

                  {/* Sequential Medallion Progression Trail */}
                  <div
                    className="flex items-center gap-1 sm:gap-1.5 flex-wrap"
                    aria-label="Sequência de etapas da trilha"
                  >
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
                              ? 'bg-[#4ade80] border-[#3f1c16] text-[#052e16]'
                              : isCurrent
                                ? activeReady
                                  ? 'bg-[#ff4b8b] border-[#3f1c16] text-white ring-2 ring-[#ffe76b]'
                                  : 'bg-white border-[#ff4b8b] text-[#db2777]'
                                : isNextTease
                                  ? 'bg-[#f5e1cc] border-[#a87f5a] text-[#6c3f31]'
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
                    className={`rounded-2xl border-[2.5px] p-4 sm:p-5 transition-all ${
                      activeReady
                        ? 'bg-[#fffbeb] border-[#b45309] shadow-[0_4px_0_#b45309]'
                        : 'candy-wafer-card'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-lg bg-[#4a2216] text-[#ffebc6] tabular-nums">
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
                      <span className="text-xs font-extrabold tabular-nums text-[#6c3f31]">
                        {activeReady
                          ? 'Pronta para carimbar!'
                          : `${activeProg?.current ?? 0}/${activeProg?.target ?? active.target}`}
                      </span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2.5">
                        <div className="flex items-center gap-3">
                          {active.rewardCandyId && (
                            <div className="w-14 h-14 rounded-2xl bg-[#fff5e4] border-2 border-[#c28558] flex items-center justify-center shrink-0">
                              <CandyVectorIcon
                                candyId={active.rewardCandyId}
                                size={44}
                                colorblind={save.settings.colorblindMode}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h4 className="font-candy text-xl text-[#3b1912] leading-tight">
                              {active.title}
                            </h4>
                            <p className="text-xs sm:text-sm font-semibold text-[#6c3f31] mt-0.5">
                              {active.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-3 bg-[#f2dfc6] rounded-full overflow-hidden border border-[#b4764c]">
                            <div
                              className={`h-full transition-all duration-300 ${
                                activeReady ? 'bg-[#eab308]' : 'bg-[#ff4b8b]'
                              }`}
                              style={{ width: `${activeReady ? 100 : activePct}%` }}
                            />
                          </div>
                          <span className="text-xs font-extrabold text-[#3b1912] tabular-nums shrink-0">
                            {activeReady ? 100 : activePct}%
                          </span>
                        </div>

                        <div className="pt-1">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6c3f31] mb-1.5 flex items-center gap-1">
                            <Gift className="w-3.5 h-3.5 text-[#db2777]" />
                            <span>Prêmios desta Etapa</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {getAchievementRewardLabels(active).map((label) => (
                              <span
                                key={label}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#fff8ed] border border-[#d69f73] text-xs font-bold text-[#3b1912]"
                              >
                                <Sparkles className="w-3 h-3 text-[#d97706] shrink-0" />
                                <span>{label}</span>
                              </span>
                            ))}
                            {active.rewardSkinId && (
                              <span
                                className="w-4 h-4 rounded-full border-2 border-[#3f1c16] inline-block"
                                style={{
                                  backgroundColor:
                                    SKIN_ACCENT_BY_ID.get(active.rewardSkinId) ?? '#fbbf24',
                                }}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex flex-col items-stretch sm:items-end justify-center">
                        {activeReady ? (
                          <button
                            type="button"
                            data-testid={`claim-achievement-${active.id}`}
                            onClick={() => handleStamp(active.id)}
                            className="candy-btn-gold px-5 py-3 rounded-2xl text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Stamp className="w-5 h-5 shrink-0" />
                            <span>Carimbar & Resgatar</span>
                          </button>
                        ) : (
                          <div className="px-4 py-2.5 rounded-xl bg-[#f7e7d4] border-2 border-[#c28558] text-xs font-extrabold text-[#6c3f31] text-center tabular-nums">
                            Faltam{' '}
                            {Math.max(
                              0,
                              (activeProg?.target ?? active.target) - (activeProg?.current ?? 0)
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border-[2.5px] border-[#15803d] bg-[#f0fdf4] p-5 text-center space-y-1.5">
                    <Crown className="w-8 h-8 text-[#eab308] mx-auto" />
                    <h4 className="font-candy text-xl text-[#14532d]">
                      Trilha {trackDef.title} Completa!
                    </h4>
                    <p className="text-xs sm:text-sm font-semibold text-[#15803d]">
                      Todos os {muralState.totalCount} selos desta coleção foram carimbados e seus
                      prêmios conquistados.
                    </p>
                  </div>
                )}

                {/* 2. NEXT STEP TEASER */}
                {muralState.nextTeaser && (
                  <div
                    data-testid="mural-next-teaser"
                    className="rounded-2xl border-2 border-dashed border-[#a87f5a] bg-[#f7e7d4]/85 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#e7cfb4] border-2 border-[#a87f5a] flex items-center justify-center shrink-0 text-[#6c3f31]">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#8d5b34] tabular-nums">
                          Próxima Receita · Etapa {muralState.nextTeaser.orderInTrack} (
                          {TIER_LABEL[muralState.nextTeaser.tier]})
                        </div>
                        <div className="font-display font-bold text-sm sm:text-base text-[#4a2216]">
                          Carimbe a etapa atual para revelar esta receita
                        </div>
                        <p className="text-xs font-semibold text-[#6c3f31]">
                          {getTeaserHint(muralState.nextTeaser)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SEALED MYSTERY MEDALLIONS */}
                {muralState.mysteryList.length > 0 && (
                  <div className="rounded-2xl border border-[#d4b69e] bg-[#f3e1cc]/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#6c3f31]">
                      Receitas Seladas no Pergaminho:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {muralState.mysteryList.map((m) => (
                        <span
                          key={m.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#e6cfb5] text-[#6c3f31] text-[11px] font-bold border border-[#c4a78b] tabular-nums"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Etapa {m.orderInTrack}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. STAMPED / CLAIMED HISTORY */}
                {muralState.claimed.length > 0 && (
                  <div className="pt-1 space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h4 className="font-candy text-sm sm:text-base text-[#3b1912] tabular-nums">
                        Selos Carimbados ({muralState.claimed.length})
                      </h4>
                      <span className="text-[11px] font-bold text-[#6c3f31]">
                        Recompensas já creditadas na sua conta
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {muralState.claimed.map((ach) => (
                        <StampedAchievementCard
                          key={ach.id}
                          achievement={ach}
                          freshlyStamped={justStampedId === ach.id}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'missions' && (
            <div className="space-y-5">
              {/* 7-Day Login Streak Calendar */}
              <div className="candy-wafer-card rounded-2xl p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-candy text-base sm:text-lg text-[#3b1912]">
                      Calendário de Login Doce
                    </h3>
                    <p className="text-xs font-semibold text-[#6c3f31]">
                      Entre diariamente para ganhar Moedas e Cristais
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!dailyAvailable}
                    onClick={onClaimDaily}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm whitespace-nowrap shrink-0 ${
                      dailyAvailable
                        ? 'candy-btn-gold cursor-pointer'
                        : 'candy-btn-locked cursor-not-allowed'
                    }`}
                  >
                    {dailyAvailable ? 'Resgatar Hoje' : 'Resgatado Hoje'}
                  </button>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
                  {CALENDAR_DAYS.map((day) => {
                    const done =
                      day <= save.loginStreak && !dailyAvailable
                        ? true
                        : day < save.loginStreak;
                    const crystals = day === 7 ? 2 : day >= 4 ? 1 : 0;
                    return (
                      <div
                        key={day}
                        className={`rounded-xl border-2 p-2 text-center text-xs font-bold tabular-nums ${
                          done
                            ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                            : 'bg-[#fff8ed] border-[#d69f73] text-[#3b1912]'
                        }`}
                      >
                        <div>Dia {day}</div>
                        <div className="text-[11px] mt-0.5">{60 + day * 25}M</div>
                        {crystals > 0 && (
                          <div className="text-[10px] text-[#b45309] font-extrabold">
                            +{crystals}C
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Rotating Missions List */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <h3 className="font-candy text-base text-[#3b1912]">Desafios Ativos</h3>
                  <span className="text-xs font-bold text-[#6c3f31]">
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
                      className="candy-wafer-card rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-[#be185d]">
                          {m.isWeekly ? 'Missão Semanal Épica' : 'Missão Diária'}
                        </div>
                        <h4 className="font-display font-bold text-base text-[#3b1912] break-words">
                          {m.title}
                        </h4>
                        <div className="mt-1.5 flex items-center gap-3">
                          <div className="flex-1 h-2.5 bg-[#f2dfc6] rounded-full overflow-hidden border border-[#b4764c]">
                            <div
                              className="h-full bg-[#45d9b8]"
                              style={{ width: `${Math.round((prog / m.target) * 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-extrabold tabular-nums text-[#3b1912] shrink-0">
                            {prog}/{m.target}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onClaimMission(m.id)}
                        className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs text-center shrink-0 tabular-nums ${
                          claimed
                            ? 'candy-btn-green cursor-default'
                            : ready
                              ? 'candy-btn-gold cursor-pointer'
                              : 'candy-btn-locked cursor-not-allowed'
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
            <div className="candy-wafer-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#f2dfc6] text-[#3b1912] font-candy">
                    <tr>
                      <th className="py-2.5 px-2 sm:py-3 sm:px-4">#</th>
                      <th className="py-2.5 px-2 sm:py-3 sm:px-4">Confeiteiro</th>
                      <th className="py-2.5 px-1.5 sm:py-3 sm:px-4">Mundo</th>
                      <th className="py-2.5 px-1.5 sm:py-3 sm:px-4">Modo</th>
                      <th className="py-2.5 px-2 sm:py-3 sm:px-4 text-right">Pontos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#b4764c]/25">
                    {combinedLeaderboard.map((entry, idx) => (
                      <tr
                        key={`${entry.name}-${idx}`}
                        className={entry.isPlayer ? 'bg-[#ffe9f2] font-bold' : ''}
                      >
                        <td className="py-2 px-2 sm:py-2.5 sm:px-4 tabular-nums">{entry.rank}</td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-4 max-w-[115px] sm:max-w-none truncate">
                          {entry.name}
                        </td>
                        <td className="py-2 px-1.5 sm:py-2.5 sm:px-4 tabular-nums whitespace-nowrap">
                          M{entry.world}
                        </td>
                        <td className="py-2 px-1.5 sm:py-2.5 sm:px-4 whitespace-nowrap">
                          {BALANCE.DIFFICULTY[entry.mode]?.shortLabel ?? 'Doce'}
                        </td>
                        <td className="py-2 px-2 sm:py-2.5 sm:px-4 text-right font-candy-num text-[#3b1912] whitespace-nowrap">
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
    </CandyModalShell>
  );
};
