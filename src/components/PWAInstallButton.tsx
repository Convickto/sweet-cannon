import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { CandyCloseButton } from './CandyFrameDecorations';
import { CandyModalShell } from './CandyModalShell';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          void install();
        }}
        className="candy-btn-green flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
        aria-label="Instalar Sweet Cannon como aplicativo"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-ios-btn"
          onClick={() => setShowIOSGuide(true)}
          className="candy-btn-green flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl font-candy text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Como instalar no iPhone ou iPad"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Instalar App</span>
        </button>

        {showIOSGuide && (
          <CandyModalShell
            ariaLabel="Instalar no iPhone ou iPad"
            maxWidthClass="max-w-sm"
            maxHeightClass="max-h-[calc(100dvh-24px)]"
            zIndexClass="z-50"
            paddingClass="p-4 pointer-events-auto"
            surface="parchment"
            frosting="strawberry"
            frostingHeightClass="h-4"
            gemTone={null}
            onClose={() => setShowIOSGuide(false)}
          >
            <div className="overflow-y-auto p-5 pt-7 text-left">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-candy text-lg">Instalar no iPhone / iPad</h3>
                <CandyCloseButton onClick={() => setShowIOSGuide(false)} ariaLabel="Fechar guia" />
              </div>
              <ol className="space-y-2 text-sm text-[#5b3228] list-decimal list-inside mb-4 font-display font-medium">
                <li>
                  Toque no botão <strong>Compartilhar</strong> na barra do Safari.
                </li>
                <li>
                  Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
                </li>
                <li>
                  Confirme em <strong>Adicionar</strong> para jogar em tela cheia offline.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="candy-btn-pink w-full py-2.5 rounded-xl font-candy text-sm cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </CandyModalShell>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="pwa-offline-indicator"
      className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bakery-cocoa-pill text-[#ffe76b] px-3 py-1.5 text-xs font-bold shadow-lg pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo Offline — Progresso salvo localmente</span>
    </div>
  );
};
