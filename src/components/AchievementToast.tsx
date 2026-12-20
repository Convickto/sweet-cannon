import React, { useEffect } from 'react';
import { Stamp } from 'lucide-react';
import { getAchievementRewardLabels } from '../game/progression';
import type { AchievementDef } from '../game/types';

interface AchievementToastProps {
  achievement: AchievementDef | null;
  onDismiss: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement, onDismiss }) => {
  useEffect(() => {
    if (!achievement) return;
    const timer = window.setTimeout(onDismiss, 2800);
    return () => window.clearTimeout(timer);
  }, [achievement, onDismiss]);

  if (!achievement) return null;

  const rewardSummary = getAchievementRewardLabels(achievement).slice(0, 2).join(' · ');

  return (
    <button
      type="button"
      onClick={onDismiss}
      aria-label={`Receita pronta no Mural: ${achievement.title}`}
      className="fixed bottom-[calc(var(--platform-badge-inset)+10px)] right-4 z-50 flex items-center gap-3 bakery-cocoa-pill text-white px-4 py-2.5 rounded-2xl border-[2.5px] border-[#ffe76b] shadow-[0_5px_0_#240c09] text-left cursor-pointer max-w-[calc(100vw-32px)] sm:max-w-xs"
    >
      <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#ffe76b] to-[#d97706] border-2 border-[#3f1c16] text-[#3b1912] flex items-center justify-center shrink-0 animate-lollipop">
        <Stamp className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#ffe76b]">
          Selo Pronto no Mural!
        </div>
        <div className="font-candy text-base leading-tight truncate text-[#fff5e4]">
          {achievement.title}
        </div>
        <div className="font-display text-[11px] font-semibold text-[#ffebc6] tabular-nums truncate">
          {rewardSummary} · Abra Conquistas
        </div>
      </div>
    </button>
  );
};
