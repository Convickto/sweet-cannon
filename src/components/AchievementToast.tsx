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
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 bg-[#3b1732] text-white px-4 py-2.5 rounded-2xl border-3 border-[#ffd63b] shadow-xl text-left cursor-pointer max-w-[calc(100vw-32px)] sm:max-w-xs"
    >
      <div className="w-10 h-10 rounded-full bg-[#ffd63b] text-[#3b1732] flex items-center justify-center shrink-0 animate-lollipop">
        <Stamp className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="font-display text-[11px] font-extrabold uppercase tracking-wider text-[#ffd63b]">
          Selo Pronto no Mural!
        </div>
        <div className="font-candy text-base leading-tight truncate text-[#fff5f8]">{achievement.title}</div>
        <div className="font-display text-[11px] font-semibold text-pink-200 tabular-nums truncate">
          {rewardSummary} · Abra Conquistas
        </div>
      </div>
    </button>
  );
};
