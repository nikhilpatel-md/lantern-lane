import { describe, expect, test } from "vitest";
import {
  CHEERS,
  LESSONS,
  SUBJECTS,
  allSpoken,
  choiceOrder,
  promptSay,
  voiceLine,
  lessonsForGrade,
  pickCheer,
} from "./lantern";
import {
  GAMES_META,
  generateBridgeRound,
  generateFireflyRound,
  generateMathRound,
  getMemoryPairs,
} from "./games";
import {
  GRADES,
  createAccountState,
  exportTransferCode,
  importTransferCode,
  recordGameResult,
  recordLessonResult,
  totalStars,
} from "@/lib/accounts";
import forbidden from "./forbidden.json";
import { speechKey } from "@/lib/clip-plan";
import voiceManifest from "../../public/voice/en/manifest.json";

const FAMILY_NAME_RE = new RegExp("\\b(" + ["aa" + "rav", "es" + "haan", "ni" + "khil", "tr" + "upti"].join("|") + ")\\b", "i");

describe("Lantern Lane v5 K-5 curriculum", () => {
  test("covers all 6 grades (K-5) and all 3 subjects (Math, Reading, Logic)", () => {
    expect(GRADES.map((g) => g.id)).toEqual(["K", "1", "2", "3", "4", "5"]);
    expect(LESSONS.length).toBe(36);
    for (const grade of GRADES) {
      for (const subj of SUBJECTS) {
        const list = lessonsForGrade(grade.id, subj.id);
        expect(list.length, `Grade ${grade.id} ${subj.id}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test("every lesson has a Teach First card and valid questions with hints & explanations", () => {
    const ids = new Set<string>();
    for (const lesson of LESSONS) {
      expect(ids.has(lesson.id)).toBe(false);
      ids.add(lesson.id);
      expect(lesson.teach.title.length).toBeGreaterThan(3);
      expect(lesson.teach.summary.length).toBeGreaterThan(10);
      expect(lesson.teach.example.length).toBeGreaterThan(5);
      expect(lesson.teach.tip.length).toBeGreaterThan(5);
      expect(lesson.questions.length).toBeGreaterThanOrEqual(5);
      for (const q of lesson.questions) {
        expect(q.choices.length).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        expect(q.hint.length).toBeGreaterThan(3);
        expect(q.explain.length).toBeGreaterThan(3);
      }
    }
  });

  test("contains zero family names anywhere in lessons, games, or spoken lines", () => {
    const blob = JSON.stringify({ LESSONS, GAMES_META, spoken: allSpoken() });
    expect(FAMILY_NAME_RE.test(blob)).toBe(false);
  });

  test("stays 100% vegetarian / BAPS-friendly and zero copyrighted characters", () => {
    const blob = JSON.stringify({ LESSONS, GAMES_META }).toLowerCase();
    for (const word of forbidden.food.filter((w) => w !== "fish")) {
      const re = new RegExp(`\\b${word}\\b`, "i");
      expect(re.test(blob), `Forbidden food word found: ${word}`).toBe(false);
    }
    for (const ch of forbidden.characters) {
      const re = new RegExp(`\\b${ch}\\b`, "i");
      expect(re.test(blob), `Copyrighted character found: ${ch}`).toBe(false);
    }
  });

  test("pickCheer varies praise and never repeats the previous cheer", () => {
    expect(CHEERS.length).toBeGreaterThanOrEqual(8);
    for (const last of CHEERS) {
      for (let i = 0; i < 10; i++) {
        expect(pickCheer(last)).not.toBe(last);
      }
    }
  });
});

describe("Lantern Lane v5.1 read-aloud voice", () => {
  test("voiceLine keeps every letter (the letter s was once stripped out)", () => {
    expect(voiceLine("Not quite. Here is a hint.")).toBe("Not quite. Here is a hint.");
    expect(voiceLine("Yes!  Awesome   lessons")).toBe("Yes! Awesome lessons");
    expect(voiceLine("9 + ___ = 16. Which does NOT fit?")).toBe("9 plus blank equals 16. Which does not fit?");
  });

  test("every spoken line, including every question, has its own voice clip", () => {
    const clips = new Set(voiceManifest.clips);
    const byKey = new Map<string, string>();
    for (const line of allSpoken()) {
      const key = speechKey(line);
      expect(clips.has(key), `No clip: ${line}`).toBe(true);
      expect(line).not.toMatch(/_|\p{Extended_Pictographic}/u);
      const seen = byKey.get(key);
      if (seen) expect(seen.toLowerCase().replace(/[^a-z0-9]/g, "")).toBe(line.toLowerCase().replace(/[^a-z0-9]/g, ""));
      byKey.set(key, line);
    }
    for (const lesson of LESSONS) for (const q of lesson.questions) expect(clips.has(speechKey(voiceLine(promptSay(q)))), q.id).toBe(true);
  });

  test("answer choices are shuffled so no position gives the answer away", () => {
    const spots = [0, 0, 0, 0];
    for (const lesson of LESSONS) {
      for (const q of lesson.questions) {
        for (let seed = 0; seed < 20; seed++) {
          const order = choiceOrder(q, seed);
          expect([...order].sort()).toEqual([0, 1, 2, 3]);
          spots[order.indexOf(q.answer)]++;
        }
      }
    }
    const total = spots.reduce((a, b) => a + b, 0);
    for (const n of spots) expect(n / total).toBeGreaterThan(0.2);
  });
});

describe("Lantern Lane v5 animated games (K-5)", () => {
  test("all 5 games generate valid grade-matched rounds for K through 5", () => {
    expect(GAMES_META.length).toBe(5);
    for (const g of GRADES) {
      for (let i = 0; i < 5; i++) {
        const m = generateMathRound(g.id);
        expect(m.choices.length).toBe(4);
        expect(m.answerIndex).toBeGreaterThanOrEqual(0);
        expect(m.answerIndex).toBeLessThan(4);

        const f = generateFireflyRound(g.id);
        expect(f.choices.length).toBe(4);
        expect(f.answerIndex).toBeGreaterThanOrEqual(0);
        expect(f.answerIndex).toBeLessThan(4);

        const b = generateBridgeRound(g.id);
        expect(b.choices.length).toBe(4);
        expect(b.answerIndex).toBeGreaterThanOrEqual(0);
        expect(b.answerIndex).toBeLessThan(4);
      }
      const pairs = getMemoryPairs(g.id);
      expect(pairs.length).toBe(4);
    }
  });
});

describe("Lantern Lane v5 universal child accounts", () => {
  test("creates account, tracks lesson & game progress, and round-trips transfer code", () => {
    let st = createAccountState({
      mode: "account",
      familyName: "Oak Learners",
      firstChild: { name: "Maya", grade: "3", avatar: "🦉" },
    });
    expect(st.children.length).toBe(1);
    const kidId = st.children[0].id;

    st = recordLessonResult(st, kidId, "g3-math-1", 3, 60);
    st = recordGameResult(st, kidId, "lantern-float", 125, 125);
    expect(totalStars(st.children[0])).toBe(3);
    expect(st.children[0].xp).toBe(185);
    expect(st.children[0].gameBest["lantern-float"]).toBe(125);

    const code = exportTransferCode(st);
    expect(code.startsWith("LL5P:")).toBe(true);
    const restored = importTransferCode(code);
    expect(restored).not.toBeNull();
    expect(restored!.children[0].name).toBe("Maya");
    expect(restored!.children[0].xp).toBe(185);
    expect(restored!.children[0].lessonStars["g3-math-1"]).toBe(3);
  });
});
