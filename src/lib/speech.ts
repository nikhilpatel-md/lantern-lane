import { createSpeech, type SpeakResult } from "./speech-engine";
import { voiceLine } from "@/content/lantern";

export const VOICE_BASE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/voice/en`;

/**
 * Lantern Lane's voice: Google Chirp 3 HD (en-US-Chirp3-HD-Sulafat) clips.
 * Never falls back to robotic device speechSynthesis voices.
 */
export const voice = createSpeech({ storageKey: "lantern-voice-v5", clipBase: VOICE_BASE, lang: "en-US", pitch: 1 });
export type { SpeakResult };

export function say(text: string): Promise<SpeakResult> {
  const line = voiceLine(text);
  const started = typeof performance !== "undefined" ? performance.now() : 0;
  return voice.speak(line, { lang: "en-US", strictLang: true }).then((result) => {
    if (typeof window !== "undefined") {
      const w = window as Window & { __laneSpoken?: { text: string; result: SpeakResult; ms: number }[] };
      (w.__laneSpoken ??= []).push({ text: line, result, ms: Math.round(performance.now() - started) });
    }
    return result;
  });
}

/** Says lines one after another; stops early if something else is played or the voice is stopped. */
export async function sayAll(lines: string[]): Promise<void> {
  for (const line of lines) {
    if ((await say(line)) !== "clip") return;
  }
}

export function stopVoice(): void {
  voice.stop();
}
