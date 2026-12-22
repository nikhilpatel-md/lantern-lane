/**
 * Lantern Lane v7: Hands-on game generators for Math Rocket, Lantern Float,
 * Firefly Word Catch, and Bridge Builder (K to 5).
 * Every game uses physical play (loading pods, placing on a number line,
 * catching moving fireflies, placing pattern stones) instead of 1-of-4 quizzes.
 * 100% vegetarian / BAPS-friendly, zero family names, zero copyrighted characters.
 */
import type { GradeId } from "@/lib/accounts";

/* ==================== 1. MATH ROCKET (LOAD FUEL PODS) ==================== */
export interface RocketPodRound {
  id: string;
  prompt: string;
  badge: string;
  target: number;
  podValues: number[];
  planet: string;
  planetEmoji: string;
  hint1: string;
  hint2: string;
  hint3: string;
  successNote: string;
}

const PLANETS = [
  { planet: "the Moon", planetEmoji: "🌕" },
  { planet: "Mars", planetEmoji: "🔴" },
  { planet: "Jupiter", planetEmoji: "🟠" },
  { planet: "Saturn", planetEmoji: "🪐" },
  { planet: "the Star Gate", planetEmoji: "🌟" },
] as const;

export function generateRocketPodRounds(grade: GradeId): RocketPodRound[] {
  const specs: Record<
    GradeId,
    { prompt: string; badge: string; target: number; pods: number[]; h1: string; h2: string }[]
  > = {
    K: [
      { prompt: "Load fuel to match 3 + 2!", badge: "3 + 2", target: 5, pods: [1, 2], h1: "Start at 3 and count on 2 more.", h2: "Load 3 fuel, then add 2 more." },
      { prompt: "Load fuel to match 4 + 3!", badge: "4 + 3", target: 7, pods: [1, 2, 5], h1: "Start at 4 and count on 3 more.", h2: "Try one 5-pod plus two 1-pods." },
      { prompt: "Load fuel to match 5 + 4!", badge: "5 + 4", target: 9, pods: [1, 2, 5], h1: "Start with a 5-pod, then count up 4 more.", h2: "5 and 4 makes 9." },
      { prompt: "Load fuel to match 6 + 2!", badge: "6 + 2", target: 8, pods: [1, 2, 5], h1: "Count 2 steps up from 6.", h2: "One 5-pod and three 1-pods makes 8." },
      { prompt: "Load fuel to make 10!", badge: "5 + 5", target: 10, pods: [1, 2, 5], h1: "How many 5-pods make 10?", h2: "Two 5-pods fill the tank to 10." },
    ],
    "1": [
      { prompt: "Load fuel for 8 + 5!", badge: "8 + 5", target: 13, pods: [1, 5, 10], h1: "Make 10 first: 8 + 2 = 10, then add 3 more.", h2: "Use one 10-pod and three 1-pods." },
      { prompt: "Load fuel for 9 + 6!", badge: "9 + 6", target: 15, pods: [1, 5, 10], h1: "9 + 1 is 10, and 5 more makes 15.", h2: "Use one 10-pod and one 5-pod." },
      { prompt: "Load fuel for 17 − 5!", badge: "17 − 5", target: 12, pods: [1, 5, 10], h1: "Take 5 away from the ones place: 7 − 5 = 2.", h2: "10 and 2 more makes 12." },
      { prompt: "Load fuel for 7 + 9!", badge: "7 + 9", target: 16, pods: [1, 5, 10], h1: "Start at 9 and count up 7.", h2: "One 10-pod, one 5-pod, and one 1-pod." },
      { prompt: "Load fuel for 14 + 4!", badge: "14 + 4", target: 18, pods: [1, 5, 10], h1: "Add the ones: 4 + 4 = 8, keep the 10.", h2: "One 10-pod, one 5-pod, and three 1-pods." },
    ],
    "2": [
      { prompt: "Load 3 equal fuel pods of 4!", badge: "3 × 4", target: 12, pods: [4, 1], h1: "Skip count by 4 three times: 4, 8, ...", h2: "Load three 4-pods into the rocket!" },
      { prompt: "Load fuel for 18 + 7!", badge: "18 + 7", target: 25, pods: [10, 5, 1], h1: "18 + 2 is 20, then add 5 more.", h2: "Two 10-pods and one 5-pod make 25." },
      { prompt: "Load 4 equal fuel pods of 5!", badge: "4 × 5", target: 20, pods: [5, 1], h1: "Count by 5s four times: 5, 10, 15, ...", h2: "Four 5-pods make 20!" },
      { prompt: "Load fuel for 32 − 9!", badge: "32 − 9", target: 23, pods: [10, 5, 1], h1: "Subtract 10 from 32 to get 22, then add 1 back.", h2: "Two 10-pods and three 1-pods make 23." },
      { prompt: "Load fuel for 24 + 12!", badge: "24 + 12", target: 36, pods: [10, 5, 1], h1: "Add the tens (20 + 10) and the ones (4 + 2).", h2: "Three 10-pods, one 5-pod, and one 1-pod." },
    ],
    "3": [
      { prompt: "Load equal fuel pods for 4 × 6!", badge: "4 × 6", target: 24, pods: [6, 4, 1], h1: "Think of 4 groups of 6: 6, 12, 18, ...", h2: "Load four 6-pods into the bay!" },
      { prompt: "Load equal fuel pods for 5 × 7!", badge: "5 × 7", target: 35, pods: [7, 5, 1], h1: "Skip count by 5 seven times, or by 7 five times.", h2: "Five 7-pods make 35!" },
      { prompt: "Load fuel for 3 × 8!", badge: "3 × 8", target: 24, pods: [8, 4, 1], h1: "Double 8 is 16, plus one more 8.", h2: "Load three 8-pods!" },
      { prompt: "Load fuel for 6 × 6!", badge: "6 × 6", target: 36, pods: [6, 10, 1], h1: "5 × 6 is 30, plus one more 6.", h2: "Load six 6-pods (or three 10-pods and a 6-pod)!" },
      { prompt: "Load fuel for 7 × 4!", badge: "7 × 4", target: 28, pods: [7, 4, 1], h1: "Four 7s: 7 + 7 = 14, and double 14 is 28.", h2: "Load four 7-pods!" },
    ],
    "4": [
      { prompt: "Load fuel for 6 × 8!", badge: "6 × 8", target: 48, pods: [10, 8, 1], h1: "5 × 8 is 40, plus one more 8.", h2: "Six 8-pods make 48." },
      { prompt: "Load fuel for 7 × 9!", badge: "7 × 9", target: 63, pods: [10, 9, 1], h1: "7 × 10 is 70, minus 7.", h2: "Six 10-pods and three 1-pods make 63." },
      { prompt: "Load fuel for 12 × 4!", badge: "12 × 4", target: 48, pods: [12, 10, 1], h1: "10 × 4 is 40, plus 2 × 4 is 8.", h2: "Four 12-pods make 48!" },
      { prompt: "Load fuel for 54 ÷ 6 + 20!", badge: "(54 ÷ 6) + 20", target: 29, pods: [10, 5, 1], h1: "First divide: what times 6 equals 54?", h2: "54 ÷ 6 is 9, and 9 + 20 is 29." },
      { prompt: "Load fuel for 8 × 7!", badge: "8 × 7", target: 56, pods: [10, 8, 1], h1: "5, 6, 7, 8: 56 = 7 × 8!", h2: "Seven 8-pods make 56." },
    ],
    "5": [
      { prompt: "Load fuel for 4 + 6 × 5!", badge: "4 + 6 × 5", target: 34, pods: [10, 5, 1], h1: "Multiply before you add!", h2: "6 × 5 is 30, then add 4." },
      { prompt: "Load fuel for (3 + 5) × 6!", badge: "(3 + 5) × 6", target: 48, pods: [10, 8, 1], h1: "Do the part inside parentheses first.", h2: "8 × 6 equals 48." },
      { prompt: "Load fuel for 15 × 4!", badge: "15 × 4", target: 60, pods: [15, 10, 5], h1: "Two 15s make 30, so four 15s make...", h2: "Four 15-pods make 60!" },
      { prompt: "Load fuel for 72 ÷ 8 × 5!", badge: "(72 ÷ 8) × 5", target: 45, pods: [10, 9, 5], h1: "Work left to right: 72 ÷ 8 = 9.", h2: "Five 9-pods make 45!" },
      { prompt: "Load fuel for 25% of 80 + 12!", badge: "25% of 80 + 12", target: 32, pods: [10, 5, 1], h1: "25% is one fourth: 80 ÷ 4 = 20.", h2: "20 + 12 equals 32." },
    ],
  };

  return specs[grade].map((s, i) => ({
    id: `rocket-${grade}-${i}`,
    prompt: s.prompt,
    badge: s.badge,
    target: s.target,
    podValues: s.pods,
    planet: PLANETS[i].planet,
    planetEmoji: PLANETS[i].planetEmoji,
    hint1: s.h1,
    hint2: s.h2,
    hint3: `Load pods until the fuel gauge reaches exactly ${s.target}.`,
    successNote: `Liftoff! You loaded ${s.target} fuel (${s.badge}) and reached ${PLANETS[i].planet}!`,
  }));
}

/* ==================== 2. LANTERN FLOAT (NUMBER LINE) ==================== */
export interface NumberLineRound {
  id: string;
  prompt: string;
  lanternLabel: string;
  ticks: { value: number; label: string }[];
  targetIndex: number;
  hint1: string;
  hint2: string;
  hint3: string;
  successNote: string;
}

function makeIntTicks(start: number, step: number, count: number): { value: number; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const v = start + i * step;
    return { value: v, label: String(v) };
  });
}

export function generateNumberLineRounds(grade: GradeId): NumberLineRound[] {
  if (grade === "K") {
    const ticks = makeIntTicks(0, 1, 11);
    return [
      { id: "nl-k-0", prompt: "Place the lantern for 3 + 2 on the line!", lanternLabel: "3 + 2", ticks, targetIndex: 5, hint1: "Start at 3 and hop 2 posts to the right.", hint2: "It lands right in the middle of 0 and 10.", hint3: "3 + 2 = 5. Place the lantern on post 5!", successNote: "You floated 3 + 2 right onto 5!" },
      { id: "nl-k-1", prompt: "Place the lantern for 4 + 4!", lanternLabel: "4 + 4", ticks, targetIndex: 8, hint1: "Start at 4 and hop 4 more posts.", hint2: "It is 2 posts before 10.", hint3: "4 + 4 = 8. Place it on post 8!", successNote: "You placed 4 + 4 right onto 8!" },
      { id: "nl-k-2", prompt: "Place the lantern for 7 − 3!", lanternLabel: "7 − 3", ticks, targetIndex: 4, hint1: "Start at 7 and hop 3 posts to the left.", hint2: "One post before 5!", hint3: "7 − 3 = 4. Place it on post 4!", successNote: "You floated 7 − 3 right onto 4!" },
      { id: "nl-k-3", prompt: "Place the lantern for 6 + 3!", lanternLabel: "6 + 3", ticks, targetIndex: 9, hint1: "Start at 6 and hop 3 posts forward.", hint2: "Just 1 post before 10!", hint3: "6 + 3 = 9. Place it on post 9!", successNote: "You placed 6 + 3 right onto 9!" },
      { id: "nl-k-4", prompt: "Place the lantern for 5 + 2!", lanternLabel: "5 + 2", ticks, targetIndex: 7, hint1: "Start at 5 and count 2 more.", hint2: "Two posts past 5.", hint3: "5 + 2 = 7. Place it on post 7!", successNote: "You floated 5 + 2 right onto 7!" },
    ];
  }
  if (grade === "1") {
    const ticks = makeIntTicks(10, 1, 11);
    return [
      { id: "nl-1-0", prompt: "Float the lantern to 8 + 6!", lanternLabel: "8 + 6", ticks, targetIndex: 4, hint1: "8 + 2 is 10, then hop 4 more.", hint2: "Four posts past 10.", hint3: "8 + 6 = 14. Place it on 14!", successNote: "You floated 8 + 6 right onto 14!" },
      { id: "nl-1-1", prompt: "Float the lantern to 9 + 8!", lanternLabel: "9 + 8", ticks, targetIndex: 7, hint1: "9 + 1 is 10, then hop 7 more.", hint2: "Three posts before 20.", hint3: "9 + 8 = 17. Place it on 17!", successNote: "You placed 9 + 8 right onto 17!" },
      { id: "nl-1-2", prompt: "Float the lantern to 19 − 7!", lanternLabel: "19 − 7", ticks, targetIndex: 2, hint1: "Subtract 7 from 9 in the ones place.", hint2: "Two posts past 10.", hint3: "19 − 7 = 12. Place it on 12!", successNote: "You placed 19 − 7 right onto 12!" },
      { id: "nl-1-3", prompt: "Float the lantern to 10 + 5!", lanternLabel: "10 + 5", ticks, targetIndex: 5, hint1: "Start at 10 and hop 5 posts right.", hint2: "Right in the middle of 10 and 20.", hint3: "10 + 5 = 15. Place it on 15!", successNote: "You floated 10 + 5 right onto 15!" },
      { id: "nl-1-4", prompt: "Float the lantern to 13 + 6!", lanternLabel: "13 + 6", ticks, targetIndex: 9, hint1: "Add the ones: 3 + 6 = 9.", hint2: "Just 1 post before 20.", hint3: "13 + 6 = 19. Place it on 19!", successNote: "You placed 13 + 6 right onto 19!" },
    ];
  }
  if (grade === "2" || grade === "3") {
    const ticks = makeIntTicks(0, 3, 11); // 0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30
    return [
      { id: "nl-23-0", prompt: "Place the lantern for 3 × 4 on the skip-count line!", lanternLabel: "3 × 4", ticks, targetIndex: 4, hint1: "Count 4 hops of 3: 3, 6, 9, ...", hint2: "One post past 9.", hint3: "3 × 4 = 12. Place it on 12!", successNote: "You placed 3 × 4 right onto 12!" },
      { id: "nl-23-1", prompt: "Place the lantern for 3 × 7!", lanternLabel: "3 × 7", ticks, targetIndex: 7, hint1: "3 × 5 is 15, plus two more 3s.", hint2: "One post past 18.", hint3: "3 × 7 = 21. Place it on 21!", successNote: "You floated 3 × 7 right onto 21!" },
      { id: "nl-23-2", prompt: "Place the lantern for 30 − 12!", lanternLabel: "30 − 12", ticks, targetIndex: 6, hint1: "30 − 10 is 20, then minus 2 more.", hint2: "Halfway between 15 and 21.", hint3: "30 − 12 = 18. Place it on 18!", successNote: "You placed 30 − 12 right onto 18!" },
      { id: "nl-23-3", prompt: "Place the lantern for 3 × 9!", lanternLabel: "3 × 9", ticks, targetIndex: 9, hint1: "One jump of 3 less than 30!", hint2: "Just before 30.", hint3: "3 × 9 = 27. Place it on 27!", successNote: "You placed 3 × 9 right onto 27!" },
      { id: "nl-23-4", prompt: "Place the lantern for 15 + 9!", lanternLabel: "15 + 9", ticks, targetIndex: 8, hint1: "Start at 15 and take 3 hops of 3.", hint2: "Between 21 and 27.", hint3: "15 + 9 = 24. Place it on 24!", successNote: "You floated 15 + 9 right onto 24!" },
    ];
  }
  // Grades 4 & 5: Fraction number line (0 to 2 by quarters!)
  const fracTicks = [
    { value: 0, label: "0" },
    { value: 1, label: "¼" },
    { value: 2, label: "½" },
    { value: 3, label: "¾" },
    { value: 4, label: "1" },
    { value: 5, label: "1¼" },
    { value: 6, label: "1½" },
    { value: 7, label: "1¾" },
    { value: 8, label: "2" },
  ];
  return [
    { id: "nl-45-0", prompt: "Float the lantern to ¾ on the fraction line!", lanternLabel: "¾", ticks: fracTicks, targetIndex: 3, hint1: "Count 3 quarter-steps from 0.", hint2: "It is one quarter-step before 1.", hint3: "Place the lantern on ¾!", successNote: "You placed ¾ right on the fraction line!" },
    { id: "nl-45-1", prompt: "Float the lantern to ½ + ½!", lanternLabel: "½ + ½", ticks: fracTicks, targetIndex: 4, hint1: "Two halves make one whole!", hint2: "Halfway between 0 and 2.", hint3: "½ + ½ = 1. Place it on 1!", successNote: "You floated ½ + ½ right onto 1!" },
    { id: "nl-45-2", prompt: "Float the lantern to 3 ÷ 2!", lanternLabel: "3 ÷ 2", ticks: fracTicks, targetIndex: 6, hint1: "Sharing 3 rotlis onto 2 trays gives 1 whole and a half.", hint2: "Halfway between 1 and 2.", hint3: "3 ÷ 2 = 1½. Place it on 1½!", successNote: "You placed 3 ÷ 2 right onto 1½!" },
    { id: "nl-45-3", prompt: "Float the lantern to 1 + ¼!", lanternLabel: "1 + ¼", ticks: fracTicks, targetIndex: 5, hint1: "Start at 1 and hop one quarter-step right.", hint2: "Right after 1.", hint3: "1 + ¼ = 1¼. Place it on 1¼!", successNote: "You floated 1 + ¼ right onto 1¼!" },
    { id: "nl-45-4", prompt: "Float the lantern to 2 − ¼!", lanternLabel: "2 − ¼", ticks: fracTicks, targetIndex: 7, hint1: "Start at 2 and step back one quarter.", hint2: "Just before 2.", hint3: "2 − ¼ = 1¾. Place it on 1¾!", successNote: "You placed 2 − ¼ right onto 1¾!" },
  ];
}

/* ==================== 3. FIREFLY WORD CATCH (BUILD THE WORD) ==================== */
export interface FireflyWordRound {
  id: string;
  clue: string;
  emoji: string;
  word: string;
  parts: string[];
  distractors: string[];
  hint1: string;
  hint2: string;
  hint3: string;
}

export function generateFireflyWordRounds(grade: GradeId): FireflyWordRound[] {
  const bank: Record<GradeId, Omit<FireflyWordRound, "id">[]> = {
    K: [
      { clue: "Catch the letters to spell the bright sky star!", emoji: "☀️", word: "sun", parts: ["s", "u", "n"], distractors: ["m", "o"], hint1: "Listen to the first sound: sss-un.", hint2: "Start with s, then u, then n.", hint3: "Catch s, then u, then n to spell sun!" },
      { clue: "Catch the letters to spell this furry pet!", emoji: "🐱", word: "cat", parts: ["c", "a", "t"], distractors: ["b", "p"], hint1: "Starts with the /k/ sound: c-a-t.", hint2: "It has a short 'a' in the middle.", hint3: "Catch c, then a, then t to spell cat!" },
      { clue: "Catch the letters to spell what you wear on your head!", emoji: "👒", word: "hat", parts: ["h", "a", "t"], distractors: ["r", "n"], hint1: "Starts with h and rhymes with cat!", hint2: "Catch h, then a, then t.", hint3: "Spell h - a - t for hat!" },
      { clue: "Catch the letters to spell what holds warm milk!", emoji: "☕", word: "cup", parts: ["c", "u", "p"], distractors: ["d", "o"], hint1: "Starts with c and ends with p.", hint2: "The middle vowel is short u.", hint3: "Catch c, then u, then p for cup!" },
      { clue: "Catch the letters to spell the glowing moon's friend!", emoji: "🌙", word: "sky", parts: ["s", "k", "y"], distractors: ["t", "a"], hint1: "Starts with s, then k.", hint2: "Ends with the letter y.", hint3: "Catch s, then k, then y for sky!" },
    ],
    "1": [
      { clue: "Catch the parts to build a glowing night star!", emoji: "⭐", word: "star", parts: ["st", "a", "r"], distractors: ["pl", "m"], hint1: "Starts with the blend 'st'.", hint2: "Then catch a, then r.", hint3: "Catch st, a, r to build star!" },
      { clue: "Catch the parts to build a green jumper!", emoji: "🐸", word: "frog", parts: ["fr", "o", "g"], distractors: ["tr", "p"], hint1: "Starts with the blend 'fr'.", hint2: "The middle vowel is short o.", hint3: "Catch fr, o, g to build frog!" },
      { clue: "Catch the parts to build a floating boat!", emoji: "⛵", word: "ship", parts: ["sh", "i", "p"], distractors: ["ch", "a"], hint1: "Starts with the digraph 'sh'.", hint2: "Then i and p.", hint3: "Catch sh, i, p to build ship!" },
      { clue: "Catch the parts to build a tall leafy friend!", emoji: "🌳", word: "tree", parts: ["tr", "ee"], distractors: ["br", "oo", "s"], hint1: "Starts with the blend 'tr'.", hint2: "Ends with the long 'ee' team.", hint3: "Catch tr, then ee to build tree!" },
      { clue: "Catch the parts to build a bright moon!", emoji: "🌕", word: "moon", parts: ["m", "oo", "n"], distractors: ["s", "ee"], hint1: "Starts with m.", hint2: "Uses the 'oo' vowel team in the middle.", hint3: "Catch m, oo, n to build moon!" },
    ],
    "2": [
      { clue: "Build the word for warm morning light!", emoji: "🌅", word: "sunshine", parts: ["sun", "shine"], distractors: ["moon", "rain", "glow"], hint1: "It is a compound word starting with 'sun'.", hint2: "Put 'sun' and 'shine' together!", hint3: "Catch sun, then shine!" },
      { clue: "Build the colorful arc in the sky after rain!", emoji: "🌈", word: "rainbow", parts: ["rain", "bow"], distractors: ["cloud", "star", "drop"], hint1: "Starts with 'rain'.", hint2: "Add 'bow' to the end!", hint3: "Catch rain, then bow!" },
      { clue: "Build the glowing lamp on our street!", emoji: "🏮", word: "lantern", parts: ["lan", "tern"], distractors: ["can", "burn", "light"], hint1: "First syllable is 'lan'.", hint2: "Second syllable is 'tern'.", hint3: "Catch lan, then tern!" },
      { clue: "Build the tiny glowing meadow bug!", emoji: "✨", word: "firefly", parts: ["fire", "fly"], distractors: ["star", "bug", "glow"], hint1: "Starts with 'fire'.", hint2: "Ends with 'fly'.", hint3: "Catch fire, then fly!" },
      { clue: "Build the cozy place full of stories!", emoji: "📚", word: "bookshop", parts: ["book", "shop"], distractors: ["read", "room", "bag"], hint1: "First part is 'book'.", hint2: "Second part is 'shop'.", hint3: "Catch book, then shop!" },
    ],
    "3": [
      { clue: "Build a word meaning 'to play again'!", emoji: "🔁", word: "replay", parts: ["re", "play"], distractors: ["un", "pre", "work"], hint1: "The prefix 're-' means again.", hint2: "Join 're' with 'play'.", hint3: "Catch re, then play!" },
      { clue: "Build a word meaning 'full of joy'!", emoji: "😊", word: "joyful", parts: ["joy", "ful"], distractors: ["less", "sad", "ness"], hint1: "Start with the root word 'joy'.", hint2: "The suffix '-ful' means full of.", hint3: "Catch joy, then ful!" },
      { clue: "Build a word meaning 'not kind'!", emoji: "💛", word: "unkind", parts: ["un", "kind"], distractors: ["re", "pre", "help"], hint1: "The prefix 'un-' means not.", hint2: "Join 'un' with 'kind'.", hint3: "Catch un, then kind!" },
      { clue: "Build a word meaning 'to view before'!", emoji: "👀", word: "preview", parts: ["pre", "view"], distractors: ["re", "un", "look"], hint1: "The prefix 'pre-' means before.", hint2: "Join 'pre' with 'view'.", hint3: "Catch pre, then view!" },
      { clue: "Build a word meaning 'full of care'!", emoji: "🌿", word: "careful", parts: ["care", "ful"], distractors: ["less", "un", "fast"], hint1: "Start with the root 'care'.", hint2: "Add '-ful' to mean full of care.", hint3: "Catch care, then ful!" },
    ],
    "4": [
      { clue: "Build a word meaning 'cannot be seen' (not visible)!", emoji: "✨", word: "invisible", parts: ["in", "vis", "ible"], distractors: ["re", "aud"], hint1: "Starts with 'in-' (not) and 'vis' (see).", hint2: "Ends with '-ible'.", hint3: "Catch in, vis, ible for invisible!" },
      { clue: "Build a word meaning 'to carry across'!", emoji: "🚂", word: "transport", parts: ["trans", "port"], distractors: ["tele", "graph", "in"], hint1: "'trans-' means across, 'port' means carry.", hint2: "Join 'trans' and 'port'.", hint3: "Catch trans, then port!" },
      { clue: "Build a word meaning 'to write one's own life story'!", emoji: "📖", word: "biography", parts: ["bio", "graph", "y"], distractors: ["geo", "tele"], hint1: "'bio' means life, 'graph' means write.", hint2: "End with 'y'.", hint3: "Catch bio, graph, y for biography!" },
      { clue: "Build a word meaning 'far-away seeing tool'!", emoji: "🔭", word: "telescope", parts: ["tele", "scope"], distractors: ["micro", "phone", "bio"], hint1: "'tele' means far, 'scope' means look.", hint2: "Join 'tele' and 'scope'.", hint3: "Catch tele, then scope!" },
      { clue: "Build a word meaning 'without fear'!", emoji: "🦁", word: "fearless", parts: ["fear", "less"], distractors: ["ful", "un", "ness"], hint1: "Start with 'fear'.", hint2: "'-less' means without.", hint3: "Catch fear, then less!" },
    ],
    "5": [
      { clue: "Build a word meaning 'to build again'!", emoji: "🏗️", word: "reconstruct", parts: ["re", "con", "struct"], distractors: ["de", "port"], hint1: "'re-' = again, 'struct' = build.", hint2: "Join re + con + struct.", hint3: "Catch re, con, struct for reconstruct!" },
      { clue: "Build a word meaning 'instrument to see tiny things'!", emoji: "🔬", word: "microscope", parts: ["micro", "scope"], distractors: ["tele", "graph", "bio"], hint1: "'micro' means tiny, 'scope' means see.", hint2: "Join 'micro' and 'scope'.", hint3: "Catch micro, then scope!" },
      { clue: "Build a word meaning 'study of Earth'!", emoji: "🌍", word: "geology", parts: ["geo", "logy"], distractors: ["bio", "graph", "astro"], hint1: "'geo' = Earth, 'logy' = study of.", hint2: "Join 'geo' and 'logy'.", hint3: "Catch geo, then logy!" },
      { clue: "Build a word meaning 'happening every year'!", emoji: "📅", word: "annual", parts: ["ann", "u", "al"], distractors: ["cent", "bi"], hint1: "Root 'ann' means year.", hint2: "Join ann + u + al.", hint3: "Catch ann, u, al for annual!" },
      { clue: "Build a word meaning 'many shapes or angles'!", emoji: "🔷", word: "polygon", parts: ["poly", "gon"], distractors: ["mono", "scope", "tri"], hint1: "'poly' means many, 'gon' means angle.", hint2: "Join 'poly' and 'gon'.", hint3: "Catch poly, then gon!" },
    ],
  };

  return bank[grade].map((r, i) => ({ id: `ff-${grade}-${i}`, ...r }));
}

/* ==================== 4. BRIDGE BUILDER (PLACE PATTERN STONES) ==================== */
export interface BridgePatternRound {
  id: string;
  prompt: string;
  /** Bridge stones; null represents an empty gap the child must fill. */
  slots: (string | null)[];
  /** Expected stone label for each null gap, in left-to-right order. */
  answers: string[];
  /** Stone tray choices (includes all answers + gentle distractors). */
  tray: string[];
  hint1: string;
  hint2: string;
  hint3: string;
}

export function generateBridgePatternRounds(grade: GradeId): BridgePatternRound[] {
  if (grade === "K") {
    return [
      { id: "br-k-0", prompt: "Place the missing stone to finish the lantern pattern!", slots: ["🏮", "⭐", "🏮", "⭐", null], answers: ["🏮"], tray: ["🏮", "⭐", "🌙"], hint1: "Say the pattern out loud: lantern, star, lantern, star...", hint2: "After a star comes a lantern!", hint3: "Place 🏮 in the gap!" },
      { id: "br-k-1", prompt: "Complete the cheerful flower bridge!", slots: ["🌻", "🌻", "🌺", "🌻", "🌻", null], answers: ["🌺"], tray: ["🌺", "🌻", "🍀"], hint1: "Look at the group: two sunflowers, then one pink flower.", hint2: "After two sunflowers comes the pink flower!", hint3: "Place 🌺 in the gap!" },
      { id: "br-k-2", prompt: "Place the missing counting stone!", slots: ["1", "2", "3", "4", null], answers: ["5"], tray: ["5", "6", "2"], hint1: "Count forward by 1.", hint2: "What number comes right after 4?", hint3: "Place 5 in the gap!" },
      { id: "br-k-3", prompt: "Complete the night-sky pattern!", slots: ["🌙", "✨", "🌙", null, "🌙"], answers: ["✨"], tray: ["✨", "🌙", "☁️"], hint1: "Moon, sparkle, moon...", hint2: "Between two moons goes a sparkle!", hint3: "Place ✨ in the gap!" },
      { id: "br-k-4", prompt: "Place the missing stone to count by 2s!", slots: ["2", "4", "6", null], answers: ["8"], tray: ["8", "7", "10"], hint1: "Each stone jumps up by 2.", hint2: "6 + 2 equals...", hint3: "Place 8 in the gap!" },
    ];
  }
  if (grade === "1" || grade === "2") {
    return [
      { id: "br-12-0", prompt: "Place BOTH missing stones to count by 2s!", slots: ["2", "4", null, "8", null], answers: ["6", "10"], tray: ["6", "10", "5", "9"], hint1: "Each stone adds 2.", hint2: "4 + 2 = 6, and 8 + 2 = 10.", hint3: "Place 6 in the first gap and 10 in the second!" },
      { id: "br-12-1", prompt: "Place BOTH missing stones to count by 5s!", slots: ["5", "10", null, "20", null], answers: ["15", "25"], tray: ["15", "25", "12", "30"], hint1: "Skip count by 5!", hint2: "10 + 5 = 15, and 20 + 5 = 25.", hint3: "Place 15, then 25!" },
      { id: "br-12-2", prompt: "Finish the A-B-C shape bridge!", slots: ["🔶", "🟢", "🔵", "🔶", null, null], answers: ["🟢", "🔵"], tray: ["🟢", "🔵", "🔶", "⭐"], hint1: "The 3-stone group repeats: orange, green, blue.", hint2: "After orange comes green, then blue.", hint3: "Place 🟢, then 🔵!" },
      { id: "br-12-3", prompt: "Place BOTH stones counting down by 2s!", slots: ["14", "12", null, "8", null], answers: ["10", "6"], tray: ["10", "6", "11", "4"], hint1: "Each stone goes down by 2.", hint2: "12 − 2 = 10, and 8 − 2 = 6.", hint3: "Place 10, then 6!" },
      { id: "br-12-4", prompt: "Place BOTH missing stones counting by 10s!", slots: ["10", null, "30", "40", null], answers: ["20", "50"], tray: ["20", "50", "15", "60"], hint1: "Add 10 each step!", hint2: "Between 10 and 30 is 20. After 40 is 50.", hint3: "Place 20, then 50!" },
    ];
  }
  if (grade === "3") {
    return [
      { id: "br-3-0", prompt: "Place BOTH stones to follow the +4 rule!", slots: ["4", "8", null, "16", null], answers: ["12", "20"], tray: ["12", "20", "14", "18"], hint1: "Each stone adds 4.", hint2: "8 + 4 = 12, and 16 + 4 = 20.", hint3: "Place 12, then 20!" },
      { id: "br-3-1", prompt: "Place BOTH stones in the doubling bridge!", slots: ["2", "4", "8", null, null], answers: ["16", "32"], tray: ["16", "32", "12", "24"], hint1: "Each stone doubles the one before it!", hint2: "Double 8 is 16, and double 16 is 32.", hint3: "Place 16, then 32!" },
      { id: "br-3-2", prompt: "Place BOTH stones to follow the −5 rule!", slots: ["40", "35", null, "25", null], answers: ["30", "20"], tray: ["30", "20", "28", "15"], hint1: "Subtract 5 each step.", hint2: "35 − 5 = 30, and 25 − 5 = 20.", hint3: "Place 30, then 20!" },
      { id: "br-3-3", prompt: "Place BOTH stones to follow the +6 rule!", slots: ["6", "12", null, "24", null], answers: ["18", "30"], tray: ["18", "30", "16", "28"], hint1: "Skip count by 6!", hint2: "12 + 6 = 18, and 24 + 6 = 30.", hint3: "Place 18, then 30!" },
      { id: "br-3-4", prompt: "Place BOTH stones in the growing jump pattern (+1, +2, +3, +4)!", slots: ["1", "2", "4", null, null], answers: ["7", "11"], tray: ["7", "11", "6", "10"], hint1: "The jump grows by 1 each time: +1, +2, +3, +4.", hint2: "4 + 3 = 7, then 7 + 4 = 11.", hint3: "Place 7, then 11!" },
    ];
  }
  // Grades 4 & 5
  return [
    { id: "br-45-0", prompt: "Place BOTH stones: multiply by 2, then add 1!", slots: ["2", "5", "11", null, null], answers: ["23", "47"], tray: ["23", "47", "22", "45"], hint1: "Rule: (previous × 2) + 1.", hint2: "11 × 2 + 1 = 23, then 23 × 2 + 1 = 47.", hint3: "Place 23, then 47!" },
    { id: "br-45-1", prompt: "Place BOTH stones in the Fibonacci-style bridge!", slots: ["1", "2", "3", "5", null, null], answers: ["8", "13"], tray: ["8", "13", "7", "12"], hint1: "Add the two stones right before each gap!", hint2: "3 + 5 = 8, and 5 + 8 = 13.", hint3: "Place 8, then 13!" },
    { id: "br-45-2", prompt: "Place BOTH stones in the square-number bridge!", slots: ["1", "4", "9", null, null], answers: ["16", "25"], tray: ["16", "25", "14", "20"], hint1: "1×1, 2×2, 3×3...", hint2: "4 × 4 = 16, and 5 × 5 = 25.", hint3: "Place 16, then 25!" },
    { id: "br-45-3", prompt: "Place BOTH stones in the fraction-step bridge (+¼)!", slots: ["¼", "½", null, "1", null], answers: ["¾", "1¼"], tray: ["¾", "1¼", "⅔", "1½"], hint1: "Each stone adds one quarter (¼).", hint2: "½ + ¼ = ¾, and 1 + ¼ = 1¼.", hint3: "Place ¾, then 1¼!" },
    { id: "br-45-4", prompt: "Place BOTH stones in the halve-each-step bridge (÷ 2)!", slots: ["64", "32", null, "8", null], answers: ["16", "4"], tray: ["16", "4", "18", "2"], hint1: "Divide each stone by 2.", hint2: "32 ÷ 2 = 16, and 8 ÷ 2 = 4.", hint3: "Place 16, then 4!" },
  ];
}

/** Spoken Chirp 3 HD guidance & hint lines for the 4 rebuilt hands-on games. */
export const HANDSON_GAMES_SPOKEN = {
  rocketIntro: "Load glowing fuel pods into the rocket to match the target, then tap Ignite Rocket!",
  rocketLow: "Almost! The fuel tank needs a little more fuel.",
  rocketHigh: "Whoa, too much fuel! Tap a pod to take a little back.",
  rocketWin: "Three, two, one, blast off! You reached the next planet!",
  floatIntro: "Drag or tap the glowing lantern onto the right spot on the number line!",
  floatLow: "Try a bigger number to the right on the number line.",
  floatHigh: "Try a smaller number to the left on the number line.",
  floatWin: "Look at your lantern rise into the starry sky!",
  fireflyIntro: "Catch the moving fireflies in order to build the word in your jar!",
  fireflyMiss: "That firefly fluttered away! Look at the clue and try another glowing firefly.",
  fireflyWin: "You caught every firefly and lit up the word jar!",
  bridgeIntro: "Place the missing stepping stones to finish the pattern and guide your buddy across!",
  bridgeMiss: "One of the stones wobbled! Check where the pattern rule broke and swap it.",
  bridgeWin: "The bridge is lit! Your buddy hopped right across the lantern river!",
} as const;

export const HANDSON_GAMES_ALL_SPOKEN: string[] = Object.values(HANDSON_GAMES_SPOKEN);
