import React, { useMemo } from 'react';
import { Check, Gem, Lock, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import {
  COLLECTIBLE_FIRE_MODE_IDS,
  CRYSTAL_SHOP_ITEMS,
  HERO_FIRE_MODES,
  SHOP_ITEMS,
} from '../game/catalog';
import type {
  BoostId,
  CrystalShopItemDef,
  SaveProgressData,
  ShopItemDef,
  SkinId,
} from '../game/types';
import { BakeryCurrencyBar, CandyRibbonHeader } from './CandyFrameDecorations';
import { CandyModalHeader, CandyModalShell } from './CandyModalShell';
import { getAchievementTitle } from './modalHelpers';

interface ShopModalProps {
  save: SaveProgressData;
  onBuyItem: (itemId: string) => void;
  onBuyCrystalItem: (itemId: string) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onToggleBoost: (boostId: BoostId) => void;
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
  onClose,
}) => {
  const unlockedSkinsSet = useMemo(() => new Set(save.unlockedSkins), [save.unlockedSkins]);
  const activeBoostsSet = useMemo(() => new Set(save.activeBoosts), [save.activeBoosts]);

  return (
    <CandyModalShell
      ariaLabel="Loja Doce"
      testId="modal-shop"
      maxWidthClass="max-w-4xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[91dvh]"
      surface="wood"
      frosting="caramel"
      onClose={onClose}
    >
      <CandyModalHeader
        title="Loja do Confeiteiro"
        subtitle="Visuais reais para o Canhão, Boosts e Forja de Cristais"
        rightSlot={
          <div className="hidden sm:block">
            <BakeryCurrencyBar coins={save.sugarCoins} crystals={save.caramelCrystals} compact />
          </div>
        }
        closeAriaLabel="Fechar loja"
        onClose={onClose}
      />

      <div className="overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-6">
        <div className="bakery-parchment-sheet rounded-3xl p-4 sm:p-5 space-y-6">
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

          {/* Forja de Cristais */}
          <section className="pt-2">
            <CandyRibbonHeader
              title="Forja de Cristais"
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
      </div>
    </CandyModalShell>
  );
};
