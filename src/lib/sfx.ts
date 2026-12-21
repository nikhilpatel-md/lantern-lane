/**
 * Lightweight Web Audio synthesizer for Lantern Lane animated games & lessons.
 * Produces warm chimes, pops, whooshes, rocket launches, and celebration fanfares
 * with zero external audio downloads and instant mobile responsiveness.
 */

let ctx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted || typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setSfxMuted(value: boolean): void {
  muted = value;
}

export function isSfxMuted(): boolean {
  return muted;
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.14, delay = 0, endFreq?: number): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playPop(): void {
  tone(520, 0.09, "triangle", 0.14, 0, 760);
}

export function playChime(combo = 1): void {
  const boost = Math.min(combo - 1, 6) * 45;
  tone(523.25 + boost, 0.14, "sine", 0.15, 0);
  tone(659.25 + boost, 0.18, "sine", 0.15, 0.07);
  tone(783.99 + boost, 0.24, "triangle", 0.13, 0.14);
}

export function playMiss(): void {
  tone(260, 0.16, "triangle", 0.11, 0, 195);
}

export function playWhoosh(): void {
  tone(280, 0.22, "sine", 0.1, 0, 620);
}

export function playFlip(): void {
  tone(420, 0.07, "sine", 0.1, 0, 580);
}

export function playRocket(): void {
  tone(160, 0.55, "sawtooth", 0.08, 0, 540);
  tone(330, 0.45, "triangle", 0.11, 0.15, 880);
  tone(523.25, 0.22, "sine", 0.14, 0.45);
  tone(659.25, 0.22, "sine", 0.14, 0.56);
  tone(783.99, 0.3, "sine", 0.16, 0.67);
  tone(1046.5, 0.4, "triangle", 0.16, 0.78);
}

export function playFanfare(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, 0.26, "triangle", 0.15, i * 0.1));
}
