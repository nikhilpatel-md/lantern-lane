/**
 * Writes scripts/voice-phrases.json: every line Lantern Lane says, with its clip key.
 * Run: node_modules/.bin/vitest run scripts/collect-phrases.test.ts  (vitest resolves the "@/" alias)
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { allSpoken } from "@/content/lantern";
import { speechKey } from "@/lib/clip-plan";

export function collect(): { key: string; text: string }[] {
  const seen = new Map<string, string>();
  for (const text of allSpoken()) {
    const key = speechKey(text);
    if (!seen.has(key)) seen.set(key, text);
  }
  return [...seen].map(([key, text]) => ({ key, text }));
}

export function writePhrases(): number {
  const list = collect();
  writeFileSync(path.join(__dirname, "voice-phrases.json"), JSON.stringify(list, null, 1));
  return list.length;
}
