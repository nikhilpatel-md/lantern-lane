/**
 * Buddy praise and hint helpers (Change 2).
 * Names what the child actually did on screen, while keeping every spoken line
 * inside the pre-rendered Google Chirp 3 HD voice set.
 */
import type { Question } from "@/content/lantern";

export const BUDDY_SKILL_SPOKEN = {
  mathFact: "You used the math fact to get there!",
  equalGroups: "You used equal groups to get there!",
  fraction: "You pictured the equal parts and nailed it!",
  reading: "You used the story clues to get there!",
  phonics: "You heard the word sound and nailed it!",
  pattern: "You spotted the pattern rule!",
  logic: "You thought it through step by step!",
  hintUsed: "Nice work using the hint! You figured it out.",
  keptTrying: "You kept trying and worked it out!",
} as const;

export const BUDDY_ALL_SPOKEN: string[] = Object.values(BUDDY_SKILL_SPOKEN);

/**
 * Produces specific, effort-based Buddy praise naming what the child did.
 * Example: "You used 5 × 6 to get there!"
 */
export function buddySkillPraise(q: Question, misses: number): { display: string; spoken: string } {
  if (misses >= 3) {
    return {
      display: "You kept trying and worked it out!",
      spoken: BUDDY_SKILL_SPOKEN.keptTrying,
    };
  }
  if (misses > 0) {
    return {
      display: "You used the hint and worked it out!",
      spoken: BUDDY_SKILL_SPOKEN.hintUsed,
    };
  }

  // Look for a concrete math expression in the explanation or prompt (e.g. "5 × 6", "12 ÷ 3", "6 + 4")
  const combined = `${q.explain} ${q.prompt}`;
  const expr = combined.match(/\b\d+\s*[×÷+−-]\s*\d+\b/);
  if (expr) {
    const cleanExpr = expr[0].replace("-", "−").replace(/\s+/g, " ");
    return {
      display: `You used ${cleanExpr} to get there!`,
      spoken: BUDDY_SKILL_SPOKEN.mathFact,
    };
  }

  const skill = q.skill.toLowerCase();
  if (skill.includes("fraction") || skill.includes("decimal")) {
    return { display: "You pictured the equal parts to get there!", spoken: BUDDY_SKILL_SPOKEN.fraction };
  }
  if (skill.includes("mult") || skill.includes("div") || skill.includes("group")) {
    return { display: "You used equal groups to get there!", spoken: BUDDY_SKILL_SPOKEN.equalGroups };
  }
  if (skill.includes("vowel") || skill.includes("phonics") || skill.includes("blend") || skill.includes("rhyme") || skill.includes("sound")) {
    return { display: "You heard the word sound and nailed it!", spoken: BUDDY_SKILL_SPOKEN.phonics };
  }
  if (skill.includes("read") || skill.includes("story") || skill.includes("vocab") || skill.includes("infer") || skill.includes("main") || skill.includes("grammar") || skill.includes("figurative")) {
    return { display: "You used the story clues to get there!", spoken: BUDDY_SKILL_SPOKEN.reading };
  }
  if (skill.includes("pattern") || skill.includes("seq") || skill.includes("matrix") || skill.includes("skip")) {
    return { display: "You spotted the pattern rule!", spoken: BUDDY_SKILL_SPOKEN.pattern };
  }
  return { display: "You thought it through step by step!", spoken: BUDDY_SKILL_SPOKEN.logic };
}
