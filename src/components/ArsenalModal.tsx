import React from 'react';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { ACHIEVEMENTS, CANDIES, CANDY_LIST } from '../game/catalog';
import type { CandyId, SaveProgressData } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { CandyVectorIcon } from './CandyVectorIcon';

interface ArsenalModalProps {
  save: SaveProgressData;
  onEquipCandy: (candyId: CandyId, slot?: 1 | 2) => void;
  onUnlockCandy: (candyId: CandyId) => void;
  onClose: () => void;
}

export const ArsenalModal: React.FC<ArsenalModalProps> = ({
  save,
  onEquipCandy,
  onUnlockCandy,
  onClose,
}) => {
  const slot1Candy = CANDIES[save.equippedCandy];
  const slot2Candy = save.secondaryCandy ? CANDIES[save.secondaryCandy] : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arsenal de Doces"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-arsenal"
        className="w-full max-w-4xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl text-[#3b1732]">Arsenal de Doces</h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] tabular-nums">
              {save.unlockedCandies.length}/{CANDY_LIST.length} desbloqueados · {save.sugarCoins} Moedas disponíveis · Nível {save.level}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar arsenal"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active 2 Tactical Candy Slots Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4 sm:mb-5 bg-[#fff0f6] border-2 border-[#f2c4d7] rounded-2xl p-3">
          <div className="flex items-center gap-2.5 bg-white rounded-xl border-2 border-[#ff4f9a] px-3 py-2">
            <div className="w-10 h-10 rounded-xl bg-[#fff5f8] border border-[#f2c4d7] flex items-center justify-center shrink-0">
              <CandyVectorIcon candyId={slot1Candy.id} size={32} colorblind={save.settings.colorblindMode} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#ff4f9a]">
                Slot 1 · Principal [Tab]
              </div>
              <div className="font-display font-bold text-sm truncate">{slot1Candy.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white rounded-xl border-2 border-[#3b1732]/30 px-3 py-2">
            <div className="w-10 h-10 rounded-xl bg-[#fff5f8] border border-[#f2c4d7] flex items-center justify-center shrink-0">
              {slot2Candy ? (
                <CandyVectorIcon candyId={slot2Candy.id} size={32} colorblind={save.settings.colorblindMode} />
              ) : (
                <Sparkles className="w-4 h-4 text-[#a16c8d]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#6b3e5b]">
                Slot 2 · Reserva Tática [Tab]
              </div>
              <div className="font-display font-bold text-sm truncate text-[#3b1732]">
                {slot2Candy ? slot2Candy.name : 'Selecione um 2º doce abaixo'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CANDY_LIST.map((candy) => {
            const unlocked = save.unlockedCandies.includes(candy.id);
            const equippedSlot1 = save.equippedCandy === candy.id;
            const equippedSlot2 = save.secondaryCandy === candy.id;
            const levelMet = save.level >= candy.minLevel;
            const canUnlock = !unlocked && levelMet && save.sugarCoins >= candy.unlockCost;

            return (
              <div
                key={candy.id}
                className={`rounded-2xl border-2 p-4 bg-white flex flex-col justify-between gap-3 min-w-0 ${
                  equippedSlot1
                    ? 'border-[#ff4f9a] shadow-md'
                    : equippedSlot2
                      ? 'border-[#d97706] shadow-md'
                      : 'border-[#3b1732]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-3.5 mb-2.5">
                    <div className="w-15 h-15 rounded-2xl bg-[#fff5f8] border-2 border-[#f2c4d7] flex items-center justify-center shrink-0">
                      <CandyVectorIcon
                        candyId={candy.id}
                        size={52}
                        colorblind={save.settings.colorblindMode}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-lg leading-tight">{candy.name}</h3>
                      <div className="text-xs font-semibold text-[#ff4f9a]">{candy.role}</div>
                    </div>
                  </div>
                  <p className="text-xs text-[#5b324e] mb-2 leading-relaxed">{candy.description}</p>
                  <div className="text-[11px] font-medium text-[#6b3e5b] tabular-nums mb-1">
                    Dano: {candy.damage} · Cadência: {candy.cooldownSec}s · Perfura: {candy.pierce}×
                  </div>
                  <div className="text-[11px] text-[#3b1732]/80">Funil: {candy.funnelNote}</div>
                </div>

                {unlocked ? (
                  candy.isUltimate ? (
                    <div className="text-xs font-bold text-[#9a6700] bg-[#fef9c3] px-3 py-2 rounded-xl border border-[#eab308] text-center">
                      Ultimate ativa automaticamente com [Q] durante a run
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onEquipCandy(candy.id, 1)}
                        className={`py-2 px-3 rounded-xl font-bold text-xs sm:text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1 cursor-pointer ${
                          equippedSlot1
                            ? 'bg-[#dcfce7] text-[#166534]'
                            : 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732]'
                        }`}
                      >
                        {equippedSlot1 && <Check className="w-4 h-4 shrink-0" />}
                        <span>{equippedSlot1 ? 'Slot 1 ✓' : 'Equipar Slot 1'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEquipCandy(candy.id, 2)}
                        className={`py-2 px-3 rounded-xl font-bold text-xs sm:text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1 cursor-pointer ${
                          equippedSlot2
                            ? 'bg-[#fef3c7] text-[#92400e]'
                            : 'bg-[#fff0f6] hover:bg-[#ffdbe9] text-[#3b1732]'
                        }`}
                      >
                        {equippedSlot2 && <Check className="w-4 h-4 shrink-0" />}
                        <span>{equippedSlot2 ? 'Slot 2 ✓' : 'Equipar Slot 2'}</span>
                      </button>
                    </div>
                  )
                ) : candy.unlockAchievementId ? (
                  <div className="text-xs font-bold text-[#6b21a8] bg-[#f3e8ff] px-3 py-2.5 rounded-xl border-2 border-[#a855f7] text-center flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Exclusivo do Mural:{' '}
                      {ACHIEVEMENTS.find((a) => a.id === candy.unlockAchievementId)?.title ?? 'Conquista'}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {candy.unlockStageId && (
                      <div className="text-[11px] font-bold text-[#0f766e] bg-[#ccfbf1] border border-[#14b8a6]/60 rounded-lg px-2.5 py-1 text-center">
                        Libera grátis na Fase {candy.unlockStageId} (ou antecipe abaixo)
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={!canUnlock}
                      onClick={() => onUnlockCandy(candy.id)}
                      className={`w-full py-2 px-4 rounded-xl font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 tabular-nums ${
                        canUnlock
                          ? 'bg-[#ff4f9a] hover:bg-[#ff68a8] text-white cursor-pointer'
                          : 'bg-slate-100 text-slate-500 cursor-not-allowed'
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
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
};

