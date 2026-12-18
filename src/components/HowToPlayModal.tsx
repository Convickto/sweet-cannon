import React from 'react';
import { BookOpen, Play, RotateCcw, Sparkles } from 'lucide-react';
import { CandyCloseButton } from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';

interface HowToPlayModalProps {
  isMidRun?: boolean;
  ultimateUnlocked?: boolean;
  onReplayTutorial: () => void;
  onClose: () => void;
}

const GuideCard: React.FC<{
  bgClass: string;
  title: string;
  diagram: React.ReactNode;
  children: React.ReactNode;
}> = ({ bgClass, title, diagram, children }) => (
  <article className="candy-wafer-card rounded-2xl p-3.5 flex flex-col gap-2.5">
    <div className={`rounded-xl border p-2 flex items-center justify-center ${bgClass}`}>
      <svg viewBox="0 0 240 96" className="w-full h-22" aria-hidden="true">
        {diagram}
      </svg>
    </div>
    <div>
      <h3 className="font-candy text-lg sm:text-xl text-[#3b1912]">{title}</h3>
      <p className="font-display text-[13.5px] sm:text-sm text-[#6c3f31] leading-relaxed mt-0.5">
        {children}
      </p>
    </div>
  </article>
);

export const HowToPlayModal: React.FC<HowToPlayModalProps> = React.memo(
  ({ isMidRun = false, ultimateUnlocked = false, onReplayTutorial, onClose }) => (
    <CandyModalShell
      ariaLabel="Como Jogar Sweet Cannon"
      testId="modal-howtoplay"
      maxWidthClass="max-w-3xl"
      roundedClass="rounded-[28px]"
      paddingClass="p-2 sm:p-4"
      backdropClassName="bg-[#180705]/82 backdrop-blur-[2px]"
      surface="wafer"
      frosting="strawberry"
      frostingHeightClass="h-4 sm:h-5"
      gemInsetClass="inset-2"
      onClose={onClose}
    >
      {/* Header */}
      <div className="relative z-10 px-4 pt-6 pb-3 sm:px-6 sm:pt-7 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bakery-cocoa-pill text-[#ffe76b] text-[11px] font-candy uppercase tracking-wider mb-1.5">
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Guia Rápido</span>
          </div>
          <div className="bakery-biscuit-plaque px-4 py-1.5 rounded-2xl inline-block">
            <h2 className="font-candy text-xl sm:text-2xl text-[#3b1912] leading-tight">
              Como Jogar Sweet Cannon
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-display font-bold text-[#4a2216] mt-1">
            Multiplique doces na câmara abaixo para armar a Jujuba nas passarelas acima.
          </p>
        </div>
        <CandyCloseButton onClick={onClose} ariaLabel="Fechar guia Como Jogar" />
      </div>

      {/* Scrollable Parchment Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 pb-3 sm:px-6 sm:pb-5">
        <div className="bakery-parchment-sheet rounded-3xl p-3.5 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <GuideCard
              bgClass="bg-[#fff0f6] border-[#f2c4d7]"
              title="1. Canhão & Portões"
              diagram={
                <>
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
                </>
              }
            >
              Mova o canhão com <strong className="text-[#3b1912]">A/D (←/→)</strong> ou arrastando
              na câmara. Mire nos portões <strong className="text-[#0f766e]">×2 / ×3 / ×4</strong>{' '}
              e use rampas douradas para multiplicar cada disparo.
            </GuideCard>

            <GuideCard
              bgClass="bg-[#ecfeff] border-[#a5f3fc]"
              title="2. Dutos & Mochila"
              diagram={
                <>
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
                </>
              }
            >
              Doces que alcançam os <strong className="text-[#0369a1]">canudos coloridos</strong>{' '}
              sobem até a mochila da Jujuba. O duto{' '}
              <strong className="text-[#b45309]">TURBO</strong> dá bônus extra de dano!
            </GuideCard>

            <GuideCard
              bgClass="bg-[#fef9c3] border-[#fde047]"
              title="3. Ponte & Toque nas Faixas"
              diagram={
                <>
                  <rect x="8" y="8" width="224" height="80" rx="12" fill="#f9d8a7" stroke="#3b1732" strokeWidth="2" />
                  <rect x="16" y="14" width="208" height="20" rx="5" fill="#ffd6e7" stroke="#6e315f" strokeWidth="1.4" />
                  <rect x="16" y="38" width="208" height="20" rx="5" fill="#fff0c2" stroke="#6e315f" strokeWidth="1.4" />
                  <rect x="16" y="62" width="208" height="20" rx="5" fill="#d9f9f0" stroke="#6e315f" strokeWidth="1.4" />
                  <circle cx="48" cy="48" r="9" fill="#ff4f9a" stroke="#3b1732" strokeWidth="2" />
                  <path d="M48 29 L42 36 L54 36 Z" fill="#3b1732" />
                  <path d="M48 67 L42 60 L54 60 Z" fill="#3b1732" />
                  <circle cx="116" cy="24" r="8" fill="#ffd63b" fillOpacity="0.45" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
                  <circle cx="116" cy="24" r="4" fill="#ffd63b" stroke="#3b1732" strokeWidth="1.4" />
                  <circle cx="188" cy="48" r="10" fill="#4d7c0f" stroke="#1b2410" strokeWidth="2" />
                  <circle cx="196" cy="72" r="9" fill="#65a30d" stroke="#1b2410" strokeWidth="2" />
                </>
              }
            >
              Toque numa faixa ou deslize <strong className="text-[#3b1912]">↑/↓ na câmara</strong>{' '}
              (ou W/S) para trocar de passarela, desviar e pegar{' '}
              <strong className="text-[#b45309]">Bônus de Tiro</strong>.
            </GuideCard>

            <GuideCard
              bgClass="bg-[#f3e8ff] border-[#d8b4fe]"
              title="4. Modos & Gestos com 2 Dedos"
              diagram={
                <>
                  <rect x="8" y="8" width="224" height="80" rx="12" fill="#3b1732" stroke="#6e315f" strokeWidth="2" />
                  <rect x="18" y="18" width="96" height="60" rx="10" fill="#2a0f24" stroke="#ff4f9a" strokeWidth="1.8" />
                  <circle cx="48" cy="40" r="10" fill="#ff4f9a" stroke="#fff0f6" strokeWidth="2" />
                  <text x="66" y="66" textAnchor="middle" fill="#fff0f6" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="9.5">
                    Toque Jujuba: Modo
                  </text>
                  <rect x="126" y="18" width="96" height="60" rx="10" fill="#2a0f24" stroke="#38bdf8" strokeWidth="1.8" />
                  <circle cx="164" cy="40" r="6" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
                  <circle cx="184" cy="40" r="6" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
                  <path d="M150 40 L142 40 M198 40 L206 40" stroke="#ffd63b" strokeWidth="2.2" strokeLinecap="round" />
                  <text x="174" y="66" textAnchor="middle" fill="#bae6fd" fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="9.5">
                    {ultimateUnlocked ? '2 Dedos: Auto/★' : '2 Dedos: Canhão'}
                  </text>
                </>
              }
            >
              <strong className="text-[#be185d]">Toque na Jujuba</strong> alterna Auto / Assistido
              / Manual (+12% dano · toque à frente p/ atirar).{' '}
              <strong className="text-[#0369a1]">Arraste 2 dedos</strong> alterna Canhão Auto/Manual
              [F]
              {ultimateUnlocked ? (
                <>
                  ; <strong className="text-[#b45309]">toque 2 dedos ou ★</strong> usa o Especial
                  [Q]!
                </>
              ) : (
                '. (Especial ★ desbloqueia no Arsenal!)'
              )}
            </GuideCard>
          </div>

          <div className="rounded-2xl bg-[#fff8ed] border-2 border-[#d69f73] px-3.5 py-2.5 text-[13px] sm:text-sm text-[#6c3f31] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#db2777] shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-[#3b1912]">Resumo Rápido:</strong> Arraste 1 dedo = mirar
              Canhão · Toque na Jujuba = modo (
              <kbd className="px-1 py-0.5 bg-white rounded border border-[#d69f73] text-[11px]">
                H
              </kbd>
              ) · Arraste 2 dedos = Canhão Auto/Manual (
              <kbd className="px-1 py-0.5 bg-white rounded border border-[#d69f73] text-[11px]">
                F
              </kbd>
              )
              {ultimateUnlocked && (
                <>
                  {' '}
                  · Toque 2 dedos / ★ = Especial (
                  <kbd className="px-1 py-0.5 bg-white rounded border border-[#d69f73] text-[11px]">
                    Q
                  </kbd>
                  )
                </>
              )}
              .
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-end">
            <button
              type="button"
              data-testid="howto-replay-tutorial-btn"
              onClick={onReplayTutorial}
              className="candy-btn-gold flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Rever Tutorial na Fase 1-1</span>
            </button>
            <button
              type="button"
              data-testid="howto-close-btn"
              onClick={onClose}
              className="candy-btn-pink flex items-center justify-center gap-2 px-6 py-2.5 rounded-2xl text-sm sm:text-base cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
              <span>{isMidRun ? 'Voltar ao Jogo' : 'Entendi, Vamos Nessa!'}</span>
            </button>
          </div>
        </div>
      </div>
    </CandyModalShell>
  )
);
HowToPlayModal.displayName = 'HowToPlayModal';
