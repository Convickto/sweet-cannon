import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Copy, Lock, Skull } from 'lucide-react';
import { ENEMY_ART_GUIDE_MARKDOWN } from '../game/artGuide';
import {
  BOSS_SCRIPTS,
  STAGE_SCRIPTS,
  STORY_CHARACTERS,
  STORY_WORLD_CHRONICLES,
} from '../game/story';
import type { DialogueSpeakerId, SaveProgressData } from '../game/types';
import { CandyCloseButton } from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';
import { CharacterPortrait } from './CharacterPortrait';

interface StoryModalProps {
  save: SaveProgressData;
  onClose: () => void;
}

const DOSSIER_ORDER: readonly DialogueSpeakerId[] = [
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

function getCharacterQuote(id: DialogueSpeakerId, worldNum: number): string {
  if (worldNum > 0) return BOSS_SCRIPTS[worldNum].intro[0].text;
  switch (id) {
    case 'hero':
      return STAGE_SCRIPTS['1-1'].startLines[0].text;
    case 'brocolis':
      return STAGE_SCRIPTS['1-1'].startLines[1].text;
    case 'quiabo':
      return STAGE_SCRIPTS['1-2'].startLines[0].text;
    case 'jilo':
      return STAGE_SCRIPTS['2-2'].startLines[0].text;
    case 'couve_bomba':
      return STAGE_SCRIPTS['2-1'].startLines[1].text;
    default:
      return STAGE_SCRIPTS['3-2'].startLines[0].text;
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to hidden textarea copy
  }

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    document.body.removeChild(ta);
  }
}

interface ChronicleActCardProps {
  act: (typeof STORY_WORLD_CHRONICLES)[number];
  unlocked: boolean;
  isExpanded: boolean;
  onToggle: (worldId: number) => void;
}

const ChronicleActCard: React.FC<ChronicleActCardProps> = React.memo(
  ({ act, unlocked, isExpanded, onToggle }) => {
    const bossMeta = STORY_CHARACTERS[act.bossId];
    const bossScript = BOSS_SCRIPTS[act.worldId];
    const stageIds = [`${act.worldId}-1`, `${act.worldId}-2`, `${act.worldId}-3`];

    return (
      <div
        className={`rounded-2xl p-3.5 sm:p-4 transition-colors ${
          unlocked
            ? 'candy-wafer-card'
            : 'border-2 border-[#b4764c]/45 bg-[#f2dfc6]/70 opacity-85'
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
              <div className="text-[11px] font-extrabold text-[#be185d]">
                {act.actLabel} · Chefe: {bossMeta.name}
              </div>
              <h3 className="font-candy text-base sm:text-lg text-[#3b1912] leading-snug">
                {act.title}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-[#6c3f31] mt-1 leading-relaxed">
                {unlocked
                  ? act.synopsis
                  : 'Desbloqueie este mundo no Mapa de Fases para revelar os segredos completos deste capítulo.'}
              </p>
            </div>
          </div>

          {unlocked ? (
            <button
              type="button"
              onClick={() => onToggle(act.worldId)}
              className="candy-btn-cream px-3 py-1.5 rounded-xl text-xs shrink-0 cursor-pointer"
            >
              {isExpanded ? 'Recolher' : 'Ler Falas'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6c3f31] shrink-0">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bloqueado</span>
            </span>
          )}
        </div>

        {unlocked && isExpanded && (
          <div className="mt-3 pt-3 border-t border-[#b4764c]/30 space-y-2.5 text-xs">
            {stageIds.map((sid) => {
              const sc = STAGE_SCRIPTS[sid];
              if (!sc) return null;
              return (
                <div
                  key={sid}
                  className="bg-[#fff8ed] rounded-xl p-2.5 border border-[#d69f73]"
                >
                  <div className="font-bold text-[#3b1912] mb-1">
                    Fase {sid} · {sc.title}
                  </div>
                  <div className="space-y-1 text-[#6c3f31]">
                    {sc.startLines.map((line, i) => (
                      <p key={i}>
                        <strong className="text-[#3b1912]">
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
              <div className="bakery-cocoa-pill text-pink-50 rounded-xl p-2.5">
                <div className="font-candy text-[#ffe76b] flex items-center gap-1 mb-1">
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
  }
);
ChronicleActCard.displayName = 'ChronicleActCard';

const CharacterDossierCard: React.FC<{
  id: DialogueSpeakerId;
  highestWorldUnlocked: number;
}> = React.memo(({ id, highestWorldUnlocked }) => {
  const meta = STORY_CHARACTERS[id];
  const isHero = meta.faction === 'doce';
  const worldNum = id.startsWith('boss_') ? Number(id.replace('boss_', '')) : 0;
  const lockedBoss = worldNum > highestWorldUnlocked;
  const quote = lockedBoss ? '' : getCharacterQuote(id, worldNum);

  return (
    <div className="candy-wafer-card rounded-2xl p-3 flex items-start gap-3">
      <CharacterPortrait speaker={id} mood={isHero ? 'confident' : 'creepy'} size={60} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[11px] font-bold">
          <span style={{ color: meta.accentColor }}>
            {isHero ? 'Heroína Doce' : 'Veneno Vivo'}
          </span>
          <span className="opacity-40" aria-hidden="true">
            ·
          </span>
          <span className="text-[#6c3f31] truncate">{meta.roleTitle}</span>
        </div>
        <h3 className="font-candy text-base text-[#3b1912]">{meta.name}</h3>
        <p className="text-xs font-semibold text-[#6c3f31] mt-1 leading-snug">
          {lockedBoss ? 'Ainda oculto nos mundos avançados.' : `“${quote}”`}
        </p>
      </div>
    </div>
  );
});
CharacterDossierCard.displayName = 'CharacterDossierCard';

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

  const handleToggleWorld = useCallback((worldId: number) => {
    setExpandedWorld((prev) => (prev === worldId ? 0 : worldId));
  }, []);

  const handleCopyArtGuide = useCallback(async () => {
    const success = await copyTextToClipboard(ENEMY_ART_GUIDE_MARKDOWN);
    if (success) {
      setCopiedArtGuide(true);
      if (copyResetRef.current !== null) {
        window.clearTimeout(copyResetRef.current);
      }
      copyResetRef.current = window.setTimeout(() => setCopiedArtGuide(false), 2600);
    }
  }, []);

  return (
    <CandyModalShell
      ariaLabel="História e Roteiro de Confeitlândia"
      testId="modal-story"
      maxWidthClass="max-w-3xl"
      roundedClass="rounded-[28px]"
      paddingClass="p-2 sm:p-4"
      backdropClassName="bg-[#180705]/82 backdrop-blur-[2px]"
      surface="wood"
      frosting="strawberry"
      frostingHeightClass="h-4 sm:h-5"
      gemInsetClass="inset-2"
      onClose={onClose}
    >
      {/* Header */}
      <div className="relative z-10 px-4 pt-6 pb-3 sm:px-6 sm:pt-7 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <div className="hidden sm:flex w-11 h-11 rounded-2xl items-center justify-center shrink-0 bakery-biscuit-plaque">
            <BookOpen className="w-6 h-6 text-[#be185d]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="inline-block bakery-signboard px-3.5 py-1 rounded-2xl">
              <h2 className="font-candy text-xl sm:text-2xl text-white text-stroke-sm tracking-wide leading-none">
                CRÔNICAS DE CONFEITLÂNDIA
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs font-display font-bold text-[#ffebc6] mt-1">
              Roteiro completo da guerra entre o açúcar puro e os vegetais venenosos.
            </p>
          </div>
        </div>

        <CandyCloseButton onClick={onClose} ariaLabel="Fechar crônicas da história" />
      </div>

      {/* Scrollable Parchment Sheet */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="bakery-parchment-sheet rounded-3xl p-3.5 sm:p-5 space-y-4">
          {/* Core World Premise */}
          <div className="bakery-cocoa-pill text-pink-50 rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5">
            <CharacterPortrait speaker="hero" mood="alert" size={64} />
            <div className="min-w-0">
              <div className="text-xs font-candy tracking-wide text-[#ffe76b] mb-0.5">
                A Maldição da Clorofila
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-[#fff5e4]/95">
                Neste mundo feito de açúcar, todos os vegetais e verduras são um veneno vivo. Movidos
                por uma fome insaciável, eles marcham sem descanso para tentar sugar cada gota da
                doçura da Chef Jujuba — e só o Canhão Confeiteiro pode detê-los.
              </p>
            </div>
          </div>

          {/* Segmented Tabs + Copy Bestiary Markdown Button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="bakery-cocoa-pill p-1 rounded-xl flex items-center gap-1.5 w-fit">
              <button
                type="button"
                onClick={() => setTab('chronicles')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-candy cursor-pointer transition-all ${
                  tab === 'chronicles' ? 'candy-btn-pink' : 'text-[#ffebc6] hover:bg-white/10'
                }`}
              >
                Roteiro dos Atos (6)
              </button>
              <button
                type="button"
                onClick={() => setTab('cast')}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-candy cursor-pointer transition-all ${
                  tab === 'cast' ? 'candy-btn-pink' : 'text-[#ffebc6] hover:bg-white/10'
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm cursor-pointer shrink-0 ${
                copiedArtGuide ? 'candy-btn-green' : 'candy-btn-gold'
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
              {STORY_WORLD_CHRONICLES.map((act) => (
                <ChronicleActCard
                  key={act.worldId}
                  act={act}
                  unlocked={act.worldId <= save.highestWorldUnlocked}
                  isExpanded={expandedWorld === act.worldId}
                  onToggle={handleToggleWorld}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DOSSIER_ORDER.map((id) => (
                <CharacterDossierCard
                  key={id}
                  id={id}
                  highestWorldUnlocked={save.highestWorldUnlocked}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </CandyModalShell>
  );
};
