import { gameBus } from './eventBus';
import type { AccessibilitySettings, CandyId } from './types';

export function shouldAllowSfx(lastAtSec: number, nowSec: number, minGapSec: number): boolean {
  if (lastAtSec < 0 || nowSec < lastAtSec) return true;
  return nowSec - lastAtSec >= minGapSec;
}

export interface MusicTransitionDecision {
  resetBossTime: boolean;
  resetBgTime: boolean;
  delayBgForFanfare: boolean;
}

export function resolveMusicTransition(input: {
  prevIntensity: 1 | 2 | 3;
  nextIntensity: 1 | 2 | 3;
  restart?: boolean;
  fanfareActive: boolean;
}): MusicTransitionDecision {
  if (input.nextIntensity === 3) {
    return {
      resetBossTime: input.prevIntensity !== 3 || Boolean(input.restart),
      resetBgTime: false,
      delayBgForFanfare: false,
    };
  }
  const returningFromBoss = input.prevIntensity === 3;
  return {
    resetBossTime: returningFromBoss,
    resetBgTime: returningFromBoss || Boolean(input.restart),
    delayBgForFanfare: input.fanfareActive && input.nextIntensity === 1,
  };
}

export function computeTrackVolume(input: {
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  trackMix: number;
}): number {
  if (input.muted) return 0;
  const master = Math.max(0, Math.min(1, Number.isFinite(input.masterVolume) ? input.masterVolume : 0.75));
  const music = Math.max(0, Math.min(1, Number.isFinite(input.musicVolume) ? input.musicVolume : 0.55));
  const mix = Math.max(0, Math.min(1, Number.isFinite(input.trackMix) ? input.trackMix : 1));
  return Math.max(0, Math.min(1, master * music * mix));
}

export const TRACK_URLS = {
  bgm: '/assets/aistudio/Gentle_Garden_Loop_c519be55.m4a',
  boss: '/assets/aistudio/Final_Bow_449cabf1.m4a',
  victory: '/assets/aistudio/Victory_Loop_79536afe.m4a',
} as const;

const TRACK_MIX = {
  bgm: 0.78,
  boss: 0.85,
  victory: 0.85,
} as const;

export const VICTORY_FANFARE_DURATION_MS = 9000;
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
  private victoryResumeTimer: number | null = null;
  private victoryFanfareActive = false;
  private musicStopped = false;
  private musicIntensity: 1 | 2 | 3 = 1; // 1 = title/calm, 2 = combat, 3 = boss
  private settings: AccessibilitySettings | null = null;

  private activeSfxVoices = 0;
  private lastShootAt = -1;
  private lastFunnelAt = -1;
  private lastHitAt = -1;
  private lastKillAt = -1;

  private bgAudio: HTMLAudioElement | null = null;
  private bossAudio: HTMLAudioElement | null = null;
  private victoryAudio: HTMLAudioElement | null = null;
  private connectedTracks = new WeakSet<HTMLAudioElement>();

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
      this.connectTrackIfReady(this.bgAudio, TRACK_MIX.bgm);
      this.connectTrackIfReady(this.bossAudio, TRACK_MIX.boss);
      this.connectTrackIfReady(this.victoryAudio, TRACK_MIX.victory);
      this.applySettings(this.settings);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (this.musicStopped) return;
    if (this.victoryFanfareActive) {
      if (this.victoryAudio && this.victoryAudio.paused && !this.muted) {
        void this.victoryAudio.play().catch(() => {});
      }
      return;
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

  private connectTrackIfReady(audio: HTMLAudioElement | null, trackMix: number): void {
    if (!audio || !this.ctx || !this.musicGain || this.connectedTracks.has(audio)) return;
    if (typeof this.ctx.createMediaElementSource !== 'function') return;
    try {
      const source = this.ctx.createMediaElementSource(audio);
      const trackGain = this.ctx.createGain();
      trackGain.gain.value = trackMix;
      source.connect(trackGain);
      trackGain.connect(this.musicGain);
      this.connectedTracks.add(audio);
      // When routed through Web Audio, GainNodes handle volume smoothly on mobile & desktop alike.
      audio.volume = 1;
    } catch {
      // Fallback: direct HTMLAudioElement.volume + muted guard still apply.
    }
  }

  private getEffectiveTrackVolume(trackMix: number): number {
    return computeTrackVolume({
      muted: this.muted,
      masterVolume: this.settings?.masterVolume ?? 0.75,
      musicVolume: this.settings?.musicVolume ?? 0.55,
      trackMix,
    });
  }

  private syncTrackAudioState(audio: HTMLAudioElement | null, trackMix: number): void {
    if (!audio) return;
    this.connectTrackIfReady(audio, trackMix);
    const effective = this.getEffectiveTrackVolume(trackMix);
    const isEffectivelySilent = this.muted || effective <= 0.0001;
    audio.muted = isEffectivelySilent;
    if (!this.connectedTracks.has(audio)) {
      audio.volume = effective;
    } else if (audio.volume !== 1) {
      audio.volume = 1;
    }
  }

  private syncAllTrackAudioStates(): void {
    this.syncTrackAudioState(this.bgAudio, TRACK_MIX.bgm);
    this.syncTrackAudioState(this.bossAudio, TRACK_MIX.boss);
    this.syncTrackAudioState(this.victoryAudio, TRACK_MIX.victory);
  }

  applySettings(settings: AccessibilitySettings | null): void {
    this.settings = settings;
    // Always sync HTMLAudioElement tracks even if AudioContext has not been unlocked yet.
    this.syncAllTrackAudioStates();

    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = this.muted ? 0 : Math.max(0, Math.min(1, settings?.masterVolume ?? 0.75));
    const music = Math.max(0, Math.min(1, settings?.musicVolume ?? 0.55));
    const sfx = Math.max(0, Math.min(1, settings?.sfxVolume ?? 0.85)) * 0.68;

    this.masterGain.gain.setTargetAtTime(master, now, 0.02);
    this.musicGain.gain.setTargetAtTime(music, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);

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
    this.syncAllTrackAudioStates();
    this.applySettings(this.settings);
  }

  isMuted(): boolean {
    return this.muted;
  }

  private clearVictoryTimer(): void {
    if (this.victoryResumeTimer !== null) {
      window.clearTimeout(this.victoryResumeTimer);
      this.victoryResumeTimer = null;
    }
    if (this.victoryAudio) {
      try { this.victoryAudio.pause(); } catch {}
      this.resetElementTime(this.victoryAudio);
    }
    this.victoryFanfareActive = false;
  }

  private ensureBgAudio(): HTMLAudioElement | null {
    if (this.bgAudio) return this.bgAudio;
    if (typeof window === 'undefined') return null;
    try {
      const audio = new Audio(TRACK_URLS.bgm);
      audio.loop = true;
      audio.preload = 'auto';
      this.bgAudio = audio;
    } catch (e) {
      console.warn('Failed to load BGM soundtrack:', e);
    }
    return this.bgAudio;
  }

  private ensureBossAudio(): HTMLAudioElement | null {
    if (this.bossAudio) return this.bossAudio;
    if (typeof window === 'undefined') return null;
    try {
      const boss = new Audio(TRACK_URLS.boss);
      boss.loop = true;
      boss.preload = 'auto';
      this.bossAudio = boss;
    } catch (e) {
      console.warn('Failed to load boss soundtrack:', e);
    }
    return this.bossAudio;
  }

  private ensureVictoryAudio(): HTMLAudioElement | null {
    if (this.victoryAudio) return this.victoryAudio;
    if (typeof window === 'undefined') return null;
    try {
      const victory = new Audio(TRACK_URLS.victory);
      victory.loop = false;
      victory.preload = 'auto';
      victory.addEventListener('ended', () => {
        if (!this.victoryFanfareActive) return;
        this.finishVictoryAndRestartBgm();
      });
      this.victoryAudio = victory;
    } catch (e) {
      console.warn('Failed to load victory soundtrack:', e);
    }
    return this.victoryAudio;
  }

  private finishVictoryAndRestartBgm(): void {
    if (this.victoryResumeTimer !== null) {
      window.clearTimeout(this.victoryResumeTimer);
      this.victoryResumeTimer = null;
    }
    this.victoryFanfareActive = false;
    if (this.musicStopped || this.muted || this.musicIntensity === 3) return;
    const bg = this.ensureBgAudio();
    if (bg) {
      this.resetElementTime(bg);
      this.syncTrackAudioState(bg, TRACK_MIX.bgm);
      void bg.play().catch(() => {});
    }
  }

  private resetElementTime(audio: HTMLAudioElement | null): void {
    if (!audio) return;
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
  }

  setMusicIntensity(level: 1 | 2 | 3, options?: { restart?: boolean }): void {
    const decision = resolveMusicTransition({
      prevIntensity: this.musicIntensity,
      nextIntensity: level,
      restart: options?.restart,
      fanfareActive: this.victoryFanfareActive,
    });
    this.musicIntensity = level;
    this.musicStopped = false;

    if (level === 3) {
      this.clearVictoryTimer();
      if (this.bgAudio) {
        try { this.bgAudio.pause(); } catch {}
      }
      const boss = this.ensureBossAudio();
      if (boss) {
        if (decision.resetBossTime) {
          this.resetElementTime(boss);
        }
        this.syncTrackAudioState(boss, TRACK_MIX.boss);
        if (!this.muted) {
          void boss.play().catch(() => {});
        }
      }
      return;
    }

    if (this.bossAudio) {
      try { this.bossAudio.pause(); } catch {}
      if (decision.resetBossTime) {
        this.resetElementTime(this.bossAudio);
      }
    }

    if (decision.delayBgForFanfare) {
      // Keep victory track playing cleanly; ambient BGM starts from 0 when victory finishes.
      if (this.bgAudio) {
        try { this.bgAudio.pause(); } catch {}
        this.resetElementTime(this.bgAudio);
      }
      return;
    }

    this.clearVictoryTimer();
    const bg = this.ensureBgAudio();
    if (bg) {
      if (decision.resetBgTime) {
        this.resetElementTime(bg);
      }
      this.syncTrackAudioState(bg, TRACK_MIX.bgm);
      if (!this.muted) {
        void bg.play().catch(() => {});
      }
    }
  }

  pauseMusic(): void {
    if (this.bgAudio) {
      try { this.bgAudio.pause(); } catch {}
    }
    if (this.bossAudio) {
      try { this.bossAudio.pause(); } catch {}
    }
    if (this.victoryAudio) {
      try { this.victoryAudio.pause(); } catch {}
    }
  }

  startMusic(): void {
    this.musicStopped = false;
    this.unlock();
    const bg = this.ensureBgAudio();
    this.ensureVictoryAudio();

    if (this.victoryFanfareActive) {
      if (this.victoryAudio && !this.muted) {
        this.syncTrackAudioState(this.victoryAudio, TRACK_MIX.victory);
        void this.victoryAudio.play().catch(() => {});
      }
      return;
    }

    if (this.musicIntensity === 3) {
      const boss = this.ensureBossAudio();
      if (boss && !this.muted) {
        this.syncTrackAudioState(boss, TRACK_MIX.boss);
        void boss.play().catch(() => {});
      }
    } else if (bg && !this.muted) {
      this.syncTrackAudioState(bg, TRACK_MIX.bgm);
      void bg.play().catch(() => {});
    }
  }

  stopMusic(): void {
    this.musicStopped = true;
    this.clearVictoryTimer();
    if (this.bgAudio) {
      try { this.bgAudio.pause(); } catch {}
    }
    if (this.bossAudio) {
      try { this.bossAudio.pause(); } catch {}
    }
  }

  private duckMusic(durationSec = 0.25): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = Math.max(0, Math.min(1, this.settings?.musicVolume ?? 0.55));
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target * 0.28, now, 0.02);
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
    // Always stop and rewind boss & BGM immediately so the Victory track plays cleanly from 0
    this.clearVictoryTimer();
    this.musicIntensity = 1;
    this.musicStopped = false;
    if (this.bossAudio) {
      try { this.bossAudio.pause(); } catch {}
      this.resetElementTime(this.bossAudio);
    }
    if (this.bgAudio) {
      try { this.bgAudio.pause(); } catch {}
      this.resetElementTime(this.bgAudio);
    }

    this.emitCaption('Chefão derrotado! Doce vitória!', 'heavy');

    if (this.muted) return;

    // Punchy boss defeat impact boom under the opening chord
    if (this.ctx && this.sfxGain && this.ctx.state === 'running') {
      this.playTone(180, 0.45, 'triangle', 0.28, this.sfxGain, this.ctx.currentTime, 42, false);
    }

    const victory = this.ensureVictoryAudio();
    if (!victory) return;

    this.victoryFanfareActive = true;
    this.resetElementTime(victory);
    this.syncTrackAudioState(victory, TRACK_MIX.victory);

    void victory.play().catch(() => {
      // Fallback: if playback is blocked or fails, schedule clean BGM restart from 0
      if (this.victoryFanfareActive && typeof window !== 'undefined') {
        this.victoryResumeTimer = window.setTimeout(() => {
          this.finishVictoryAndRestartBgm();
        }, VICTORY_FANFARE_DURATION_MS);
      }
    });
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
