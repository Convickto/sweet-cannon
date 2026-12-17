import React, { useEffect, useState } from 'react';
import { ChevronRight, FastForward, Sparkles, X } from 'lucide-react';
import { computeWaveBannerPlacement, getDialogueMoodLabel, STORY_CHARACTERS } from '../game/story';
import type { DialogueSequence } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { CharacterPortrait } from './CharacterPortrait';

interface DialogueBoxProps {
  sequence: DialogueSequence | null;
  onComplete: (sequenceId: string) => void;
  onDismissBanner: (sequenceId: string) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  sequence,
  onComplete,
  onDismissBanner,
}) => {
  const [lineIndex, setLineIndex] = useState(0);
  const [readyForKeys, setReadyForKeys] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setLineIndex(0);
    if (!sequence) return;
    setReadyForKeys(false);
    const guard = window.setTimeout(() => setReadyForKeys(true), 320);
    return () => window.clearTimeout(guard);
  }, [sequence?.id]);

  // Auto-advance / auto-hide non-blocking mid-battle wave banners
  useEffect(() => {
    if (!sequence || sequence.blocking) return;
    const isLast = lineIndex >= sequence.lines.length - 1;
    const timer = window.setTimeout(() => {
      if (isLast) {
        onDismissBanner(sequence.id);
      } else {
        setLineIndex((idx) => idx + 1);
      }
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [sequence, lineIndex, onDismissBanner]);

  // Keyboard advance/skip for blocking story dialogue overlays
  useEffect(() => {
    if (!sequence || !sequence.blocking || !readyForKeys) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (lineIndex < sequence.lines.length - 1) {
          setLineIndex((idx) => idx + 1);
        } else {
          onComplete(sequence.id);
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onComplete(sequence.id);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [sequence, lineIndex, readyForKeys, onComplete]);

  if (!sequence || sequence.lines.length === 0) return null;

  const currentLine = sequence.lines[Math.min(lineIndex, sequence.lines.length - 1)];
  const character = STORY_CHARACTERS[currentLine.speaker];
  const isHero = character.faction === 'doce';
  const isDarkTone = sequence.tone === 'tenebroso' || sequence.tone === 'epico';
  const isLastLine = lineIndex >= sequence.lines.length - 1;

  // Non-blocking compact live battle banner (wave shift / boss phase)
  if (!sequence.blocking) {
    const placement = computeWaveBannerPlacement(viewport.w, viewport.h);
    const positionStyle: React.CSSProperties =
      placement.rightPx !== null
        ? {
            top: `${placement.topPx}px`,
            right: `${placement.rightPx}px`,
            width: `${placement.widthPx}px`,
            maxHeight: `${placement.maxHeightPx}px`,
          }
        : {
            top: `${placement.topPx}px`,
            left: '50%',
            transform: 'translateX(-50%)',
            width: `${placement.widthPx}px`,
            maxHeight: `${placement.maxHeightPx}px`,
          };

    return (
      <div
        data-testid="dialogue-banner"
        data-placement={placement.zone}
        role="status"
        aria-live="polite"
        style={positionStyle}
        className="fixed z-25 pointer-events-none"
      >
        <div
          style={{ maxHeight: `${placement.maxHeightPx}px` }}
          className={`pointer-events-auto flex items-center gap-2 sm:gap-3 rounded-2xl px-3 pt-3.5 pb-2 sm:px-3.5 sm:pb-2.5 overflow-hidden relative ${
            isDarkTone
              ? 'candy-modal-dark bg-gradient-to-r from-[#280f23] to-[#3f1837] text-pink-50'
              : 'candy-modal-frame bg-gradient-to-r from-[#fff8f1] to-[#fff0f6] text-[#3b1732]'
          }`}
        >
          <FrostingDripTop variant={isDarkTone ? 'plum' : 'strawberry'} heightClass="h-2.5 sm:h-3" />

          <div className="shrink-0 rounded-xl border-2 border-[#3b1732] bg-[#fff5f8] p-0.5 shadow-sm">
            <CharacterPortrait speaker={currentLine.speaker} mood={currentLine.mood} size={40} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 leading-tight">
              <span
                className="font-candy text-sm sm:text-base tracking-wide shrink-0"
                style={{ color: isDarkTone && !isHero ? '#bef264' : character.accentColor }}
              >
                {character.name}
              </span>
              <span className="opacity-40 text-xs" aria-hidden="true">·</span>
              <span className="font-display font-bold opacity-85 truncate text-[11px]">
                {sequence.title ?? character.roleTitle}
              </span>
            </div>
            <p className="text-[11.5px] sm:text-[13px] font-display font-semibold leading-snug mt-0.5 line-clamp-2">
              “{currentLine.text}”
            </p>
          </div>

          <button
            type="button"
            tabIndex={-1}
            onClick={() => onDismissBanner(sequence.id)}
            aria-label="Fechar fala de batalha"
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-xl flex items-center justify-center shrink-0 cursor-pointer border-2 transition-transform hover:scale-110 ${
              isDarkTone
                ? 'border-[#6e315f] bg-[#3b1732] text-pink-200 hover:bg-[#4d1f42]'
                : 'border-[#3b1732]/40 bg-white text-[#3b1732] hover:bg-pink-100'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Blocking story modal dialogue box (stage_start, boss_intro, boss_defeat, stage_victory, hero_defeat)
  const advanceLabel = isLastLine
    ? sequence.trigger === 'stage_start'
      ? 'Começar Batalha!'
      : sequence.trigger === 'boss_intro'
        ? 'Enfrentar Chefe!'
        : 'Continuar'
    : 'Avançar';

  const isCompactHeight = viewport.h < 520;
  const portraitSize = isCompactHeight || viewport.w < 440 ? 54 : viewport.h < 660 ? 66 : 84;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid={`dialogue-modal-${sequence.trigger}`}
      aria-label={sequence.title ?? character.name}
      className="fixed inset-0 z-35 flex items-center justify-center bg-[#180716]/82 p-2.5 sm:p-4"
    >
      <div
        className={`w-full max-w-2xl max-h-[calc(100dvh-20px)] sm:max-h-[92dvh] flex flex-col rounded-3xl transition-all relative overflow-hidden ${
          isDarkTone
            ? 'candy-modal-dark bg-gradient-to-b from-[#33132c] to-[#1e0a1a] text-[#fff5f8]'
            : 'candy-modal-frame bg-gradient-to-b from-[#fffbf5] via-[#fff5ed] to-[#ffedf5] text-[#3b1732]'
        }`}
      >
        {/* Top Confectionery Stripe + Scalloped Frosting Drip + Sugar-Gem Rivets */}
        <div className="candy-stripe-trim h-1.5 sm:h-2 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          <FrostingDripTop variant={isDarkTone ? 'plum' : 'strawberry'} heightClass={isCompactHeight ? 'h-3' : 'h-3.5 sm:h-5'} />
          <CandyCornerGems tone={isDarkTone ? 'berry' : 'gold'} insetClass="inset-2 sm:inset-2.5" />
          <div
            className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${
              isCompactHeight
                ? 'pt-4 pb-2 px-4'
                : 'pt-5 pb-2.5 px-3.5 sm:pt-7 sm:pb-4 sm:px-7'
            }`}
          >

          {/* Ornate Storybook Story Header */}
          <div
            className={`flex items-center justify-between gap-2 ${
              isCompactHeight ? 'pb-1.5 mb-2' : 'pb-2 sm:pb-3 mb-2.5 sm:mb-4'
            } border-b-2 border-dashed ${
              isDarkTone ? 'border-[#6e315f]' : 'border-[#e8b4cb]'
            }`}
          >
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-[#ffd63b] to-[#f59e0b] border-2 border-[#3b1732] shadow-[0_2px_0_#3b1732] flex items-center justify-center shrink-0 -rotate-6"
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#3b1732]" />
              </div>
              <div className="min-w-0">
                <div
                  className={`font-candy ${isCompactHeight ? 'text-sm' : 'text-sm sm:text-xl'} leading-tight truncate ${
                    isDarkTone ? 'text-[#ffd63b]' : 'text-[#db2777]'
                  }`}
                >
                  {sequence.title ?? 'Crônica Confeiteira'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span
                className={`font-display text-[11px] sm:text-xs font-extrabold px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl border-2 tabular-nums ${
                  isDarkTone
                    ? 'bg-[#240d1e] border-[#6e315f] text-[#ffd63b]'
                    : 'bg-[#fff0f6] border-[#f2c4d7] text-[#9d174d]'
                }`}
              >
                {lineIndex + 1}/{sequence.lines.length}
              </span>
              <button
                type="button"
                data-testid="dialogue-skip-btn"
                onClick={() => onComplete(sequence.id)}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-display font-bold border-2 cursor-pointer transition-transform hover:scale-105 ${
                  isDarkTone
                    ? 'border-[#6e315f] bg-[#451b3c] text-pink-100 hover:bg-[#59234b]'
                    : 'border-[#3b1732] bg-white text-[#5b324e] hover:bg-pink-50 shadow-[0_2px_0_#3b1732]'
                }`}
              >
                <FastForward className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                <span>Pular</span>
              </button>
            </div>
          </div>

          {/* Character Cameo Medallion + Storybook Speech Bubble */}
          <div
            className={`flex items-start ${isCompactHeight ? 'gap-3' : 'gap-2.5 sm:gap-5'} ${
              isHero ? 'flex-row' : 'flex-row-reverse text-right'
            }`}
          >
            {/* Cameo Medallion */}
            <div className="flex flex-col items-center gap-1 sm:gap-1.5 shrink-0">
              <div
                className={`rounded-2xl border-3 border-[#3b1732] p-1 sm:p-1.5 shadow-[0_4px_0_#3b1732] sm:shadow-[0_5px_0_#3b1732] ${
                  isDarkTone
                    ? 'bg-gradient-to-b from-[#451b3c] to-[#240d1e] ring-2 ring-[#ffd63b]/50'
                    : 'bg-gradient-to-b from-[#fff9f0] to-[#ffe4ef] ring-2 ring-[#ffd63b]'
                }`}
              >
                <div className="rounded-xl overflow-hidden bg-white border border-[#3b1732]/20">
                  <CharacterPortrait
                    speaker={currentLine.speaker}
                    mood={currentLine.mood}
                    size={portraitSize}
                  />
                </div>
              </div>
              <span
                className={`font-display text-[10px] sm:text-[11px] font-extrabold px-2 sm:px-2.5 py-0.5 rounded-lg border-2 ${
                  isDarkTone
                    ? 'bg-[#3b1732] border-[#6e315f] text-[#ffd63b]'
                    : 'bg-[#ffe4ef] border-[#f49bc2] text-[#9d174d]'
                }`}
              >
                {getDialogueMoodLabel(currentLine.mood)}
              </span>
            </div>

            {/* Speaker Nameplate + Stitched Speech Bubble */}
            <div className="flex-1 min-w-0">
              <div
                className={`${isCompactHeight ? 'mb-1' : 'mb-1.5 sm:mb-2'} flex flex-wrap items-baseline gap-1.5 sm:gap-2`}
                style={{ justifyContent: isHero ? 'flex-start' : 'flex-end' }}
              >
                <span
                  className={`font-candy ${isCompactHeight ? 'text-lg' : 'text-lg sm:text-2xl'} leading-none`}
                  style={{
                    color: isDarkTone && !isHero ? '#bef264' : character.accentColor,
                    textShadow: isDarkTone ? '0 2px 0 #180716' : '0 1px 0 rgba(59,23,50,0.12)',
                  }}
                >
                  {character.name}
                </span>
                <span
                  className={`text-[11px] sm:text-xs font-display font-bold ${
                    isDarkTone ? 'text-pink-200/80' : 'text-[#7c4a6b]'
                  }`}
                >
                  {character.roleTitle}
                </span>
              </div>

              {/* Speech container with directional comic tail */}
              <div
                className={`rounded-2xl border-3 ${isCompactHeight ? 'p-2' : 'p-2.5 sm:p-4'} relative shadow-[0_4px_0_rgba(59,23,50,0.22)] ${
                  isDarkTone
                    ? 'bg-[#190715] border-[#783467] text-pink-50'
                    : 'bg-white border-[#3b1732] text-[#3b1732]'
                }`}
              >
                {/* Directional speech tail toward portrait */}
                <span
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-5 w-3.5 h-3.5 rotate-45 border-3 ${
                    isDarkTone
                      ? 'bg-[#190715] border-[#783467]'
                      : 'bg-white border-[#3b1732]'
                  } ${
                    isHero
                      ? '-left-2 border-t-0 border-r-0'
                      : '-right-2 border-b-0 border-l-0'
                  }`}
                />
                <div
                  className={`rounded-xl border border-dashed ${isCompactHeight ? 'p-1.5' : 'p-2 sm:p-3'} ${
                    isDarkTone ? 'border-[#6e315f]/60' : 'border-[#f4b6d1]'
                  }`}
                >
                  <p
                    className={`${
                      isCompactHeight
                        ? 'text-[14px] leading-snug min-h-[2.25rem]'
                        : 'text-[14.5px] sm:text-[18px] leading-snug sm:leading-relaxed min-h-[2.75rem] sm:min-h-[3.75rem]'
                    } font-display font-semibold`}
                  >
                    <span className="font-candy text-xl sm:text-2xl text-[#ff4f9a] leading-none mr-1 select-none">“</span>
                    {currentLine.text}
                    <span className="font-candy text-xl sm:text-2xl text-[#ff4f9a] leading-none ml-1 select-none">”</span>
                  </p>
                </div>
              </div>

              {sequence.objectiveTitle && (
                <div
                  data-testid="dialogue-stage-objective"
                  className={`${isCompactHeight ? 'mt-2 px-2.5 py-1.5 text-[11px]' : 'mt-2.5 sm:mt-3 px-3 py-2 text-[11.5px] sm:text-sm'} rounded-2xl border-2 text-left font-display shadow-sm ${
                    isDarkTone
                      ? 'bg-[#3b1732]/90 border-[#7a3268] text-pink-100'
                      : 'bg-[#fff2d9] border-[#e6a23c] text-[#3b1732]'
                  }`}
                >
                  <div className="font-candy text-xs sm:text-sm text-[#be185d] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className={isDarkTone ? 'text-[#ffd63b]' : 'text-[#be185d]'}>
                      Objetivo: {sequence.objectiveTitle}
                    </span>
                  </div>
                  {sequence.objectiveDescription && (
                    <div className="opacity-90 mt-0.5 leading-snug font-semibold">
                      {sequence.objectiveDescription}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          </div>

          {/* Pinned Action Footer (always visible without scrolling on compact landscape screens) */}
          <div
            className={`shrink-0 ${
              isCompactHeight
                ? 'mx-4 mb-2 pt-2'
                : 'mx-3.5 sm:mx-7 mb-2.5 sm:mb-5 pt-2.5 sm:pt-3.5'
            } border-t-2 border-dashed flex items-center justify-between gap-3 ${
              isDarkTone ? 'border-[#6e315f]' : 'border-[#e8b4cb]'
            }`}
          >
            <span className="text-xs font-display font-semibold opacity-75 hidden sm:inline">
              Espaço ou Enter para avançar · Esc para pular
            </span>
            <button
              type="button"
              data-testid="dialogue-next-btn"
              onClick={() => {
                if (!isLastLine) {
                  setLineIndex((idx) => idx + 1);
                } else {
                  onComplete(sequence.id);
                }
              }}
              className={`ml-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#ff66ad] to-[#ff3b93] hover:from-[#ff78b8] hover:to-[#ff4f9a] text-white font-candy border-3 border-[#3b1732] shadow-[0_4px_0_#3b1732,inset_0_3px_0_rgba(255,255,255,0.45)] sm:shadow-[0_5px_0_#3b1732,inset_0_3px_0_rgba(255,255,255,0.45)] cursor-pointer whitespace-nowrap transition-transform hover:scale-[1.03] active:translate-y-0.5 ${
                isCompactHeight
                  ? 'px-4 py-1.5 text-base min-h-[36px]'
                  : 'px-5 sm:px-6 py-2 sm:py-3 text-base sm:text-xl min-h-[40px] sm:min-h-[48px]'
              }`}
            >
              <span>{advanceLabel}</span>
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
