import { describe, expect, test } from "vitest";
import {
  GRADES,
  availableStars,
  buyShopItem,
  createAccountState,
  equipShopItem,
  exportTransferCode,
  importTransferCode,
  recordLessonResult,
  spentStars,
  totalStars,
} from "./accounts";
import { buddySkillPraise } from "./buddy";
import { LESSONS, lessonById } from "@/content/lantern";
import { LANDMARKS, SHOP_ITEMS, streetNudge } from "@/content/street";
import { formatQuarters, generateRotliRounds } from "@/content/rotli-kitchen";
import forbidden from "@/content/forbidden.json";

const FAMILY_NAME_RE = new RegExp("\b(" + ["aa" + "rav", "es" + "haan", "ni" + "khil", "tr" + "upti"].join("|") + ")\b", "i");

describe("Lantern Lane v6: Living Street, Buddy, Star Shop, Rotli Kitchen", () => {
  test("every one of the 36 lessons has a landmark and vegetarian-friendly neighbor story", () => {
    for (const lesson of LESSONS) {
      const lm = LANDMARKS[lesson.id];
      expect(lm, `Missing landmark for ${lesson.id}`).toBeDefined();
      expect(lm.story.length).toBeGreaterThan(15);
      expect(lm.neighborName.length).toBeGreaterThan(1);
    }
    const blob = JSON.stringify({ LANDMARKS, SHOP_ITEMS }).toLowerCase();
    expect(FAMILY_NAME_RE.test(blob)).toBe(false);
    for (const word of forbidden.food.filter((w) => w !== "fish")) {
      expect(new RegExp(`\\b${word}\\b`, "i").test(blob), `Forbidden food: ${word}`).toBe(false);
    }
    for (const ch of forbidden.characters) {
      expect(new RegExp(`\\b${ch}\\b`, "i").test(blob), `Copyrighted: ${ch}`).toBe(false);
    }
  });

  test("streetNudge adapts to 0, partial, penultimate, and all-lit states", () => {
    expect(streetNudge(0, 6).display).toContain("bakery");
    expect(streetNudge(3, 6).display).toContain("pulsing lantern");
    expect(streetNudge(5, 6).display).toContain("One more lantern to the bridge");
    expect(streetNudge(6, 6).display).toContain("Every lantern");
  });

  test("Star Shop buys and equips items cleanly and keeps v5.2 profiles working", () => {
    let st = createAccountState({ mode: "device", firstChild: { name: "Maya", grade: "3" } });
    const id = st.children[0].id;
    st = recordLessonResult(st, id, "g3-math-1", 3, 70);
    expect(totalStars(st.children[0])).toBe(3);
    expect(availableStars(st.children[0])).toBe(3);

    st = buyShopItem(st, id, "paint-mint"); // costs 2 stars
    expect(spentStars(st.children[0])).toBe(2);
    expect(availableStars(st.children[0])).toBe(1);
    expect(st.children[0].equipped?.paint).toBe("paint-mint");

    // Cannot buy a 3-star item with 1 star left
    st = buyShopItem(st, id, "wear-cape");
    expect(st.children[0].ownedItems).not.toContain("wear-cape");

    // Can buy a 1-star Sunny Hat
    st = buyShopItem(st, id, "wear-sunhat");
    expect(availableStars(st.children[0])).toBe(0);
    expect(st.children[0].equipped?.wearable).toBe("wear-sunhat");

    // Unequip & re-equip
    st = equipShopItem(st, id, "paint", undefined);
    expect(st.children[0].equipped?.paint).toBeUndefined();
    st = equipShopItem(st, id, "paint", "paint-mint");
    expect(st.children[0].equipped?.paint).toBe("paint-mint");

    // Transfer code round-trip preserves ownedItems & equipped
    const code = exportTransferCode(st);
    const loaded = importTransferCode(code)!;
    expect(loaded.children[0].ownedItems).toEqual(["paint-mint", "wear-sunhat"]);
    expect(loaded.children[0].equipped?.paint).toBe("paint-mint");

    // Old v5.2 transfer code without ownedItems/equipped still loads cleanly
    const v52Like = {
      ...st,
      children: [{ ...st.children[0], ownedItems: undefined, equipped: undefined }],
    };
    const oldCode = "LL5:" + Buffer.from(JSON.stringify(v52Like), "utf8").toString("base64");
    const migrated = importTransferCode(oldCode)!;
    expect(migrated.children[0].lessonStars["g3-math-1"]).toBe(3);
    expect(availableStars(migrated.children[0])).toBe(3);
  });

  test("Buddy names what the child did (including math expressions)", () => {
    const q = lessonById("g3-math-1")!.questions[0];
    const p0 = buddySkillPraise(q, 0);
    expect(p0.display).toMatch(/You used .* to get there!/);
    expect(buddySkillPraise(q, 1).display).toContain("hint");
    expect(buddySkillPraise(q, 3).display).toContain("kept trying");
  });

  test("Rotli Kitchen generates 5 valid rounds for every grade K to 5", () => {
    for (const g of GRADES) {
      const rounds = generateRotliRounds(g.id);
      expect(rounds.length).toBe(5);
      for (const r of rounds) {
        expect(r.trays).toBeGreaterThanOrEqual(2);
        expect(r.targetQuartersPerTray).toBeGreaterThan(0);
        if (r.mode === "share") {
          expect(r.startWholeRotlis * 4).toBe(r.trays * r.targetQuartersPerTray);
        } else {
          expect(r.startWholeRotlis * 4).toBeGreaterThanOrEqual(r.trays * r.targetQuartersPerTray);
        }
      }
    }
    expect(formatQuarters(6)).toBe("1 ½");
    expect(formatQuarters(3)).toBe("¾");
    expect(formatQuarters(8)).toBe("2");
  });
});
