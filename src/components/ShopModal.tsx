import React from 'react';
import { Check, Gem, Lock, ShoppingBag, Sparkles, X, Zap } from 'lucide-react';
import { ACHIEVEMENTS, COLLECTIBLE_FIRE_MODE_IDS, CRYSTAL_SHOP_ITEMS, HERO_FIRE_MODES, SHOP_ITEMS } from '../game/catalog';
import type { BoostId, SaveProgressData, SkinId } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';

interface ShopModalProps {
  save: SaveProgressData;
  onBuyItem: (itemId: string) => void;
  onBuyCrystalItem: (itemId: string) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onToggleBoost: (boostId: BoostId) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onBuyItem,
  onBuyCrystalItem,
  onEquipSkin,
  onToggleBoost,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Loja Doce"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-shop"
        className="w-full max-w-3xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl">Loja do Confeiteiro</h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] tabular-nums">
              Saldo: {save.sugarCoins} Moedas · {save.caramelCrystals} Cristais
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar loja"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modos de Disparo: Bônus Coletáveis na Ponte */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-2.5">
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#ff4f9a] shrink-0" />
              <span>Bônus de Disparo na Ponte</span>
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6b3e5b]">
              <Sparkles className="w-3.5 h-3.5 text-[#f59e0b]" />
              <span>Toque com o herói ou acerte com um doce para usar na hora</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {COLLECTIBLE_FIRE_MODE_IDS.map((id) => {
              const mode = HERO_FIRE_MODES[id];
              const ratePerSec = (mode.burstCount / mode.intervalSec).toFixed(1);
              return (
                <div
                  key={mode.id}
                  className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 flex flex-col justify-between gap-1.5 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-[#3b1732] shrink-0"
                        style={{ backgroundColor: mode.accentColor }}
                        aria-hidden="true"
                      />
                      <h4 className="font-display font-bold text-sm sm:text-base">{mode.name}</h4>
                    </div>
                    <span className="text-[11px] font-bold text-[#6b3e5b] tabular-nums shrink-0">
                      {mode.burstCount}× · {ratePerSec}/s
                    </span>
                  </div>
                  <p className="text-xs text-[#5b324e] leading-relaxed">{mode.description}</p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#6b3e5b] mt-2">
            Dica: compre o boost <strong>Cápsula Bônus Inicial</strong> abaixo para começar a fase com um modo especial, ou aumente a duração em <strong>Herói → Astúcia</strong>.
          </p>
        </div>

        <h3 className="font-display text-lg font-bold mb-3">Visuais e Boosts</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SHOP_ITEMS.map((item) => {
            const isSkin = item.type === 'skin';
            const skinId = item.targetId as SkinId;
            const boostId = item.targetId as BoostId;
            const skinUnlocked = isSkin && save.unlockedSkins.includes(skinId);
            const skinEquipped = isSkin && save.equippedSkin === skinId;
            const boostQty = !isSkin ? (save.ownedBoosts[boostId] ?? 0) : 0;
            const boostActive = !isSkin && save.activeBoosts.includes(boostId);
            const canBuy = save.sugarCoins >= item.costCoins && !skinUnlocked;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border-2 border-[#3b1732] p-4 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-4 h-4 rounded-full border border-[#3b1732] shrink-0"
                        style={{ backgroundColor: item.accentColor }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display font-bold text-base">{item.name}</h3>
                    </div>
                    <span className="text-xs font-bold text-[#6b3e5b] shrink-0">
                      {isSkin ? 'Visual' : `Estoque: ${boostQty}`}
                    </span>
                  </div>
                  <p className="text-xs text-[#5b324e] leading-relaxed">{item.description}</p>
                </div>

                {isSkin && skinUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipSkin(skinId)}
                    className={`w-full py-2 px-3 rounded-xl font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 cursor-pointer ${
                      skinEquipped ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#ffd63b] text-[#3b1732]'
                    }`}
                  >
                    {skinEquipped && <Check className="w-4 h-4 shrink-0" />}
                    <span>{skinEquipped ? 'Visual Equipado' : 'Equipar Visual'}</span>
                  </button>
                ) : item.unlockAchievementId ? (
                  <div className="w-full py-2 px-3 rounded-xl font-bold text-xs border-2 border-[#a855f7] bg-[#f3e8ff] text-[#6b21a8] flex items-center justify-center gap-1.5 text-center">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Exclusivo do Mural:{' '}
                      {ACHIEVEMENTS.find((a) => a.id === item.unlockAchievementId)?.title ?? 'Conquista'}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyItem(item.id)}
                      className={`flex-1 min-w-[130px] py-2 px-3 rounded-xl font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 tabular-nums ${
                        canBuy
                          ? 'bg-[#ff4f9a] hover:bg-[#ff68a8] text-white cursor-pointer'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4 shrink-0" />
                      <span>Comprar ({item.costCoins})</span>
                    </button>

                    {!isSkin && (boostQty > 0 || boostActive) && (
                      <button
                        type="button"
                        onClick={() => onToggleBoost(boostId)}
                        className={`py-2 px-3 rounded-xl font-bold text-xs border-2 border-[#3b1732] cursor-pointer shrink-0 ${
                          boostActive ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#ffd63b] text-[#3b1732]'
                        }`}
                      >
                        {boostActive ? 'Ativo na Run' : 'Usar na Run'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Forja de Cristais */}
        <div className="mt-6 pt-5 border-t-2 border-[#e6d1c3]">
          <h3 className="font-display text-lg font-bold flex items-center gap-2 mb-3">
            <Gem className="w-4 h-4 text-[#0d9488]" />
            <span>Forja de Cristais</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {CRYSTAL_SHOP_ITEMS.map((cItem) => {
              const isSkin = cItem.kind === 'skin' && cItem.targetSkinId;
              const skinUnlocked = Boolean(isSkin && save.unlockedSkins.includes(cItem.targetSkinId!));
              const skinEquipped = Boolean(isSkin && save.equippedSkin === cItem.targetSkinId);
              const canBuy = save.caramelCrystals >= cItem.costCrystals && !skinUnlocked;
              return (
                <div
                  key={cItem.id}
                  data-testid={`crystal-item-${cItem.id}`}
                  className="bg-[#f0fdfa] rounded-2xl border-2 border-[#3b1732] p-4 flex flex-col justify-between gap-3 min-w-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-4 h-4 rounded-full border border-[#3b1732] shrink-0"
                          style={{ backgroundColor: cItem.accentColor }}
                          aria-hidden="true"
                        />
                        <h4 className="font-display font-bold text-base">{cItem.name}</h4>
                      </div>
                      <span className="text-xs font-bold text-[#0f766e] shrink-0">
                        {isSkin ? 'Visual Raro' : 'Conversão'}
                      </span>
                    </div>
                    <p className="text-xs text-[#3b4f4d] leading-relaxed">{cItem.description}</p>
                  </div>

                  {isSkin && skinUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(cItem.targetSkinId!)}
                      className={`w-full py-2 px-3 rounded-xl font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 cursor-pointer ${
                        skinEquipped ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#ffd63b] text-[#3b1732]'
                      }`}
                    >
                      {skinEquipped && <Check className="w-4 h-4 shrink-0" />}
                      <span>{skinEquipped ? 'Visual Equipado' : 'Equipar Visual'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onBuyCrystalItem(cItem.id)}
                      className={`w-full py-2 px-3 rounded-xl font-bold text-sm border-2 border-[#3b1732] flex items-center justify-center gap-1.5 tabular-nums ${
                        canBuy
                          ? 'bg-[#14b8a6] hover:bg-[#0d9488] text-white cursor-pointer'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Gem className="w-4 h-4 shrink-0" />
                      <span>Trocar ({cItem.costCrystals} Cristais)</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};
