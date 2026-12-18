import React, { useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import type { AccessibilitySettings, HeroControlMode } from '../game/types';
import { CandyModalHeader, CandyModalShell } from './CandyModalShell';

interface SettingsModalProps {
  settings: AccessibilitySettings;
  onUpdateSettings: (next: AccessibilitySettings) => void;
  onReplayTutorial?: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

type KeybindField = 'keyLeft' | 'keyRight' | 'keyFire' | 'keyUltimate';
type BooleanSettingKey =
  | 'monoAudio'
  | 'visualCaptions'
  | 'autoFire'
  | 'reduceMotion'
  | 'highContrast'
  | 'colorblindMode';

const HERO_CONTROL_MODES: readonly { id: HeroControlMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'Auto', desc: 'A Jujuba defende e troca de faixa sozinha' },
  { id: 'assisted', label: 'Assistido', desc: 'Híbrido: retorna ao Auto após 3,2s' },
  { id: 'manual', label: 'Manual', desc: 'Você controla faixa e tiro (+12% dano)' },
];

const AUDIO_RANGE_FIELDS: readonly {
  key: 'masterVolume' | 'musicVolume' | 'sfxVolume';
  label: string;
}[] = [
  { key: 'masterVolume', label: 'Volume Geral' },
  { key: 'musicVolume', label: 'Música Dinâmica' },
  { key: 'sfxVolume', label: 'Efeitos Sonoros' },
];

const AUDIO_TOGGLES: readonly { key: BooleanSettingKey; label: string }[] = [
  { key: 'monoAudio', label: 'Áudio Mono' },
  { key: 'visualCaptions', label: 'Legendas Visuais de Som' },
];

const ACCESSIBILITY_TOGGLES: readonly { key: BooleanSettingKey; label: string }[] = [
  { key: 'autoFire', label: 'Disparo Automático [F] · 2 dedos' },
  { key: 'reduceMotion', label: 'Reduzir Movimento' },
  { key: 'highContrast', label: 'Alto Contraste' },
  { key: 'colorblindMode', label: 'Modo Daltônico' },
];

const KEYBIND_FIELDS: readonly { field: KeybindField; label: string }[] = [
  { field: 'keyLeft', label: 'Esquerda' },
  { field: 'keyRight', label: 'Direita' },
  { field: 'keyFire', label: 'Atirar' },
  { field: 'keyUltimate', label: 'Ultimate' },
];

const RangeRow: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}> = ({ label, value, min = 0, max = 1, step = 0.05, onChange }) => (
  <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-sm font-display font-bold">
    <span className="tabular-nums">
      {label} ({Math.round(value * 100)}%)
    </span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full sm:w-44 accent-[#ff479b]"
    />
  </label>
);

const CheckboxRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-4 h-4 accent-[#ff479b]"
    />
    <span>{label}</span>
  </label>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onReplayTutorial,
  onResetSave,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [rebindingField, setRebindingField] = useState<KeybindField | null>(null);

  useEffect(() => {
    if (!rebindingField) return;
    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRebindingField(null);
        return;
      }
      onUpdateSettings({ ...settings, [rebindingField]: e.code });
      setRebindingField(null);
    };
    window.addEventListener('keydown', handleCapture, true);
    return () => window.removeEventListener('keydown', handleCapture, true);
  }, [rebindingField, settings, onUpdateSettings]);

  const patchSetting = <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K]
  ) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  return (
    <CandyModalShell
      ariaLabel="Configurações e Acessibilidade"
      testId="modal-settings"
      maxWidthClass="max-w-2xl"
      maxHeightClass="max-h-[calc(100dvh-16px)] sm:max-h-[91dvh]"
      surface="wood"
      frosting="strawberry"
      onClose={onClose}
      closeOnEscape={!rebindingField}
    >
      <CandyModalHeader
        title="Configurações"
        subtitle="Áudio, acessibilidade, controles e dados locais"
        closeAriaLabel="Fechar configurações"
        onClose={onClose}
      />

      <div className="overflow-y-auto overflow-x-hidden px-3.5 pb-4 sm:px-7 sm:pb-6">
        <div className="bakery-parchment-sheet rounded-3xl p-4 sm:p-5 space-y-4 sm:space-y-5">
          {/* Audio */}
          <section className="candy-wafer-card rounded-2xl p-3.5 sm:p-4 space-y-3">
            <h3 className="font-candy text-lg text-[#3b1912]">Áudio & Mixagem</h3>
            {AUDIO_RANGE_FIELDS.map(({ key, label }) => (
              <RangeRow
                key={key}
                label={label}
                value={settings[key]}
                onChange={(val) => patchSetting(key, val)}
              />
            ))}
            <div className="flex flex-wrap gap-4 pt-1 font-display font-bold text-sm">
              {AUDIO_TOGGLES.map(({ key, label }) => (
                <CheckboxRow
                  key={key}
                  label={label}
                  checked={settings[key]}
                  onChange={(checked) => patchSetting(key, checked)}
                />
              ))}
            </div>
          </section>

          {/* Accessibility & Visuals */}
          <section className="candy-wafer-card rounded-2xl p-3.5 sm:p-4 space-y-3">
            <h3 className="font-candy text-lg text-[#3b1912]">Acessibilidade & Controles</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-display font-bold text-sm">
              {ACCESSIBILITY_TOGGLES.map(({ key, label }) => (
                <CheckboxRow
                  key={key}
                  label={label}
                  checked={settings[key]}
                  onChange={(checked) => patchSetting(key, checked)}
                />
              ))}
              <CheckboxRow
                label="Diálogos da História"
                checked={settings.storyDialogues !== false}
                onChange={(checked) => patchSetting('storyDialogues', checked)}
              />
            </div>

            <div className="pt-1">
              <RangeRow
                label="Escala da Interface"
                value={settings.uiScale}
                min={0.85}
                max={1.15}
                step={0.05}
                onChange={(val) => patchSetting('uiScale', val)}
              />
            </div>

            {/* Hero Control Mode */}
            <div className="pt-1">
              <div className="text-sm font-display font-bold mb-1.5">
                Controle da Heroína [H] · Toque na Jujuba
              </div>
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
                      onClick={() => patchSetting('heroControlMode', item.id)}
                      className={`p-2 rounded-xl text-left transition-all cursor-pointer ${
                        active ? 'candy-btn-pink' : 'candy-btn-cream'
                      }`}
                    >
                      <div className="font-candy text-xs sm:text-sm leading-tight">
                        {item.label}
                      </div>
                      <div
                        className={`text-[10.5px] font-display leading-snug mt-0.5 ${
                          active ? 'text-pink-50' : 'text-[#6c3f31]'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Keybinds */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {KEYBIND_FIELDS.map(({ field, label }) => {
                const isRebinding = rebindingField === field;
                return (
                  <button
                    key={field}
                    type="button"
                    aria-pressed={isRebinding}
                    onClick={() => setRebindingField(isRebinding ? null : field)}
                    className={`p-2 rounded-xl text-xs font-bold text-center cursor-pointer min-w-0 ${
                      isRebinding ? 'candy-btn-gold ring-2 ring-[#ff479b]' : 'candy-btn-cream'
                    }`}
                  >
                    <div className="text-[#6c3f31] font-display">{label}</div>
                    <div className="font-candy-num mt-0.5 truncate">
                      {isRebinding ? 'Tecla / Esc' : settings[field]}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-display font-medium text-[#6c3f31] pt-1">
              Dica: no Canhão Manual ([F]), a munição acumula para rajada. Na Heroína Manual ([H]),
              você fixa a passarela e dispara com +12% de dano.
            </p>
          </section>

          {/* Credits, Tutorial Replay & Save Reset */}
          <section className="candy-wafer-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-display text-[#5b3228] min-w-0">
              <strong className="text-[#3b1912]">Sweet Cannon: Candy Defense</strong> · Motor 60Hz
              Canvas2D + Áudio Dinâmico + Persistência Local
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onReplayTutorial && (
                <button
                  type="button"
                  data-testid="settings-replay-tutorial-btn"
                  onClick={onReplayTutorial}
                  className="candy-btn-gold flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-candy text-xs cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rever Tutorial (Fase 1-1)</span>
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-candy text-xs border-2 border-red-400 cursor-pointer shrink-0"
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
                    className="px-3 py-2 rounded-xl bg-red-600 text-white font-candy text-xs border-2 border-[#3b1912] cursor-pointer"
                  >
                    Confirmar Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="candy-btn-cream px-3 py-2 rounded-xl font-candy text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </CandyModalShell>
  );
};
