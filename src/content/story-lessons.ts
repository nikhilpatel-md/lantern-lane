/**
 * Lantern Lane v8: Conversational story framing, 3D character hosts,
 * story-matched 3D props, and hands-on 3D/tactile activities for all 36 K-5 lessons.
 * 100% vegetarian/BAPS-friendly, zero family names, zero copyrighted characters.
 */
import type { Lesson, Question, SubjectId } from "./lantern";

export type CharacterId = "dipa" | "milo" | "tara" | "pip";

export type PropKind =
  | "diyas"
  | "lanterns"
  | "rotlis"
  | "mangoes"
  | "ladoos"
  | "lotus"
  | "stars"
  | "blocks"
  | "stones";

export type DemoAnimation = "count" | "add" | "takeaway" | "share" | "pattern";

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  role: string;
  emoji: string;
  color: string;
  greeting: string;
}

export const CHARACTERS: Record<CharacterId, CharacterInfo> = {
  dipa: {
    id: "dipa",
    name: "Dipa",
    role: "Lantern Guide",
    emoji: "🏮",
    color: "#F5B83D",
    greeting: "Hi friend! I am Dipa. Tap Start for our next 3D story!",
  },
  milo: {
    id: "milo",
    name: "Milo",
    role: "Math Fox",
    emoji: "🦊",
    color: "#EB7E3A",
    greeting: "Hey! I am Milo. Let's light diyas, share rotlis, and play with numbers!",
  },
  tara: {
    id: "tara",
    name: "Tara",
    role: "Reading Owl",
    emoji: "🦉",
    color: "#7C5CB8",
    greeting: "Hoo-hoo! I am Tara. Let's play with letters, words, and stories!",
  },
  pip: {
    id: "pip",
    name: "Pip",
    role: "Logic Turtle",
    emoji: "🐢",
    color: "#389968",
    greeting: "Hello! I am Pip. Let's build glowing bridges and crack patterns!",
  },
};

export interface StoryFrame {
  host: CharacterId;
  propKind: PropKind;
  mission: string;
  introLine: string;
  shortTeachLine: string;
  demoAnimation: DemoAnimation;
  demoGroupA: number;
  demoGroupB: number;
  demoCount: number;
}

export const COUNT_WORDS = [
  "1!",
  "2!",
  "3!",
  "4!",
  "5!",
  "6!",
  "7!",
  "8!",
  "9!",
  "10!",
  "11!",
  "12!",
] as const;

/** Conversational spoken lines for the 3D characters (all rendered with Chirp 3 HD Sulafat). */
export const CONVERSATION_SPOKEN = {
  dipaGreet: CHARACTERS.dipa.greeting,
  miloGreet: CHARACTERS.milo.greeting,
  taraGreet: CHARACTERS.tara.greeting,
  pipGreet: CHARACTERS.pip.greeting,
  homePrompt: "Welcome back to Lantern Lane! Tap the big golden button to start your next 3D story!",
  yourTurn: "Now it is your turn! Try it on the stage.",
  showAgain: "Sure! Watch closely as I show you again.",
  missGentle1: "Ooh, almost! Let's look at the glowing props together.",
  missGentle2: "Good try! Watch me highlight the clue, then try again.",
  missGentle3: "No worries! Let's count it out together.",
  tapEachToCount: "Tap each one on the stage to light and count it, then tap Done!",
  fillEmptySpots: "Tap the glowing spots to fill the frame, then tap Done!",
  buildOnTray: "Tap to put the right number on the tray, then tap Done!",
  buildTensOnes: "Use tens lanterns and ones diyas to build the number, then tap Done!",
  setClock: "Turn the clock hand to match the time, then tap Done!",
  placeInSlot: "Pick a piece from the tray to place in the glowing spot, then tap Done!",
  needOneFirst: "Try tapping a piece first, then tap Done!",
  storyMathDiyas: "Watch! 3 diyas and 2 more slide together to make 5 diyas!",
  storyMathRotlis: "Watch me share warm rotlis onto the brass trays!",
  storyMathTakeaway: "Watch closely as we count how many stay on the stage!",
  storyReading: "Watch Tara light up the wooden letter blocks!",
  storyLogic: "Watch Pip place the glowing bridge stones in order!",
  storyDone: "Woohoo! You lit the lantern! All your friends are cheering for you!",
} as const;

export const CONVERSATION_ALL_SPOKEN: string[] = [
  ...Object.values(CONVERSATION_SPOKEN),
  ...COUNT_WORDS,
];

export function hostForSubject(subject: SubjectId): CharacterId {
  if (subject === "math") return "milo";
  if (subject === "reading") return "tara";
  return "pip";
}

/** Detect the best matching 3D prop for a specific question or lesson text. */
export function propKindFromText(text: string, fallback: PropKind): PropKind {
  const t = text.toLowerCase();
  if (t.includes("diya") || text.includes("🪔")) return "diyas";
  if (t.includes("mango") || text.includes("🥭")) return "mangoes";
  if (t.includes("ladoo") || text.includes("🟠")) return "ladoos";
  if (t.includes("lotus") || text.includes("🪷")) return "lotus";
  if (t.includes("star") || text.includes("⭐")) return "stars";
  if (t.includes("lantern") || text.includes("🏮")) return "lanterns";
  if (t.includes("rotli") || t.includes("fraction") || t.includes("pizza") || t.includes("pie") || t.includes("tray") || t.includes("plate")) {
    return "rotlis";
  }
  return fallback;
}

export function propEmoji(kind: PropKind): string {
  switch (kind) {
    case "diyas": return "🪔";
    case "lanterns": return "🏮";
    case "rotlis": return "🫓";
    case "mangoes": return "🥭";
    case "ladoos": return "🟠";
    case "lotus": return "🪷";
    case "stars": return "⭐";
    case "blocks": return "🔤";
    case "stones": return "💎";
  }
}

export function propLabel(kind: PropKind, plural = true): string {
  switch (kind) {
    case "diyas": return plural ? "diyas" : "diya";
    case "lanterns": return plural ? "lanterns" : "lantern";
    case "rotlis": return plural ? "rotlis" : "rotli";
    case "mangoes": return plural ? "mangoes" : "mango";
    case "ladoos": return plural ? "ladoos" : "ladoo";
    case "lotus": return plural ? "lotus flowers" : "lotus";
    case "stars": return plural ? "stars" : "star";
    case "blocks": return plural ? "blocks" : "block";
    case "stones": return plural ? "stones" : "stone";
  }
}

export function storyFrameForLesson(lesson: Lesson): StoryFrame {
  const host = hostForSubject(lesson.subject);
  const titleLower = lesson.title.toLowerCase();
  const teachBlob = `${lesson.title} ${lesson.teach.title} ${lesson.teach.example} ${lesson.teach.summary}`;

  if (lesson.subject === "math") {
    const isRotli =
      titleLower.includes("mult") ||
      titleLower.includes("div") ||
      titleLower.includes("fraction") ||
      titleLower.includes("decimal") ||
      teachBlob.toLowerCase().includes("rotli");

    if (isRotli) {
      return {
        host,
        propKind: "rotlis",
        mission: "Share warm rotlis with Milo!",
        introLine: CONVERSATION_SPOKEN.storyMathRotlis,
        shortTeachLine: shortLine(lesson.teach.example, "Watch Milo share rotlis onto trays!"),
        demoAnimation: "share",
        demoGroupA: 3,
        demoGroupB: 3,
        demoCount: 6,
      };
    }

    const propKind = propKindFromText(teachBlob, "diyas");
    const isTakeaway = titleLower.includes("subtract") || teachBlob.toLowerCase().includes("take away");
    return {
      host,
      propKind,
      mission: propKind === "diyas" ? "Light festival diyas with Milo!" : "Count glowing lanterns with Milo!",
      introLine: isTakeaway ? CONVERSATION_SPOKEN.storyMathTakeaway : CONVERSATION_SPOKEN.storyMathDiyas,
      shortTeachLine: shortLine(lesson.teach.example, "3 diyas + 2 more = 5 diyas!"),
      demoAnimation: isTakeaway ? "takeaway" : "add",
      demoGroupA: isTakeaway ? 5 : 3,
      demoGroupB: 2,
      demoCount: 5,
    };
  }

  if (lesson.subject === "reading") {
    return {
      host,
      propKind: "blocks",
      mission: "Build story words with Tara!",
      introLine: CONVERSATION_SPOKEN.storyReading,
      shortTeachLine: shortLine(lesson.teach.example, "Watch Tara light up the word blocks!"),
      demoAnimation: "pattern",
      demoGroupA: 4,
      demoGroupB: 1,
      demoCount: 5,
    };
  }

  return {
    host,
    propKind: "stones",
    mission: "Build the glowing bridge with Pip!",
    introLine: CONVERSATION_SPOKEN.storyLogic,
    shortTeachLine: shortLine(lesson.teach.example, "Watch Pip complete the glowing bridge!"),
    demoAnimation: "pattern",
    demoGroupA: 4,
    demoGroupB: 1,
    demoCount: 5,
  };
}

/** Keeps speech-bubble text short and kid-friendly (one short line). */
export function shortLine(text: string, fallback: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return fallback;
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  if (firstSentence.length <= 72) return firstSentence;
  return firstSentence.slice(0, 69).trimEnd() + "...";
}

/**
 * Hands-on activity model for every question across all 36 lessons.
 * Zero multiple-choice number quizzes: children tap 3D props, build numbers
 * with tens & ones, spin a clock dial, or place chunky manipulative tiles into a glowing slot.
 */
export type ActivityMode =
  | "tap-count"     // Tap 3D props on stage to light/count them (or fill empty 10-frame slots)
  | "build-count"   // Add/remove 3D props onto the stage tray to reach target (1..12)
  | "tens-ones"     // Build a 2-digit number (13..99) using 3D +10 lantern bundles & +1 diyas
  | "clock-dial"    // Turn the interactive clock hand to set the matching hour
  | "place-prop";   // Place a chunky 3D-styled manipulative piece into the glowing slot

export interface QuestionActivity {
  mode: ActivityMode;
  propKind: PropKind;
  /** Short 1-line character prompt for the speech bubble (especially concise for K-1). */
  shortPrompt: string;
  /** Spoken helper cue when needed. */
  actionCue: string;
  /** Target numeric answer for tap-count / build-count / tens-ones / clock-dial. */
  targetNumber?: number;
  /** How many 3D objects sit on the stage initially. */
  stageCount: number;
  /** For tenframe fill-to-10 or takeaway: how many are already pre-lit or dimmed off. */
  preLitCount?: number;
  goneCount?: number;
  /** Group split for visual addition on the 3D stage. */
  groupA?: number;
  groupB?: number;
  /** Whether the child taps existing props to light them vs adds props to a tray. */
  submode?: "light-all" | "fill-to-10" | "add-groups" | "count-left";
  /** For clock-dial: the hour shown on the story clock (1..12). */
  clockHour?: number;
  /** True for grade 4-5 lessons that use the simpler tactile slot-placement interaction. */
  simplerSlotFallback?: boolean;
}

function parseWholeNumber(text: string): number | null {
  const m = text.trim().match(/^(\d+)$/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) ? n : null;
}

function parseOClockHour(text: string): number | null {
  const m = text.trim().match(/^(\d{1,2})\s*o['’]?clock$/i);
  if (!m) return null;
  const h = Number(m[1]);
  return h >= 1 && h <= 12 ? h : null;
}

export function activityForQuestion(lesson: Lesson, q: Question): QuestionActivity {
  const frame = storyFrameForLesson(lesson);
  const visual = q.visual;
  const ansText = q.choices[q.answer]?.text ?? "";
  const ansNum = parseWholeNumber(ansText);
  const emojiHint =
    visual && "emoji" in visual && typeof visual.emoji === "string" ? visual.emoji : "";
  const propKind = propKindFromText(`${q.prompt} ${emojiHint}`, frame.propKind);
  const isYoung = lesson.grade === "K" || lesson.grade === "1";

  // 1. Ten-frame counting or fill-to-10
  if (visual?.kind === "tenframe" && ansNum !== null) {
    const isFillTo10 = ansNum === 10 - visual.filled && visual.filled !== ansNum;
    if (isFillTo10) {
      return {
        mode: "tap-count",
        submode: "fill-to-10",
        propKind,
        shortPrompt: isYoung ? `Add ${propLabel(propKind)} to make 10!` : shortLine(q.prompt, `Add ${propLabel(propKind)} to make 10!`),
        actionCue: CONVERSATION_SPOKEN.fillEmptySpots,
        targetNumber: ansNum,
        stageCount: 10,
        preLitCount: visual.filled,
      };
    }
    return {
      mode: "tap-count",
      submode: "light-all",
      propKind,
      shortPrompt: isYoung ? `Tap each ${propLabel(propKind, false)} to count!` : shortLine(q.prompt, `Tap each ${propLabel(propKind, false)} to count!`),
      actionCue: CONVERSATION_SPOKEN.tapEachToCount,
      targetNumber: ansNum,
      stageCount: Math.max(1, Math.min(12, visual.filled)),
    };
  }

  // 2. Addition of two groups on the 3D stage (when total <= 12)
  if (visual?.kind === "add" && ansNum !== null && ansNum >= 1 && ansNum <= 12) {
    return {
      mode: "tap-count",
      submode: "add-groups",
      propKind,
      shortPrompt: isYoung
        ? `${visual.a} + ${visual.b} ${propLabel(propKind)}! Tap each to count!`
        : shortLine(q.prompt, `Count all the ${propLabel(propKind)} together!`),
      actionCue: CONVERSATION_SPOKEN.tapEachToCount,
      targetNumber: ansNum,
      stageCount: Math.min(12, visual.a + visual.b),
      groupA: visual.a,
      groupB: visual.b,
    };
  }

  // 3. Take-away / subtraction on the 3D stage (when total <= 12)
  if (visual?.kind === "takeaway" && ansNum !== null && ansNum >= 1 && ansNum <= 12) {
    return {
      mode: "tap-count",
      submode: "count-left",
      propKind,
      shortPrompt: isYoung
        ? `${visual.gone} shared! Tap the ${propLabel(propKind)} left!`
        : shortLine(q.prompt, `Tap the ${propLabel(propKind)} that stay!`),
      actionCue: CONVERSATION_SPOKEN.tapEachToCount,
      targetNumber: ansNum,
      stageCount: Math.min(12, visual.total),
      goneCount: visual.gone,
    };
  }

  // 4. Interactive Clock Dial (telling time to the hour)
  const clockHour = visual?.kind === "clock" ? visual.hour : parseOClockHour(ansText);
  if (clockHour !== null && parseOClockHour(ansText) !== null) {
    return {
      mode: "clock-dial",
      propKind: "lanterns",
      shortPrompt: isYoung ? "Set Milo's clock to match!" : shortLine(q.prompt, "Set the clock hand to match!"),
      actionCue: CONVERSATION_SPOKEN.setClock,
      targetNumber: clockHour,
      clockHour,
      stageCount: 4,
    };
  }

  // 5. Small whole-number math/logic answers (1..12) -> Build on the 3D Tray / Scale!
  if (
    ansNum !== null &&
    ansNum >= 1 &&
    ansNum <= 12 &&
    (lesson.subject === "math" || lesson.subject === "logic")
  ) {
    return {
      mode: "build-count",
      propKind: lesson.subject === "logic" ? "stones" : propKind,
      shortPrompt: shortLine(q.prompt, `Put the right number of ${propLabel(propKind)} on the tray!`),
      actionCue: CONVERSATION_SPOKEN.buildOnTray,
      targetNumber: ansNum,
      stageCount: 0,
    };
  }

  // 6. Two-digit whole-number math/logic answers (13..99) -> 3D Tens & Ones Builder!
  if (
    ansNum !== null &&
    ansNum >= 13 &&
    ansNum <= 99 &&
    (lesson.subject === "math" || lesson.subject === "logic")
  ) {
    return {
      mode: "tens-ones",
      propKind: "diyas",
      shortPrompt: shortLine(q.prompt, "Build the number with 10s lanterns and 1s diyas!"),
      actionCue: CONVERSATION_SPOKEN.buildTensOnes,
      targetNumber: ansNum,
      stageCount: 0,
    };
  }

  // 7. Everything else (reading, phonics, patterns, analogies, matrices, fractions/decimals, large G4-5 numbers)
  // -> Tactile Manipulative Slot Placement (wooden blocks / glowing bridge stones / word tiles into a glowing slot)
  const isGrade45 = lesson.grade === "4" || lesson.grade === "5";
  return {
    mode: "place-prop",
    propKind,
    shortPrompt: isYoung ? shortLine(q.prompt, "Place the right piece in the glowing spot!") : shortLine(q.prompt, q.prompt),
    actionCue: CONVERSATION_SPOKEN.placeInSlot,
    stageCount: visual?.kind === "pattern" ? Math.min(6, Math.max(3, visual.items.length)) : 5,
    simplerSlotFallback: isGrade45,
  };
}
