import React, { useMemo, useState } from 'react';
import { Check, Gem, Lock, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import {
  COLLECTIBLE_FIRE_MODE_IDS,
  CRYSTAL_SHOP_ITEMS,
  HERO_FIRE_MODES,
  SHOP_ITEMS,
} from '../game/catalog';
import {
  getBuildingProgress,
  getBuildingStageLabel,
  getTownBuildingById,
  type TownBuildingId,
} from '../game/town';
import type {
  BoostId,
  CrystalShopItemDef,
  SaveProgressData,
  ShopItemDef,
  SkinId,
} from '../game/types';
import { BakeryCurrencyBar, CandyRibbonHeader } from './CandyFrameDecorations';
import { CandyModalHeader, CandyModalShell } from './CandyModalShell';
import { EvolutionNodeList } from './EvolutionNodeList';
import { getAchievementTitle } from './modalHelpers';
import { TownBuildingArt } from './TownBuildingArt';

interface ShopModalProps {
  save: SaveProgressData;
  onBuyItem: (itemId: string) => void;
  onBuyCrystalItem: (itemId: string) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onToggleBoost: (boostId: BoostId) => void;
  onUpgradeNode: (nodeId: string) => void;
  onNavigateBuilding?: (buildingId: TownBuildingId) => void;
  onClose: () => void;
}

const COLLECTIBLE_FIRE_MODES = COLLECTIBLE_FIRE_MODE_IDS.map((id) => {
  const mode = HERO_FIRE_MODES[id];
  return {
    mode,
    ratePerSec: (mode.burstCount / mode.intervalSec).toFixed(1),
  };
});

interface ShopItemCardProps {
  item: ShopItemDef;
  skinUnlocked: boolean;
  skinEquipped: boolean;
  boostQty: number;
  boostActive: boolean;
  canBuy: boolean;
  onBuyItem: (itemId: string) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onToggleBoost: (boostId: BoostId) => void;
}

const ShopItemCard: React.FC<ShopItemCardProps> = React.memo(
  ({
    item,
    skinUnlocked,
    skinEquipped,
    boostQty,
    boostActive,
    canBuy,
    onBuyItem,
    onEquipSkin,
    onToggleBoost,
  }) => {
    const isSkin = item.type === 'skin';
    const skinId = item.targetId as SkinId;
    const boostId = item.targetId as BoostId;

    return (
      <div className="candy-wafer-card rounded-2xl p-4 flex flex-col justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-4.5 h-4.5 rounded-full border-2 border-[#3b1912] shrink-0"
                style={{ backgroundColor: item.accentColor }}
                aria-hidden="true"
              />
              <h3 className="font-candy text-base text-[#3b1912]">{item.name}</h3>
            </div>
            <span className="text-xs font-candy-num text-[#6c3f31] shrink-0">
              {isSkin ? 'Visual' : `Estoque: ${boostQty}`}
            </span>
          </div>
          <p className="text-xs text-[#5b3228] leading-relaxed font-display font-medium">
            {item.description}
          </p>
        </div>

        {isSkin && skinUnlocked ? (
          <button
            type="button"
            onClick={() => onEquipSkin(skinId)}
            className={`w-full py-2 px-3 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 cursor-pointer ${
              skinEquipped ? 'candy-btn-green' : 'candy-btn-gold'
            }`}
          >
            {skinEquipped && <Check className="w-4 h-4 shrink-0" />}
            <span>{skinEquipped ? 'Visual Equipado' : 'Equipar Visual'}</span>
          </button>
        ) : item.unlockAchievementId ? (
          <div className="w-full py-2 px-3 rounded-xl font-display font-bold text-xs border-2 border-[#9333ea] bg-[#f3e8ff] text-[#6b21a8] flex items-center justify-center gap-1.5 text-center">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>Exclusivo do Mural: {getAchievementTitle(item.unlockAchievementId)}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canBuy}
              onClick={() => onBuyItem(item.id)}
              className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 tabular-nums ${
                canBuy ? 'candy-btn-pink cursor-pointer' : 'candy-btn-locked cursor-not-allowed'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>Comprar ({item.costCoins})</span>
            </button>

            {!isSkin && (boostQty > 0 || boostActive) && (
              <button
                type="button"
                onClick={() => onToggleBoost(boostId)}
                className={`py-2 px-3 rounded-xl font-candy text-xs cursor-pointer shrink-0 ${
                  boostActive ? 'candy-btn-green' : 'candy-btn-gold'
                }`}
              >
                {boostActive ? 'Ativo na Run' : 'Usar na Run'}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
);
ShopItemCard.displayName = 'ShopItemCard';

interface CrystalShopCardProps {
  item: CrystalShopItemDef;
  skinUnlocked: boolean;
  skinEquipped: boolean;
  canBuy: boolean;
  onBuyCrystalItem: (itemId: string) => void;
  onEquipSkin: (skinId: SkinId) => void;
}

const CrystalShopCard: React.FC<CrystalShopCardProps> = React.memo(
  ({ item, skinUnlocked, skinEquipped, canBuy, onBuyCrystalItem, onEquipSkin }) => {
    const isSkin = item.kind === 'skin' && Boolean(item.targetSkinId);

    return (
      <div
        data-testid={`crystal-item-${item.id}`}
        className="rounded-2xl border-[2.5px] border-[#4a2216] bg-gradient-to-b from-[#f0fdfa] to-[#e6fffa] p-4 flex flex-col justify-between gap-3 min-w-0 shadow-xs"
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-4.5 h-4.5 rounded-full border-2 border-[#3b1912] shrink-0"
                style={{ backgroundColor: item.accentColor }}
                aria-hidden="true"
              />
              <h4 className="font-candy text-base text-[#3b1912]">{item.name}</h4>
            </div>
            <span className="text-xs font-candy text-[#0f766e] shrink-0">
              {isSkin ? 'Visual Raro' : 'Conversão'}
            </span>
          </div>
          <p className="text-xs text-[#3b4f4d] leading-relaxed font-display font-medium">
            {item.description}
          </p>
        </div>

        {isSkin && skinUnlocked && item.targetSkinId ? (
          <button
            type="button"
            onClick={() => onEquipSkin(item.targetSkinId!)}
            className={`w-full py-2 px-3 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 cursor-pointer ${
              skinEquipped ? 'candy-btn-green' : 'candy-btn-gold'
            }`}
          >
            {skinEquipped && <Check className="w-4 h-4 shrink-0" />}
            <span>{skinEquipped ? 'Visual Equipado' : 'Equipar Visual'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={!canBuy}
            onClick={() => onBuyCrystalItem(item.id)}
            className={`w-full py-2 px-3 rounded-xl font-candy text-sm flex items-center justify-center gap-1.5 tabular-nums ${
              canBuy ? 'candy-btn-purple cursor-pointer' : 'candy-btn-locked cursor-not-allowed'
            }`}
          >
            <Gem className="w-4 h-4 shrink-0" />
            <span>Trocar ({item.costCrystals} Cristais)</span>
          </button>
        )}
      </div>
    );
  }
);
CrystalShopCard.displayName = 'CrystalShopCard';

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyItem,
  onBuyCrystalItem,
  onEquipSkin,
  onToggleBoost,
  onUpgradeNode,
  onNavigateBuilding,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'shop' | 'forge'>('shop');
  const unlockedSkinsSet = useMemo(() => new Set(save.unlockedSkins), [save.unlockedSkins]);
  const activeBoostsSet = useMemo(() => new Set(save.activeBoosts), [save.activeBoosts]);
  const forgeDef = getTownBuildingById('loja_forja');
  const forgeProgress = getBuildingProgress('loja_forja', save);
  const pctRounded = Math.round(forgeProgress.pct * 100);

  return (
    <CandyModalShell
      ariaLabel="Loja e Forja de Cristais"
      testId="modal-shop"
      maxWidthClass="max-w-4xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[91dvh]"
      surface="wood"
      frosting="caramel"
      onClose={onClose}
    >
      <CandyModalHeader
        title="Loja & Forja de Cristais"
        subtitle="Visuais, boosts, Receita Secreta e Cristalização Rara"
        rightSlot={
          <div className="hidden sm:block">
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>
        }
        closeAriaLabel="Fechar loja"
        onClose={onClose}
      />

      <div className="px-3.5 pb-2.5 sm:px-7 shrink-0">
        <div className="grid grid-cols-2 gap-2 p-1.5 bakery-cocoa-pill rounded-2xl">
          <button
            type="button"
            data-testid="shop-tab-store"
            onClick={() => setActiveTab('shop')}
            className={`py-2 px-3 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'shop' ? 'candy-btn-gold' : 'text-[#ffe4b5] hover:bg-white/10'
            }`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Loja do Confeiteiro</span>
          </button>
          <button
            type="button"
            data-testid="shop-tab-forge"
            onClick={() => setActiveTab('forge')}
            className={`py-2 px-3 rounded-xl font-candy text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'forge' ? 'candy-btn-purple' : 'text-[#ffe4b5] hover:bg-white/10'
            }`}
          >
            <Gem className="w-4 h-4 shrink-0" />
            <span>Forja de Cristais</span>
            {forgeProgress.affordableCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-md bg-[#dc1f77] text-white font-candy-num text-[10px]">
                {forgeProgress.affordableCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-6">
        <div className="bakery-parchment-sheet rounded-3xl p-4 sm:p-5 space-y-6">
          {activeTab === 'shop' && (
            <>
          {/* Bônus Coletáveis na Ponte */}
          <section>
            <CandyRibbonHeader
              title="Bônus de Disparo na Ponte"
              subtitle="Toque com o herói ou acerte com um doce para ativar na hora"
              icon={<Zap className="w-4 h-4 text-[#dc1f77]" />}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COLLECTIBLE_FIRE_MODES.map(({ mode, ratePerSec }) => (
                <div
                  key={mode.id}
                  className="candy-wafer-card rounded-2xl p-3.5 flex flex-col justify-between gap-1.5 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full border-2 border-[#3b1912] shrink-0"
                        style={{ backgroundColor: mode.accentColor }}
                        aria-hidden="true"
                      />
                      <h4 className="font-candy text-sm sm:text-base text-[#3b1912]">{mode.name}</h4>
                    </div>
                    <span className="text-[11px] font-candy-num text-[#6c3f31] shrink-0">
                      {mode.burstCount}× · {ratePerSec}/s
                    </span>
                  </div>
                  <p className="text-xs text-[#5b3228] leading-relaxed font-display font-medium">
                    {mode.description}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-[11px] font-display font-semibold text-[#6c3f31] mt-2 text-center">
              Dica: compre <strong>Cápsula Bônus Inicial</strong> abaixo para iniciar a fase já turbinado!
            </p>
          </section>

          {/* Visuais e Boosts */}
          <section>
            <CandyRibbonHeader
              title="Visuais e Boosts"
              icon={<Sparkles className="w-4 h-4 text-[#d97706]" />}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SHOP_ITEMS.map((item) => {
                const isSkin = item.type === 'skin';
                const skinUnlocked = isSkin && unlockedSkinsSet.has(item.targetId as SkinId);
                const skinEquipped = isSkin && save.equippedSkin === item.targetId;
                const boostQty = !isSkin ? (save.ownedBoosts[item.targetId as BoostId] ?? 0) : 0;
                const boostActive = !isSkin && activeBoostsSet.has(item.targetId as BoostId);
                return (
                  <ShopItemCard
                    key={item.id}
                    item={item}
                    skinUnlocked={skinUnlocked}
                    skinEquipped={skinEquipped}
                    boostQty={boostQty}
                    boostActive={boostActive}
                    canBuy={save.sugarCoins >= item.costCoins && !skinUnlocked}
                    onBuyItem={onBuyItem}
                    onEquipSkin={onEquipSkin}
                    onToggleBoost={onToggleBoost}
                  />
                );
              })}
            </div>
          </section>
            </>
          )}

          {/* Forja de Cristais */}
          {activeTab === 'forge' && (
            <div className="space-y-5">
              <div className="rounded-2xl candy-wafer-card p-3.5 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-28 h-24 shrink-0 flex items-center justify-center rounded-2xl bg-gradient-to-b from-[#e0f2fe] to-[#fae8ff] border-2 border-[#4a2216] p-1">
                  <TownBuildingArt buildingId="loja_forja" stage={forgeProgress.stage} />
                </div>
                <div className="flex-1 w-full min-w-0 space-y-1.5 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xl bg-[#ffe76b] border-2 border-[#4a2216] font-candy text-xs text-[#3b1912]">
                      <Sparkles className="w-3.5 h-3.5" />
                      {getBuildingStageLabel(forgeProgress.stage)}
                    </span>
                    <span className="font-candy-num text-sm text-[#5c2c1d]">{pctRounded}%</span>
                  </div>
                  <p className="text-xs font-display font-medium text-[#5b3228]">
                    Aprimore o ganho de Moedas/XP e gere Cristais de Caramelo raros ao vencer chefes.
                  </p>
                  <div className="w-full h-2.5 rounded-full bg-[#e6d1b6] border-2 border-[#4a2216] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#38bdf8] via-[#c084fc] to-[#f472b6] transition-all duration-300"
                      style={{ width: `${Math.max(4, pctRounded)}%` }}
                    />
                  </div>
                </div>
              </div>

              <EvolutionNodeList
                nodeIds={forgeDef.evoNodeIds}
                save={save}
                currentBuildingId="loja_forja"
                onUpgradeNode={onUpgradeNode}
                onNavigateBuilding={onNavigateBuilding}
              />

              <section className="pt-2">
                <CandyRibbonHeader
                  title="Trocas de Cristais"
                  icon={<Gem className="w-4 h-4 text-[#0d9488]" />}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {CRYSTAL_SHOP_ITEMS.map((cItem) => {
                    const isSkin = cItem.kind === 'skin' && Boolean(cItem.targetSkinId);
                    const skinUnlocked =
                      isSkin && unlockedSkinsSet.has(cItem.targetSkinId!);
                    const skinEquipped = isSkin && save.equippedSkin === cItem.targetSkinId;
                    return (
                      <CrystalShopCard
                        key={cItem.id}
                        item={cItem}
                        skinUnlocked={skinUnlocked}
                        skinEquipped={skinEquipped}
                        canBuy={save.caramelCrystals >= cItem.costCrystals && !skinUnlocked}
                        onBuyCrystalItem={onBuyCrystalItem}
                        onEquipSkin={onEquipSkin}
                      />
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </CandyModalShell>
  );
};
