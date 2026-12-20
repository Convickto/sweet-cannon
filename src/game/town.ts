import { CHEF_SPECIALIZATIONS, EVOLUTION_NODES, WORLDS } from './catalog';
import {
  canClaimDailyReward,
  canClaimWorldMastery,
  getReadyAchievementsToClaim,
  getReadyStarMilestones,
} from './progression';
import type { EvolutionNodeDef, SaveProgressData, SpecializationId } from './types';

export type TownBuildingId =
  | 'castelo'
  | 'heroi'
  | 'arsenal'
  | 'loja_forja'
  | 'observatorio'
  | 'mural'
  | 'historia';

export type BuildingVisualStage = 1 | 2 | 3;

export interface TownBuildingDef {
  id: TownBuildingId;
  name: string;
  shortLabel: string;
  subtitle: string;
  xPct: number;
  yPct: number;
  /** Render width multiplier relative to base hotspot size */
  visualScale: number;
  /** Node IDs assigned to this building (all 15 EVOLUTION_NODES partitioned cleanly) */
  evoNodeIds: readonly string[];
  /** Optional Chef Specialization unlocked/equipped inside this building */
  specializationId?: SpecializationId;
  /** Whether the building visually upgrades across Stages 1 → 2 → 3 */
  hasVisualStages: boolean;
}

export const TOWN_BUILDINGS: readonly TownBuildingDef[] = [
  {
    id: 'castelo',
    name: 'Castelo da Confeitaria',
    shortLabel: 'Castelo',
    subtitle: 'Base real da vila · Muralha, Glacê Protetor e Guardião',
    xPct: 49.5,
    yPct: 49.0,
    visualScale: 1.56,
    evoNodeIds: ['gor_castle_wall', 'gor_vitamin'],
    specializationId: 'spec_sentinel',
    hasVisualStages: true,
  },
  {
    id: 'observatorio',
    name: 'Torre do Observatório',
    shortLabel: 'Mapa e Fases',
    subtitle: 'Arquipélago dos 6 mundos, baús de estrelas e chefões',
    xPct: 30.2,
    yPct: 28.5,
    visualScale: 1.02,
    evoNodeIds: [],
    hasVisualStages: false,
  },
  {
    id: 'heroi',
    name: 'Galeria do Herói',
    shortLabel: 'Galeria do Herói',
    subtitle: 'Escudo, regeneração, duração de bônus e Pistoleiro',
    xPct: 25.8,
    yPct: 53.0,
    visualScale: 1.18,
    evoNodeIds: ['gor_shield', 'gor_regen', 'ast_bonus_dur'],
    specializationId: 'spec_gunslinger',
    hasVisualStages: true,
  },
  {
    id: 'loja_forja',
    name: 'Loja & Forja de Cristais',
    shortLabel: 'Loja & Forja',
    subtitle: 'Visuais, boosts, Receita Secreta e Cristalização Rara',
    xPct: 42.2,
    yPct: 70.5,
    visualScale: 1.06,
    evoNodeIds: ['ast_xp', 'ast_crystal_luck'],
    hasVisualStages: true,
  },
  {
    id: 'arsenal',
    name: 'Arsenal de Doces',
    shortLabel: 'Arsenal de Doces',
    subtitle: 'Fábrica do canhão, funis, doces táticos e Alquimista',
    xPct: 63.0,
    yPct: 29.8,
    visualScale: 1.24,
    evoNodeIds: [
      'doc_power',
      'doc_cadence',
      'doc_crit',
      'doc_magazine',
      'doc_overdrive',
      'ast_funnel',
      'ast_magnet',
      'ast_storage',
    ],
    specializationId: 'spec_alchemist',
    hasVisualStages: true,
  },
  {
    id: 'historia',
    name: 'Salão da História',
    shortLabel: 'História',
    subtitle: 'Arquivo dos capítulos, crônicas e chefões derrotados',
    xPct: 78.2,
    yPct: 44.2,
    visualScale: 0.90,
    evoNodeIds: [],
    hasVisualStages: false,
  },
  {
    id: 'mural',
    name: 'Mural da Confeitaria',
    shortLabel: 'Mural',
    subtitle: 'Conquistas, missões diárias e troféus de mestre',
    xPct: 70.8,
    yPct: 68.0,
    visualScale: 0.92,
    evoNodeIds: [],
    hasVisualStages: false,
  },
];

const BUILDING_BY_ID = new Map<TownBuildingId, TownBuildingDef>(
  TOWN_BUILDINGS.map((b) => [b.id, b])
);

const NODE_TO_BUILDING = new Map<string, TownBuildingDef>();
for (const b of TOWN_BUILDINGS) {
  for (const nodeId of b.evoNodeIds) {
    NODE_TO_BUILDING.set(nodeId, b);
  }
}

export function getTownBuildingById(id: TownBuildingId): TownBuildingDef {
  return BUILDING_BY_ID.get(id) ?? TOWN_BUILDINGS[0];
}

export function getBuildingForEvolutionNode(nodeId: string): TownBuildingDef | undefined {
  return NODE_TO_BUILDING.get(nodeId);
}

export function getAllMappedEvolutionNodeIds(): string[] {
  return TOWN_BUILDINGS.flatMap((b) => b.evoNodeIds);
}

export function getAllMappedSpecializationIds(): SpecializationId[] {
  return TOWN_BUILDINGS.map((b) => b.specializationId).filter(
    (s): s is SpecializationId => Boolean(s)
  );
}

export function getEvolutionNodeCoinCost(node: EvolutionNodeDef, currentRank: number): number {
  return Math.round(node.coinCostBase * Math.pow(1.45, currentRank));
}

export function canAffordEvolutionNode(save: SaveProgressData, nodeId: string): boolean {
  const node = EVOLUTION_NODES.find((n) => n.id === nodeId);
  if (!node) return false;
  const currentRank = save.evolutionRanks[nodeId] ?? 0;
  if (currentRank >= node.maxRank) return false;
  if (node.requiresId && (save.evolutionRanks[node.requiresId] ?? 0) < 1) return false;
  const coinCost = getEvolutionNodeCoinCost(node, currentRank);
  return save.sugarCoins >= coinCost && save.caramelCrystals >= node.crystalCost;
}

export function getBuildingVisualStage(progressPct: number): BuildingVisualStage {
  if (progressPct >= 0.75) return 3;
  if (progressPct >= 0.34) return 2;
  return 1;
}

export function getTotalEvolutionRanks(save: SaveProgressData): {
  currentRanks: number;
  maxRanks: number;
  pct: number;
} {
  let currentRanks = 0;
  let maxRanks = 0;
  for (const node of EVOLUTION_NODES) {
    maxRanks += node.maxRank;
    currentRanks += Math.min(node.maxRank, save.evolutionRanks[node.id] ?? 0);
  }
  return {
    currentRanks,
    maxRanks,
    pct: maxRanks > 0 ? currentRanks / maxRanks : 0,
  };
}

/**
 * Overall City Level grows organically with invested building ranks (1 → 14+ max).
 */
export function getCityLevel(save: SaveProgressData): number {
  const { currentRanks } = getTotalEvolutionRanks(save);
  return 1 + Math.floor(currentRanks / 3);
}

export interface BuildingProgressSnapshot {
  buildingId: TownBuildingId;
  currentRanks: number;
  maxRanks: number;
  pct: number;
  stage: BuildingVisualStage;
  affordableNodeCount: number;
  canUnlockSpecialization: boolean;
  affordableCount: number;
  nextNodeId: string | null;
}

export function getBuildingProgress(
  buildingId: TownBuildingId,
  save: SaveProgressData
): BuildingProgressSnapshot {
  const def = getTownBuildingById(buildingId);

  // Castelo's visual stage tracks the entire Confectionery City progress
  if (buildingId === 'castelo') {
    const cityTotals = getTotalEvolutionRanks(save);
    let ownCurrent = 0;
    let ownMax = 0;
    let affordableNodeCount = 0;
    let nextNodeId: string | null = null;
    for (const nodeId of def.evoNodeIds) {
      const node = EVOLUTION_NODES.find((n) => n.id === nodeId);
      if (!node) continue;
      const rank = Math.min(node.maxRank, save.evolutionRanks[nodeId] ?? 0);
      ownCurrent += rank;
      ownMax += node.maxRank;
      if (canAffordEvolutionNode(save, nodeId)) {
        affordableNodeCount += 1;
        if (!nextNodeId) nextNodeId = nodeId;
      } else if (!nextNodeId && rank < node.maxRank) {
        nextNodeId = nodeId;
      }
    }
    const specDef = def.specializationId
      ? CHEF_SPECIALIZATIONS.find((s) => s.id === def.specializationId)
      : undefined;
    const canUnlockSpecialization = Boolean(
      specDef &&
        !(save.unlockedSpecializations ?? []).includes(specDef.id) &&
        save.caramelCrystals >= specDef.crystalCost
    );
    return {
      buildingId,
      currentRanks: ownCurrent,
      maxRanks: ownMax,
      pct: cityTotals.pct,
      stage: getBuildingVisualStage(cityTotals.pct),
      affordableNodeCount,
      canUnlockSpecialization,
      affordableCount: affordableNodeCount + (canUnlockSpecialization ? 1 : 0),
      nextNodeId,
    };
  }

  let currentRanks = 0;
  let maxRanks = 0;
  let affordableNodeCount = 0;
  let nextNodeId: string | null = null;

  for (const nodeId of def.evoNodeIds) {
    const node = EVOLUTION_NODES.find((n) => n.id === nodeId);
    if (!node) continue;
    const rank = Math.min(node.maxRank, save.evolutionRanks[nodeId] ?? 0);
    currentRanks += rank;
    maxRanks += node.maxRank;
    if (canAffordEvolutionNode(save, nodeId)) {
      affordableNodeCount += 1;
      if (!nextNodeId) nextNodeId = nodeId;
    } else if (!nextNodeId && rank < node.maxRank) {
      nextNodeId = nodeId;
    }
  }

  const specDef = def.specializationId
    ? CHEF_SPECIALIZATIONS.find((s) => s.id === def.specializationId)
    : undefined;
  const canUnlockSpecialization = Boolean(
    specDef &&
      !(save.unlockedSpecializations ?? []).includes(specDef.id) &&
      save.caramelCrystals >= specDef.crystalCost
  );

  const pct = maxRanks > 0 ? currentRanks / maxRanks : 0;
  const stage = def.hasVisualStages ? getBuildingVisualStage(pct) : 1;

  return {
    buildingId,
    currentRanks,
    maxRanks,
    pct,
    stage,
    affordableNodeCount,
    canUnlockSpecialization,
    affordableCount: affordableNodeCount + (canUnlockSpecialization ? 1 : 0),
    nextNodeId,
  };
}

export function getTownNotificationCounts(save: SaveProgressData): Record<TownBuildingId, number> {
  const readyAchievements = getReadyAchievementsToClaim(save).length;
  const readyStarChests = getReadyStarMilestones(save).length;
  const readyWorldMasteries = WORLDS.filter((w) => canClaimWorldMastery(save, w.id)).length;
  const dailyBonus = canClaimDailyReward(save) ? 1 : 0;

  return {
    castelo: getBuildingProgress('castelo', save).affordableCount,
    heroi: getBuildingProgress('heroi', save).affordableCount,
    arsenal: getBuildingProgress('arsenal', save).affordableCount,
    loja_forja: getBuildingProgress('loja_forja', save).affordableCount,
    observatorio: readyStarChests + readyWorldMasteries,
    mural: readyAchievements + dailyBonus,
    historia: 0,
  };
}

export function getBuildingEvolutionNodes(buildingId: TownBuildingId): EvolutionNodeDef[] {
  const def = getTownBuildingById(buildingId);
  return def.evoNodeIds
    .map((id) => EVOLUTION_NODES.find((n) => n.id === id))
    .filter((n): n is EvolutionNodeDef => Boolean(n));
}

export function getBuildingStageLabel(stage: BuildingVisualStage): string {
  if (stage === 3) return 'Estágio III · Real';
  if (stage === 2) return 'Estágio II · Evoluído';
  return 'Estágio I · Base';
}
