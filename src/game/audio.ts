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
  private musicIntensity = 1; // 1 = title/calm (Cosmo Canyon acoustic/flute atmospheric style), 2 = combat (rhythmic pulse), 3 = boss (epic emotional journey)
  private settings: AccessibilitySettings | null = null;

  private activeSfxVoices = 0;
  private lastShootAt = -1;
  private lastFunnelAt = -1;
  private lastHitAt = -1;
  private lastKillAt = -1;

  private bgAudio: HTMLAudioElement | null = null;
  private bossAudio: HTMLAudioElement | null = null;
  private mediaSourceConnected = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -14;
      this.limiter.knee.value = 16;
      this.limiter.ratio.value = 8;
      this.limiter.attack.value = 0.005;
      this.limiter.release.value = 0.25;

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
    if (this.musicIntensity === 3) {
      if (this.bossAudio && this.bossAudio.paused && !this.muted) {
        void this.bossAudio.play().catch(() => {});
      }
    } else {
      if (this.bgAudio && this.bgAudio.paused && !this.muted) {
        void this.bgAudio.play().catch(() => {});
      }
    }
  }

  private ensureNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * 0.05));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  applySettings(settings: AccessibilitySettings | null): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : settings?.masterVolume ?? 0.75;
    const music = (settings?.musicVolume ?? 0.55) * 0.30;
    const sfx = (settings?.sfxVolume ?? 0.85) * 0.68;

    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(music, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.03);

    if (this.bgAudio) {
      this.bgAudio.muted = this.muted;
      this.bgAudio.volume = Math.max(0, Math.min(1, (settings?.musicVolume ?? 0.55) * 0.75));
    }
    if (this.bossAudio) {
      this.bossAudio.muted = this.muted;
      this.bossAudio.volume = Math.max(0, Math.min(1, (settings?.musicVolume ?? 0.55) * 0.85));
    }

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
    if (this.bgAudio) this.bgAudio.muted = muted;
    if (this.bossAudio) this.bossAudio.muted = muted;
    this.applySettings(this.settings);
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicIntensity(level: 1 | 2 | 3): void {
    this.musicIntensity = level;
    const musicVol = (this.settings?.musicVolume ?? 0.55) * 0.75;
    if (level === 3) {
      if (this.bgAudio) {
        try { this.bgAudio.pause(); } catch {}
      }
      if (!this.bossAudio && typeof window !== 'undefined') {
        try {
          const boss = new Audio('/assets/aistudio/Chefe_sound_1e915a3e.mp3');
          boss.loop = true;
          boss.preload = 'auto';
          this.bossAudio = boss;
        } catch (e) {
          console.warn('Failed to load boss soundtrack:', e);
        }
      }
      if (this.bossAudio && !this.muted) {
        this.bossAudio.volume = Math.max(0, Math.min(1, musicVol * 1.15));
        void this.bossAudio.play().catch(() => {});
      }
    } else {
      if (this.bossAudio) {
        try { this.bossAudio.pause(); } catch {}
      }
      if (this.bgAudio && !this.muted) {
        this.bgAudio.volume = Math.max(0, Math.min(1, musicVol));
        void this.bgAudio.play().catch(() => {});
      }
    }
  }

  startMusic(): void {
    this.unlock();
    if (!this.bgAudio && typeof window !== 'undefined') {
      try {
        const audio = new Audio('/assets/aistudio/Grava__o_de_18.2s__Dec_17___6_09_PM__3d3eeb2d.mp3');
        audio.loop = true;
        audio.preload = 'auto';
        if (this.ctx && this.musicGain && !this.mediaSourceConnected) {
          try {
            const source = this.ctx.createMediaElementSource(audio);
            source.connect(this.musicGain);
            this.mediaSourceConnected = true;
          } catch {
            // Fallback
          }
        }
        this.bgAudio = audio;
      } catch (e) {
        console.warn('Failed to load user soundtrack audio:', e);
      }
    }

    if (this.musicIntensity === 3) {
      if (this.bossAudio && !this.muted) {
        this.bossAudio.volume = Math.max(0, Math.min(1, (this.settings?.musicVolume ?? 0.55) * 0.85));
        void this.bossAudio.play().catch(() => {});
      }
    } else {
      if (this.bgAudio && !this.muted) {
        this.bgAudio.volume = Math.max(0, Math.min(1, (this.settings?.musicVolume ?? 0.55) * 0.75));
        void this.bgAudio.play().catch(() => {});
      }
    }

    if (this.musicTimer !== null) return;

    this.stepIndex = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 32;
      const beat = step % 8;

      if (this.musicIntensity >= 2 && (beat === 0 || beat === 4 || beat === 6)) {
        this.playHandDrum(now, this.musicIntensity === 3 ? 0.07 : 0.035, this.musicGain);
      }

      this.stepIndex += 1;
    }, 240);
  }

  stopMusic(): void {
    if (this.bgAudio) {
      try { this.bgAudio.pause(); } catch {}
    }
    if (this.bossAudio) {
      try { this.bossAudio.pause(); } catch {}
    }
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private duckMusic(durationSec = 0.25): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = (this.settings?.musicVolume ?? 0.55) * 0.30;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target * 0.25, now, 0.02);
    this.musicGain.gain.setTargetAtTime(target, now + durationSec, 0.12);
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
    if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(vol) || vol <= 0) return;
    if (isSfx && this.activeSfxVoices >= MAX_ACTIVE_SFX_VOICES) return;
    const now = Number.isFinite(startTime) ? Math.max(this.ctx.currentTime, startTime as number) : this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined && Number.isFinite(endFreq) && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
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

  private playHandDrum(startTime: number, vol: number, dest: AudioNode): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = Number.isFinite(startTime) ? Math.max(this.ctx.currentTime, startTime) : this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.09);
    gain.gain.setValueAtTime(vol * 1.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private playNoiseTick(startTime: number, vol: number, dest: AudioNode, isSfx = true): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (!Number.isFinite(vol) || vol <= 0) return;
    if (isSfx && this.activeSfxVoices >= MAX_ACTIVE_SFX_VOICES) return;
    const buffer = this.ensureNoiseBuffer();
    if (!buffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3600;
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
        // Ignore
      }
    };
    src.start(startTime);
  }

  playShoot(candyId: CandyId): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastShootAt, now, 0.048)) return;
    this.lastShootAt = now;
    const jitter = 0.94 + Math.random() * 0.12;
    const baseFreqs: Record<CandyId, number> = {
      jujuba: 440,
      chiclete: 540,
      bala_goma: 290,
      pirulito: 660,
      chocolate_quente: 320,
      doce_leite: 500,
      azedinha: 780,
      estrela_acucar: 920,
      suspiro_relampago: 840,
      macaron_prisma: 720,
    };
    const f = baseFreqs[candyId] * jitter;
    this.playTone(f, 0.08, 'sine', 0.16, this.sfxGain, now, f * 1.35);
  }

  playFunnelChime(mult: number): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastFunnelAt, now, 0.055)) return;
    this.lastFunnelAt = now;
    const base = mult >= 5 ? 880 : mult >= 3 ? 659 : 523;
    this.playTone(base, 0.14, 'triangle', 0.2, this.sfxGain, now, base * 1.2);
    this.playTone(base * 1.5, 0.16, 'sine', 0.16, this.sfxGain, now + 0.035);
    this.emitCaption(`Funil ${mult}× ativado!`, 'medium');
  }

  playEnemyHit(isCrit: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastHitAt, now, isCrit ? 0.025 : 0.048)) return;
    this.lastHitAt = now;
    const jitter = 0.94 + Math.random() * 0.12;
    if (isCrit) {
      this.playTone(340 * jitter, 0.11, 'triangle', 0.2, this.sfxGain, now, 120);
      this.playTone(920 * jitter, 0.12, 'sine', 0.18, this.sfxGain, now);
      this.emitCaption('Acerto Crítico!', 'heavy');
    } else {
      this.playTone(280 * jitter, 0.05, 'triangle', 0.1, this.sfxGain, now, 150);
    }
  }

  playEnemyKill(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (!shouldAllowSfx(this.lastKillAt, now, 0.06)) return;
    this.lastKillAt = now;
    const jitter = 0.95 + Math.random() * 0.1;
    this.playTone(480 * jitter, 0.1, 'sine', 0.18, this.sfxGain, now, 780 * jitter);
    this.playNoiseTick(now, 0.12, this.sfxGain);
    this.emitCaption('Vegetal abatido!', 'light');
  }

  playHeroHurt(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.duckMusic(0.35);
    this.playTone(220, 0.22, 'triangle', 0.28, this.sfxGain, now, 85);
    this.playTone(520, 0.12, 'sine', 0.2, this.sfxGain, now + 0.02, 300);
    this.emitCaption('Herói atingido! ("Ai!")', 'heavy');
  }

  playComboMilestone(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      if (this.sfxGain) {
        this.playTone(f, 0.15, 'triangle', 0.16, this.sfxGain, now + idx * 0.05);
      }
    });
    this.emitCaption('Combo 10×!', 'medium');
  }

  playBossDeath(): void {
    if (!this.ctx || !this.sfxGain || this.muted ||this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.duckMusic(0.9);
    this.playTone(180, 0.6, 'triangle', 0.32, this.sfxGain, now, 45);
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      if (this.sfxGain) {
        this.playTone(f, 0.28, 'sine', 0.22, this.sfxGain, now + 0.12 + idx * 0.07);
      }
    });
    this.emitCaption('Chefão derrotado! Doce vitória!', 'heavy');
  }

  playUnlock(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      if (this.sfxGain) {
        this.playTone(f, 0.16, 'sine', 0.18, this.sfxGain, now + i * 0.055);
      }
    });
    this.emitCaption('Nova conquista desbloqueada!', 'medium');
  }

  playUiToggle(ascending = true): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const startFreq = ascending ? 560 : 460;
    const endFreq = ascending ? 800 : 320;
    this.playTone(startFreq, 0.07, 'triangle', 0.14, this.sfxGain, now, endFreq);
  }
}

export const audioEngine = new CandyAudioEngine();
