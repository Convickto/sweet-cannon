import React, { useMemo } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import { CANDIES, CANDY_LIST } from '../game/catalog';
import type { CandyDefinition, CandyId, SaveProgressData } from '../game/types';
import { BakeryCurrencyBar } from './CandyFrameDecorations';
import { CandyModalHeader, CandyModalShell } from './CandyModalShell';
import { CandyVectorIcon } from './CandyVectorIcon';
import { getAchievementTitle } from './modalHelpers';

interface ArsenalModalProps {
  save: SaveProgressData;
  onEquipCandy: (candyId: CandyId, slot?: 1 | 2) => void;
  onUnlockCandy: (candyId: CandyId) => void;
  onClose: () => void;
}

interface CandyArsenalCardProps {
  candy: CandyDefinition;
  unlocked: boolean;
  equippedSlot1: boolean;
  equippedSlot2: boolean;
  levelMet: boolean;
  canUnlock: boolean;
  colorblind: boolean;
  onEquipCandy: (candyId: CandyId, slot?: 1 | 2) => void;
  onUnlockCandy: (candyId: CandyId) => void;
}

const CandyArsenalCard: React.FC<CandyArsenalCardProps> = React.memo(
  ({
    candy,
    unlocked,
    equippedSlot1,
    equippedSlot2,
    levelMet,
    canUnlock,
    colorblind,
    onEquipCandy,
    onUnlockCandy,
  }) => (
    <div
      className={`candy-wafer-card rounded-2xl p-4 flex flex-col justify-between gap-3 min-w-0 ${
        equippedSlot1 ? 'ring-3 ring-[#ff4f9a]' : equippedSlot2 ? 'ring-3 ring-[#f59e0b]' : ''
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-3.5 mb-2.5">
          <div className="w-16 h-16 rounded-2xl bg-[#fff0e0] border-[2.5px] border-[#4a2216] flex items-center justify-center shrink-0 shadow-xs">
            <CandyVectorIcon candyId={candy.id} size={50} colorblind={colorblind} />
          </div>
          <div className="min-w-0">
            <h3 className="font-candy text-lg text-[#3b1912] leading-tight">{candy.name}</h3>
            <div className="text-xs font-display font-extrabold text-[#dc1f77]">{candy.role}</div>
          </div>
        </div>
        <p className="text-xs text-[#5b3228] mb-2 leading-relaxed font-display font-medium">
          {candy.description}
        </p>
        <div className="text-[11px] font-display font-bold text-[#6c3f31] tabular-nums mb-1">
          Dano: {candy.damage} · Cadência: {candy.cooldownSec}s · Perfura: {candy.pierce}×
        </div>
        <div className="text-[11px] font-display font-semibold text-[#3b1912]/85">
          Funil: {candy.funnelNote}
        </div>
      </div>

      {unlocked ? (
        candy.isUltimate ? (
          <div className="text-xs font-candy text-[#92400e] bg-[#fef9c3] px-3 py-2 rounded-xl border-2 border-[#d97706] text-center">
            Ultimate ativa automaticamente com [Q] durante a run
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onEquipCandy(candy.id, 1)}
              className={`py-2 px-3 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1 cursor-pointer ${
                equippedSlot1 ? 'candy-btn-green' : 'candy-btn-gold'
              }`}
            >
              {equippedSlot1 && <Check className="w-4 h-4 shrink-0" />}
              <span>{equippedSlot1 ? 'Slot 1 ✓' : 'Equipar Slot 1'}</span>
            </button>
            <button
              type="button"
              onClick={() => onEquipCandy(candy.id, 2)}
              className={`py-2 px-3 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1 cursor-pointer ${
                equippedSlot2 ? 'candy-btn-purple' : 'candy-btn-cream'
              }`}
            >
              {equippedSlot2 && <Check className="w-4 h-4 shrink-0" />}
              <span>{equippedSlot2 ? 'Slot 2 ✓' : 'Equipar Slot 2'}</span>
            </button>
          </div>
        )
      ) : candy.unlockAchievementId ? (
        <div className="text-xs font-display font-bold text-[#6b21a8] bg-[#f3e8ff] px-3 py-2.5 rounded-xl border-2 border-[#9333ea] text-center flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          <span>Exclusivo do Mural: {getAchievementTitle(candy.unlockAchievementId)}</span>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {candy.unlockStageId && (
            <div className="text-[11px] font-display font-bold text-[#0f766e] bg-[#ccfbf1] border border-[#14b8a6] rounded-lg px-2.5 py-1 text-center">
              Libera grátis na Fase {candy.unlockStageId} (ou antecipe abaixo)
            </div>
          )}
          <button
            type="button"
            disabled={!canUnlock}
            onClick={() => onUnlockCandy(candy.id)}
            className={`w-full py-2 px-4 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 tabular-nums ${
              canUnlock ? 'candy-btn-pink cursor-pointer' : 'candy-btn-locked cursor-not-allowed'
            }`}
          >
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              {!levelMet
                ? `Requer Nível ${candy.minLevel}`
                : `Antecipar (${candy.unlockCost} Moedas)`}
            </span>
          </button>
        </div>
      )}
    </div>
  )
);
CandyArsenalCard.displayName = 'CandyArsenalCard';

export const ArsenalModal: React.FC<ArsenalModalProps> = ({
  save,
  onEquipCandy,
  onUnlockCandy,
  onClose,
}) => {
  const slot1Candy = CANDIES[save.equippedCandy];
  const slot2Candy = save.secondaryCandy ? CANDIES[save.secondaryCandy] : null;
  const unlockedSet = useMemo(() => new Set(save.unlockedCandies), [save.unlockedCandies]);

  return (
    <CandyModalShell
      ariaLabel="Arsenal de Doces"
      testId="modal-arsenal"
      maxWidthClass="max-w-4xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[91dvh]"
      surface="wood"
      frosting="strawberry"
      onClose={onClose}
    >
      <CandyModalHeader
        title="Arsenal de Doces"
        subtitle={`${save.unlockedCandies.length}/${CANDY_LIST.length} desbloqueados · Nível ${save.level}`}
        rightSlot={
          <div className="hidden sm:block">
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>
        }
        closeAriaLabel="Fechar arsenal"
        onClose={onClose}
      />

      <div className="overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-6">
        <div className="bakery-parchment-sheet rounded-3xl p-4 sm:p-5">
          {/* Active 2 Tactical Candy Slots Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 sm:mb-5 bakery-cocoa-pill rounded-2xl p-3">
            <div className="flex items-center gap-2.5 bg-[#fff8ee] rounded-xl border-2 border-[#ff4f9a] px-3 py-2">
              <div className="w-10 h-10 rounded-xl bg-[#fff0f6] border border-[#c88141] flex items-center justify-center shrink-0">
                <CandyVectorIcon
                  candyId={slot1Candy.id}
                  size={32}
                  colorblind={save.settings.colorblindMode}
                />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-candy uppercase tracking-wider text-[#dc1f77]">
                  Slot 1 · Principal [Tab]
                </div>
                <div className="font-candy text-sm text-[#3b1912] truncate">{slot1Candy.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#fff8ee] rounded-xl border-2 border-[#c88141] px-3 py-2">
              <div className="w-10 h-10 rounded-xl bg-[#fff0f6] border border-[#c88141] flex items-center justify-center shrink-0">
                {slot2Candy ? (
                  <CandyVectorIcon
                    candyId={slot2Candy.id}
                    size={32}
                    colorblind={save.settings.colorblindMode}
                  />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#a16c8d]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-candy uppercase tracking-wider text-[#6c3f31]">
                  Slot 2 · Reserva Tática [Tab]
                </div>
                <div className="font-candy text-sm truncate text-[#3b1912]">
                  {slot2Candy ? slot2Candy.name : 'Selecione um 2º doce abaixo'}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CANDY_LIST.map((candy) => {
              const unlocked = unlockedSet.has(candy.id);
              const levelMet = save.level >= candy.minLevel;
              return (
                <CandyArsenalCard
                  key={candy.id}
                  candy={candy}
                  unlocked={unlocked}
                  equippedSlot1={save.equippedCandy === candy.id}
                  equippedSlot2={save.secondaryCandy === candy.id}
                  levelMet={levelMet}
                  canUnlock={!unlocked && levelMet && save.sugarCoins >= candy.unlockCost}
                  colorblind={save.settings.colorblindMode}
                  onEquipCandy={onEquipCandy}
                  onUnlockCandy={onUnlockCandy}
                />
              );
            })}
          </div>
        </div>
      </div>
    </CandyModalShell>
  );
};
