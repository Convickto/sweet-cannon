import React from 'react';
import { BookOpen, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';

interface HowToPlayModalProps {
  isMidRun?: boolean;
  onReplayTutorial: () => void;
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  isMidRun = false,
  onReplayTutorial,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Como Jogar Sweet Cannon"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-howtoplay"
        className="w-full max-w-3xl max-h-[calc(100dvh-20px)] sm:max-h-[92dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-6 sm:pt-7 sm:pb-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#ff4f9a]/15 border border-[#ff4f9a]/40 text-[#be185d] text-[11px] font-display font-bold uppercase tracking-wider mb-1">
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Guia Rápido</span>
            </div>
            <h2 className="font-candy text-2xl sm:text-3xl leading-tight">
              Como Jogar Sweet Cannon
            </h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b] mt-0.5">
              Multiplique doces na câmara abaixo para armar a Jujuba nas passarelas acima.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia Como Jogar"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Illustrated Visual Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-5">
          {/* Card 1: Cannon & Multiplier Gates */}
          <article className="bg-white rounded-2xl border-2 border-[#3b1732] shadow-[0_4px_0_rgba(59,23,50,0.12)] p-3.5 flex flex-col gap-2.5">
            <div className="rounded-xl bg-[#fff0f6] border border-[#f2c4d7] p-2 flex items-center justify-center">
              <svg viewBox="0 0 240 96" className="w-full h-22" aria-hidden="true">
                <rect x="8" y="8" width="224" height="80" rx="12" fill="#fce7f3" stroke="#6e315f" strokeWidth="2" />
                <line x1="120" y1="68" x2="120" y2="18" stroke="#ff4f9a" strokeWidth="2" strokeDasharray="4 4" />
                <rect x="86" y="16" width="68" height="22" rx="8" fill="#45d9b8" stroke="#3b1732" strokeWidth="2.2" />
                <text x="120" y="31" textAnchor="middle" fill="#3b1732" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="13.5">
                  ×3 DOCES
                </text>
                <circle cx="96" cy="48" r="5" fill="#ff4f9a" stroke="#3b1732" strokeWidth="1.5" />
                <circle cx="120" cy="46" r="5" fill="#ffd63b" stroke="#3b1732" strokeWidth="1.5" />
                <circle cx="144" cy="48" r="5" fill="#38bdf8" stroke="#3b1732" strokeWidth="1.5" />
                <rect x="104" y="64" width="32" height="16" rx="6" fill="#ff5ca8" stroke="#3b1732" strokeWidth="2" />
                <circle cx="107" cy="80" r="5.5" fill="#ffd63b" stroke="#3b1732" strokeWidth="2" />
                <circle cx="133" cy="80" r="5.5" fill="#ffd63b" stroke="#3b1732" strokeWidth="2" />
              </svg>
            </div>
            <div>
              <h3 className="font-candy text-base sm:text-lg text-[#3b1732]">
                1. Canhão & Portões
              </h3>
              <p className="font-display text-xs text-[#5b324e] leading-relaxed mt-0.5">
                Mova o canhão com <strong className="text-[#3b1732]">A/D (←/→)</strong> ou arrastando na câmara. Mire nos portões{' '}
                <strong className="text-[#0f766e]">×2 / ×3 / ×4</strong> e use rampas douradas para multiplicar cada disparo.
              </p>
            </div>
          </article>

          {/* Card 2: Straws & Hero Backpack */}
          <article className="bg-white rounded-2xl border-2 border-[#3b1732] shadow-[0_4px_0_rgba(59,23,50,0.12)] p-3.5 flex flex-col gap-2.5">
            <div className="rounded-xl bg-[#ecfeff] border border-[#a5f3fc] p-2 flex items-center justify-center">
              <svg viewBox="0 0 240 96" className="w-full h-22" aria-hidden="true">
                <rect x="8" y="8" width="224" height="80" rx="12" fill="#e0f2fe" stroke="#0e7490" strokeWidth="2" />
                <path d="M188 74 L188 38 Q188 26 174 26 L68 26" fill="none" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" />
                <path d="M188 74 L188 38 Q188 26 174 26 L68 26" fill="none" stroke="#38bdf8" strokeWidth="8" strokeLinecap="round" />
                <circle cx="150" cy="26" r="5.5" fill="#ff4f9a" stroke="#3b1732" strokeWidth="1.6" />
                <circle cx="118" cy="26" r="5.5" fill="#ffd63b" stroke="#3b1732" strokeWidth="1.6" />
                <circle cx="90" cy="26" r="5.5" fill="#45d9b8" stroke="#3b1732" strokeWidth="1.6" />
                <rect x="158" y="64" width="60" height="18" rx="6" fill="#ffd63b" stroke="#3b1732" strokeWidth="2" />
                <text x="188" y="76.5" textAnchor="middle" fill="#3b1732" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="10.5">
                  TURBO
                </text>
                <rect x="24" y="16" width="46" height="22" rx="8" fill="#ffd63b" stroke="#3b1732" strokeWidth="2" />
                <text x="47" y="30.5" textAnchor="middle" fill="#3b1732" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="11.5">
                  12/20
                </text>
              </svg>
            </div>
            <div>
              <h3 className="font-candy text-base sm:text-lg text-[#3b1732]">
                2. Dutos & Mochila
              </h3>
              <p className="font-display text-xs text-[#5b324e] leading-relaxed mt-0.5">
                Doces que alcançam os <strong className="text-[#0369a1]">canudos coloridos</strong> sobem até a mochila da Jujuba. O duto{' '}
                <strong className="text-[#b45309]">TURBO</strong> dá bônus extra de dano!
              </p>
            </div>
          </article>

          {/* Card 3: Bridge & 3 Walkways */}
          <article className="bg-white rounded-2xl border-2 border-[#3b1732] shadow-[0_4px_0_rgba(59,23,50,0.12)] p-3.5 flex flex-col gap-2.5">
            <div className="rounded-xl bg-[#fef9c3] border border-[#fde047] p-2 flex items-center justify-center">
              <svg viewBox="0 0 240 96" className="w-full h-22" aria-hidden="true">
                <rect x="8" y="8" width="224" height="80" rx="12" fill="#f9d8a7" stroke="#3b1732" strokeWidth="2" />
                <rect x="16" y="14" width="208" height="20" rx="5" fill="#ffd6e7" stroke="#6e315f" strokeWidth="1.4" />
                <rect x="16" y="38" width="208" height="20" rx="5" fill="#fff0c2" stroke="#6e315f" strokeWidth="1.4" />
                <rect x="16" y="62" width="208" height="20" rx="5" fill="#d9f9f0" stroke="#6e315f" strokeWidth="1.4" />
                <circle cx="48" cy="48" r="9" fill="#ff4f9a" stroke="#3b1732" strokeWidth="2" />
                <path d="M48 29 L42 36 L54 36 Z" fill="#3b1732" />
                <path d="M48 67 L42 60 L54 60 Z" fill="#3b1732" />
                <rect x="116" y="20" width="28" height="10" rx="4" fill="#fbbf24" stroke="#3b1732" strokeWidth="1.5" />
                <circle cx="188" cy="48" r="10" fill="#4d7c0f" stroke="#1b2410" strokeWidth="2" />
                <circle cx="196" cy="72" r="9" fill="#65a30d" stroke="#1b2410" strokeWidth="2" />
              </svg>
            </div>
            <div>
              <h3 className="font-candy text-base sm:text-lg text-[#3b1732]">
                3. Ponte & 3 Passarelas
              </h3>
              <p className="font-display text-xs text-[#5b324e] leading-relaxed mt-0.5">
                Use <strong className="text-[#3b1732]">W/S (↑/↓)</strong> ou toque nas faixas para pular entre as 3 passarelas, desviar de tiros do Jiló e pegar{' '}
                <strong className="text-[#b45309]">Bônus de Tiro</strong>.
              </p>
            </div>
          </article>

          {/* Card 4: Auto · Assisted · Manual */}
          <article className="bg-white rounded-2xl border-2 border-[#3b1732] shadow-[0_4px_0_rgba(59,23,50,0.12)] p-3.5 flex flex-col gap-2.5">
            <div className="rounded-xl bg-[#f3e8ff] border border-[#d8b4fe] p-2 flex items-center justify-center">
              <svg viewBox="0 0 240 96" className="w-full h-22" aria-hidden="true">
                <rect x="8" y="8" width="224" height="80" rx="12" fill="#3b1732" stroke="#6e315f" strokeWidth="2" />
                <rect x="18" y="22" width="62" height="52" rx="10" fill="#2a0f24" stroke="#6e315f" strokeWidth="1.8" />
                <text x="49" y="42" textAnchor="middle" fill="#f9a8d4" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="11.5">
                  Auto
                </text>
                <text x="49" y="58" textAnchor="middle" fill="#e9d5ff" fontFamily="'Baloo 2', sans-serif" fontWeight="700" fontSize="9.5">
                  Sozinha
                </text>
                <rect x="89" y="22" width="62" height="52" rx="10" fill="#ff4f9a" stroke="#fff0f6" strokeWidth="2" />
                <text x="120" y="42" textAnchor="middle" fill="#ffffff" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="11">
                  Assistido
                </text>
                <text x="120" y="58" textAnchor="middle" fill="#fff0f6" fontFamily="'Baloo 2', sans-serif" fontWeight="700" fontSize="9.5">
                  Híbrido
                </text>
                <rect x="160" y="22" width="62" height="52" rx="10" fill="#ffd63b" stroke="#fff7d6" strokeWidth="2" />
                <text x="191" y="42" textAnchor="middle" fill="#3b1732" fontFamily="'Lilita One', 'Baloo 2', sans-serif" fontWeight="400" fontSize="11.5">
                  Manual
                </text>
                <text x="191" y="58" textAnchor="middle" fill="#3b1732" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="9.5">
                  +12% Dano
                </text>
              </svg>
            </div>
            <div>
              <h3 className="font-candy text-base sm:text-lg text-[#3b1732]">
                4. Modos: Auto · Assistido · Manual
              </h3>
              <p className="font-display text-xs text-[#5b324e] leading-relaxed mt-0.5">
                Em <strong className="text-[#be185d]">Assistido</strong> você ajusta a faixa e ela volta depois de 3,2s. Em{' '}
                <strong className="text-[#9d174d]">Manual [H]</strong> você fixa a faixa e atira por toque ou segurando{' '}
                <strong className="text-[#3b1732]">Espaço / Atirar</strong> com <strong>+12% de dano</strong>!
              </p>
            </div>
          </article>
        </div>

        {/* Tip Pill & Action Footer */}
        <div className="rounded-2xl bg-[#fff0f6] border-2 border-[#f2c4d7] px-3.5 py-2.5 text-xs text-[#5b324e] flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-[#ff4f9a] shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-[#3b1732]">Dica:</strong> O controle do Canhão (Auto/Manual <kbd className="px-1 py-0.5 bg-white rounded border border-[#f2c4d7] text-[10px]">F</kbd>) é independente do controle da Heroína (<kbd className="px-1 py-0.5 bg-white rounded border border-[#f2c4d7] text-[10px]">H</kbd>)!
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-end">
          <button
            type="button"
            data-testid="howto-replay-tutorial-btn"
            onClick={onReplayTutorial}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-display font-bold text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Rever Tutorial na Fase 1-1</span>
          </button>
          <button
            type="button"
            data-testid="howto-close-btn"
            onClick={onClose}
            className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl bg-[#ff4f9a] hover:bg-[#ff68a8] text-white font-display font-bold text-sm sm:text-base border-2 border-[#3b1732] shadow-[0_4px_0_#3b1732] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>{isMidRun ? 'Voltar ao Jogo' : 'Entendi, Vamos Nessa!'}</span>
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
