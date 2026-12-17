import React from 'react';
import { Check, Crown, Flame, Shield, Sparkles, X } from 'lucide-react';
import { CHEF_SPECIALIZATIONS, EVOLUTION_NODES } from '../game/catalog';
import type { EvolutionBranch, SaveProgressData, SpecializationId } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';

interface EvolutionTreeModalProps {
  save: SaveProgressData;
  onUpgradeNode: (nodeId: string) => void;
  onSelectSpecialization: (specId: SpecializationId) => void;
  onClose: () => void;
}

const BRANCH_META: Record<EvolutionBranch, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  docura: { label: 'Doçura (Ataque)', color: '#ff4f9a', bg: '#fff0f6', icon: <Flame className="w-4 h-4 text-[#ff4f9a]" /> },
  gordura: { label: 'Gordura (Defesa)', color: '#f59e0b', bg: '#fffbeb', icon: <Shield className="w-4 h-4 text-[#f59e0b]" /> },
  astucia: { label: 'Astúcia (Utilidade)', color: '#14b8a6', bg: '#f0fdfa', icon: <Sparkles className="w-4 h-4 text-[#14b8a6]" /> },
};

export const EvolutionTreeModal: React.FC<EvolutionTreeModalProps> = ({
  save,
  onUpgradeNode,
  onSelectSpecialization,
  onClose,
}) => {
  const branches: EvolutionBranch[] = ['docura', 'gordura', 'astucia'];
  const unlockedSpecs = save.unlockedSpecializations ?? [];
  const equippedSpec = save.equippedSpecialization ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Herói e Evolução"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-evolution"
        className="w-full max-w-4xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl">Herói & Evolução</h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] tabular-nums">
              Saldo: {save.sugarCoins} Moedas de Açúcar · {save.caramelCrystals} Cristais de Caramelo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar evolução"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chef Specializations (Swappable Build Archetypes unlocked with Crystals) */}
        <div className="mb-5 rounded-2xl border-2 border-[#3b1732] bg-[#fdf4ff] p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 font-display font-bold text-base sm:text-lg">
              <Crown className="w-4 h-4 text-[#a855f7]" />
              <span>Especializações do Chef (1 ativa por vez)</span>
            </div>
            <span className="text-xs font-semibold text-[#6b3e5b]">
              Desbloqueie com Cristais e alterne quando quiser
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CHEF_SPECIALIZATIONS.map((spec) => {
              const isUnlocked = unlockedSpecs.includes(spec.id);
              const isEquipped = equippedSpec === spec.id;
              const canUnlock = !isUnlocked && save.caramelCrystals >= spec.crystalCost;
              return (
                <div
                  key={spec.id}
                  data-testid={`spec-card-${spec.id}`}
                  className={`rounded-xl border-2 p-3 flex flex-col justify-between gap-2.5 bg-white ${
                    isEquipped ? 'border-[#a855f7] ring-2 ring-[#d8b4fe]' : 'border-[#3b1732]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-display font-bold text-sm">{spec.name}</span>
                      <span
                        className="w-3 h-3 rounded-full border border-[#3b1732] shrink-0"
                        style={{ backgroundColor: spec.accentColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="text-[11px] font-bold text-[#7e22ce] mb-1">{spec.title}</div>
                    <p className="text-xs text-[#5b324e] leading-snug">{spec.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!isUnlocked && !canUnlock}
                    data-testid={`spec-btn-${spec.id}`}
                    onClick={() => onSelectSpecialization(spec.id)}
                    className={`w-full py-1.5 px-3 rounded-lg font-bold text-xs border-2 border-[#3b1732] flex items-center justify-center gap-1.5 ${
                      isEquipped
                        ? 'bg-[#dcfce7] text-[#166534] cursor-pointer'
                        : isUnlocked
                          ? 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] cursor-pointer'
                          : canUnlock
                            ? 'bg-[#a855f7] hover:bg-[#9333ea] text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isEquipped && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>
                      {isEquipped
                        ? 'Ativa (Remover)'
                        : isUnlocked
                          ? 'Equipar'
                          : `Desbloquear (${spec.crystalCost} Cristais)`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {branches.map((branch) => {
            const meta = BRANCH_META[branch];
            const nodes = EVOLUTION_NODES.filter((n) => n.branch === branch);
            return (
              <div
                key={branch}
                className="rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 flex flex-col gap-3 min-w-0"
                style={{ backgroundColor: meta.bg }}
              >
                <div className="flex items-center gap-2 font-display font-bold text-lg pb-2 border-b border-[#3b1732]/15">
                  {meta.icon}
                  <span>{meta.label}</span>
                </div>

                <div className="relative flex flex-col gap-4">
                  {nodes.map((node, index) => {
                    const rank = save.evolutionRanks[node.id] ?? 0;
                    const maxed = rank >= node.maxRank;
                    const reqMet = !node.requiresId || (save.evolutionRanks[node.requiresId] ?? 0) >= 1;
                    const coinCost = Math.round(node.coinCostBase * Math.pow(1.45, rank));
                    const canAfford =
                      !maxed && reqMet && save.sugarCoins >= coinCost && save.caramelCrystals >= node.crystalCost;

                    return (
                      <div key={node.id} className="relative">
                        {index > 0 && (
                          <div
                            aria-hidden="true"
                            className="w-1.5 h-4 mx-auto -mt-4 mb-0 rounded-full"
                            style={{ backgroundColor: reqMet ? meta.color : '#cbd5e1' }}
                          />
                        )}
                        <div className="bg-white rounded-xl border-2 border-[#3b1732] p-3.5 shadow-sm">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-display font-bold text-base">{node.name}</span>
                            <span className="font-mono-num text-xs font-bold text-[#6b3e5b] shrink-0">
                              Nível {rank}/{node.maxRank}
                            </span>
                          </div>
                          <p className="text-xs text-[#5b324e] mb-3 leading-relaxed">{node.description}</p>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onUpgradeNode(node.id)}
                            className={`w-full py-2 px-3 rounded-lg font-bold text-xs border-2 border-[#3b1732] transition-colors text-center leading-tight tabular-nums ${
                              maxed
                                ? 'bg-[#dcfce7] text-[#166534] cursor-default'
                                : canAfford
                                  ? 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] cursor-pointer'
                                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {maxed
                              ? 'Nível Máximo'
                              : !reqMet
                                ? 'Requer nó anterior'
                                : node.crystalCost > 0
                                  ? `Evoluir (${coinCost} Moedas + ${node.crystalCost} Cristal)`
                                  : `Evoluir (${coinCost} Moedas)`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </div>
    </div>
  );
};
