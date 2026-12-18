import React, { useCallback, useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { CHEF_SPECIALIZATIONS, EVOLUTION_NODES } from '../game/catalog';
import { xpRequiredForLevel } from '../game/rules';
import type {
  ChefSpecializationDef,
  EvolutionBranch,
  EvolutionNodeDef,
  SaveProgressData,
  SpecializationId,
} from '../game/types';
import {
  BakeryCurrencyBar,
  CandyCloseButton,
  CandyRibbonHeader,
  FrostingDripTop,
} from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';
import {
  EvolutionNodeArtwork,
  HeroBakeryShowcaseBanner,
  SpecializationArtwork,
} from './HeroGalleryArt';
import { EVOLUTION_BRANCH_ORDER, EVOLUTION_NODES_BY_BRANCH } from './modalHelpers';

interface EvolutionTreeModalProps {
  save: SaveProgressData;
  onUpgradeNode: (nodeId: string) => void;
  onSelectSpecialization: (specId: SpecializationId) => void;
  onClose: () => void;
}

type GalleryTab = 'all' | 'specs' | EvolutionBranch;

const BOOKMARK_TABS: readonly {
  id: GalleryTab;
  label: string;
  bg: string;
  activeBg: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'all',
    label: 'Visão Geral',
    bg: 'from-[#85462f] to-[#5e2c1d] text-[#ffe4b5]',
    activeBg: 'from-[#ff74b8] to-[#dc1f77] text-white',
    icon: <Award className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'specs',
    label: 'Especializações',
    bg: 'from-[#ff74b8] to-[#d92678] text-white',
    activeBg: 'from-[#ff8ec7] to-[#be185d] text-white',
    icon: <Crown className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'docura',
    label: 'Doçura',
    bg: 'from-[#fbbf24] to-[#d97706] text-[#3b1912]',
    activeBg: 'from-[#fde047] to-[#b45309] text-[#3b1912]',
    icon: <Flame className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'gordura',
    label: 'Gordura',
    bg: 'from-[#4ade80] to-[#16a34a] text-[#052e16]',
    activeBg: 'from-[#86efac] to-[#15803d] text-[#052e16]',
    icon: <Shield className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'astucia',
    label: 'Astúcia',
    bg: 'from-[#c084fc] to-[#7e22ce] text-white',
    activeBg: 'from-[#d8b4fe] to-[#6b21a8] text-white',
    icon: <Sparkles className="w-4 h-4 shrink-0" />,
  },
];

const SPEC_RARITY: Record<SpecializationId, { label: string; badgeClass: string }> = {
  spec_alchemist: { label: 'ÉPICO', badgeClass: 'bg-[#9333ea] text-white border-[#3b0764]' },
  spec_sentinel: { label: 'RARO', badgeClass: 'bg-[#16a34a] text-white border-[#14532d]' },
  spec_gunslinger: { label: 'LENDÁRIO', badgeClass: 'bg-[#d97706] text-white border-[#451a03]' },
};

const BRANCH_META: Record<
  EvolutionBranch,
  { label: string; subtitle: string; bg: string; icon: React.ReactNode }
> = {
  docura: {
    label: 'Doçura',
    subtitle: 'Ataque, Cadência e Críticos',
    bg: '#fff3f8',
    icon: <Flame className="w-5 h-5 text-[#db2777]" />,
  },
  gordura: {
    label: 'Gordura',
    subtitle: 'Defesa, Muralha e Regeneração',
    bg: '#fffbeb',
    icon: <Shield className="w-5 h-5 text-[#d97706]" />,
  },
  astucia: {
    label: 'Astúcia',
    subtitle: 'Economia, Cristais e Especial',
    bg: '#f0fdfa',
    icon: <Sparkles className="w-5 h-5 text-[#0d9488]" />,
  },
};

const DEFAULT_EXPANDED_NODES: Record<string, boolean> = {
  doc_power: true,
  gor_shield: true,
  ast_funnel: true,
};

const ALL_EXPANDED_NODES: Record<string, boolean> = Object.fromEntries(
  EVOLUTION_NODES.map((n) => [n.id, true])
);

const SpecializationCard: React.FC<{
  spec: ChefSpecializationDef;
  isUnlocked: boolean;
  isEquipped: boolean;
  canUnlock: boolean;
  onSelect: (specId: SpecializationId) => void;
}> = React.memo(({ spec, isUnlocked, isEquipped, canUnlock, onSelect }) => {
  const rarity = SPEC_RARITY[spec.id];

  return (
    <div
      data-testid={`spec-card-${spec.id}`}
      className={`candy-wafer-card rounded-2xl p-3 sm:p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all ${
        isEquipped ? 'ring-3 ring-[#9333ea] bg-gradient-to-r from-[#faf5ff] to-[#fff9ef]' : ''
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <SpecializationArtwork specId={spec.id} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
            <h4 className="font-candy text-base sm:text-lg text-[#3b1912] leading-tight">
              {spec.name}
            </h4>
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-candy tracking-wide ${rarity.badgeClass}`}
            >
              {rarity.label}
            </span>
            {isEquipped && (
              <span className="px-2 py-0.5 rounded-md bg-[#16a34a] text-white border border-[#133c22] font-candy text-[10px] tracking-wide">
                ATIVA
              </span>
            )}
          </div>
          <div
            className="text-[11px] font-display font-extrabold uppercase tracking-wider mb-0.5"
            style={{ color: spec.accentColor }}
          >
            {spec.title}
          </div>
          <p className="text-xs sm:text-[13px] text-[#5b3228] leading-snug font-display font-medium">
            {spec.description}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={!isUnlocked && !canUnlock}
        data-testid={`spec-btn-${spec.id}`}
        onClick={() => onSelect(spec.id)}
        className={`w-full sm:w-44 py-2.5 px-3.5 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1.5 shrink-0 transition-all ${
          isEquipped
            ? 'candy-btn-green cursor-pointer'
            : isUnlocked
              ? 'candy-btn-gold cursor-pointer'
              : canUnlock
                ? 'candy-btn-purple cursor-pointer'
                : 'candy-btn-locked cursor-not-allowed opacity-85'
        }`}
      >
        {isEquipped && <Check className="w-4 h-4 shrink-0" />}
        {!isUnlocked && !canUnlock && <Lock className="w-3.5 h-3.5 shrink-0" />}
        <span>
          {isEquipped
            ? 'Especialização Ativa'
            : isUnlocked
              ? 'Equipar Estilo'
              : `Desbloquear (${spec.crystalCost} Cristais)`}
        </span>
      </button>
    </div>
  );
});
SpecializationCard.displayName = 'SpecializationCard';

const EvolutionNodeCard: React.FC<{
  node: EvolutionNodeDef;
  branch: EvolutionBranch;
  rank: number;
  reqMet: boolean;
  sugarCoins: number;
  caramelCrystals: number;
  isExpanded: boolean;
  onToggleExpand: (nodeId: string) => void;
  onUpgrade: (nodeId: string) => void;
}> = React.memo(
  ({
    node,
    branch,
    rank,
    reqMet,
    sugarCoins,
    caramelCrystals,
    isExpanded,
    onToggleExpand,
    onUpgrade,
  }) => {
    const maxed = rank >= node.maxRank;
    const coinCost = Math.round(node.coinCostBase * Math.pow(1.45, rank));
    const canAfford =
      !maxed && reqMet && sugarCoins >= coinCost && caramelCrystals >= node.crystalCost;

    return (
      <div
        className={`rounded-2xl border-2 transition-all duration-200 overflow-hidden bg-white shadow-xs ${
          maxed
            ? 'border-[#16a34a] bg-[#f0fdf4]'
            : reqMet
              ? 'border-[#5c2c1d]'
              : 'border-[#94a3b8] opacity-85 bg-slate-50'
        }`}
      >
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => onToggleExpand(node.id)}
          className="w-full p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#fff7ea]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <EvolutionNodeArtwork nodeId={node.id} branch={branch} maxed={maxed} locked={!reqMet} />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm text-[#3b1912] truncate">
                {node.name}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#6c3f31]">
                <span className="tabular-nums">
                  Nível {rank}/{node.maxRank}
                </span>
                {!reqMet && node.requiresId && (
                  <span className="text-[#b91c1c]">· Requer anterior</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {maxed ? (
              <span className="px-1.5 py-0.5 rounded-md bg-[#16a34a] text-white font-candy text-[10px]">
                MÁX
              </span>
            ) : canAfford ? (
              <span className="px-1.5 py-0.5 rounded-md bg-[#ffd63b] text-[#3b1912] border border-[#4a2216] font-candy text-[10px]">
                PRONTO
              </span>
            ) : null}
            <span className="p-1 text-[#5c2c1d]">
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </span>
          </div>
        </button>

        {isExpanded && (
          <div className="px-3 pb-3 pt-2 border-t border-[#5c2c1d]/15 bg-gradient-to-b from-white to-[#fff9ef]">
            <p className="text-xs text-[#5b3228] mb-2.5 leading-relaxed font-display font-medium">
              {node.description}
            </p>

            <div className="flex items-center gap-1 mb-2.5">
              {Array.from({ length: node.maxRank }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full border border-[#4a2216] ${
                    idx < rank ? 'bg-[#ff4f9a]' : 'bg-[#f3e5d5]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              disabled={!canAfford}
              data-testid={`upgrade-node-${node.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onUpgrade(node.id);
              }}
              className={`w-full py-2 px-3 rounded-xl font-candy text-xs sm:text-sm text-center leading-tight tabular-nums flex items-center justify-center gap-1.5 transition-all ${
                maxed
                  ? 'candy-btn-green cursor-default'
                  : canAfford
                    ? 'candy-btn-gold cursor-pointer'
                    : 'candy-btn-locked cursor-not-allowed opacity-85'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>
                {maxed
                  ? 'Nível Máximo'
                  : !reqMet
                    ? 'Requer Anterior'
                    : node.crystalCost > 0
                      ? `Evoluir (${coinCost}M + ${node.crystalCost}C)`
                      : `Evoluir (${coinCost} Moedas)`}
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }
);
EvolutionNodeCard.displayName = 'EvolutionNodeCard';

const GalleryTabBar: React.FC<{
  variant: 'bookmark' | 'tray';
  activeTab: GalleryTab;
  onSelect: (tab: GalleryTab) => void;
  extra?: React.ReactNode;
}> = React.memo(({ variant, activeTab, onSelect, extra }) => {
  if (variant === 'tray') {
    return (
      <div className="relative z-20 px-3 py-2 bg-[#2b100d] border-t-3 border-[#5e2c1d] flex items-center justify-start sm:justify-center gap-2 overflow-x-auto shrink-0">
        {BOOKMARK_TABS.map((t) => {
          const selected = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-candy tracking-wide cursor-pointer whitespace-nowrap transition-all ${
                selected
                  ? 'bg-[#6b2d1f] border-[#ff74b8] text-white shadow-[0_0_12px_rgba(255,116,184,0.45)]'
                  : 'bg-[#411d16] border-[#6b3624] text-[#f5d5b8] hover:bg-[#54261c]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label="Seções da Galeria do Herói"
      className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0 md:w-44 shrink-0"
    >
      {BOOKMARK_TABS.map((t) => {
        const isSelected = activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(t.id)}
            className={`flex items-center gap-2 px-3 py-2 sm:py-2.5 rounded-xl md:rounded-l-2xl md:rounded-r-lg border-[2.5px] border-[#2b100d] bg-gradient-to-b font-candy text-xs sm:text-sm tracking-wide cursor-pointer whitespace-nowrap shrink-0 transition-transform ${
              isSelected
                ? `${t.activeBg} shadow-[0_3px_0_#2b100d] ring-2 ring-[#ffe76b] md:translate-x-1`
                : `${t.bg} opacity-90 hover:opacity-100 shadow-[0_2px_0_#2b100d]`
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        );
      })}
      {extra}
    </div>
  );
});
GalleryTabBar.displayName = 'GalleryTabBar';

export const EvolutionTreeModal: React.FC<EvolutionTreeModalProps> = ({
  save,
  onUpgradeNode,
  onSelectSpecialization,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<GalleryTab>('all');
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>(DEFAULT_EXPANDED_NODES);

  const unlockedSpecsSet = useMemo(
    () => new Set(save.unlockedSpecializations ?? []),
    [save.unlockedSpecializations]
  );
  const equippedSpec = save.equippedSpecialization ?? null;
  const xpNeeded = useMemo(() => xpRequiredForLevel(save.level), [save.level]);

  const toggleNodeExpand = useCallback((nodeId: string) => {
    setExpandedNodes((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  }, []);

  const expandAll = useCallback(() => setExpandedNodes(ALL_EXPANDED_NODES), []);
  const collapseAll = useCallback(() => setExpandedNodes({}), []);

  const showSpecs = activeTab === 'all' || activeTab === 'specs';
  const visibleBranches = useMemo(
    () =>
      activeTab === 'all'
        ? EVOLUTION_BRANCH_ORDER
        : activeTab === 'specs'
          ? []
          : [activeTab],
    [activeTab]
  );

  return (
    <CandyModalShell
      ariaLabel="Galeria do Herói e Evolução"
      testId="modal-evolution"
      maxWidthClass="max-w-5xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[93dvh]"
      paddingClass="p-2 sm:p-4"
      surface="wood"
      frosting="strawberry"
      onClose={onClose}
    >
      {/* Top Bar: Cocoa Currencies + Peppermint Close Button */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-4 pt-6 pb-2 sm:px-7 sm:pt-7 shrink-0">
        <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} />
        <CandyCloseButton onClick={onClose} ariaLabel="Fechar evolução" />
      </div>

      {/* Scrollable Gallery Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-5">
        {/* Frosted Bakery Signboard Title */}
        <div className="relative mx-auto max-w-2xl text-center mb-3.5">
          <div className="bakery-signboard rounded-2xl px-4 pt-5 pb-2.5 sm:px-8 sm:pt-6 sm:pb-3 inline-block w-full sm:w-auto relative overflow-hidden">
            <FrostingDripTop variant="strawberry" heightClass="h-3.5 sm:h-4" />
            <h2 className="font-candy text-2xl sm:text-4xl text-[#fff8ee] text-stroke-candy leading-none tracking-wide uppercase">
              Galeria do Herói
            </h2>
            <div className="mt-1 inline-block px-3 py-0.5 rounded-full bg-[#240c09] border border-[#c88141]/60 font-display text-[11px] sm:text-xs font-extrabold text-[#ffe4b5] tracking-wider uppercase">
              Evolua, Experimente, Domine!
            </div>
          </div>
        </div>

        {/* Illustrated Bakery Hero Showcase Scene */}
        <HeroBakeryShowcaseBanner level={save.level} xp={save.xp} xpNeeded={xpNeeded} />

        {/* Main Workspace: Left Bookmark Ribbon Tabs (Desktop) + Parchment Sheet */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch">
          <GalleryTabBar
            variant="bookmark"
            activeTab={activeTab}
            onSelect={setActiveTab}
            extra={
              visibleBranches.length > 0 ? (
                <div className="hidden md:flex flex-col gap-1.5 mt-2 pt-2 border-t border-[#85462f]/60">
                  <button
                    type="button"
                    onClick={expandAll}
                    className="candy-btn-cream px-2.5 py-1.5 rounded-xl text-xs font-display font-bold cursor-pointer text-center"
                  >
                    Expandir Todos
                  </button>
                  <button
                    type="button"
                    onClick={collapseAll}
                    className="candy-btn-cream px-2.5 py-1.5 rounded-xl text-xs font-display font-bold cursor-pointer text-center"
                  >
                    Recolher Todos
                  </button>
                </div>
              ) : undefined
            }
          />

          {/* Warm Parchment Sheet with Chocolate Rim */}
          <div className="flex-1 min-w-0 bakery-parchment-sheet rounded-3xl overflow-hidden relative">
            <FrostingDripTop variant="chocolate" heightClass="h-3.5" />
            <div className="p-3.5 pt-5 sm:p-5 sm:pt-6 space-y-5">
              {/* Chef Specializations Section */}
              {showSpecs && (
                <section aria-label="Especializações do Chef">
                  <CandyRibbonHeader
                    title="Especializações do Chef"
                    subtitle="Escolha seu estilo (1 ativa por vez) com Cristais de Caramelo"
                    icon={<Crown className="w-5 h-5 text-[#7e22ce]" />}
                  />
                  <div className="space-y-3">
                    {CHEF_SPECIALIZATIONS.map((spec) => {
                      const isUnlocked = unlockedSpecsSet.has(spec.id);
                      return (
                        <SpecializationCard
                          key={spec.id}
                          spec={spec}
                          isUnlocked={isUnlocked}
                          isEquipped={equippedSpec === spec.id}
                          canUnlock={!isUnlocked && save.caramelCrystals >= spec.crystalCost}
                          onSelect={onSelectSpecialization}
                        />
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Evolution Branches Expandable Cards */}
              {visibleBranches.length > 0 && (
                <section aria-label="Árvore de Evolução do Herói" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Star className="w-5 h-5 fill-[#ffd63b] text-[#3b1912]" />
                      <h3 className="font-candy text-lg sm:text-xl text-[#3b1912] uppercase tracking-wide">
                        Melhorias Permanentes
                      </h3>
                    </div>
                    <div className="flex md:hidden items-center gap-1.5">
                      <button
                        type="button"
                        onClick={expandAll}
                        className="candy-btn-cream px-2.5 py-1 rounded-lg text-[11px] font-display font-bold cursor-pointer"
                      >
                        Expandir
                      </button>
                      <button
                        type="button"
                        onClick={collapseAll}
                        className="candy-btn-cream px-2.5 py-1 rounded-lg text-[11px] font-display font-bold cursor-pointer"
                      >
                        Recolher
                      </button>
                    </div>
                  </div>

                  <div
                    className={`grid grid-cols-1 ${
                      visibleBranches.length > 1 ? 'lg:grid-cols-3' : ''
                    } gap-3.5`}
                  >
                    {visibleBranches.map((branch) => {
                      const meta = BRANCH_META[branch];
                      const nodes = EVOLUTION_NODES_BY_BRANCH[branch];
                      const branchTotalRank = nodes.reduce(
                        (sum, n) => sum + (save.evolutionRanks[n.id] ?? 0),
                        0
                      );
                      const branchMaxRank = nodes.reduce((sum, n) => sum + n.maxRank, 0);

                      return (
                        <div
                          key={branch}
                          className="rounded-2xl border-[2.5px] border-[#4a2216] p-3 flex flex-col gap-2.5 min-w-0 shadow-[0_3px_0_rgba(59,25,18,0.18)]"
                          style={{ backgroundColor: meta.bg }}
                        >
                          <div className="flex items-center justify-between pb-2 border-b-2 border-[#4a2216]/15">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-xl border-2 border-[#4a2216] bg-white flex items-center justify-center shrink-0 shadow-xs">
                                {meta.icon}
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-candy text-base text-[#3b1912] leading-none">
                                  {meta.label}
                                </h4>
                                <p className="text-[11px] font-display font-bold text-[#6c3f31] mt-0.5 truncate">
                                  {meta.subtitle}
                                </p>
                              </div>
                            </div>
                            <span className="font-candy-num text-xs px-2 py-0.5 rounded-lg bg-white border-2 border-[#4a2216] text-[#3b1912] shrink-0">
                              {branchTotalRank}/{branchMaxRank}
                            </span>
                          </div>

                          <div className="flex flex-col gap-2.5">
                            {nodes.map((node) => (
                              <EvolutionNodeCard
                                key={node.id}
                                node={node}
                                branch={branch}
                                rank={save.evolutionRanks[node.id] ?? 0}
                                reqMet={
                                  !node.requiresId ||
                                  (save.evolutionRanks[node.requiresId] ?? 0) >= 1
                                }
                                sugarCoins={save.sugarCoins}
                                caramelCrystals={save.caramelCrystals}
                                isExpanded={Boolean(expandedNodes[node.id])}
                                onToggleExpand={toggleNodeExpand}
                                onUpgrade={onUpgradeNode}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dark Chocolate Navigation Tray */}
      <GalleryTabBar variant="tray" activeTab={activeTab} onSelect={setActiveTab} />
    </CandyModalShell>
  );
};
