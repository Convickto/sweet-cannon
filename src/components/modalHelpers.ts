import { ACHIEVEMENTS, EVOLUTION_NODES, SHOP_ITEMS, STAGES } from '../game/catalog';
import type {
  AchievementDef,
  EvolutionBranch,
  EvolutionNodeDef,
  StageDefinition,
} from '../game/types';

export const EVOLUTION_BRANCH_ORDER: readonly EvolutionBranch[] = [
  'docura',
  'gordura',
  'astucia',
];

export const ACHIEVEMENT_BY_ID: ReadonlyMap<string, AchievementDef> = new Map(
  ACHIEVEMENTS.map((ach) => [ach.id, ach])
);

export function getAchievementTitle(achievementId?: string): string {
  if (!achievementId) return 'Conquista';
  return ACHIEVEMENT_BY_ID.get(achievementId)?.title ?? 'Conquista';
}

export const SKIN_ACCENT_BY_ID: ReadonlyMap<string, string> = new Map(
  SHOP_ITEMS.filter((item) => item.type === 'skin').map((item) => [item.targetId, item.accentColor])
);

export const STAGES_BY_WORLD: ReadonlyMap<number, readonly StageDefinition[]> = (() => {
  const map = new Map<number, StageDefinition[]>();
  for (const stage of STAGES) {
    let list = map.get(stage.worldId);
    if (!list) {
      list = [];
      map.set(stage.worldId, list);
    }
    list.push(stage);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.stageInWorld - b.stageInWorld);
  }
  return map;
})();

export const STAGE_BY_ORDER: ReadonlyMap<number, StageDefinition> = new Map(
  STAGES.map((stage) => [stage.order, stage])
);

export const EVOLUTION_NODES_BY_BRANCH: Record<EvolutionBranch, readonly EvolutionNodeDef[]> = {
  docura: EVOLUTION_NODES.filter((n) => n.branch === 'docura'),
  gordura: EVOLUTION_NODES.filter((n) => n.branch === 'gordura'),
  astucia: EVOLUTION_NODES.filter((n) => n.branch === 'astucia'),
};
