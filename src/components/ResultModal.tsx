import React from 'react';
import { CheckCircle2, Circle, Home, Map as MapIcon, Play, RotateCcw, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import { BALANCE } from '../game/balance';
import { CANDIES } from '../game/catalog';
import { getNextProgressionGoal } from '../game/progression';
import { getDifficultyLabel, getNextStage, getStageById } from '../game/rules';
import type { DialogueSpeakerId, GameScreenState, RunEndSummary, SaveProgressData } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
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
  if (screenState === 'paused') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jogo Pausado"
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/75 p-3 sm:p-4"
      >
        <div className="w-full max-w-sm max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff0f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative text-center">
          <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
          <FrostingDripTop variant="strawberry" heightClass="h-4" />
          <CandyCornerGems tone="gold" insetClass="inset-2.5" />
          <div className="overflow-y-auto overflow-x-hidden px-5 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
            <h2 className="font-candy text-3xl mb-2">Jogo Pausado</h2>
            <p className="text-sm font-display font-medium text-[#6b3e5b] mb-6">Respire fundo e prepare o próximo disparo doce.</p>

            <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-2xl bg-[#ff4f9a] hover:bg-[#ff68a8] text-white font-candy text-xl tracking-wide border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732] cursor-pointer"
            >
              Continuar
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-2xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] cursor-pointer"
            >
              Reiniciar Fase
            </button>
            <button
              type="button"
              data-testid="pause-howtoplay-btn"
              onClick={onOpenHowToPlay}
              className="w-full py-2.5 rounded-2xl bg-[#fff0f6] hover:bg-pink-100 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] cursor-pointer"
            >
              Como Jogar
            </button>
            <button
              type="button"
              onClick={onOpenWorlds}
              className="w-full py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] cursor-pointer"
            >
              Mapa e Fases
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="w-full py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] cursor-pointer"
            >
              Tela Inicial
            </button>
          </div>
          </div>
        </div>
      </div>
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
  const nextGoal = save ? getNextProgressionGoal(save) : null;
  const hasFirstClearBonus =
    (summary.firstClearBonusCoins ?? 0) > 0 || (summary.firstClearBonusCrystals ?? 0) > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Vitória Doce' : 'Derrota Amarga'}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-20px)] sm:max-h-[92dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff1f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative text-center animate-card-flip">
        <div className="candy-stripe-trim h-2 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant={summary.victory ? 'caramel' : 'strawberry'} heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-6 sm:pt-7 sm:pb-6">
        <div className="flex items-center justify-center gap-3 mb-2.5">
          <div className="rounded-2xl border-2 border-[#3b1732] bg-white p-0.5 shadow-sm">
            <CharacterPortrait
              speaker="hero"
              mood={summary.victory ? 'victorious' : 'hurt'}
              size={summary.victory ? 58 : 54}
            />
          </div>
          <span className="font-candy text-xs uppercase tracking-wider px-3 py-1 rounded-xl border-2 border-[#ffd63b]/70 bg-[#3b1732] text-[#ffd63b] shadow-xs">
            {summary.victory ? 'Vitória' : 'Revés'}
          </span>
          <div className="rounded-2xl border-2 border-[#3b1732] bg-white p-0.5 shadow-sm">
            <CharacterPortrait
              speaker={foeSpeaker}
              mood={summary.victory ? 'defeated' : 'angry'}
              size={summary.victory ? 54 : 58}
            />
          </div>
        </div>
        <div className="text-xs font-display font-bold uppercase tracking-wider text-[#db2777] mb-1">
          Fase {summary.stageId}: {summary.stageName} · Modo {getDifficultyLabel(summary.mode)}
        </div>
        <h2 className="font-candy text-3xl sm:text-4xl mb-1.5 text-[#3b1732]">
          {summary.victory ? 'Missão Cumprida!' : defeatTitle}
        </h2>

        <div className="text-xs font-semibold text-[#5b324e] mb-2">
          Objetivo: <span className="font-bold text-[#3b1732]">{summary.objectiveTitle}</span> ({summary.objectiveProgressLabel})
        </div>

        {/* Stars (3D Flip cards) */}
        {summary.victory ? (
          <div className="flex items-center justify-center gap-3 my-3.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-12 h-12 rounded-2xl border-2 border-[#3b1732] flex items-center justify-center animate-card-flip ${
                  s <= summary.starsEarned ? 'bg-[#ffd63b]' : 'bg-slate-100'
                }`}
                style={{ animationDelay: `${s * 90}ms` }}
              >
                <Star
                  className={`w-7 h-7 ${s <= summary.starsEarned ? 'fill-[#3b1732] text-[#3b1732]' : 'text-slate-300'}`}
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-[#6b3e5b] mb-3.5">
            {summary.defeatReason === 'castle'
              ? 'Os vegetais passaram pelo Herói e derrubaram o Castelo de Açúcar. Proteja todas as faixas!'
              : `Restava ${summary.bossHpRemainingPct}% para completar o objetivo. Ajuste seu doce ou evolua no Herói!`}
          </p>
        )}

        {/* Run Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3.5 text-center">
          <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-2">
            <div className="text-[10.5px] font-bold text-[#6b3e5b]">Pontuação</div>
            <div className="font-candy-num text-xl text-[#3b1732]">{summary.score}</div>
            <div className="text-[10px] font-semibold text-[#6b3e5b] tabular-nums">Melhor: {summary.bestScore}</div>
          </div>
          <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-2">
            <div className="text-[10.5px] font-bold text-[#6b3e5b]">Castelo</div>
            <div className="font-candy-num text-xl text-[#3b1732]">
              {summary.castleHpRemaining}/{summary.castleMaxHp}
            </div>
            <div className="text-[10px] font-semibold text-[#6b3e5b] tabular-nums">Herói: {summary.heroHpRemaining}</div>
          </div>
          <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-2">
            <div className="text-[10.5px] font-bold text-[#6b3e5b]">Maior Combo</div>
            <div className="font-candy-num text-xl text-[#3b1732]">{summary.maxCombo}×</div>
            <div className="text-[10px] font-semibold text-[#6b3e5b] tabular-nums">Funis: {summary.funnelHits}</div>
          </div>
          <div className="bg-white rounded-2xl border-2 border-[#3b1732] p-2">
            <div className="text-[10.5px] font-bold text-[#6b3e5b]">Precisão</div>
            <div className="font-candy-num text-xl text-[#3b1732]">{summary.accuracyPct}%</div>
            <div className="text-[10px] font-semibold text-[#6b3e5b] tabular-nums">{summary.elapsedSec}s</div>
          </div>
        </div>

        {/* Star Criteria Checklist */}
        {summary.starCriteria && summary.starCriteria.length > 0 && (
          <div
            data-testid="result-star-criteria"
            className="text-left bg-white rounded-2xl border-2 border-[#e6d1c3] px-3 py-2 mb-3 space-y-1.5"
          >
            {summary.starCriteria.map((c) => (
              <div key={c.star} className="flex items-start gap-2 text-xs">
                {c.met ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-bold ${c.met ? 'text-[#3b1732]' : 'text-[#6b3e5b]'}`}>
                      ★{c.star} · {c.title}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[#6b3e5b] tabular-nums shrink-0">
                      {c.progressLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6b3e5b] leading-snug">{c.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Rewards Earned */}
        <div className="bg-[#fff0f6] rounded-2xl border-2 border-[#f2c4d7] px-4 py-2.5 mb-3 text-sm font-bold text-[#3b1732] tabular-nums">
          {summary.afkGuardTriggered ? (
            <div className="text-xs font-semibold text-[#9d174d]">
              Participação mínima não atingida — derrote vegetais ou acerte funis para ganhar recompensas!
            </div>
          ) : (
            <>
              <div>
                +{summary.xpEarned} XP · +{summary.coinsEarned} Moedas
                {summary.crystalsEarned > 0 ? ` · +${summary.crystalsEarned} Cristais` : ''}
              </div>
              {hasFirstClearBonus && (
                <div className="text-[11px] font-semibold text-[#9d174d] mt-0.5">
                  Inclui bônus de 1ª vitória neste modo (
                  {(summary.firstClearBonusCoins ?? 0) > 0 ? `+${summary.firstClearBonusCoins} Moedas` : ''}
                  {(summary.firstClearBonusCoins ?? 0) > 0 && (summary.firstClearBonusCrystals ?? 0) > 0
                    ? ' · '
                    : ''}
                  {(summary.firstClearBonusCrystals ?? 0) > 0
                    ? `+${summary.firstClearBonusCrystals} ${
                        summary.firstClearBonusCrystals === 1 ? 'Cristal' : 'Cristais'
                      }`
                    : ''}
                  )
                </div>
              )}
            </>
          )}
        </div>

        {/* Next Progression Goal */}
        {nextGoal && (
          <div className="mb-3 rounded-2xl bg-[#fffbeb] border-2 border-[#f59e0b]/60 px-3 py-2 text-left">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#92400e]">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-[#d97706] shrink-0" />
                <span>{nextGoal.title}</span>
              </span>
              <span className="tabular-nums">{nextGoal.progressPct}%</span>
            </div>
            <p className="text-[11px] text-[#78350f] mt-0.5">{nextGoal.subtitle}</p>
          </div>
        )}

        {/* Newly Unlocked Candies Celebration */}
        {summary.victory && summary.newlyUnlockedCandies && summary.newlyUnlockedCandies.length > 0 && (
          <div
            data-testid="result-candy-unlocked"
            className="mb-3 rounded-2xl bg-[#ecfdf5] border-2 border-[#10b981] px-3 py-2.5 text-left"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#047857] mb-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Novo Doce Liberado no Arsenal!</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {summary.newlyUnlockedCandies.map((cid) => {
                const c = CANDIES[cid];
                if (!c) return null;
                return (
                  <div key={cid} className="flex items-center gap-2.5 bg-white rounded-xl border border-[#a7f3d0] px-2.5 py-1.5">
                    <CandyVectorIcon
                      candyId={cid}
                      size={28}
                      colorblind={save?.settings.colorblindMode}
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-[#3b1732] truncate">{c.name}</div>
                      <div className="text-[10.5px] font-semibold text-[#059669] truncate">{c.role}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Primary Actions */}
        <div className="flex flex-col gap-2.5">
          {nextStage ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={() => onNextStage(nextStage.id)}
                className="w-full py-3 rounded-2xl bg-[#ff4f9a] hover:bg-[#ff68a8] text-white font-candy text-lg sm:text-xl tracking-wide border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Próxima Fase ({nextStage.id})</span>
              </button>
              <div
                data-testid="next-stage-objective"
                className="rounded-2xl bg-[#fff4f8] border-2 border-[#f2c4d7] px-3.5 py-2 text-left"
              >
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9d174d]">
                  Objetivo da Fase {nextStage.id} · {nextStage.name}
                </div>
                <div className="font-candy text-xs sm:text-sm text-[#3b1732] mt-0.5">
                  {nextStage.objectiveTitle}
                </div>
                <p className="text-[11px] font-medium text-[#5b324e] leading-snug mt-0.5">
                  {nextStage.objectiveDescription}
                </p>
              </div>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-3 rounded-2xl bg-[#ff4f9a] hover:bg-[#ff68a8] text-white font-candy text-lg sm:text-xl tracking-wide border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Tentar Novamente</span>
            </button>
          )}

          {!summary.victory && sugarCoins >= BALANCE.TURBO_REMATCH_COST && (
            <button
              type="button"
              onClick={onBoostRematch}
              className="w-full py-2.5 rounded-2xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Revanche Turbo (+1 Escudo · {BALANCE.TURBO_REMATCH_COST} Moedas)</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenWorlds}
              className="py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MapIcon className="w-4 h-4" />
              <span>Mapa e Fases</span>
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="py-2.5 rounded-xl bg-white hover:bg-pink-50 text-[#3b1732] font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              <span>Início</span>
            </button>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
