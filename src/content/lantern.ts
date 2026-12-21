/**
 * Lantern Lane v5 universal K-5 curriculum types, voice phrases, and helpers.
 * Zero family names, 100% vegetarian/BAPS-friendly examples, teach-first lessons.
 */
import type { GradeId } from "@/lib/accounts";
import { LESSONS_K2 } from "./curriculum-k2";
import { LESSONS_35 } from "./curriculum-35";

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
    .replaceAll("×", " times ")
    .replaceAll("÷", " divided by ")
    .replaceAll("−", " minus ")
    .replaceAll("+", " plus ")
    .replaceAll("=", " equals ")
    .replace(/s+/g, " ")
    .trim();
}

export function promptSay(q: Question): string {
  return q.say ?? q.prompt;
}

export function choiceSay(c: Choice): string {
  return c.say ?? c.text;
}

/**
 * Core short voice phrases rendered with Google Chirp 3 HD (keeps new TTS chars
 * compact and well within the $0 free tier while giving warm, non-robotic voice
 * for welcomes, varied praise, hints, lesson completions, and game wins).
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
  ];
  for (const lesson of LESSONS) {
    lines.push(lesson.title);
    lines.push(lesson.teach.title);
  }
  return lines.map(voiceLine);
}
