// Server-Side Natural Indian English Neural TTS (via /api/tts — Zero Browser SpeechSynthesis)
// Includes persistent IndexedDB WAV caching + Web Audio Sound Effects

import {
  getStudioVoice,
  getVoiceStylePreset,
  STUDIO_INDIAN_VOICES,
  VOICE_STYLE_PRESETS,
} from '../data/voices';

export { STUDIO_INDIAN_VOICES, VOICE_STYLE_PRESETS };

export interface SpeakOptions {
  rate?: number;
  voiceId?: string;
  stylePreset?: string;
  userInitiated?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

const IDB_NAME = 'wordigo_studio_audio_cache';
const IDB_STORE = 'wav_clips';

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function getPersistedWavBlob(key: string): Promise<Blob | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function savePersistedWavBlob(key: string, blob: Blob): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

class WordigoAudioService {
  private audioCtx: AudioContext | null = null;
  private soundEffectsEnabled = true;
  private defaultRate = 0.95;
  private activeVoiceId = 'aanya-warm';
  private activeStylePreset = 'natural-indian';

  private currentAudio: HTMLAudioElement | null = null;
  private activeAbortController: AbortController | null = null;
  private blobUrlCache = new Map<string, string>();
  private lastErrorMessage = '';
  private quotaBackoffUntil = 0;
  private statusListeners = new Set<() => void>();

  public subscribeStatus(listener: () => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private notifyStatus() {
    this.statusListeners.forEach((cb) => cb());
  }

  public getLastError(): string {
    return this.lastErrorMessage;
  }

  public configure(opts: {
    soundEffects?: boolean;
    speechRate?: number;
    voiceId?: string;
    stylePreset?: string;
  }) {
    if (typeof opts.soundEffects === 'boolean') {
      this.soundEffectsEnabled = opts.soundEffects;
    }
    if (typeof opts.speechRate === 'number') {
      this.defaultRate = Math.min(1.2, Math.max(0.7, opts.speechRate));
    }
    if (
      typeof opts.voiceId === 'string' &&
      STUDIO_INDIAN_VOICES.some((v) => v.id === opts.voiceId)
    ) {
      this.activeVoiceId = opts.voiceId;
    }
    if (
      typeof opts.stylePreset === 'string' &&
      VOICE_STYLE_PRESETS.some((p) => p.id === opts.stylePreset)
    ) {
      this.activeStylePreset = opts.stylePreset;
    }
  }

  public getActiveVoiceLabel(): string {
    const voice = getStudioVoice(this.activeVoiceId);
    const style = getVoiceStylePreset(this.activeStylePreset);
    return `${voice.name} (${voice.role}) · ${style.name}`;
  }

  public stopSpeaking(): void {
    if (this.activeAbortController) {
      this.activeAbortController.abort();
      this.activeAbortController = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }

  private setBlobCache(key: string, url: string) {
    if (this.blobUrlCache.size >= 100) {
      const oldestKey = this.blobUrlCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.blobUrlCache.get(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        this.blobUrlCache.delete(oldestKey);
      }
    }
    this.blobUrlCache.set(key, url);
  }

  public async speak(text: string, options: SpeakOptions = {}): Promise<void> {
    const cleanText = text.trim();
    if (!cleanText || typeof window === 'undefined') {
      options.onEnd?.();
      return;
    }

    this.stopSpeaking();

    const voiceId = options.voiceId || this.activeVoiceId;
    const stylePreset = options.stylePreset || this.activeStylePreset;
    const playbackRate = Math.min(1.25, Math.max(0.72, options.rate ?? this.defaultRate));
    const cacheKey = `${voiceId}|${stylePreset}|${cleanText}`;

    const controller = new AbortController();
    this.activeAbortController = controller;

    try {
      // 1. Check in-memory URL cache first
      let audioUrl = this.blobUrlCache.get(cacheKey);

      // 2. Check persistent IndexedDB cache (works offline & saves API quota!)
      if (!audioUrl) {
        const persistedBlob = await getPersistedWavBlob(cacheKey);
        if (persistedBlob) {
          audioUrl = URL.createObjectURL(persistedBlob);
          this.setBlobCache(cacheKey, audioUrl);
        }
      }

      // 3. Fetch from server-side Gemini 3.8 TTS if not cached
      if (!audioUrl) {
        if (!options.userInitiated && Date.now() < this.quotaBackoffUntil) {
          options.onError?.(this.lastErrorMessage);
          options.onEnd?.();
          return;
        }

        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleanText, voiceId, stylePreset }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errMsg = `Studio voice unavailable (${response.status}).`;
          try {
            const errJson = (await response.json()) as { error?: string; code?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // keep fallback message
          }
          if (response.status === 429) {
            this.quotaBackoffUntil = Date.now() + 45_000;
          }
          throw new Error(errMsg);
        }

        const wavBlob = await response.blob();
        void savePersistedWavBlob(cacheKey, wavBlob);
        audioUrl = URL.createObjectURL(wavBlob);
        this.setBlobCache(cacheKey, audioUrl);
      }

      if (controller.signal.aborted) {
        options.onEnd?.();
        return;
      }

      this.lastErrorMessage = '';
      this.notifyStatus();

      await new Promise<void>((resolve) => {
        const audio = new Audio(audioUrl);
        audio.playbackRate = playbackRate;
        this.currentAudio = audio;

        const finish = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
          }
          options.onEnd?.();
          resolve();
        };

        audio.onplay = () => options.onStart?.();
        audio.onended = finish;
        audio.onerror = finish;

        const playPromise = audio.play();
        if (playPromise) {
          playPromise.catch(() => {
            finish();
          });
        }
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        options.onEnd?.();
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reach the studio voice engine right now.';
      this.lastErrorMessage = msg;
      this.notifyStatus();
      options.onError?.(msg);
      options.onEnd?.();
    } finally {
      if (this.activeAbortController === controller) {
        this.activeAbortController = null;
      }
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.soundEffectsEnabled) return null;
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12
  ) {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playTap(): void {
    this.playTone(520, 0, 0.07, 'triangle', 0.08);
  }

  public playMicStart(): void {
    this.playTone(587.33, 0, 0.1, 'sine', 0.1);
    this.playTone(880, 0.09, 0.14, 'sine', 0.1);
  }

  public playMicStop(): void {
    this.playTone(659.25, 0, 0.09, 'sine', 0.08);
    this.playTone(493.88, 0.08, 0.12, 'sine', 0.08);
  }

  public playSuccess(): void {
    this.playTone(523.25, 0, 0.14, 'triangle', 0.13);
    this.playTone(659.25, 0.1, 0.14, 'triangle', 0.13);
    this.playTone(783.99, 0.2, 0.24, 'triangle', 0.14);
  }

  public playCelebrate(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx * 0.09, 0.28, 'triangle', 0.13);
    });
  }

  public playTryAgain(): void {
    this.playTone(440, 0, 0.14, 'sine', 0.09);
    this.playTone(392, 0.14, 0.2, 'sine', 0.09);
  }
}

export const audioService = new WordigoAudioService();
