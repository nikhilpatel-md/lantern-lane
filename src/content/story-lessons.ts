/**
 * Lantern Lane v8: Conversational story framing and 3D character hosts
 * for every K-5 lesson (Khan Academy Kids style, original characters only).
 * 100% vegetarian/BAPS-friendly, zero family names, zero copyrighted characters.
 */
import type { Lesson, SubjectId } from "./lantern";

export type CharacterId = "dipa" | "milo" | "tara" | "pip";
export type PropKind = "lanterns" | "rotlis" | "blocks" | "stones";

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
    greeting: "Hi friend! I am Dipa. Tap Start to begin our next story together!",
  },
  milo: {
    id: "milo",
    name: "Milo",
    role: "Math Fox",
    emoji: "🦊",
    color: "#EB7E3A",
    greeting: "Hey there! I am Milo the Fox. Let's count, share rotlis, and solve math stories!",
  },
  tara: {
    id: "tara",
    name: "Tara",
    role: "Reading Owl",
    emoji: "🦉",
    color: "#7C5CB8",
    greeting: "Hoo-hoo! I am Tara the Owl. Come explore letters, words, and stories with me!",
  },
  pip: {
    id: "pip",
    name: "Pip",
    role: "Logic Turtle",
    emoji: "🐢",
    color: "#389968",
    greeting: "Hello! I am Pip the Turtle. Let's build bridges and crack fun patterns together!",
  },
};

export interface StoryFrame {
  host: CharacterId;
  propKind: PropKind;
  mission: string;
  introLine: string;
  demoCount: number;
}

/** Conversational spoken lines for the 3D characters (all rendered with Chirp 3 HD Sulafat). */
export const CONVERSATION_SPOKEN = {
  dipaGreet: CHARACTERS.dipa.greeting,
  miloGreet: CHARACTERS.milo.greeting,
  taraGreet: CHARACTERS.tara.greeting,
  pipGreet: CHARACTERS.pip.greeting,
  homePrompt: "Welcome back to Lantern Lane! Tap the big golden button to start your next 3D story!",
  yourTurn: "Now it is your turn! Try this one with me.",
  showAgain: "Sure! Watch closely as I show you one more time.",
  missGentle1: "Good try! Let's look at the 3D stage together.",
  missGentle2: "Ooh, almost! Look closely at the glowing clue with me.",
  missGentle3: "No worries! Let's work this one out together step by step.",
  tapCount: "Tap the glowing 3D objects to count them with me, then pick your answer!",
  storyMath: "Milo needs your help at the Rotli Bakery and lantern stand! Watch how it works first.",
  storyReading: "Tara is lighting up the Story Bookshop signs! Let's look at the big idea together.",
  storyLogic: "Pip is building the glowing Lantern Bridge! Watch the pattern with me first.",
  storyDone: "Woohoo! We finished the story together! All your friends are cheering for you!",
} as const;

export const CONVERSATION_ALL_SPOKEN: string[] = Object.values(CONVERSATION_SPOKEN);

export function hostForSubject(subject: SubjectId): CharacterId {
  if (subject === "math") return "milo";
  if (subject === "reading") return "tara";
  return "pip";
}

export function storyFrameForLesson(lesson: Lesson): StoryFrame {
  const host = hostForSubject(lesson.subject);
  const titleLower = lesson.title.toLowerCase();

  if (lesson.subject === "math") {
    const isRotli =
      titleLower.includes("mult") ||
      titleLower.includes("div") ||
      titleLower.includes("fraction") ||
      titleLower.includes("decimal");
    return {
      host,
      propKind: isRotli ? "rotlis" : "lanterns",
      mission: isRotli
        ? "Help Milo share warm rotlis at the bakery!"
        : "Help Milo light the glowing festival lanterns!",
      introLine: CONVERSATION_SPOKEN.storyMath,
      demoCount: lesson.grade === "K" ? 6 : lesson.grade === "1" ? 8 : 6,
    };
  }

  if (lesson.subject === "reading") {
    return {
      host,
      propKind: "blocks",
      mission: "Help Tara light up the Story Bookshop!",
      introLine: CONVERSATION_SPOKEN.storyReading,
      demoCount: 4,
    };
  }

  return {
    host,
    propKind: "stones",
    mission: "Help Pip finish the glowing Lantern Bridge!",
    introLine: CONVERSATION_SPOKEN.storyLogic,
    demoCount: 5,
  };
}
