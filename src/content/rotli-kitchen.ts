/**
 * Rotli Kitchen (Change 3): hands-on math game where sharing warm rotlis onto trays IS the play.
 * - K to 1: Counting & making equal groups
 * - 2 to 3: Multiplication & division
 * - 4 to 5: Simple fractions (whole rotlis, halves, and quarters)
 * 100% vegetarian / BAPS-friendly. Uses v5.2 honest XP (10/6/2 per round, no completion bonus).
 */
import type { GradeId } from "@/lib/accounts";

/**
 * We measure rotli amounts in quarter-rotli units (1 whole = 4 quarters, 1/2 = 2 quarters, 1/4 = 1 quarter).
 * That keeps arithmetic exact for whole numbers, halves, and quarters!
 */
export type RotliPieceSize = 4 | 2 | 1; // 4 = whole, 2 = half (1/2), 1 = quarter (1/4)

export interface RotliRound {
  id: string;
  mode: "share" | "build";
  prompt: string;
  mathBadge: string;
  trays: number;
  /** Starting whole rotlis on the tawa (in quarter units, always multiple of 4). */
  startWholeRotlis: number;
  /** Exact target per tray, in quarter units (e.g., 12 = 3 whole rotlis, 6 = 1 1/2 rotlis, 3 = 3/4 rotli). */
  targetQuartersPerTray: number;
  /** Whether the rotli cutter (1/2 or 1/4) is enabled for this round. */
  allowCut: null | "half" | "quarter";
  hint1: string;
  hint2: string;
  hint3: string;
  successNote: string;
}

export function formatQuarters(q: number): string {
  const whole = Math.floor(q / 4);
  const rem = q % 4;
  if (rem === 0) return String(whole);
  const frac = rem === 2 ? "½" : rem === 1 ? "¼" : "¾";
  return whole === 0 ? frac : `${whole} ${frac}`;
}

export function formatQuartersWords(q: number): string {
  const whole = Math.floor(q / 4);
  const rem = q % 4;
  if (rem === 0) return whole === 1 ? "1 rotli" : `${whole} rotlis`;
  const frac = rem === 2 ? "one half" : rem === 1 ? "one quarter" : "three quarters";
  if (whole === 0) return `${frac} of a rotli`;
  return `${whole} and ${frac} rotlis`;
}

/** Spoken lines for Rotli Kitchen (all rendered with Google Chirp 3 HD). */
export const ROTLI_SPOKEN = {
  intro: "Welcome to Rotli Kitchen! Drag or tap warm rotlis onto the trays to share them equally.",
  leftOnTawa: "You still have rotlis left on the tawa. Share them all onto the trays!",
  unequal: "Look closely at the trays. They do not have the same amount yet.",
  wrongCount: "The trays match each other, but check how many rotlis each tray needs!",
  cutTip: "Tap Cut in Half or Cut in Quarters to slice a whole rotli into smaller pieces!",
  hintShare1: "Give one rotli to each tray in turn, like dealing cards, until they are all shared.",
  hintShare2: "Move a rotli from a tray with too many to a tray that needs more.",
  hintBuild1: "Count carefully on each tray so every tray has the exact amount asked for.",
  hintBuild2: "Check one tray first, then make every other tray match it.",
  hintFrac1: "Share the whole rotlis equally first, then cut the leftover rotli into equal pieces.",
  hintFrac2: "Use the cutter button to slice a whole rotli into halves or quarters, then share the pieces.",
  perfectRound: "Warm, equal trays! Super sharing!",
  hintRound: "Nice work using the hint to balance the trays!",
  workedRound: "You kept adjusting until every tray was equal!",
  gameDone: "The whole street smells like warm rotlis! Great work in the kitchen!",
} as const;

export const ROTLI_ALL_SPOKEN: string[] = Object.values(ROTLI_SPOKEN);

function makeShareRound(id: string, totalWhole: number, trays: number): RotliRound {
  const perTray = totalWhole / trays;
  return {
    id,
    mode: "share",
    prompt: `Share ${totalWhole} rotlis equally onto ${trays} trays.`,
    mathBadge: `${totalWhole} ÷ ${trays}`,
    trays,
    startWholeRotlis: totalWhole,
    targetQuartersPerTray: perTray * 4,
    allowCut: null,
    hint1: ROTLI_SPOKEN.hintShare1,
    hint2: ROTLI_SPOKEN.hintShare2,
    hint3: `${totalWhole} shared onto ${trays} trays means ${perTray} ${perTray === 1 ? "rotli" : "rotlis"} on each tray.`,
    successNote: `You shared ${totalWhole} ÷ ${trays} = ${perTray} rotlis on each tray!`,
  };
}

function makeBuildRound(id: string, trays: number, perTrayWhole: number, extraOnTawa = 3): RotliRound {
  const totalNeeded = trays * perTrayWhole;
  return {
    id,
    mode: "build",
    prompt: `Put ${perTrayWhole} ${perTrayWhole === 1 ? "rotli" : "rotlis"} on each of the ${trays} trays.`,
    mathBadge: `${trays} × ${perTrayWhole}`,
    trays,
    startWholeRotlis: totalNeeded + extraOnTawa,
    targetQuartersPerTray: perTrayWhole * 4,
    allowCut: null,
    hint1: ROTLI_SPOKEN.hintBuild1,
    hint2: ROTLI_SPOKEN.hintBuild2,
    hint3: `Put ${perTrayWhole} on each of the ${trays} trays, for ${totalNeeded} rotlis in all.`,
    successNote: `You built ${trays} × ${perTrayWhole} = ${totalNeeded} rotlis!`,
  };
}

function makeFractionShareRound(id: string, totalWhole: number, trays: number, cut: "half" | "quarter"): RotliRound {
  const targetQ = (totalWhole * 4) / trays;
  const label = formatQuarters(targetQ);
  return {
    id,
    mode: "share",
    prompt: `Share ${totalWhole} ${totalWhole === 1 ? "rotli" : "rotlis"} equally onto ${trays} trays.`,
    mathBadge: `${totalWhole} ÷ ${trays} = ${label}`,
    trays,
    startWholeRotlis: totalWhole,
    targetQuartersPerTray: targetQ,
    allowCut: cut,
    hint1: ROTLI_SPOKEN.hintFrac1,
    hint2: ROTLI_SPOKEN.hintFrac2,
    hint3: `Cut a rotli into ${cut === "half" ? "halves (½)" : "quarters (¼)"} so every tray gets ${label} rotlis.`,
    successNote: `You shared ${totalWhole} rotlis into ${trays} equal trays of ${label}!`,
  };
}

function makeFractionBuildRound(id: string, trays: number, targetQ: number, cut: "half" | "quarter", startWhole: number): RotliRound {
  const label = formatQuarters(targetQ);
  return {
    id,
    mode: "build",
    prompt: `Put ${label} of a rotli on each of the ${trays} trays.`,
    mathBadge: `${trays} × ${label}`,
    trays,
    startWholeRotlis: startWhole,
    targetQuartersPerTray: targetQ,
    allowCut: cut,
    hint1: ROTLI_SPOKEN.hintFrac2,
    hint2: ROTLI_SPOKEN.hintBuild2,
    hint3: `Cut rotlis into ${cut === "half" ? "halves (½)" : "quarters (¼)"} and place ${label} on each tray.`,
    successNote: `You served ${label} of a rotli on all ${trays} trays!`,
  };
}

/** Returns 5 grade-matched Rotli Kitchen rounds. */
export function generateRotliRounds(grade: GradeId): RotliRound[] {
  if (grade === "K") {
    return [
      makeShareRound("k-1", 4, 2),
      makeBuildRound("k-2", 2, 3, 2),
      makeShareRound("k-3", 6, 3),
      makeShareRound("k-4", 6, 2),
      makeBuildRound("k-5", 3, 2, 2),
    ];
  }
  if (grade === "1") {
    return [
      makeShareRound("g1-1", 6, 2),
      makeBuildRound("g1-2", 3, 3, 2),
      makeShareRound("g1-3", 8, 2),
      makeShareRound("g1-4", 9, 3),
      makeBuildRound("g1-5", 2, 5, 2),
    ];
  }
  if (grade === "2") {
    return [
      makeShareRound("g2-1", 10, 2),
      makeBuildRound("g2-2", 3, 4, 3),
      makeShareRound("g2-3", 12, 3),
      makeBuildRound("g2-4", 4, 3, 3),
      makeShareRound("g2-5", 15, 3),
    ];
  }
  if (grade === "3") {
    return [
      makeShareRound("g3-1", 12, 3),
      makeBuildRound("g3-2", 3, 5, 3),
      makeShareRound("g3-3", 16, 4),
      makeBuildRound("g3-4", 4, 4, 3),
      makeShareRound("g3-5", 18, 3),
    ];
  }
  if (grade === "4") {
    return [
      makeFractionShareRound("g4-1", 3, 2, "half"),
      makeFractionShareRound("g4-2", 1, 4, "quarter"),
      makeFractionShareRound("g4-3", 5, 2, "half"),
      makeFractionBuildRound("g4-4", 2, 3, "quarter", 2),
      makeFractionShareRound("g4-5", 6, 4, "half"),
    ];
  }
  // Grade 5
  return [
    makeFractionShareRound("g5-1", 3, 2, "half"),
    makeFractionShareRound("g5-2", 3, 4, "quarter"),
    makeFractionBuildRound("g5-3", 3, 3, "quarter", 3),
    makeFractionShareRound("g5-4", 5, 4, "quarter"),
    makeFractionShareRound("g5-5", 7, 2, "half"),
  ];
}
