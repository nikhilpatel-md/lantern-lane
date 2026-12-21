/**
 * Ranks the speech voices a device offers so the app uses the most natural one.
 * Pure functions only, so it can be unit tested without a browser.
 */
export type VoiceLike = {
  name: string;
  lang: string;
  voiceURI?: string;
  localService?: boolean;
  default?: boolean;
};

/** Novelty, joke, and old formant voices that sound robotic to kids. */
const NOVELTY =
  /\b(fred|albert|bad news|good news|bahh|bells|boing|bubbles|cellos|deranged|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|princess|pipe organ|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const LOW_QUALITY = /espeak|compact|eloquence|mbrola|festival|pico|\bsapi\b/i;
const OLD_DESKTOP = /^microsoft (david|zira|mark|hazel|george|susan|heera|ravi)( desktop)?\b(?!.*natural)/i;

const QUALITY: [RegExp, number][] = [
  [/premium/i, 34],
  [/neural|natural/i, 30],
  [/enhanced/i, 28],
  [/siri/i, 26],
  [/\bonline\b/i, 4],
];

const GOOD_ENGLISH: [RegExp, number][] = [
  [/\b(ava|samantha|allison|zoe|evan|nicky|joelle|noelle|nathan|tom|susan)\b/i, 16],
  [/google us english/i, 16],
  [/microsoft (aria|jenny|ana|guy|michelle|emma|brian|andrew|ava|ana)\b/i, 14],
  [/\b(karen|moira|serena|daniel|tessa|kate|oliver|catherine|martha|arthur)\b/i, 9],
  [/google uk english female/i, 8],
];

const GOOD_GUJARATI: [RegExp, number][] = [
  [/dhwani|niranjan/i, 14],
  [/google/i, 10],
  [/ગુજરાતી/, 6],
];

function normLang(lang: string): string {
  return (lang || "").toLowerCase().replace(/_/g, "-");
}

/**
 * Higher is better. Returns -Infinity for voices in the wrong language, and a large
 * negative number for novelty or low quality voices so they are never picked first.
 */
export function scoreVoice(voice: VoiceLike, lang = "en-US"): number {
  const want = normLang(lang);
  const base = want.split("-")[0];
  const have = normLang(voice.lang);
  let score: number;
  if (have === want) score = 40;
  else if (have.split("-")[0] === base) score = 26;
  else return Number.NEGATIVE_INFINITY;

  const name = voice.name || "";
  if (NOVELTY.test(name)) score -= 120;
  if (LOW_QUALITY.test(name)) score -= 80;
  if (OLD_DESKTOP.test(name)) score -= 12;
  for (const [pattern, points] of QUALITY) if (pattern.test(name)) score += points;
  const good = base === "gu" ? GOOD_GUJARATI : base === "en" ? GOOD_ENGLISH : [];
  for (const [pattern, points] of good) {
    if (pattern.test(name)) {
      score += points;
      break;
    }
  }
  if (voice.default) score += 1;
  return score;
}

/** Voices for a language, best first. Novelty voices are dropped unless nothing else exists. */
export function rankVoices<T extends VoiceLike>(voices: readonly T[], lang = "en-US"): T[] {
  const scored = voices
    .map((voice) => ({ voice, score: scoreVoice(voice, lang) }))
    .filter((entry) => entry.score > Number.NEGATIVE_INFINITY)
    .sort((a, b) => b.score - a.score || a.voice.name.localeCompare(b.voice.name));
  const decent = scored.filter((entry) => entry.score > 0);
  return (decent.length ? decent : scored).map((entry) => entry.voice);
}

export function pickBestVoice<T extends VoiceLike>(voices: readonly T[], lang = "en-US"): T | null {
  return rankVoices(voices, lang)[0] ?? null;
}

/** A short, parent-friendly label like "Ava (Premium) · en-US". */
export function voiceLabel(voice: VoiceLike): string {
  return `${voice.name.replace(/\s+/g, " ").trim()} · ${voice.lang}`;
}

/** Normalizes text the same way the clip builder does, then hashes it (FNV-1a, 32-bit, base36). */
export function clipKey(text: string): string {
  const norm = text.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
  const bytes = new TextEncoder().encode(norm);
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

const NUMBER = /\d[\d,]*(?:\.\d+)?/g;

/**
 * Splits a sentence into the pieces the clip builder renders separately when the whole sentence has
 * no clip: the words between numbers, and each number on its own. "What is 47 plus 38?" becomes
 * ["What is", "47", "plus", "38"]. Leading punctuation is dropped; pieces that are only punctuation vanish.
 */
export function clipPieces(text: string): string[] {
  const clean = text.normalize("NFC").replace(/\s+/g, " ").trim();
  const pieces: string[] = [];
  let last = 0;
  const push = (part: string) => {
    const trimmed = part.replace(/^[\s.,;:!?)]+/, "").trim();
    if (/[a-z0-9]/i.test(trimmed)) pieces.push(trimmed);
  };
  for (const match of clean.matchAll(NUMBER)) {
    push(clean.slice(last, match.index));
    pieces.push(match[0]);
    last = (match.index ?? 0) + match[0].length;
  }
  push(clean.slice(last));
  return pieces;
}
