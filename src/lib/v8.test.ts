import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { allSpoken, LESSONS, lessonById } from "@/content/lantern";
import {
  activityForQuestion,
  CHARACTERS,
  CONVERSATION_ALL_SPOKEN,
  COUNT_WORDS,
  storyFrameForLesson,
} from "@/content/story-lessons";

describe("Lantern Lane v8.1 hands-on 3D conversational stories", () => {
  test("all 4 original 3D characters exist with warm greetings", () => {
    expect(Object.keys(CHARACTERS).sort()).toEqual(["dipa", "milo", "pip", "tara"]);
    for (const c of Object.values(CHARACTERS)) {
      expect(c.greeting.length).toBeGreaterThan(10);
    }
  });

  test("all 36 lessons have story frames with matching props and demo animations", () => {
    expect(LESSONS.length).toBe(36);
    for (const lesson of LESSONS) {
      const frame = storyFrameForLesson(lesson);
      expect(["milo", "tara", "pip"]).toContain(frame.host);
      expect(frame.shortTeachLine.length).toBeLessThanOrEqual(160);
      expect(["count", "add", "takeaway", "share", "pattern"]).toContain(frame.demoAnimation);
    }
  });

  test("K-Math-1 uses story-matched 3D props and direct tap-count interactions", () => {
    const kMath1 = lessonById("k-math-1")!;
    const frame = storyFrameForLesson(kMath1);
    expect(frame.propKind).toBe("diyas");
    expect(frame.demoAnimation).toBe("add");

    const acts = kMath1.questions.map((q) => activityForQuestion(kMath1, q));
    expect(acts.map((a) => a.mode)).toEqual(["tap-count", "tap-count", "tap-count", "tap-count", "tap-count"]);
    expect(acts.map((a) => a.propKind)).toEqual(["diyas", "lanterns", "mangoes", "ladoos", "stars"]);
  });

  test("all 180 questions map to hands-on 3D or tactile manipulative modes", () => {
    const validModes = new Set(["tap-count", "build-count", "tens-ones", "clock-dial", "place-prop"]);
    let totalQ = 0;
    for (const lesson of LESSONS) {
      for (const q of lesson.questions) {
        totalQ++;
        const act = activityForQuestion(lesson, q);
        expect(validModes.has(act.mode)).toBe(true);
        expect(act.shortPrompt.length).toBeGreaterThan(0);
      }
    }
    expect(totalQ).toBe(180);
  });

  test("the whole question stays on screen, never cut to its first sentence", () => {
    for (const lesson of LESSONS) {
      const young = lesson.grade === "K" || lesson.grade === "1";
      for (const q of lesson.questions) {
        const act = activityForQuestion(lesson, q);
        if (young && (act.mode === "tap-count" || act.mode === "clock-dial")) continue; // own action lines
        expect(act.shortPrompt, q.prompt).toBe(q.prompt.replace(/\s+/g, " ").trim());
      }
    }
  });

  test("all conversational lines and counting numbers 1..12 are in allSpoken()", () => {
    const spoken = new Set(allSpoken());
    expect(COUNT_WORDS.length).toBe(12);
    for (const line of CONVERSATION_ALL_SPOKEN) {
      expect(spoken.has(line)).toBe(true);
    }
  });

  test("StoryLessonPlayer never uses red/rose error highlights on wrong answers", () => {
    const src = readFileSync(
      path.resolve(process.cwd(), "src/components/StoryLessonPlayer.tsx"),
      "utf8",
    );
    expect(src).not.toMatch(/bg-rose-|border-rose-|text-rose-|bg-red-|border-red-|text-red-/);
  });
});
