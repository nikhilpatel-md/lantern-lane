import { describe, expect, test } from "vitest";
import { LESSON_BONUS, starsForFirstTry, xpForQuestion } from "./rewards";
import { createAccountState, exportTransferCode, importTransferCode, recordLessonResult } from "./accounts";
import { hintForMiss } from "./hints";
import { lessonById } from "@/content/lantern";

describe("v5.2 honest rewards", () => {
  test("XP per question drops with misses", () => {
    expect(xpForQuestion(0)).toBe(10);
    expect(xpForQuestion(1)).toBe(6);
    expect(xpForQuestion(2)).toBe(6);
    expect(xpForQuestion(3)).toBe(2);
  });
  test("a perfect 5-question lesson pays 70, more than a perfect 5-question game (50)", () => {
    expect(5 * xpForQuestion(0) + LESSON_BONUS).toBe(70);
    expect(5 * xpForQuestion(0)).toBe(50);
  });
  test("guessing every question pays clearly less", () => {
    expect(5 * xpForQuestion(3) + LESSON_BONUS).toBe(30);
  });
  test("stars use first-try answers", () => {
    expect(starsForFirstTry(5, 5)).toBe(3);
    expect(starsForFirstTry(4, 5)).toBe(3);
    expect(starsForFirstTry(3, 5)).toBe(2);
    expect(starsForFirstTry(2, 5)).toBe(1);
    expect(starsForFirstTry(0, 5)).toBe(1);
  });
  test("hints deepen", () => {
    const q = lessonById("g3-math-1")!.questions[0];
    expect(hintForMiss(q, 1).text).toContain("Count the trays");
    expect(hintForMiss(q, 2).text).toBe("5 trays make 30, and 2 more trays make 12.");
    expect(hintForMiss(q, 3).text).toBe(q.explain);
  });
  test("transfer code hides the child's name, old codes still load", () => {
    const st = createAccountState({ mode: "device", firstChild: { name: "Maya", grade: "3" } });
    const code = exportTransferCode(st);
    expect(code.startsWith("LL5P:")).toBe(true);
    const decoded = Buffer.from(code.slice(5), "base64").toString("utf8");
    expect(decoded).not.toContain("Maya");
    expect(importTransferCode(code)!.children[0].name).toBe("Maya");
    const old = "LL5:" + Buffer.from(JSON.stringify(st), "utf8").toString("base64");
    expect(importTransferCode(old)!.children[0].name).toBe("Maya");
  });
  test("days on the lane never reset after a gap", () => {
    let st = createAccountState({ mode: "device", firstChild: { name: "Maya", grade: "3" } });
    const id = st.children[0].id;
    st = recordLessonResult(st, id, "g3-math-1", 3, 70);
    st = { ...st, children: [{ ...st.children[0], streak: 4, lastActiveDay: "2020-01-01" }] };
    st = recordLessonResult(st, id, "g3-math-1", 2, 50);
    expect(st.children[0].streak).toBe(5);
  });
});
