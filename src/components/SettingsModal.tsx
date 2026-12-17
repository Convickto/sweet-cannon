import React, { useState } from 'react';
import { RotateCcw, Trash2, X } from 'lucide-react';
import type { AccessibilitySettings, HeroControlMode } from '../game/types';
import { CandyCornerGems, FrostingDripTop } from './CandyFrameDecorations';

interface SettingsModalProps {
  settings: AccessibilitySettings;
  onUpdateSettings: (next: AccessibilitySettings) => void;
  onReplayTutorial?: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

const HERO_CONTROL_MODES: readonly { id: HeroControlMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'Auto', desc: 'A Jujuba defende e troca de faixa sozinha' },
  { id: 'assisted', label: 'Assistido', desc: 'Híbrido: retorna ao Auto após 3,2s' },
  { id: 'manual', label: 'Manual', desc: 'Você controla faixa e tiro (+12% dano)' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onReplayTutorial,
  onResetSave,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [rebindingField, setRebindingField] = useState<'keyLeft' | 'keyRight' | 'keyFire' | 'keyUltimate' | null>(null);

  const handleKeyCapture = (e: React.KeyboardEvent, field: 'keyLeft' | 'keyRight' | 'keyFire' | 'keyUltimate') => {
    e.preventDefault();
    onUpdateSettings({ ...settings, [field]: e.code });
    setRebindingField(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações e Acessibilidade"
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#240d1e]/80 p-2.5 sm:p-4"
    >
      <div
        data-testid="modal-settings"
        className="w-full max-w-2xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col bg-gradient-to-b from-[#fffbf5] to-[#fff2f6] text-[#3b1732] rounded-3xl candy-modal-frame overflow-hidden relative"
      >
        <div className="candy-stripe-trim h-1.5 w-full border-b-2 border-[#3b1732] shrink-0" aria-hidden="true" />
        <FrostingDripTop variant="strawberry" heightClass="h-4" />
        <CandyCornerGems tone="gold" insetClass="inset-2.5" />
        <div className="overflow-y-auto overflow-x-hidden px-4 pt-6 pb-4 sm:px-7 sm:pt-7 sm:pb-6">
        <div className="flex items-start sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0">
            <h2 className="font-candy text-2xl sm:text-3xl">Configurações</h2>
            <p className="text-xs sm:text-sm font-display font-semibold text-[#6b3e5b]">Áudio, acessibilidade, controles e dados locais</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 sm:p-2.5 rounded-xl bg-white hover:bg-pink-50 border-2 border-[#3b1732] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 sm:space-y-5">
          {/* Audio */}
          <section className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 space-y-3">
            <h3 className="font-display font-bold text-lg">Áudio & Mixagem</h3>
            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-sm font-semibold">
              <span>Volume Geral ({Math.round(settings.masterVolume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.masterVolume}
                onChange={(e) => onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) })}
                className="w-full sm:w-44 accent-[#ff4f9a]"
              />
            </label>
            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-sm font-semibold">
              <span>Música Dinâmica ({Math.round(settings.musicVolume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.musicVolume}
                onChange={(e) => onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })}
                className="w-full sm:w-44 accent-[#ff4f9a]"
              />
            </label>
            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-sm font-semibold">
              <span>Efeitos Sonoros ({Math.round(settings.sfxVolume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })}
                className="w-full sm:w-44 accent-[#ff4f9a]"
              />
            </label>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.monoAudio}
                  onChange={(e) => onUpdateSettings({ ...settings, monoAudio: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Áudio Mono</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.visualCaptions}
                  onChange={(e) => onUpdateSettings({ ...settings, visualCaptions: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Legendas Visuais de Som</span>
              </label>
            </div>
          </section>

          {/* Accessibility & Visuals */}
          <section className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 space-y-3">
            <h3 className="font-display font-bold text-lg">Acessibilidade & Controles</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoFire}
                  onChange={(e) => onUpdateSettings({ ...settings, autoFire: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Disparo Automático</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.reduceMotion}
                  onChange={(e) => onUpdateSettings({ ...settings, reduceMotion: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Reduzir Movimento</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => onUpdateSettings({ ...settings, highContrast: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Alto Contraste</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.colorblindMode}
                  onChange={(e) => onUpdateSettings({ ...settings, colorblindMode: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Modo Daltônico</span>
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.storyDialogues !== false}
                  onChange={(e) => onUpdateSettings({ ...settings, storyDialogues: e.target.checked })}
                  className="w-4 h-4 accent-[#ff4f9a]"
                />
                <span>Diálogos da História</span>
              </label>
            </div>

            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-sm font-semibold pt-1">
              <span>Escala da Interface ({Math.round(settings.uiScale * 100)}%)</span>
              <input
                type="range"
                min={0.85}
                max={1.15}
                step={0.05}
                value={settings.uiScale}
                onChange={(e) => onUpdateSettings({ ...settings, uiScale: Number(e.target.value) })}
                className="w-full sm:w-44 accent-[#ff4f9a]"
              />
            </label>

            {/* Hero Control Mode */}
            <div className="pt-1">
              <div className="text-sm font-semibold mb-1.5">Controle da Heroína [H]</div>
              <div
                role="radiogroup"
                aria-label="Modo de controle da heroína"
                className="grid grid-cols-3 gap-2"
              >
                {HERO_CONTROL_MODES.map((item) => {
                  const active = (settings.heroControlMode ?? 'assisted') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSettings({ ...settings, heroControlMode: item.id })}
                      className={`p-2 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ff4f9a] text-white border-[#3b1732] shadow-[0_2px_0_#3b1732]'
                          : 'bg-[#fff5f8] hover:bg-pink-50 text-[#3b1732] border-[#3b1732]/40'
                      }`}
                    >
                      <div className="font-display font-bold text-xs sm:text-sm leading-tight">
                        {item.label}
                      </div>
                      <div className={`text-[10.5px] leading-snug mt-0.5 ${active ? 'text-pink-50' : 'text-[#6b3e5b]'}`}>
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Keybinds */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {(
                [
                  ['keyLeft', 'Esquerda'],
                  ['keyRight', 'Direita'],
                  ['keyFire', 'Atirar'],
                  ['keyUltimate', 'Ultimate'],
                ] as const
              ).map(([field, label]) => (
                <button
                  key={field}
                  type="button"
                  onClick={() => setRebindingField(field)}
                  onKeyDown={(e) => rebindingField === field && handleKeyCapture(e, field)}
                  className="p-2 rounded-xl border-2 border-[#3b1732] bg-[#fff5f8] text-xs font-bold text-center cursor-pointer min-w-0"
                >
                  <div className="text-[#6b3e5b]">{label}</div>
                  <div className="font-mono-num mt-0.5 truncate">
                    {rebindingField === field ? 'Pressione...' : settings[field]}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-[#6b3e5b] pt-1">
              Dica: no Canhão Manual ([F]), a munição acumula para rajada. Na Heroína Manual ([H]), você fixa a passarela e dispara com +12% de dano.
            </p>
          </section>

          {/* Credits, Tutorial Replay & Save Reset */}
          <section className="bg-white rounded-2xl border-2 border-[#3b1732] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#5b324e] min-w-0">
              <strong className="text-[#3b1732]">Sweet Cannon: Candy Defense</strong> · Motor 60Hz Canvas2D + Áudio Procedural + Persistência IndexedDB
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onReplayTutorial && (
                <button
                  type="button"
                  data-testid="settings-replay-tutorial-btn"
                  onClick={onReplayTutorial}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ffd63b] hover:bg-[#ffe169] text-[#3b1732] font-bold text-xs border-2 border-[#3b1732] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rever Tutorial (Fase 1-1)</span>
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs border-2 border-red-300 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Resetar Progresso</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetSave();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-2 rounded-xl bg-red-600 text-white font-bold text-xs cursor-pointer"
                  >
                    Confirmar Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl bg-slate-100 text-[#3b1732] font-bold text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
        </div>
      </div>
    </div>
  );
};
