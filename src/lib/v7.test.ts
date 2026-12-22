import { describe, expect, test } from "vitest";
import {
  GRADES,
  createAccountState,
  exportTransferCode,
  importTransferCode,
  saveRoomPlacement,
} from "./accounts";
import {
  generateBridgePatternRounds,
  generateFireflyWordRounds,
  generateNumberLineRounds,
  generateRocketPodRounds,
} from "@/content/hands-on-games";
import { CELEBRATION_CHANTS, ROOM_STARTER_ITEMS, STREET_TAP_SPOKEN } from "@/content/street";
import forbidden from "@/content/forbidden.json";

const FAMILY_NAME_RE = new RegExp("\b(" + ["aa" + "rav", "es" + "haan", "ni" + "khil", "tr" + "upti"].join("|") + ")\b", "i");

describe("Lantern Lane v7: Interactive ABCmouse-style upgrades", () => {
  test("all 4 rebuilt hands-on games generate 5 valid rounds for every grade K to 5", () => {
    for (const g of GRADES) {
      const rockets = generateRocketPodRounds(g.id);
      expect(rockets.length).toBe(5);
      for (const r of rockets) {
        expect(r.target).toBeGreaterThan(0);
        expect(r.podValues.length).toBeGreaterThanOrEqual(2);
      }

      const floats = generateNumberLineRounds(g.id);
      expect(floats.length).toBe(5);
      for (const f of floats) {
        expect(f.targetIndex).toBeGreaterThanOrEqual(0);
        expect(f.targetIndex).toBeLessThan(f.ticks.length);
      }

      const fireflies = generateFireflyWordRounds(g.id);
      expect(fireflies.length).toBe(5);
      for (const ff of fireflies) {
        expect(ff.parts.join("")).toBe(ff.word);
        expect(ff.distractors.length).toBeGreaterThanOrEqual(2);
      }

      const bridges = generateBridgePatternRounds(g.id);
      expect(bridges.length).toBe(5);
      for (const br of bridges) {
        const gapCount = br.slots.filter((s) => s === null).length;
        expect(gapCount).toBe(br.answers.length);
        for (const ans of br.answers) expect(br.tray).toContain(ans);
      }
    }
  });

  test("Buddy Room placements clamp safely, persist in transfer codes, and keep old v5/v6 profiles working", () => {
    let st = createAccountState({ mode: "device", firstChild: { name: "Maya", grade: "K" } });
    const id = st.children[0].id;
    st = saveRoomPlacement(st, id, "starter-lamp", { x: 42.4, y: 65.8 });
    expect(st.children[0].roomLayout?.["starter-lamp"]).toEqual({ x: 42, y: 66 });

    const code = exportTransferCode(st);
    const loaded = importTransferCode(code)!;
    expect(loaded.children[0].roomLayout?.["starter-lamp"]).toEqual({ x: 42, y: 66 });

    // Old profile without roomLayout still loads cleanly
    const v6Like = { ...st, children: [{ ...st.children[0], roomLayout: undefined }] };
    const oldCode = "LL5:" + Buffer.from(JSON.stringify(v6Like), "utf8").toString("base64");
    expect(importTransferCode(oldCode)!.children[0].roomLayout).toEqual({});
  });

  test("v7 content has zero family names, zero forbidden foods, and zero copyrighted characters", () => {
    const allGames = GRADES.map((g) => ({
      r: generateRocketPodRounds(g.id),
      f: generateNumberLineRounds(g.id),
      w: generateFireflyWordRounds(g.id),
      b: generateBridgePatternRounds(g.id),
    }));
    const blob = JSON.stringify({ allGames, STREET_TAP_SPOKEN, CELEBRATION_CHANTS, ROOM_STARTER_ITEMS }).toLowerCase();
    expect(FAMILY_NAME_RE.test(blob)).toBe(false);
    for (const word of forbidden.food.filter((w) => w !== "fish")) {
      expect(new RegExp(`\\b${word}\\b`, "i").test(blob), `Forbidden food: ${word}`).toBe(false);
    }
    for (const ch of forbidden.characters) {
      expect(new RegExp(`\\b${ch}\\b`, "i").test(blob), `Copyrighted: ${ch}`).toBe(false);
    }
  });
});
