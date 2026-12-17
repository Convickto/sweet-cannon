import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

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
        className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#45d9b8] hover:bg-[#5ce5c7] text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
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
          className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#45d9b8] hover:bg-[#5ce5c7] text-[#3b1732] font-bold text-xs sm:text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Como instalar no iPhone ou iPad"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Instalar App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Instalar no iPhone ou iPad"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#240d1e]/80 p-4 pointer-events-auto"
          >
            <div className="w-full max-w-sm max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl bg-[#fff7f0] text-[#3b1732] candy-modal-frame p-5 text-left">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-candy text-lg">Instalar no iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar guia"
                  className="p-1.5 rounded-xl bg-white border-2 border-[#3b1732] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#5b324e] list-decimal list-inside mb-4">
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
                className="w-full py-2.5 rounded-xl bg-[#ff4f9a] text-white font-bold text-sm border-2 border-[#3b1732] shadow-[0_3px_0_#3b1732] cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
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
      className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bg-[#3b1732] text-[#ffd63b] border-2 border-[#ffd63b] px-3 py-1.5 text-xs font-bold shadow-lg pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo Offline — Progresso salvo localmente</span>
    </div>
  );
};
