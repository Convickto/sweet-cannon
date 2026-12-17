import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Copy, Lock, Skull, X } from 'lucide-react';
import { ENEMY_ART_GUIDE_MARKDOWN } from '../game/artGuide';
import {
  BOSS_SCRIPTS,
  STAGE_SCRIPTS,
  STORY_CHARACTERS,
  STORY_WORLD_CHRONICLES,
} from '../game/story';
import type { DialogueSpeakerId, SaveProgressData } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';
import { CharacterPortrait } from './CharacterPortrait';

interface StoryModalProps {
  save: SaveProgressData;
  onClose: () => void;
}

const DOSSIER_ORDER: DialogueSpeakerId[] = [
  'hero',
  'brocolis',
  'quiabo',
  'jilo',
  'couve_bomba',
  'espinafre',
  'boss_1',
  'boss_2',
  'boss_3',
  'boss_4',
  'boss_5',
  'boss_6',
];

export const StoryModal: React.FC<StoryModalProps> = ({ save, onClose }) => {
  const [tab, setTab] = useState<'chronicles' | 'cast'>('chronicles');
  const [expandedWorld, setExpandedWorld] = useState<number>(1);
  const [copiedArtGuide, setCopiedArtGuide] = useState(false);
  const copyResetRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyResetRef.current !== null) {
        window.clearTimeout(copyResetRef.current);
      }
    };
  }, []);

  const handleCopyArtGuide = async () => {
    let success = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(ENEMY_ART_GUIDE_MARKDOWN);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      const ta = document.createElement('textarea');
      ta.value = ENEMY_ART_GUIDE_MARKDOWN;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      } finally {
        document.body.removeChild(ta);
      }
    }

    if (success) {
      setCopiedArtGuide(true);
      if (copyResetRef.current !== null) {
        window.clearTimeout(copyResetRef.current);
      }
      copyResetRef.current = window.setTimeout(() => setCopiedArtGuide(false), 2600);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="História e Roteiro de Confeitlândia"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-story"
        className="w-full max-w-3xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl flex items-center gap-2 text-[#3b1732]">
              <BookOpen className="w-6 h-6 text-[#ff4f9a] shrink-0" aria-hidden="true" />
              <span>Crônicas de Confeitlândia</span>
            </h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] mt-0.5">
              Roteiro completo da guerra entre o açúcar puro e os vegetais venenosos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar crônicas da história"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Core World Premise */}
        <div className="bg-[#240d1e] text-pink-50 rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 mb-4 flex items-center gap-3.5">
          <CharacterPortrait speaker="hero" mood="alert" size={64} />
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#ffd63b] mb-0.5">
              A Maldição da Clorofila
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-pink-100/95">
              Neste mundo feito de açúcar, todos os vegetais e verduras são um veneno vivo. Movidos por uma fome insaciável, eles marcham sem descanso para tentar sugar cada gota da doçura da Chef Pipoca — e só o Canhão Confeiteiro pode detê-los.
            </p>
          </div>
        </div>

        {/* Segmented Tabs + Copy Bestiary Markdown Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 p-1 bg-[#3b1732]/10 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setTab('chronicles')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                tab === 'chronicles'
                  ? 'bg-[#ff4f9a] text-white shadow-sm'
                  : 'text-[#3b1732] hover:bg-white/70'
              }`}
            >
              Roteiro dos Atos (6)
            </button>
            <button
              type="button"
              onClick={() => setTab('cast')}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                tab === 'cast'
                  ? 'bg-[#ff4f9a] text-white shadow-sm'
                  : 'text-[#3b1732] hover:bg-white/70'
              }`}
            >
              Elenco & Vilões ({DOSSIER_ORDER.length})
            </button>
          </div>

          <button
            type="button"
            data-testid="copy-art-guide-btn"
            onClick={() => void handleCopyArtGuide()}
            title="Copiar guia completo em Markdown com detalhes visuais de todos os inimigos e chefes"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border-2 border-[#3b1732] transition-all cursor-pointer shrink-0 ${
              copiedArtGuide
                ? 'bg-[#45d9b8] text-[#134e4a] shadow-[0_2px_0_#3b1732]'
                : 'bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] shadow-[0_3px_0_#3b1732] active:scale-95'
            }`}
          >
            {copiedArtGuide ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Guia MD Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copiar Guia de Arte (MD)</span>
              </>
            )}
          </button>
        </div>

        {tab === 'chronicles' ? (
          <div className="space-y-3">
            {STORY_WORLD_CHRONICLES.map((act) => {
              const unlocked = act.worldId <= save.highestWorldUnlocked;
              const isExpanded = expandedWorld === act.worldId;
              const bossMeta = STORY_CHARACTERS[act.bossId];
              const bossScript = BOSS_SCRIPTS[act.worldId];
              const stageIds = [`${act.worldId}-1`, `${act.worldId}-2`, `${act.worldId}-3`];

              return (
                <div
                  key={act.worldId}
                  className={`rounded-2xl border-2 p-3.5 sm:p-4 transition-colors ${
                    unlocked
                      ? 'bg-white border-[#3b1732]'
                      : 'bg-[#f6ebe5] border-[#3b1732]/30 opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CharacterPortrait
                        speaker={act.bossId}
                        mood={unlocked ? 'creepy' : 'angry'}
                        size={56}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#ff4f9a]">
                          {act.actLabel} · Chefe: {bossMeta.name}
                        </div>
                        <h3 className="font-display text-base sm:text-lg font-bold leading-snug">
                          {act.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5b324e] mt-1 leading-relaxed">
                          {unlocked
                            ? act.synopsis
                            : 'Desbloqueie este mundo no Mapa de Fases para revelar os segredos completos deste capítulo.'}
                        </p>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => setExpandedWorld(isExpanded ? 0 : act.worldId)}
                        className="px-3 py-1.5 rounded-xl bg-[#fff0f6] hover:bg-pink-100 text-[#3b1732] border border-[#3b1732] text-xs font-bold shrink-0 cursor-pointer"
                      >
                        {isExpanded ? 'Recolher' : 'Ler Falas'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6b3e5b] shrink-0">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Bloqueado</span>
                      </span>
                    )}
                  </div>

                  {unlocked && isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[#3b1732]/15 space-y-2.5 text-xs">
                      {stageIds.map((sid) => {
                        const sc = STAGE_SCRIPTS[sid];
                        if (!sc) return null;
                        return (
                          <div key={sid} className="bg-[#fff7f0] rounded-xl p-2.5 border border-[#f2c4d7]">
                            <div className="font-bold text-[#3b1732] mb-1">
                              Fase {sid} · {sc.title}
                            </div>
                            <div className="space-y-1 text-[#5b324e]">
                              {sc.startLines.map((line, i) => (
                                <p key={i}>
                                  <strong className="text-[#3b1732]">
                                    {STORY_CHARACTERS[line.speaker].name}:
                                  </strong>{' '}
                                  “{line.text}”
                                </p>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      {bossScript && (
                        <div className="bg-[#240d1e] text-pink-50 rounded-xl p-2.5 border border-[#3b1732]">
                          <div className="font-bold text-[#ffd63b] flex items-center gap-1 mb-1">
                            <Skull className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Confronto Final · {bossMeta.name}</span>
                          </div>
                          {bossScript.intro.map((line, i) => (
                            <p key={i} className="text-pink-100/95 mt-0.5">
                              <strong className="text-[#a3e635]">
                                {STORY_CHARACTERS[line.speaker].name}:
                              </strong>{' '}
                              “{line.text}”
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DOSSIER_ORDER.map((id) => {
              const meta = STORY_CHARACTERS[id];
              const isHero = meta.faction === 'doce';
              const worldNum = id.startsWith('boss_') ? Number(id.replace('boss_', '')) : 0;
              const lockedBoss = worldNum > save.highestWorldUnlocked;
              const quote =
                id === 'hero'
                  ? STAGE_SCRIPTS['1-1'].startLines[0].text
                  : worldNum > 0
                    ? BOSS_SCRIPTS[worldNum].intro[0].text
                    : id === 'brocolis'
                      ? STAGE_SCRIPTS['1-1'].startLines[1].text
                      : id === 'quiabo'
                        ? STAGE_SCRIPTS['1-2'].startLines[0].text
                        : id === 'jilo'
                          ? STAGE_SCRIPTS['2-2'].startLines[0].text
                          : id === 'couve_bomba'
                            ? STAGE_SCRIPTS['2-1'].startLines[1].text
                            : STAGE_SCRIPTS['3-2'].startLines[0].text;

              return (
                <div
                  key={id}
                  className="bg-white rounded-2xl border-2 border-[#3b1732] p-3 flex items-start gap-3"
                >
                  <CharacterPortrait
                    speaker={id}
                    mood={isHero ? 'confident' : 'creepy'}
                    size={60}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold">
                      <span style={{ color: meta.accentColor }}>
                        {isHero ? 'Heroína Doce' : 'Veneno Vivo'}
                      </span>
                      <span className="opacity-40" aria-hidden="true">·</span>
                      <span className="text-[#6b3e5b] truncate">{meta.roleTitle}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#3b1732]">
                      {meta.name}
                    </h3>
                    <p className="text-xs text-[#5b324e] mt-1 leading-snug">
                      {lockedBoss ? 'Ainda oculto nos mundos avançados.' : `“${quote}”`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
