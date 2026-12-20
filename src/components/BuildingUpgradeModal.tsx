import React from 'react';
import { Sparkles } from 'lucide-react';
import {
  getBuildingProgress,
  getBuildingStageLabel,
  getCityLevel,
  getTownBuildingById,
  getTotalEvolutionRanks,
  type TownBuildingId,
} from '../game/town';
import type { SaveProgressData, SpecializationId } from '../game/types';
import { BakeryCurrencyBar } from './CandyFrameDecorations';
import { CandyModalHeader, CandyModalShell } from './CandyModalShell';
import { EvolutionNodeList } from './EvolutionNodeList';
import { TownBuildingArt } from './TownBuildingArt';

interface BuildingUpgradeModalProps {
  buildingId: 'castelo' | 'heroi';
  save: SaveProgressData;
  onUpgradeNode: (nodeId: string) => void;
  onSelectSpecialization: (specId: SpecializationId) => void;
  onNavigateBuilding: (buildingId: TownBuildingId) => void;
  onClose: () => void;
}

export const BuildingUpgradeModal: React.FC<BuildingUpgradeModalProps> = ({
  buildingId,
  save,
  onUpgradeNode,
  onSelectSpecialization,
  onNavigateBuilding,
  onClose,
}) => {
  const def = getTownBuildingById(buildingId);
  const progress = getBuildingProgress(buildingId, save);
  const cityLevel = getCityLevel(save);
  const cityTotals = getTotalEvolutionRanks(save);
  const pctRounded = Math.round(progress.pct * 100);

  return (
    <CandyModalShell
      ariaLabel={def.name}
      testId={`modal-${buildingId}`}
      maxWidthClass="max-w-3xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[91dvh]"
      surface="wood"
      frosting={buildingId === 'castelo' ? 'strawberry' : 'caramel'}
      onClose={onClose}
    >
      <CandyModalHeader
        title={def.name}
        subtitle={
          buildingId === 'castelo'
            ? `Nível da Cidade ${cityLevel} · ${cityTotals.currentRanks}/${cityTotals.maxRanks} melhorias`
            : `${progress.currentRanks}/${progress.maxRanks} níveis neste prédio`
        }
        rightSlot={
          <div className="hidden sm:block">
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>
        }
        closeAriaLabel={`Fechar ${def.name}`}
        onClose={onClose}
      />

      <div className="overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-6">
        <div className="bakery-parchment-sheet rounded-3xl p-4 sm:p-5 space-y-5">
          {/* Building Visual Stage Banner */}
          <div className="rounded-2xl candy-wafer-card p-3.5 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-b from-[#fff3da] to-[#f4dcb9] border-2 border-[#c88141] p-1.5">
              <TownBuildingArt
                buildingId={buildingId}
                stage={progress.stage}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex-1 w-full min-w-0 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#ffe76b] border-2 border-[#4a2216] font-candy text-xs text-[#3b1912]">
                  <Sparkles className="w-3.5 h-3.5" />
                  {getBuildingStageLabel(progress.stage)}
                </span>
                <span className="font-candy-num text-sm text-[#5c2c1d]">{pctRounded}%</span>
              </div>

              <p className="text-xs sm:text-sm font-display font-medium text-[#5b3228]">
                {def.subtitle}
              </p>

              <div className="w-full h-3 rounded-full bg-[#e6d1b6] border-2 border-[#4a2216] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#ff74b8] via-[#fbbf24] to-[#22c55e] transition-all duration-300"
                  style={{ width: `${Math.max(4, pctRounded)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[10.5px] font-display font-bold text-[#6c3f31]">
                <span>Estágio I</span>
                <span>Estágio II (34%)</span>
                <span>Estágio III (75%)</span>
              </div>
            </div>
          </div>

          {/* Mobile compact currency bar */}
          <div className="sm:hidden flex justify-center">
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>

          <EvolutionNodeList
            nodeIds={def.evoNodeIds}
            specializationId={def.specializationId}
            save={save}
            currentBuildingId={buildingId}
            onUpgradeNode={onUpgradeNode}
            onSelectSpecialization={onSelectSpecialization}
            onNavigateBuilding={onNavigateBuilding}
          />
        </div>
      </div>
    </CandyModalShell>
  );
};
