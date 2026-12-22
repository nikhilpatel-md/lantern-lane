/** Three-step help for lesson questions: a nudge, then a closer look, then a worked example. */
import { speakable, voiceLine, type Question } from "@/content/lantern";

export const HINT_LABELS = ["Hint", "Closer look", "Let's work it out together"] as const;
export const HINT_LEADS = [
  "Not quite. Here is a hint.",
  "Good try. Let's look closer.",
  "Let's work it out together.",
] as const;

/** The help text for the n-th miss on a question (1, 2, 3 or more). */
export function hintForMiss(q: Question, misses: number): { label: string; text: string; step: 1 | 2 | 3 } {
  if (misses <= 1) return { label: HINT_LABELS[0], text: q.hint, step: 1 };
  if (misses === 2) {
    const text = q.hint2 ?? (q.visual ? "Look closely at the picture. It can help you." : "Read the question one more time, slowly. What is it asking you to find?");
    return { label: HINT_LABELS[1], text, step: 2 };
  }
  return { label: HINT_LABELS[2], text: q.explain, step: 3 };
}

/** Spoken lines for the n-th miss: a lead-in, then the help if a voice can say it well. */
export function hintSpeech(q: Question, misses: number): string[] {
  const h = hintForMiss(q, misses);
  const lead = HINT_LEADS[h.step - 1];
  return speakable(h.text) ? [lead, voiceLine(h.text)] : [lead];
}
