/**
 * Lantern Lane voice engine (clip-only, zero robotic speechSynthesis fallback).
 * Plays pre-rendered Google Chirp 3 HD clips from public/voice/en/ via one shared
 * iOS-blessed <audio> element.
 */
import { clipPlan } from "./clip-plan";

export type SpeakResult = "clip" | "recording" | "tts" | "none";
export type VoicePrefs = { voiceURI: string; speed: number };
export type SpeakOptions = { rate?: number; lang?: string; strictLang?: boolean; pitch?: number; prefs?: VoicePrefs };

export const AUTO_VOICE = "auto";
export const CLIP_VOICE = "clips";
export const MIN_SPEED = 0.7;
export const MAX_SPEED = 1.3;
const GAP_MS = 220;

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.?!।॥])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

type EngineConfig = {
  storageKey: string;
  clipBase: string;
  lang: string;
  pitch: number;
};

type Manifest = { keys?: string[]; clips?: string[] | Record<string, string> };

export function createSpeech(config: EngineConfig) {
  let knownKeys: ReadonlySet<string> | null = null;
  let manifestPromise: Promise<ReadonlySet<string>> | null = null;
  let audioEl: HTMLAudioElement | null = null;
  let unlocked = false;
  let activeRun = 0;

  function ensureAudio(): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = "auto";
    }
    return audioEl;
  }

  function loadManifest(): Promise<ReadonlySet<string>> {
    if (knownKeys) return Promise.resolve(knownKeys);
    if (!manifestPromise) {
      manifestPromise =
        typeof fetch === "function"
          ? fetch(`${config.clipBase}/manifest.json`)
              .then((r) => (r.ok ? r.json() : {}))
              .then((data: Manifest) => {
                const list = Array.isArray(data?.clips)
                  ? data.clips
                  : Array.isArray(data?.keys)
                    ? data.keys
                    : data?.clips
                      ? Object.keys(data.clips)
                      : [];
                knownKeys = new Set(list);
                return knownKeys;
              })
              .catch(() => {
                knownKeys = new Set();
                return knownKeys;
              })
          : Promise.resolve(new Set());
    }
    return manifestPromise;
  }

  function preload() {
    void loadManifest();
    ensureAudio();
  }

  function unlock() {
    unlocked = true;
    const el = ensureAudio();
    if (!el) return;
    if (!el.src) {
      el.muted = true;
      el.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
      void el.play().then(() => {
        el.pause();
        el.muted = false;
      }).catch(() => {
        el.muted = false;
      });
    }
  }

  function isUnlocked() {
    return unlocked;
  }

  function stop() {
    activeRun++;
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
  }

  function playUrl(url: string, runId: number, rate: number): Promise<boolean> {
    const el = ensureAudio();
    if (!el) return Promise.resolve(false);
    return new Promise((resolve) => {
      const finish = (ok: boolean) => {
        el.onended = null;
        el.onerror = null;
        resolve(ok);
      };
      el.onended = () => finish(true);
      el.onerror = () => finish(false);
      el.src = url;
      el.playbackRate = Math.min(MAX_SPEED, Math.max(MIN_SPEED, rate));
      if (runId !== activeRun) return finish(false);
      el.play().catch(() => finish(false));
    });
  }

  async function speak(text: string, opts: SpeakOptions = {}): Promise<SpeakResult> {
    const clean = text.trim();
    if (!clean) return "none";
    const runId = ++activeRun;
    const known = await loadManifest();
    if (runId !== activeRun) return "none";
    const plan = clipPlan(clean, known);
    if (!plan || !plan.length) return "none";
    const rate = opts.rate ?? opts.prefs?.speed ?? 1;
    let played = false;
    for (let i = 0; i < plan.length; i++) {
      if (runId !== activeRun) return played ? "clip" : "none";
      const key = plan[i];
      const url = `${config.clipBase}/${key}.mp3`;
      const ok = await playUrl(url, runId, rate);
      if (ok) played = true;
      if (i + 1 < plan.length && runId === activeRun) {
        await new Promise((r) => setTimeout(r, GAP_MS));
      }
    }
    return played ? "clip" : "none";
  }

  return {
    preload,
    unlock,
    isUnlocked,
    stop,
    speak,
    getPrefs: (): VoicePrefs => ({ voiceURI: CLIP_VOICE, speed: 1 }),
    setPrefs: () => {},
  };
}
