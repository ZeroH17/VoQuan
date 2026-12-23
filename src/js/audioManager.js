import { AUDIO_CONFIG } from '../data/dojoData.js';

/**
 * AudioManager — Preloaded Web Audio AudioBuffer engine for zero-latency thunder & tiger roar
 * Supports skipping/muting with smooth 80ms exponential fade-out and safe synth fallback.
 */
class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.buffers = new Map(); // url -> AudioBuffer
    this.rawArrays = new Map(); // url -> ArrayBuffer (decoded lazily once AudioContext exists)
    this.preloadPromise = null;
    this.activeIntroNodes = new Set(); // { source, gain }
    this.roarElement = null;
    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.listeners.forEach((fn) => fn(this.muted));
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopIntroSounds();
    } else {
      this.unlock();
    }
    this.emit();
    return this.muted;
  }

  getContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  /**
   * Synchronous Web Audio unlock — MUST be called directly inside a user gesture handler
   * (click / pointerdown / keydown) so Chrome, Edge, Firefox, and iOS Safari allow sound immediately.
   */
  unlockSync() {
    const ctx = this.getContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch {
        // Ignore if browser rejects outside gesture
      }
    }
    try {
      // 1-sample silent tick unlocks iOS Safari hardware audio pipeline reliably
      const silentBuf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silentBuf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Non-fatal
    }
    this.decodePendingBuffers();
    return ctx.state === 'running';
  }

  async unlock() {
    this.unlockSync();
    const ctx = this.getContext();
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser still requires a direct user gesture
      }
    }
    if (ctx && ctx.state === 'running') {
      await this.decodePendingBuffers();
      return true;
    }
    return false;
  }

  async decodePendingBuffers() {
    const ctx = this.getContext();
    if (!ctx) return;
    const entries = Array.from(this.rawArrays.entries());
    await Promise.all(
      entries.map(async ([url, ab]) => {
        if (this.buffers.has(url)) return;
        try {
          const decoded = await ctx.decodeAudioData(ab.slice(0));
          this.buffers.set(url, decoded);
        } catch {
          // Keep missing from buffers map so fallback handles it gracefully
        }
      })
    );
  }

  /**
   * Fetch and decode all intro thunder & tiger roar MP3 clips into AudioBuffer cache.
   */
  preloadAll() {
    if (this.preloadPromise) return this.preloadPromise;
    const urls = [...(AUDIO_CONFIG.thunderSrcs || []), AUDIO_CONFIG.roarSrc].filter(Boolean);

    this.preloadPromise = Promise.all(
      urls.map(async (url) => {
        try {
          const res = await fetch(url);
          const contentType = res.headers.get('content-type') || '';
          if (!res.ok || contentType.includes('text/html')) return;
          const ab = await res.arrayBuffer();
          this.rawArrays.set(url, ab);
          const ctx = this.getContext();
          if (ctx) {
            try {
              const decoded = await ctx.decodeAudioData(ab.slice(0));
              this.buffers.set(url, decoded);
            } catch {
              // Will retry after unlock or fall back to HTML Audio / synth
            }
          }
        } catch {
          // Ignore network error so synth fallback can still run
        }
      })
    );

    return this.preloadPromise;
  }

  stopIntroSounds() {
    if (this.roarElement) {
      this.roarElement.pause();
      this.roarElement.currentTime = 0;
    }

    const ctx = this.ctx;
    const nodes = Array.from(this.activeIntroNodes);
    this.activeIntroNodes.clear();

    nodes.forEach(({ source, gain }) => {
      try {
        if (ctx && ctx.state === 'running') {
          const now = ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value || 0.2), now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          source.stop(now + 0.09);
        } else {
          source.stop();
        }
      } catch {
        // Already stopped
      }
    });
  }

  async playBuffer(url, volume) {
    const ctx = this.getContext();
    if (!ctx) return { played: false, blockedByAutoplay: false, missing: true };

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return { played: false, blockedByAutoplay: true, missing: false };
      }
    }
    if (ctx.state !== 'running') {
      return { played: false, blockedByAutoplay: true, missing: false };
    }

    if (!this.buffers.has(url) && this.rawArrays.has(url)) {
      try {
        const decoded = await ctx.decodeAudioData(this.rawArrays.get(url).slice(0));
        this.buffers.set(url, decoded);
      } catch {
        return { played: false, blockedByAutoplay: false, missing: true };
      }
    }

    const buffer = this.buffers.get(url);
    if (!buffer) return { played: false, blockedByAutoplay: false, missing: true };

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    source.connect(gain);
    gain.connect(ctx.destination);

    const entry = { source, gain };
    this.activeIntroNodes.add(entry);
    source.onended = () => {
      this.activeIntroNodes.delete(entry);
      source.disconnect();
      gain.disconnect();
    };

    source.start(0);
    return { played: true, blockedByAutoplay: false, missing: false };
  }

  /**
   * Play trimmed thunder clip matched to strikeIndex (0 = left, 1 = right, 2 = center).
   */
  async playThunder(strikeIndex = 0) {
    if (this.muted) return { played: false, blockedByAutoplay: false, source: 'muted' };

    const srcs = AUDIO_CONFIG.thunderSrcs || [];
    const vols = AUDIO_CONFIG.thunderVolumes || [];
    const url = srcs[strikeIndex];
    const volume = vols[strikeIndex] ?? AUDIO_CONFIG.defaultVolume;

    if (url) {
      const res = await this.playBuffer(url, volume);
      if (res.played || res.blockedByAutoplay) {
        return { ...res, source: 'file' };
      }
    }

    this.playLightningCrack(strikeIndex === 2 ? 1.15 : 0.88);
    return { played: true, blockedByAutoplay: false, source: 'synth' };
  }

  /**
   * Play trimmed tiger roar clip (`tiger-roar.mp3`) at lock & fire-ring eruption.
   */
  async playTigerRoar() {
    if (this.muted) return { played: false, blockedByAutoplay: false, source: 'muted' };

    const volume = AUDIO_CONFIG.roarVolume ?? AUDIO_CONFIG.defaultVolume;
    const res = await this.playBuffer(AUDIO_CONFIG.roarSrc, volume);
    if (res.played || res.blockedByAutoplay) {
      return { ...res, source: 'file' };
    }

    // Secondary HTML Audio fallback if buffer decode hasn't completed yet
    try {
      if (!this.roarElement) {
        this.roarElement = new Audio(AUDIO_CONFIG.roarSrc);
        this.roarElement.preload = 'auto';
      }
      this.roarElement.currentTime = 0;
      this.roarElement.volume = volume;
      await this.roarElement.play();
      return { played: true, blockedByAutoplay: false, source: 'file-html' };
    } catch (err) {
      if (err && err.name === 'NotAllowedError') {
        return { played: false, blockedByAutoplay: true, source: 'file-html' };
      }
    }

    // Synthesized resonant fallback if file unavailable
    const ctx = this.getContext();
    if (!ctx) return { played: false, blockedByAutoplay: false, source: 'none' };

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return { played: false, blockedByAutoplay: true, source: 'synth' };
      }
    }
    if (ctx.state !== 'running') {
      return { played: false, blockedByAutoplay: true, source: 'synth' };
    }

    const now = ctx.currentTime;
    const duration = 1.65;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.45, now + 0.08);
    master.gain.setValueAtTime(0.42, now + 0.55);
    master.gain.exponentialRampToValueAtTime(0.001, now + duration);
    master.connect(ctx.destination);

    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(118, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    subGain.gain.setValueAtTime(0.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 0.75);

    const growlOsc = ctx.createOscillator();
    const growlFilter = ctx.createBiquadFilter();
    const growlGain = ctx.createGain();
    growlOsc.type = 'sawtooth';
    growlOsc.frequency.setValueAtTime(86, now);
    growlOsc.frequency.exponentialRampToValueAtTime(128, now + 0.24);
    growlOsc.frequency.exponentialRampToValueAtTime(52, now + duration);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(27, now);
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    lfoGain.connect(growlOsc.frequency);

    growlFilter.type = 'bandpass';
    growlFilter.frequency.setValueAtTime(340, now);
    growlFilter.frequency.exponentialRampToValueAtTime(620, now + 0.3);
    growlFilter.frequency.exponentialRampToValueAtTime(190, now + duration);
    growlFilter.Q.setValueAtTime(1.8, now);

    growlGain.gain.setValueAtTime(0.001, now);
    growlGain.gain.linearRampToValueAtTime(0.55, now + 0.14);
    growlGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    growlOsc.connect(growlFilter);
    growlFilter.connect(growlGain);
    growlGain.connect(master);
    growlOsc.start(now);
    lfo.start(now);
    growlOsc.stop(now + duration);
    lfo.stop(now + duration);

    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(750, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(1250, now + 0.25);
    noiseFilter.frequency.exponentialRampToValueAtTime(280, now + duration);
    noiseFilter.Q.setValueAtTime(0.9, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.42, now + 0.12);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + duration);

    noise.onended = () => {
      master.disconnect();
      subOsc.disconnect();
      growlOsc.disconnect();
      lfo.disconnect();
      noise.disconnect();
    };

    return { played: true, blockedByAutoplay: false, source: 'synth' };
  }

  /**
   * Short crisp electric crackle + low thunder punch fallback.
   */
  playLightningCrack(intensity = 1) {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const duration = 0.22;
    const safePeak = Math.min(0.28, 0.22 * intensity);

    const master = ctx.createGain();
    master.gain.setValueAtTime(safePeak, now);
    master.gain.exponentialRampToValueAtTime(0.001, now + duration);
    master.connect(ctx.destination);

    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);
    filter.Q.setValueAtTime(1.1, now);

    noise.connect(filter);
    filter.connect(master);
    noise.start(now);
    noise.stop(now + duration);

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(44, now + 0.16);
    thumpGain.gain.setValueAtTime(0.65, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    thump.connect(thumpGain);
    thumpGain.connect(master);
    thump.start(now);
    thump.stop(now + 0.2);

    noise.onended = () => {
      master.disconnect();
      noise.disconnect();
      filter.disconnect();
      thump.disconnect();
      thumpGain.disconnect();
    };
  }

  playConfirmChime() {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.18);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }
}

export const audioManager = new AudioManager();
