import React from 'react';
import { ArrowRight, Check, Coins, Gem, Lock, Sparkles } from 'lucide-react';
import { CHEF_SPECIALIZATIONS, EVOLUTION_NODES } from '../game/catalog';
import {
  getBuildingForEvolutionNode,
  getEvolutionNodeCoinCost,
  type TownBuildingId,
} from '../game/town';
import type { SaveProgressData, SpecializationId } from '../game/types';

interface EvolutionNodeListProps {
  nodeIds: readonly string[];
  specializationId?: SpecializationId;
  save: SaveProgressData;
  currentBuildingId: TownBuildingId;
  onUpgradeNode: (nodeId: string) => void;
  onSelectSpecialization?: (specId: SpecializationId) => void;
  onNavigateBuilding?: (buildingId: TownBuildingId) => void;
}

export const EvolutionNodeList: React.FC<EvolutionNodeListProps> = ({
  nodeIds,
  specializationId,
  save,
  currentBuildingId,
  onUpgradeNode,
  onSelectSpecialization,
  onNavigateBuilding,
}) => {
  const nodes = nodeIds
    .map((id) => EVOLUTION_NODES.find((n) => n.id === id))
    .filter((n): n is NonNullable<typeof n> => Boolean(n));

  const specDef = specializationId
    ? CHEF_SPECIALIZATIONS.find((s) => s.id === specializationId)
    : undefined;
  const specUnlocked = specDef ? (save.unlockedSpecializations ?? []).includes(specDef.id) : false;
  const specEquipped = specDef ? save.equippedSpecialization === specDef.id : false;
  const canUnlockSpec = Boolean(
    specDef && !specUnlocked && save.caramelCrystals >= specDef.crystalCost
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {nodes.map((node) => {
          const rank = save.evolutionRanks[node.id] ?? 0;
          const maxed = rank >= node.maxRank;
          const reqNode = node.requiresId
            ? EVOLUTION_NODES.find((n) => n.id === node.requiresId)
            : undefined;
          const reqMet = !node.requiresId || (save.evolutionRanks[node.requiresId] ?? 0) >= 1;
          const reqBuilding = node.requiresId
            ? getBuildingForEvolutionNode(node.requiresId)
            : undefined;
          const reqInOtherBuilding = Boolean(
            reqBuilding && reqBuilding.id !== currentBuildingId
          );

          const coinCost = getEvolutionNodeCoinCost(node, rank);
          const canAfford =
            reqMet &&
            !maxed &&
            save.sugarCoins >= coinCost &&
            save.caramelCrystals >= node.crystalCost;

          return (
            <div
              key={node.id}
              data-testid={`evo-node-${node.id}`}
              className={`candy-wafer-card rounded-2xl p-3.5 flex flex-col justify-between gap-2.5 min-w-0 ${
                maxed ? 'ring-2 ring-[#22c55e]' : canAfford ? 'ring-2 ring-[#f59e0b]' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-candy text-base text-[#3b1912] leading-tight">
                    {node.name}
                  </h4>
                  <span className="px-2 py-0.5 rounded-lg bg-[#fff0db] border border-[#c88141] font-candy-num text-xs text-[#5c2c1d] shrink-0">
                    {rank}/{node.maxRank}
                  </span>
                </div>

                {/* Visual rank pips */}
                <div className="flex items-center gap-1 mb-2" aria-hidden="true">
                  {Array.from({ length: node.maxRank }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 flex-1 rounded-full border border-[#4a2216] ${
                        idx < rank
                          ? 'bg-gradient-to-r from-[#ff74b8] to-[#ffd63b]'
                          : 'bg-[#e8d5bd]'
                      }`}
                    />
                  ))}
                </div>

                <p className="text-xs font-display font-medium text-[#5b3228] leading-relaxed">
                  {node.description}
                </p>

                {!reqMet && reqNode && (
                  <div className="mt-2">
                    {reqInOtherBuilding && reqBuilding && onNavigateBuilding ? (
                      <button
                        type="button"
                        onClick={() => onNavigateBuilding(reqBuilding.id)}
                        className="w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#fef3c7] border border-[#d97706] text-[11px] font-display font-bold text-[#92400e] hover:brightness-95 cursor-pointer text-left"
                      >
                        <span className="truncate">
                          Requer: {reqNode.name} ({reqBuilding.shortLabel})
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 text-[11px] font-display font-bold text-[#9a3412] bg-[#ffedd5] border border-[#fb923c] px-2 py-1 rounded-lg">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Requer: {reqNode.name}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {maxed ? (
                <div className="py-2 px-3 rounded-xl candy-btn-green font-candy text-xs sm:text-sm flex items-center justify-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Nível Máximo</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid={`upgrade-node-${node.id}`}
                  disabled={!canAfford}
                  onClick={() => onUpgradeNode(node.id)}
                  className={`w-full py-2 px-3 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-2 tabular-nums ${
                    canAfford ? 'candy-btn-pink cursor-pointer' : 'candy-btn-locked cursor-not-allowed'
                  }`}
                >
                  <span>Evoluir</span>
                  <span className="inline-flex items-center gap-1 text-xs bg-black/15 px-2 py-0.5 rounded-lg">
                    <Coins className="w-3.5 h-3.5 text-[#ffe76b]" />
                    {coinCost}
                  </span>
                  {node.crystalCost > 0 && (
                    <span className="inline-flex items-center gap-0.5 text-xs bg-black/15 px-2 py-0.5 rounded-lg">
                      <Gem className="w-3.5 h-3.5 text-[#67e8f9]" />
                      {node.crystalCost}
                    </span>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {specDef && onSelectSpecialization && (
        <div
          data-testid={`spec-card-${specDef.id}`}
          className="rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-r from-[#fff8ee] to-[#f3e8ff] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <Sparkles className="w-4 h-4 shrink-0" style={{ color: specDef.accentColor }} />
              <span className="text-[10.5px] font-candy uppercase tracking-wider text-[#6b21a8]">
                Especialização do Chef · {specDef.title}
              </span>
            </div>
            <h4 className="font-candy text-lg text-[#3b1912]">{specDef.name}</h4>
            <p className="text-xs font-display font-medium text-[#5b3228] leading-snug mt-0.5">
              {specDef.description}
            </p>
          </div>

          <button
            type="button"
            data-testid={`spec-btn-${specDef.id}`}
            disabled={!specUnlocked && !canUnlockSpec}
            onClick={() => onSelectSpecialization(specDef.id)}
            className={`shrink-0 py-2.5 px-4 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1.5 whitespace-nowrap ${
              specEquipped
                ? 'candy-btn-green cursor-pointer'
                : specUnlocked
                  ? 'candy-btn-gold cursor-pointer'
                  : canUnlockSpec
                    ? 'candy-btn-purple cursor-pointer'
                    : 'candy-btn-locked cursor-not-allowed'
            }`}
          >
            {specEquipped ? (
              <>
                <Check className="w-4 h-4" />
                <span>Equipada</span>
              </>
            ) : specUnlocked ? (
              <span>Equipar</span>
            ) : (
              <>
                <Gem className="w-4 h-4" />
                <span>Desbloquear ({specDef.crystalCost})</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
