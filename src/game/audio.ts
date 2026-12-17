import { gameBus } from './eventBus';
import type { AccessibilitySettings, CandyId } from './types';

export function shouldAllowSfx(lastAtSec: number, nowSec: number, minGapSec: number): boolean {
  if (lastAtSec < 0 || nowSec < lastAtSec) return true;
  return nowSec - lastAtSec >= minGapSec;
}

const MAX_ACTIVE_SFX_VOICES = 14;

class CandyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private monoMerger: ChannelMergerNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private musicTimer: number | null = null;
  private stepIndex = 0;
  private musicIntensity = 1; // 1 = title/calm, 2 = combat, 3 = boss/high combo
  private settings: AccessibilitySettings | null = null;

  private activeSfxVoices = 0;
  private lastShootAt = -1;
  private lastFunnelAt = -1;
  private lastHitAt = -1;
  private lastKillAt = -1;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -14;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 12;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.15;

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);
      this.ensureNoiseBuffer();
      this.applySettings(this.settings);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private ensureNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * 0.04));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  applySettings(settings: AccessibilitySettings | null): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : settings?.masterVolume ?? 0.75;
    const music = (settings?.musicVolume ?? 0.55) * 0.35;
    const sfx = (settings?.sfxVolume ?? 0.85) * 0.7;

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(music, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.03);

    if (settings?.monoAudio && !this.monoMerger && this.limiter) {
      this.masterGain.channelCount = 1;
      this.masterGain.channelCountMode = 'explicit';
    } else if (this.masterGain) {
      this.masterGain.channelCount = 2;
      this.masterGain.channelCountMode = 'max';
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applySettings(this.settings);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicIntensity(level: 1 | 2 | 3): void {
    this.musicIntensity = level;
  }

  startMusic(): void {
    this.unlock();
    if (this.musicTimer !== null) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const bassPattern = [0, 0, 3, 4, 2, 2, 4, 3];
    const leadPattern = [4, 5, 7, 5, 4, 3, 2, 4, 5, 7, 6, 5, 4, 2, 3, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;

      // Layer 1: Bouncy sugar bass (every 2 steps)
      if (step % 2 === 0) {
        const bassNote = scale[bassPattern[(step / 2) % bassPattern.length]] * 0.5;
        this.playTone(bassNote, 0.14, 'triangle', 0.22, this.musicGain, now);
      }

      // Layer 2: Candy melody (when intensity >= 2 or soft arpeggio on title)
      if (this.musicIntensity >= 2 || step % 4 === 0) {
        const leadNote = scale[leadPattern[step]];
        const vol = this.musicIntensity >= 2 ? 0.14 : 0.07;
        this.playTone(leadNote, 0.11, 'sine', vol, this.musicGain, now);
      }

      // Layer 3: Crisp percussion (intensity >= 2)
      if (this.musicIntensity >= 2 && (step % 4 === 2 || (this.musicIntensity === 3 && step % 2 === 1))) {
        this.playNoiseTick(now, this.musicIntensity === 3 ? 0.11 : 0.06, this.musicGain);
      }

      this.stepIndex += 1;
    }, 175);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private duckMusic(durationSec = 0.25): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = (this.settings?.musicVolume ?? 0.55) * 0.35;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target * 0.25, now, 0.02);
    this.musicGain.gain.setTargetAtTime(target, now + durationSec, 0.1);
  }

  private emitCaption(text: string, weight: 'light' | 'medium' | 'heavy'): void {
    if (this.settings?.visualCaptions) {
      gameBus.emit('audio:caption', { text, weight });
    }
  }

  private playTone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    dest: AudioNode,
    startTime?: number,
    endFreq?: number,
    isSfx = true
  ): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (isSfx && this.activeSfxVoices >= MAX_ACTIVE_SFX_VOICES) return;
    const now = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(dest);
    if (isSfx) this.activeSfxVoices += 1;
    osc.onended = () => {
      if (isSfx) this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  private playNoiseTick(startTime: number, vol: number, dest: AudioNode, isSfx = true): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (isSfx && this.activeSfxVoices >= MAX_ACTIVE_SFX_VOICES) return;
    const buffer = this.ensureNoiseBuffer();
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3200;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    if (isSfx) this.activeSfxVoices += 1;
    src.onended = () => {
      if (isSfx) this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    };
    src.start(startTime);
  }

  playShoot(candyId: CandyId): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastShootAt, now, 0.048)) return;
    this.lastShootAt = now;
    const jitter = 0.92 + Math.random() * 0.16;
    const baseFreqs: Record<CandyId, number> = {
      jujuba: 420,
      chiclete: 520,
      bala_goma: 280,
      pirulito: 640,
      chocolate_quente: 310,
      doce_leite: 480,
      azedinha: 740,
      estrela_acucar: 880,
      suspiro_relampago: 810,
      macaron_prisma: 700,
    };
    const f = baseFreqs[candyId] * jitter;
    this.playTone(f, 0.09, 'sine', 0.18, this.sfxGain, now, f * 1.45);
  }

  playFunnelChime(mult: number): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastFunnelAt, now, 0.055)) return;
    this.lastFunnelAt = now;
    const base = mult >= 5 ? 784 : mult >= 3 ? 659 : 523;
    this.playTone(base, 0.14, 'triangle', 0.22, this.sfxGain, now, base * 1.25);
    this.playTone(base * 1.5, 0.18, 'sine', 0.18, this.sfxGain, now + 0.04);
    this.emitCaption(`Funil ${mult}× ativado!`, 'medium');
  }

  playEnemyHit(isCrit: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastHitAt, now, isCrit ? 0.025 : 0.048)) return;
    this.lastHitAt = now;
    const jitter = 0.92 + Math.random() * 0.16;
    if (isCrit) {
      this.playTone(320 * jitter, 0.12, 'sawtooth', 0.22, this.sfxGain, now, 110);
      this.playTone(880 * jitter, 0.14, 'triangle', 0.2, this.sfxGain, now);
      this.emitCaption('Acerto Crítico!', 'heavy');
    } else {
      this.playTone(260 * jitter, 0.06, 'triangle', 0.12, this.sfxGain, now, 140);
    }
  }

  playEnemyKill(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastKillAt, now, 0.06)) return;
    this.lastKillAt = now;
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(460 * jitter, 0.11, 'sine', 0.2, this.sfxGain, now, 740 * jitter);
    this.playNoiseTick(now, 0.14, this.sfxGain);
    this.emitCaption('Vegetal abatido!', 'light');
  }

  playHeroHurt(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.duckMusic(0.35);
    this.playTone(210, 0.24, 'sawtooth', 0.32, this.sfxGain, now, 75);
    this.playTone(540, 0.14, 'triangle', 0.24, this.sfxGain, now + 0.02, 290);
    this.emitCaption('Herói atingido! ("Ai!")', 'heavy');
  }

  playComboMilestone(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      if (this.sfxGain) {
        this.playTone(f, 0.16, 'triangle', 0.18, this.sfxGain, now + idx * 0.055);
      }
    });
    this.emitCaption('Combo 10×!', 'medium');
  }

  playBossDeath(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.duckMusic(0.9);
    this.playTone(160, 0.65, 'sawtooth', 0.38, this.sfxGain, now, 42);
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      if (this.sfxGain) {
        this.playTone(f, 0.3, 'triangle', 0.24, this.sfxGain, now + 0.14 + idx * 0.08);
      }
    });
    this.emitCaption('Chefão derrotado! Doce vitória!', 'heavy');
  }

  playUnlock(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      if (this.sfxGain) {
        this.playTone(f, 0.18, 'sine', 0.2, this.sfxGain, now + i * 0.06);
      }
    });
    this.emitCaption('Nova conquista desbloqueada!', 'medium');
  }
}

export const audioEngine = new CandyAudioEngine();
