import { CONVERSATION_ALL_SPOKEN } from "./story-lessons";
/**
 * Lantern Lane v5 universal K-5 curriculum types, voice phrases, and helpers.
 * Zero family names, 100% vegetarian/BAPS-friendly examples, teach-first lessons.
 */
import type { GradeId } from "@/lib/accounts";
import { LESSONS_K2 } from "./curriculum-k2";
import { LESSONS_35 } from "./curriculum-35";
import { MATH_GAME_HINTS } from "./games";
import { CELEBRATION_CHANTS, STREET_SPOKEN, STREET_TAP_SPOKEN } from "./street";
import { HANDSON_GAMES_ALL_SPOKEN } from "./hands-on-games";
import { ROTLI_ALL_SPOKEN } from "./rotli-kitchen";
import { BUDDY_ALL_SPOKEN } from "@/lib/buddy";

export type SubjectId = "math" | "reading" | "logic";

export const SUBJECTS: { id: SubjectId; label: string; emoji: string; pill: string }[] = [
  { id: "math", label: "Math", emoji: "🔢", pill: "bg-sky text-ink" },
  { id: "reading", label: "Reading", emoji: "📖", pill: "bg-peach text-ink" },
  { id: "logic", label: "Logic", emoji: "🧩", pill: "bg-mint text-ink" },
];

export type Visual =
  | { kind: "tenframe"; filled: number; emoji: string }
  | { kind: "add"; a: number; b: number; emoji: string }
  | { kind: "takeaway"; total: number; gone: number; emoji: string }
  | { kind: "clock"; hour: number; minute?: number }
  | { kind: "word"; text: string }
  | { kind: "sentence"; text: string }
  | { kind: "numbers"; items: string[] }
  | { kind: "column"; top: string; bottom: string; op: "+" | "−" | "×" }
  | { kind: "division"; dividend: number; divisor: number }
  | { kind: "bar"; label: string; parts: string[]; total?: string; note?: string }
  | { kind: "fraction"; num: number; den: number; color?: string }
  | { kind: "fractions"; items: { num: number; den: number; label: string }[] }
  | { kind: "rect"; w: number; h: number; unit: string }
  | { kind: "price"; items: { emoji: string; label: string; price: string }[] }
  | { kind: "times"; start: string; end?: string; note?: string }
  | { kind: "pattern"; items: string[] }
  | { kind: "analogy"; a: string; b: string; c: string }
  | { kind: "matrix"; rows: string[][] };

export type Choice = { text: string; say?: string; emoji?: string };

export type Question = {
  id: string;
  skill: string;
  prompt: string;
  say?: string;
  visual?: Visual;
  choices: Choice[];
  answer: number;
  hint: string;
  /** Optional second-miss help ("closer look"). Without it, a picture question says to look at the picture. */
  hint2?: string;
  explain: string;
};

export type TeachCard = {
  title: string;
  summary: string;
  example: string;
  tip: string;
  visual?: Visual;
};

export type Lesson = {
  id: string;
  grade: GradeId;
  subject: SubjectId;
  title: string;
  subtitle: string;
  emoji: string;
  accent: string;
  teach: TeachCard;
  questions: Question[];
};

export const CHEERS = [
  "Great job!",
  "You got it!",
  "Super thinking!",
  "Yes! Well done!",
  "Way to go!",
  "Awesome work!",
  "Spot on!",
  "Brilliant!",
  "You nailed it!",
  "Keep shining!",
] as const;

export function pickCheer(last?: string): string {
  const pool = CHEERS.filter((c) => c !== last);
  return pool[Math.floor(Math.random() * pool.length)] ?? CHEERS[0];
}

export const TRY_AGAIN = "Not quite. Here is a hint.";
export const WELCOME_LINE = "Welcome to Lantern Lane! Let's learn and play together.";
export const LESSON_DONE = "You lit the lantern! Wonderful work.";
export const GAME_WIN = "Amazing round! You lit up the sky!";
export const TEACH_READY = "Let's learn the big idea first, then practice together.";
export const PICK_GAME = "Pick a game to play and earn stars!";

/** Honest results screen and hint lines (v5.2). */
export const RESULT_LINES = {
  3: { title: "Lantern Lit!", message: "You lit the lantern! Wonderful thinking!" },
  2: { title: "Almost Lit!", message: "Good work! You are almost there. Practice once more to light the lantern all the way." },
  1: { title: "Let's Practice Together", message: "Nice try! Let's look at the big idea again, then practice together." },
} as const;
export const HINT_PRAISE = ["Nice work using the hint!", "You used the hint. Great thinking!"] as const;
export const WORKED_PRAISE = "You kept trying and worked it out!";
export const SETUP_DEVICE_LINE =
  "Start on this device. Type your name, choose your grade, and pick an avatar. Then tap Let's Start Learning.";
export const SETUP_ACCOUNT_LINE =
  "Create your family account. A grown-up can fill in the family details. Then type the child's name, choose a grade, and pick an avatar.";

export const LESSONS: Lesson[] = [...LESSONS_K2, ...LESSONS_35];

export function lessonsForGrade(grade: GradeId, subject?: SubjectId): Lesson[] {
  return LESSONS.filter((l) => l.grade === grade && (!subject || l.subject === subject));
}

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

/** Normalizes symbols for natural English speech playback. */
export function voiceLine(text: string): string {
  return text
    .replace(/_+/g, " blank ")
    .replace(/\b[A-Z]{2,}\b/g, (w) => (/^[AB]+$/.test(w) ? w : w.toLowerCase()))
    .replace(/\b4\/4\b/g, "four fourths")
    .replaceAll("¢", " cents")
    .replaceAll("≈", " is about ")
    .replaceAll("×", " times ")
    .replaceAll("÷", " divided by ")
    .replaceAll("−", " minus ")
    .replaceAll("+", " plus ")
    .replaceAll("=", " equals ")
    .replace(/\s+/g, " ")
    .replace(/ ([,.?!:;])/g, "$1")
    .trim();
}

/** False for lines a voice would garble: phoneme marks like /m/, stretched sounds, arrows, or picture symbols. */
export function speakable(text: string): boolean {
  return !/[²³]|\/[a-z]+\/|->|→|\b\w-\w-\w\b|([a-z])\1\1|\p{Extended_Pictographic}/u.test(text);
}

/** The spoken big idea for a lesson: its title, then the summary. */
export function teachSay(lesson: Lesson): string[] {
  return [lesson.teach.title, lesson.teach.summary].filter(speakable);
}

/** The spoken hint, or null when the hint is better read than heard. */
export function hintSay(q: Question): string | null {
  return speakable(q.hint) ? q.hint : null;
}

/** Shuffled choice order, stable for one attempt, so the right answer is not always in the same spot. */
export function choiceOrder(q: Question, seed: number): number[] {
  let h = seed >>> 0;
  for (let i = 0; i < q.id.length; i++) h = Math.imul(h ^ q.id.charCodeAt(i), 16777619) >>> 0;
  const order = q.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    const j = Math.floor((h / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function promptSay(q: Question): string {
  return q.say ?? q.prompt;
}

export function choiceSay(c: Choice): string {
  return c.say ?? c.text;
}

/**
 * Every line rendered with Google Chirp 3 HD: welcomes, praise, lesson big ideas,
 * all question prompts, and hints (about 30k characters, well within the $0 free tier).
 */
export function allSpoken(): string[] {
  const lines: string[] = [
    WELCOME_LINE,
    TRY_AGAIN,
    LESSON_DONE,
    GAME_WIN,
    TEACH_READY,
    PICK_GAME,
    ...CHEERS,
    ...CONVERSATION_ALL_SPOKEN,
    ...HINT_PRAISE,
    WORKED_PRAISE,
    SETUP_DEVICE_LINE,
    SETUP_ACCOUNT_LINE,
    "Good try. Let's look closer.",
    "Let's work it out together.",
    "Look closely at the picture. It can help you.",
    "Read the question one more time, slowly. What is it asking you to find?",
    RESULT_LINES[3].message,
    RESULT_LINES[2].message,
    RESULT_LINES[1].message,
    ...MATH_GAME_HINTS,
    ...Object.values(STREET_SPOKEN),
    ...Object.values(STREET_TAP_SPOKEN),
    ...CELEBRATION_CHANTS,
    ...HANDSON_GAMES_ALL_SPOKEN,
    ...BUDDY_ALL_SPOKEN,
    ...ROTLI_ALL_SPOKEN,
  ];
  for (const lesson of LESSONS) {
    lines.push(lesson.title);
    lines.push(...teachSay(lesson));
    for (const q of lesson.questions) {
      lines.push(promptSay(q));
      const hint = hintSay(q);
      if (hint) lines.push(hint);
      if (q.hint2 && speakable(q.hint2)) lines.push(q.hint2);
      if (speakable(q.explain)) lines.push(q.explain);
    }
  }
  return lines.map(voiceLine);
}
