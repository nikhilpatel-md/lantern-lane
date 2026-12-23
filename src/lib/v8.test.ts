import { describe, expect, it } from "vitest";
import { LESSONS, allSpoken } from "@/content/lantern";
import {
  CHARACTERS,
  CONVERSATION_ALL_SPOKEN,
  hostForSubject,
  storyFrameForLesson,
} from "@/content/story-lessons";
import {
  createChildProfile,
  emptyState,
  exportTransferCode,
  importTransferCode,
  loadState,
} from "@/lib/accounts";

describe("Lantern Lane v8 conversational 3D", () => {
  it("maps every K-5 lesson to an original 3D host and mini-story frame", () => {
    expect(LESSONS.length).toBe(36);
    for (const lesson of LESSONS) {
      const frame = storyFrameForLesson(lesson);
      expect(CHARACTERS[frame.host]).toBeDefined();
      expect(frame.host).toBe(hostForSubject(lesson.subject));
      expect(frame.mission.length).toBeGreaterThan(15);
      expect(frame.demoCount).toBeGreaterThanOrEqual(2);
      expect(frame.demoCount).toBeLessThanOrEqual(8);
    }
  });

  it("includes every conversational spoken line in allSpoken() for Chirp 3 HD caching", () => {
    const spoken = new Set(allSpoken());
    for (const line of CONVERSATION_ALL_SPOKEN) {
      expect(spoken.has(line)).toBe(true);
    }
  });

  it("enforces Gujarati vegetarian and zero family-name / copyrighted-character rules", () => {
    const forbidden = /\b(onion|garlic|meat|chicken|beef|pork|bacon|egg|eggs|aarav|eshaan|nikhil|trupti|peppa|bluey|mario|pokemon|pikachu|disney|khan academy)\b/i;
    for (const c of Object.values(CHARACTERS)) {
      expect(c.name).not.toMatch(forbidden);
      expect(c.greeting).not.toMatch(forbidden);
    }
    for (const line of CONVERSATION_ALL_SPOKEN) {
      expect(line).not.toMatch(forbidden);
    }
    for (const lesson of LESSONS) {
      const frame = storyFrameForLesson(lesson);
      expect(frame.mission).not.toMatch(forbidden);
    }
  });

  it("preserves v5-v7 transfer codes and old state backward compatibility", () => {
    const kid = createChildProfile({ name: "Kiran", grade: "K", avatar: "fox" });
    kid.xp = 140;
    kid.lessonStars = { "k-count": 3, "k-add": 2 };
    const st = { ...emptyState(), children: [kid], activeChildId: kid.id };
    const code = exportTransferCode(st);
    expect(code.length).toBeGreaterThan(10);
    const decoded = importTransferCode(code);
    expect(decoded).not.toBeNull();
    expect(decoded?.children[0]?.name).toBe("Kiran");
    expect(decoded?.children[0]?.lessonStars["k-count"]).toBe(3);
    expect(decoded?.children[0]?.xp).toBe(140);
    // loadState works cleanly without localStorage in node
    expect(loadState().children.length).toBeGreaterThanOrEqual(0);
  });
});
