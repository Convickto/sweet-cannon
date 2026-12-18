import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  Home,
  Map as MapIcon,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { BALANCE } from '../game/balance';
import { CANDIES } from '../game/catalog';
import { getNextProgressionGoal } from '../game/progression';
import { getDifficultyLabel, getNextStage, getStageById } from '../game/rules';
import type { DialogueSpeakerId, GameScreenState, RunEndSummary, SaveProgressData } from '../game/types';
import { CandyModalShell } from './CandyModalShell';
import { CandyVectorIcon } from './CandyVectorIcon';
import { CharacterPortrait } from './CharacterPortrait';

interface ResultModalProps {
  screenState: GameScreenState;
  summary: RunEndSummary | null;
  save?: SaveProgressData;
  sugarCoins: number;
  onResume: () => void;
  onRestart: () => void;
  onBoostRematch: () => void;
  onNextStage: (nextStageId: string) => void;
  onOpenWorlds: () => void;
  onOpenHowToPlay: () => void;
  onGoHome: () => void;
}

function formatFirstClearBonus(coins = 0, crystals = 0): string | null {
  const parts: string[] = [];
  if (coins > 0) parts.push(`+${coins} Moedas`);
  if (crystals > 0) parts.push(`+${crystals} ${crystals === 1 ? 'Cristal' : 'Cristais'}`);
  return parts.length > 0 ? parts.join(' · ') : null;
}

const PausedDialog: React.FC<{
  onResume: () => void;
  onRestart: () => void;
  onOpenHowToPlay: () => void;
  onOpenWorlds: () => void;
  onGoHome: () => void;
}> = React.memo(({ onResume, onRestart, onOpenHowToPlay, onOpenWorlds, onGoHome }) => (
  <CandyModalShell
    ariaLabel="Jogo Pausado"
    maxWidthClass="max-w-sm"
    maxHeightClass="max-h-[calc(100dvh-20px)] sm:max-h-[90dvh]"
    paddingClass="p-3 sm:p-4"
    backdropClassName="bg-[#180705]/82"
    surface="parchment"
    frosting="strawberry"
    frostingHeightClass="h-5"
    panelClassName="text-center"
    onClose={onResume}
  >
    <div className="overflow-y-auto overflow-x-hidden px-5 pt-7 pb-5 sm:px-6 sm:pt-8 sm:pb-6">
      <h2 className="font-candy text-3xl mb-1.5 text-[#3b1912]">Jogo Pausado</h2>
      <p className="text-sm font-display font-semibold text-[#6c3f31] mb-6">
        Respire fundo e prepare o próximo disparo doce.
      </p>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="candy-btn-pink w-full py-3 rounded-2xl font-candy text-xl tracking-wide cursor-pointer"
        >
          Continuar
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="candy-btn-gold w-full py-2.5 rounded-2xl font-candy text-sm cursor-pointer"
        >
          Reiniciar Fase
        </button>
        <button
          type="button"
          data-testid="pause-howtoplay-btn"
          onClick={onOpenHowToPlay}
          className="candy-btn-cream w-full py-2.5 rounded-2xl font-candy text-sm cursor-pointer"
        >
          Como Jogar
        </button>
        <button
          type="button"
          onClick={onOpenWorlds}
          className="candy-btn-cream w-full py-2.5 rounded-2xl font-candy text-sm cursor-pointer"
        >
          Mapa e Fases
        </button>
        <button
          type="button"
          onClick={onGoHome}
          className="candy-btn-cream w-full py-2.5 rounded-2xl font-candy text-sm cursor-pointer"
        >
          Tela Inicial
        </button>
      </div>
    </div>
  </CandyModalShell>
));
PausedDialog.displayName = 'PausedDialog';

export const ResultModal: React.FC<ResultModalProps> = ({
  screenState,
  summary,
  save,
  sugarCoins,
  onResume,
  onRestart,
  onBoostRematch,
  onNextStage,
  onOpenWorlds,
  onOpenHowToPlay,
  onGoHome,
}) => {
  const nextGoal = useMemo(() => (save ? getNextProgressionGoal(save) : null), [save]);

  if (screenState === 'paused') {
    return (
      <PausedDialog
        onResume={onResume}
        onRestart={onRestart}
        onOpenHowToPlay={onOpenHowToPlay}
        onOpenWorlds={onOpenWorlds}
        onGoHome={onGoHome}
      />
    );
  }

  if (screenState !== 'gameover' || !summary) return null;

  const nextStage = summary.victory ? getNextStage(summary.stageId) : null;
  const stage = getStageById(summary.stageId);
  const leadEnemy = stage.enemyKinds[stage.enemyKinds.length - 1];
  const foeSpeaker: DialogueSpeakerId =
    stage.isBossStage || leadEnemy === 'boss' || !leadEnemy
      ? (`boss_${stage.worldId}` as DialogueSpeakerId)
      : leadEnemy;
  const defeatTitle = summary.defeatReason === 'castle' ? 'Castelo Derrubado!' : 'Herói Murcho!';
  const firstClearBonusLabel = formatFirstClearBonus(
    summary.firstClearBonusCoins,
    summary.firstClearBonusCrystals
  );

  const statCards: readonly { label: string; value: string | number; sub: string }[] = [
    { label: 'Pontuação', value: summary.score, sub: `Melhor: ${summary.bestScore}` },
    {
      label: 'Castelo',
      value: `${summary.castleHpRemaining}/${summary.castleMaxHp}`,
      sub: `Herói: ${summary.heroHpRemaining}`,
    },
    { label: 'Maior Combo', value: `${summary.maxCombo}×`, sub: `Funis: ${summary.funnelHits}` },
    { label: 'Precisão', value: `${summary.accuracyPct}%`, sub: `${summary.elapsedSec}s` },
  ];

  return (
    <CandyModalShell
      ariaLabel={summary.victory ? 'Vitória Doce' : 'Derrota Amarga'}
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[calc(100dvh-20px)] sm:max-h-[92dvh]"
      paddingClass="p-3 sm:p-4"
      surface="parchment"
      frosting={summary.victory ? 'caramel' : 'strawberry'}
      frostingHeightClass="h-5"
      panelClassName="text-center animate-card-flip"
      closeOnBackdrop={false}
      closeOnEscape={false}
    >
      <div className="overflow-y-auto overflow-x-hidden px-4 pt-7 pb-4 sm:px-6 sm:pt-8 sm:pb-6">
        <div className="flex items-center justify-center gap-3 mb-2.5">
          <div className="rounded-2xl border-[2.5px] border-[#4a2216] bg-white p-0.5 shadow-sm">
            <CharacterPortrait
              speaker="hero"
              mood={summary.victory ? 'victorious' : 'hurt'}
              size={summary.victory ? 58 : 54}
            />
          </div>
          <span className="bakery-cocoa-pill font-candy text-xs uppercase tracking-wider px-3.5 py-1 rounded-xl text-[#ffe76b]">
            {summary.victory ? 'Vitória' : 'Revés'}
          </span>
          <div className="rounded-2xl border-[2.5px] border-[#4a2216] bg-white p-0.5 shadow-sm">
            <CharacterPortrait
              speaker={foeSpeaker}
              mood={summary.victory ? 'defeated' : 'angry'}
              size={summary.victory ? 54 : 58}
            />
          </div>
        </div>

        <div className="text-xs font-display font-extrabold uppercase tracking-wider text-[#dc1f77] mb-1">
          Fase {summary.stageId}: {summary.stageName} · Modo {getDifficultyLabel(summary.mode)}
        </div>
        <h2 className="font-candy text-3xl sm:text-4xl mb-1.5 text-[#3b1912]">
          {summary.victory ? 'Missão Cumprida!' : defeatTitle}
        </h2>

        <div className="text-xs font-display font-semibold text-[#6c3f31] mb-2">
          Objetivo: <span className="font-extrabold text-[#3b1912]">{summary.objectiveTitle}</span> (
          {summary.objectiveProgressLabel})
        </div>

        {summary.victory ? (
          <div className="flex items-center justify-center gap-3 my-3.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-12 h-12 rounded-2xl border-[2.5px] border-[#4a2216] flex items-center justify-center animate-card-flip shadow-xs ${
                  s <= summary.starsEarned ? 'bg-gradient-to-b from-[#ffe76b] to-[#f59e0b]' : 'bg-[#e7d6c5]'
                }`}
                style={{ animationDelay: `${s * 90}ms` }}
              >
                <Star
                  className={`w-7 h-7 ${s <= summary.starsEarned ? 'fill-[#3b1912] text-[#3b1912]' : 'text-[#b59c84]'}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs sm:text-sm font-display font-medium text-[#6c3f31] mb-3.5">
            {summary.defeatReason === 'castle'
              ? 'Os vegetais passaram pelo Herói e derrubaram o Castelo de Açúcar. Proteja todas as faixas!'
              : `Restava ${summary.bossHpRemainingPct}% para completar o objetivo. Ajuste seu doce ou evolua no Herói!`}
          </p>
        )}

        {/* Run Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3.5 text-center">
          {statCards.map((card) => (
            <div key={card.label} className="candy-wafer-card rounded-2xl p-2">
              <div className="text-[10.5px] font-display font-bold text-[#6c3f31]">{card.label}</div>
              <div className="font-candy-num text-xl text-[#3b1912]">{card.value}</div>
              <div className="text-[10px] font-display font-semibold text-[#6c3f31] tabular-nums">
                {card.sub}
              </div>
            </div>
          ))}
        </div>

        {/* Star Criteria Checklist */}
        {summary.starCriteria && summary.starCriteria.length > 0 && (
          <div
            data-testid="result-star-criteria"
            className="text-left candy-wafer-card rounded-2xl px-3 py-2.5 mb-3 space-y-1.5"
          >
            {summary.starCriteria.map((c) => (
              <div key={c.star} className="flex items-start gap-2 text-xs">
                {c.met ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-[#b59c84] shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display font-extrabold ${c.met ? 'text-[#3b1912]' : 'text-[#6c3f31]'}`}
                    >
                      ★{c.star} · {c.title}
                    </span>
                    <span className="text-[10.5px] font-candy-num text-[#6c3f31] shrink-0">
                      {c.progressLabel}
                    </span>
                  </div>
                  <p className="text-[11px] font-display text-[#6c3f31] leading-snug">
                    {c.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Rewards Earned */}
        <div className="bakery-cocoa-pill rounded-2xl px-4 py-2.5 mb-3 text-sm font-candy text-[#ffe76b] tabular-nums">
          {summary.afkGuardTriggered ? (
            <div className="text-xs font-display font-semibold text-[#ff88c0]">
              Participação mínima não atingida — derrote vegetais ou acerte funis para ganhar recompensas!
            </div>
          ) : (
            <>
              <div>
                +{summary.xpEarned} XP · +{summary.coinsEarned} Moedas
                {summary.crystalsEarned > 0 ? ` · +${summary.crystalsEarned} Cristais` : ''}
              </div>
              {firstClearBonusLabel && (
                <div className="text-[11px] font-display font-semibold text-[#ffd4e9] mt-0.5">
                  Inclui bônus de 1ª vitória neste modo ({firstClearBonusLabel})
                </div>
              )}
            </>
          )}
        </div>

        {nextGoal && (
          <div className="mb-3 rounded-2xl bg-[#fffbeb] border-2 border-[#d97706] px-3 py-2 text-left">
            <div className="flex items-center justify-between gap-2 text-xs font-candy text-[#92400e]">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
                <span>{nextGoal.title}</span>
              </span>
              <span className="tabular-nums">{nextGoal.progressPct}%</span>
            </div>
            <p className="text-[11px] font-display font-semibold text-[#78350f] mt-0.5">
              {nextGoal.subtitle}
            </p>
          </div>
        )}

        {summary.victory && summary.newlyUnlockedCandies && summary.newlyUnlockedCandies.length > 0 && (
          <div
            data-testid="result-candy-unlocked"
            className="mb-3 rounded-2xl bg-[#ecfdf5] border-2 border-[#16a34a] px-3 py-2.5 text-left"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-candy uppercase tracking-wider text-[#047857] mb-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Novo Doce Liberado no Arsenal!</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {summary.newlyUnlockedCandies.map((cid) => {
                const c = CANDIES[cid];
                if (!c) return null;
                return (
                  <div
                    key={cid}
                    className="flex items-center gap-2.5 bg-white rounded-xl border border-[#16a34a]/50 px-2.5 py-1.5"
                  >
                    <CandyVectorIcon
                      candyId={cid}
                      size={28}
                      colorblind={save?.settings.colorblindMode}
                    />
                    <div className="min-w-0">
                      <div className="font-candy text-xs text-[#3b1912] truncate">{c.name}</div>
                      <div className="text-[10.5px] font-display font-bold text-[#059669] truncate">
                        {c.role}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {nextStage ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={() => onNextStage(nextStage.id)}
                className="candy-btn-pink w-full py-3 rounded-2xl font-candy text-lg sm:text-xl tracking-wide flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Próxima Fase ({nextStage.id})</span>
              </button>
              <div
                data-testid="next-stage-objective"
                className="rounded-2xl candy-wafer-card px-3.5 py-2 text-left"
              >
                <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#be185d]">
                  Objetivo da Fase {nextStage.id} · {nextStage.name}
                </div>
                <div className="font-candy text-xs sm:text-sm text-[#3b1912] mt-0.5">
                  {nextStage.objectiveTitle}
                </div>
                <p className="text-[11px] font-display font-medium text-[#5c2c1d] leading-snug mt-0.5">
                  {nextStage.objectiveDescription}
                </p>
              </div>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="candy-btn-pink w-full py-3 rounded-2xl font-candy text-lg sm:text-xl tracking-wide flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Tentar Novamente</span>
            </button>
          )}

          {!summary.victory && sugarCoins >= BALANCE.TURBO_REMATCH_COST && (
            <button
              type="button"
              onClick={onBoostRematch}
              className="candy-btn-gold w-full py-2.5 rounded-2xl font-candy text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Revanche Turbo (+1 Escudo · {BALANCE.TURBO_REMATCH_COST} Moedas)</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenWorlds}
              className="candy-btn-cream py-2.5 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4 text-[#dc1f77]" />
              <span>Mapa e Fases</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="candy-btn-cream py-2.5 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-[#5c2c1d]" />
              <span>Início</span>
            </button>
          </div>
        </div>
      </div>
    </CandyModalShell>
  );
};
