/** Maps a spoken string to the built-in clip files that say it. Pure, so tests, scripts and the app share it. */
import { clipKey } from "./voice-rank";

/** Strips punctuation and extra spaces so "શાબાશ!" and "શાબાશ" share one clip. */
export function speechText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[.?!,;:"“”‘’()।॥\-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The clip file key for a spoken string. */
export function speechKey(text: string): string {
  return clipKey(speechText(text));
}

/** The clip keys to play: the whole line when it has a clip, otherwise one clip per word. Null when any part is missing. */
export function clipPlan(text: string, known: ReadonlySet<string>): string[] | null {
  const clean = speechText(text);
  if (!clean) return null;
  const whole = clipKey(clean);
  if (known.has(whole)) return [whole];
  const parts = clean.split(" ");
  if (parts.length < 2) return null;
  const keys = parts.map((part) => clipKey(part));
  return keys.every((key) => known.has(key)) ? keys : null;
}
