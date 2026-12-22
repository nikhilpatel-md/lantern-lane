/**
 * Lantern Lane v5.2 "honest" rewards (review Change 5: reward thinking, not tapping).
 * Lessons and games pay the same XP for each question:
 *   right on the first try .......... 10 XP
 *   right after 1 or 2 misses ....... 6 XP
 *   right after 3 or more misses .... 2 XP
 * A finished lesson adds a 20 XP bonus. A finished game adds no bonus: the fun is the reward.
 */
export const XP_FIRST_TRY = 10;
export const XP_AFTER_HINT = 6;
export const XP_AFTER_MANY = 2;
export const LESSON_BONUS = 20;

export function xpForQuestion(misses: number): number {
  if (misses <= 0) return XP_FIRST_TRY;
  if (misses < 3) return XP_AFTER_HINT;
  return XP_AFTER_MANY;
}

/** Stars come from first-try answers only, so guessing through a lesson cannot light the lantern. */
export function starsForFirstTry(firstTryRight: number, total: number): 1 | 2 | 3 {
  const ratio = total > 0 ? firstTryRight / total : 0;
  return ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
}
