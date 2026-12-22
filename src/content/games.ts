/**
 * Grade-aware (K-5) generators for Lantern Lane's 5 animated learning games.
 * Every prompt is strictly universal (zero family names) and vegetarian-friendly.
 */
import type { GradeId, GameId } from "@/lib/accounts";

export interface GameMeta {
  id: GameId;
  title: string;
  subject: "Math" | "Reading" | "Logic" | "Reading & Logic";
  tagline: string;
  emoji: string;
  gradient: string;
}

export const GAMES_META: GameMeta[] = [
  {
    id: "rotli-kitchen",
    title: "Rotli Kitchen",
    subject: "Math",
    tagline: "Drag warm rotlis onto trays to share equally! Counting, multiply, divide & fractions.",
    emoji: "🫓",
    gradient: "from-amber-800 via-orange-800 to-rose-900",
  },
  {
    id: "lantern-float",
    title: "Lantern Float",
    subject: "Math",
    tagline: "Slide and place glowing lanterns onto a starry number line to spark fireworks!",
    emoji: "🏮",
    gradient: "from-indigo-950 via-purple-900 to-amber-900",
  },
  {
    id: "firefly-catch",
    title: "Firefly Word Catch",
    subject: "Reading",
    tagline: "Catch moving fireflies in order to build words in your glowing jar!",
    emoji: "✨",
    gradient: "from-emerald-950 via-teal-900 to-indigo-950",
  },
  {
    id: "bridge-builder",
    title: "Bridge Builder",
    subject: "Logic",
    tagline: "Place the missing pattern stones to guide your buddy across the lantern river!",
    emoji: "🦉",
    gradient: "from-sky-950 via-cyan-900 to-emerald-900",
  },
  {
    id: "math-rocket",
    title: "Math Rocket",
    subject: "Math",
    tagline: "Load glowing fuel pods to build the target number and blast off to planets!",
    emoji: "🚀",
    gradient: "from-slate-950 via-indigo-950 to-violet-900",
  },
  {
    id: "memory-lanterns",
    title: "Memory Lanterns",
    subject: "Reading & Logic",
    tagline: "Flip glowing 3D lantern cards to match words, rhymes, and equations!",
    emoji: "🃏",
    gradient: "from-amber-900 via-orange-900 to-rose-950",
  },
];

export interface MathRound {
  prompt: string;
  choices: string[];
  answerIndex: number;
  /** A short strategy hint shown (and spoken) after a wrong answer. */
  hint: string;
}

export const MATH_HINT = {
  add: "Start at the bigger number and count on.",
  addBig: "Add the ones first, then add the tens.",
  sub: "Count back, or count up from the smaller number.",
  subBig: "Subtract the ones first, then subtract the tens.",
  mult: "Think of equal groups, and skip count by one of the numbers.",
  div: "Think: what number times the divisor equals the total?",
  decimal: "Line up the decimal points, then add the tenths.",
  order: "Multiply before you add.",
  parens: "Do the part inside the parentheses first.",
  percent: "10 percent is one tenth. 50 percent is one half. 25 percent is one fourth.",
} as const;

export const MATH_GAME_HINTS: string[] = Object.values(MATH_HINT);

export interface FireflyRound {
  prompt: string;
  choices: string[];
  answerIndex: number;
}

export interface BridgeRound {
  prompt: string;
  stones: string[]; // includes "?"
  choices: string[];
  answerIndex: number;
}

export interface MemoryPair {
  id: string;
  left: string;
  right: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArr<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeNumericChoices(answer: number, spread = 4, minVal = 0): { choices: string[]; answerIndex: number } {
  const set = new Set<number>([answer]);
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const delta = randInt(-spread, spread);
    if (delta === 0) continue;
    const cand = answer + delta;
    if (cand >= minVal) set.add(cand);
  }
  while (set.size < 4) set.add(answer + set.size + 1);
  const shuffled = shuffleArr([...set]).map(String);
  return { choices: shuffled, answerIndex: shuffled.indexOf(String(answer)) };
}

export function generateMathRound(grade: GradeId): MathRound {
  if (grade === "K") {
    const isAdd = Math.random() < 0.7;
    if (isAdd) {
      const a = randInt(1, 5);
      const b = randInt(1, 5);
      const { choices, answerIndex } = makeNumericChoices(a + b, 3, 1);
      return { prompt: `${a} + ${b} = ?`, choices, answerIndex, hint: MATH_HINT.add, };
    }
    const a = randInt(4, 10);
    const b = randInt(1, a - 1);
    const { choices, answerIndex } = makeNumericChoices(a - b, 3, 0);
    return { prompt: `${a} − ${b} = ?`, choices, answerIndex, hint: MATH_HINT.sub, };
  }

  if (grade === "1") {
    const isAdd = Math.random() < 0.6;
    if (isAdd) {
      const a = randInt(4, 12);
      const b = randInt(3, 8);
      const { choices, answerIndex } = makeNumericChoices(a + b, 4, 2);
      return { prompt: `${a} + ${b} = ?`, choices, answerIndex, hint: MATH_HINT.add, };
    }
    const a = randInt(11, 20);
    const b = randInt(3, 9);
    const { choices, answerIndex } = makeNumericChoices(a - b, 4, 1);
    return { prompt: `${a} − ${b} = ?`, choices, answerIndex, hint: MATH_HINT.sub, };
  }

  if (grade === "2") {
    const isAdd = Math.random() < 0.55;
    if (isAdd) {
      const a = randInt(18, 55);
      const b = randInt(12, 39);
      const { choices, answerIndex } = makeNumericChoices(a + b, 8, 10);
      return { prompt: `${a} + ${b} = ?`, choices, answerIndex, hint: MATH_HINT.addBig, };
    }
    const a = randInt(42, 95);
    const b = randInt(14, 38);
    const { choices, answerIndex } = makeNumericChoices(a - b, 8, 2);
    return { prompt: `${a} − ${b} = ?`, choices, answerIndex, hint: MATH_HINT.subBig, };
  }

  if (grade === "3") {
    const mode = randInt(0, 2);
    if (mode < 2) {
      const a = randInt(3, 9);
      const b = randInt(3, 9);
      const { choices, answerIndex } = makeNumericChoices(a * b, 9, 6);
      return { prompt: `${a} × ${b} = ?`, choices, answerIndex, hint: MATH_HINT.mult, };
    }
    const b = randInt(3, 9);
    const ans = randInt(3, 9);
    const { choices, answerIndex } = makeNumericChoices(ans, 3, 2);
    return { prompt: `${b * ans} ÷ ${b} = ?`, choices, answerIndex, hint: MATH_HINT.div, };
  }

  if (grade === "4") {
    const mode = randInt(0, 2);
    if (mode === 0) {
      const a = randInt(12, 25);
      const b = randInt(3, 8);
      const { choices, answerIndex } = makeNumericChoices(a * b, 12, 20);
      return { prompt: `${a} × ${b} = ?`, choices, answerIndex, hint: MATH_HINT.mult, };
    }
    if (mode === 1) {
      const b = randInt(4, 9);
      const ans = randInt(11, 19);
      const { choices, answerIndex } = makeNumericChoices(ans, 5, 5);
      return { prompt: `${b * ans} ÷ ${b} = ?`, choices, answerIndex, hint: MATH_HINT.div, };
    }
    const a = randInt(11, 35);
    const b = randInt(11, 25);
    const sum = (a + b) / 10;
    const wrong = [sum + 0.2, sum - 0.2, sum + 0.5].map((x) => x.toFixed(1));
    const ans = sum.toFixed(1);
    const choices = shuffleArr([ans, ...wrong]);
    return { prompt: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`, choices, answerIndex: choices.indexOf(ans), hint: MATH_HINT.decimal, };
  }

  // Grade 5: PEMDAS, squares, and mental percentages
  const mode = randInt(0, 2);
  if (mode === 0) {
    const a = randInt(3, 12);
    const b = randInt(2, 8);
    const c = randInt(2, 6);
    const ans = a + b * c;
    const { choices, answerIndex } = makeNumericChoices(ans, 8, 5);
    return { prompt: `${a} + ${b} × ${c} = ?`, choices, answerIndex, hint: MATH_HINT.order, };
  }
  if (mode === 1) {
    const a = randInt(4, 9);
    const b = randInt(2, 6);
    const c = randInt(3, 7);
    const ans = (a + b) * c;
    const { choices, answerIndex } = makeNumericChoices(ans, 10, 10);
    return { prompt: `(${a} + ${b}) × ${c} = ?`, choices, answerIndex, hint: MATH_HINT.parens, };
  }
  const base = randInt(4, 12) * 10;
  const pct = [10, 20, 25, 50][randInt(0, 3)];
  const ans = (base * pct) / 100;
  const { choices, answerIndex } = makeNumericChoices(ans, 6, 2);
  return { prompt: `${pct}% of ${base} = ?`, choices, answerIndex, hint: MATH_HINT.percent, };
}

const FIREFLY_BANKS: Record<GradeId, { prompt: string; correct: string; distractors: string[] }[]> = {
  K: [
    { prompt: "Catch a word that rhymes with CAT", correct: "hat", distractors: ["sun", "dog", "cup"] },
    { prompt: "Catch a word that starts with /m/", correct: "moon", distractors: ["star", "tree", "kite"] },
    { prompt: "Catch a word that rhymes with SUN", correct: "fun", distractors: ["red", "pig", "map"] },
    { prompt: "Catch a word that rhymes with BUG", correct: "rug", distractors: ["pot", "bed", "car"] },
    { prompt: "Catch the sight word: I ___ see!", correct: "can", distractors: ["box", "hat", "log"] },
    { prompt: "Catch a word that starts with /s/", correct: "star", distractors: ["moon", "book", "leaf"] },
  ],
  "1": [
    { prompt: "Catch the word with 'sh'", correct: "shell", distractors: ["chair", "three", "frog"] },
    { prompt: "Catch the word with 'ch'", correct: "chin", distractors: ["ship", "thin", "plum"] },
    { prompt: "Catch the word with 'th'", correct: "path", distractors: ["park", "lamp", "clap"] },
    { prompt: "Catch the long-a word", correct: "cake", distractors: ["cat", "cup", "cap"] },
    { prompt: "Catch the word that rhymes with TRAIN", correct: "rain", distractors: ["tree", "trip", "tent"] },
    { prompt: "Catch the compound word", correct: "sunshine", distractors: ["smiling", "brighter", "shining"] },
  ],
  "2": [
    { prompt: "Catch a synonym for HAPPY", correct: "joyful", distractors: ["sleepy", "grumpy", "tiny"] },
    { prompt: "Catch the opposite of ANCIENT", correct: "modern", distractors: ["dusty", "old", "heavy"] },
    { prompt: "Catch a synonym for HUGE", correct: "gigantic", distractors: ["narrow", "gentle", "quiet"] },
    { prompt: "Catch the word meaning EASILY BROKEN", correct: "fragile", distractors: ["sturdy", "speedy", "bright"] },
    { prompt: "Catch the opposite of BRAVE", correct: "timid", distractors: ["bold", "strong", "kind"] },
    { prompt: "Catch a synonym for FAST", correct: "swift", distractors: ["calm", "slow", "soft"] },
  ],
  "3": [
    { prompt: "Catch a synonym for VERY DRY", correct: "arid", distractors: ["humid", "muddy", "icy"] },
    { prompt: "Catch the strongest word for HAPPY", correct: "ecstatic", distractors: ["pleased", "calm", "fine"] },
    { prompt: "Catch what a COMPOSER creates", correct: "symphony", distractors: ["blueprint", "telescope", "harvest"] },
    { prompt: "Catch the opposite of SCARCE", correct: "abundant", distractors: ["rare", "empty", "hollow"] },
    { prompt: "Catch a word meaning CAREFUL", correct: "cautious", distractors: ["clumsy", "loud", "hasty"] },
    { prompt: "Catch the word meaning TO GLOW SOFTLY", correct: "shimmer", distractors: ["shatter", "stumble", "shout"] },
  ],
  "4": [
    { prompt: "Catch the word meaning PEACEFUL", correct: "tranquil", distractors: ["chaotic", "rigid", "harsh"] },
    { prompt: "Catch the word using root 'bio' (life)", correct: "biography", distractors: ["telescope", "triangle", "aqueduct"] },
    { prompt: "Catch the word meaning WITHOUT FEAR", correct: "fearless", distractors: ["fearful", "fearing", "feared"] },
    { prompt: "Catch the word using prefix 'pre-'", correct: "preview", distractors: ["review", "overview", "interview"] },
    { prompt: "Catch a synonym for DETERMINED", correct: "resolute", distractors: ["hesitant", "careless", "weary"] },
    { prompt: "Catch the word using root 'aqua'", correct: "aquarium", distractors: ["terrarium", "solarium", "podium"] },
  ],
  "5": [
    { prompt: "Catch the SIMILE clue word", correct: "like", distractors: ["therefore", "because", "although"] },
    { prompt: "Catch the opposite of HUMBLE", correct: "arrogant", distractors: ["modest", "kind", "sincere"] },
    { prompt: "Catch the ADVERB", correct: "brightly", distractors: ["lantern", "glowed", "golden"] },
    { prompt: "Catch a synonym for BRIEF", correct: "concise", distractors: ["endless", "lengthy", "vague"] },
    { prompt: "Catch the word meaning TO PERSIST", correct: "persevere", distractors: ["abandon", "hesitate", "retreat"] },
    { prompt: "Catch the possessive pronoun", correct: "their", distractors: ["there", "they're", "them"] },
  ],
};

export function generateFireflyRound(grade: GradeId): FireflyRound {
  const bank = FIREFLY_BANKS[grade];
  const item = bank[randInt(0, bank.length - 1)];
  const choices = shuffleArr([item.correct, ...item.distractors]);
  return {
    prompt: item.prompt,
    choices,
    answerIndex: choices.indexOf(item.correct),
  };
}

const BRIDGE_BANKS: Record<GradeId, { prompt: string; stones: string[]; correct: string; distractors: string[] }[]> = {
  K: [
    { prompt: "Complete the lantern pattern!", stones: ["🏮", "⭐", "🏮", "⭐", "?"], correct: "🏮", distractors: ["⭐", "🌙", "🍀"] },
    { prompt: "Complete the garden pattern!", stones: ["🌻", "🌻", "🍀", "🌻", "🌻", "?"], correct: "🍀", distractors: ["🌻", "🍎", "⭐"] },
    { prompt: "What color comes next?", stones: ["🔴", "🔵", "🟡", "🔴", "🔵", "?"], correct: "🟡", distractors: ["🔴", "🔵", "🟢"] },
    { prompt: "Count by 1s!", stones: ["4", "5", "6", "7", "?"], correct: "8", distractors: ["9", "6", "10"] },
  ],
  "1": [
    { prompt: "Skip-count by 2s!", stones: ["2", "4", "6", "8", "?"], correct: "10", distractors: ["9", "12", "11"] },
    { prompt: "Skip-count by 5s!", stones: ["5", "10", "15", "20", "?"], correct: "25", distractors: ["22", "30", "24"] },
    { prompt: "Complete the shape rule!", stones: ["🔺", "🟦", "🟦", "🔺", "🟦", "?"], correct: "🟦", distractors: ["🔺", "⚪", "⭐"] },
    { prompt: "Count by 10s!", stones: ["30", "40", "50", "60", "?"], correct: "70", distractors: ["65", "80", "61"] },
  ],
  "2": [
    { prompt: "Find the +3 jump!", stones: ["12", "15", "18", "21", "?"], correct: "24", distractors: ["23", "25", "27"] },
    { prompt: "Count down by 5s!", stones: ["45", "40", "35", "30", "?"], correct: "25", distractors: ["20", "28", "26"] },
    { prompt: "Double each stone!", stones: ["2", "4", "8", "16", "?"], correct: "32", distractors: ["24", "20", "30"] },
    { prompt: "Find the +4 jump!", stones: ["11", "15", "19", "23", "?"], correct: "27", distractors: ["26", "28", "29"] },
  ],
  "3": [
    { prompt: "Growing jumps (+1, +2, +3, +4...)", stones: ["2", "3", "5", "8", "12", "?"], correct: "17", distractors: ["15", "16", "18"] },
    { prompt: "Multiply by 2!", stones: ["3", "6", "12", "24", "?"], correct: "48", distractors: ["36", "42", "30"] },
    { prompt: "Balance: 8 + 7 = 10 + ?", stones: ["8+7", "=", "10", "+", "?"], correct: "5", distractors: ["4", "6", "7"] },
    { prompt: "Find the −7 jump!", stones: ["63", "56", "49", "42", "?"], correct: "35", distractors: ["36", "34", "32"] },
  ],
  "4": [
    { prompt: "Square numbers!", stones: ["1", "4", "9", "16", "25", "?"], correct: "36", distractors: ["30", "35", "49"] },
    { prompt: "Rule: (× 2) + 1", stones: ["2", "5", "11", "23", "?"], correct: "47", distractors: ["46", "45", "35"] },
    { prompt: "Alternating +10, −3!", stones: ["10", "20", "17", "27", "24", "?"], correct: "34", distractors: ["21", "31", "37"] },
    { prompt: "Multiply by 3!", stones: ["2", "6", "18", "54", "?"], correct: "162", distractors: ["108", "156", "120"] },
  ],
  "5": [
    { prompt: "Fibonacci sum!", stones: ["2", "3", "5", "8", "13", "?"], correct: "21", distractors: ["19", "20", "24"] },
    { prompt: "Solve: 3n + 4 = 25", stones: ["3n", "+", "4", "=", "25 → n=?"], correct: "7", distractors: ["6", "8", "9"] },
    { prompt: "Cubes: 1³, 2³, 3³, 4³...", stones: ["1", "8", "27", "?"], correct: "64", distractors: ["36", "48", "81"] },
    { prompt: "Ratio 2:3 -> 8:?", stones: ["2:3", "=", "4:6", "=", "8:?"], correct: "12", distractors: ["10", "14", "16"] },
  ],
};

export function generateBridgeRound(grade: GradeId): BridgeRound {
  const bank = BRIDGE_BANKS[grade];
  const item = bank[randInt(0, bank.length - 1)];
  const choices = shuffleArr([item.correct, ...item.distractors]);
  return {
    prompt: item.prompt,
    stones: item.stones,
    choices,
    answerIndex: choices.indexOf(item.correct),
  };
}

const MEMORY_BANKS: Record<GradeId, MemoryPair[]> = {
  K: [
    { id: "k1", left: "cat", right: "hat" },
    { id: "k2", left: "sun", right: "☀️" },
    { id: "k3", left: "3 + 2", right: "5" },
    { id: "k4", left: "bug", right: "🐞" },
  ],
  "1": [
    { id: "g1-1", left: "8 + 5", right: "13" },
    { id: "g1-2", left: "15 − 7", right: "8" },
    { id: "g1-3", left: "sh", right: "shell 🐚" },
    { id: "g1-4", left: "3 tens 4 ones", right: "34" },
  ],
  "2": [
    { id: "g2-1", left: "cheerful", right: "joyful" },
    { id: "g2-2", left: "2 quarters", right: "50¢" },
    { id: "g2-3", left: "35 + 25", right: "60" },
    { id: "g2-4", left: "hot ↔", right: "cold" },
  ],
  "3": [
    { id: "g3-1", left: "7 × 8", right: "56" },
    { id: "g3-2", left: "1/2", right: "4/8" },
    { id: "g3-3", left: "36 ÷ 4", right: "9" },
    { id: "g3-4", left: "arid", right: "very dry" },
  ],
  "4": [
    { id: "g4-1", left: "3/4", right: "0.75" },
    { id: "g4-2", left: "bio", right: "life" },
    { id: "g4-3", left: "15 × 12", right: "180" },
    { id: "g4-4", left: "tranquil", right: "peaceful" },
  ],
  "5": [
    { id: "g5-1", left: "1/2 + 1/4", right: "3/4" },
    { id: "g5-2", left: "4 + 6 × 3", right: "22" },
    { id: "g5-3", left: "25% of 40", right: "10" },
    { id: "g5-4", left: "simile", right: "like / as" },
  ],
};

export function getMemoryPairs(grade: GradeId): MemoryPair[] {
  return MEMORY_BANKS[grade];
}
