/**
 * Universal child accounts & progress store for Lantern Lane v5/v6.
 * Stored cleanly in localStorage with portable Backup / Transfer Codes
 * so families can move progress across devices at $0 without a server.
 */
import { SHOP_ITEMS, type ShopSlot } from "@/content/street";

export type GradeId = "K" | "1" | "2" | "3" | "4" | "5";

export const GRADES: { id: GradeId; label: string; short: string; ages: string }[] = [
  { id: "K", label: "Kindergarten", short: "K", ages: "Ages 5-6" },
  { id: "1", label: "1st Grade", short: "1st", ages: "Ages 6-7" },
  { id: "2", label: "2nd Grade", short: "2nd", ages: "Ages 7-8" },
  { id: "3", label: "3rd Grade", short: "3rd", ages: "Ages 8-9" },
  { id: "4", label: "4th Grade", short: "4th", ages: "Ages 9-10" },
  { id: "5", label: "5th Grade", short: "5th", ages: "Ages 10-11" },
];

export const AVATARS = ["🦊", "🦉", "🐢", "🐼", "🦁", "🦋", "🚀", "🌟", "🎨", "🧭", "🐘", "🦚"] as const;

export type GameId =
  | "rotli-kitchen"
  | "lantern-float"
  | "firefly-catch"
  | "bridge-builder"
  | "math-rocket"
  | "memory-lanterns";

export interface EquippedItems {
  wearable?: string;
  paint?: string;
  garden?: string;
  pet?: string;
  lights?: string;
}

export interface ChildProfile {
  id: string;
  name: string;
  grade: GradeId;
  avatar: string;
  xp: number;
  /** "Days on the lane": the number of different days the child practiced. It never resets. */
  streak: number;
  lastActiveDay: string | null;
  /** Map of lessonId -> stars earned (1..3) */
  lessonStars: Record<string, number>;
  /** Map of gameId -> best score */
  gameBest: Partial<Record<GameId, number>>;
  /** Optional Star Shop items owned (v6; undefined on v5.2 profiles). */
  ownedItems?: string[];
  /** Optional equipped street/buddy choices (v6; undefined on v5.2 profiles). */
  equipped?: EquippedItems;
  /** Optional Buddy Room item placements in % coordinates (v7). */
  roomLayout?: Record<string, { x: number; y: number }>;
  createdAt: string;
}

export interface FamilyAccount {
  id: string;
  mode: "account" | "device";
  familyName: string;
  email?: string;
  /** Optional 4-digit parent PIN hash (never prefilled or displayed). */
  pinHash?: string;
  createdAt: string;
}

export interface LanternState {
  version: 5;
  account: FamilyAccount | null;
  children: ChildProfile[];
  activeChildId: string | null;
  sfxMuted: boolean;
}

export const STORAGE_KEY = "lantern-lane-v5-state";

export function emptyState(): LanternState {
  return {
    version: 5,
    account: null,
    children: [],
    activeChildId: null,
    sfxMuted: false,
  };
}

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function yesterdayKey(now = new Date()): string {
  const y = new Date(now.getTime() - 86_400_000);
  return todayKey(y);
}

export function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createChildProfile(input: { name: string; grade: GradeId; avatar?: string }): ChildProfile {
  const cleanName = input.name.trim().slice(0, 24) || "Explorer";
  return {
    id: makeId("kid"),
    name: cleanName,
    grade: input.grade,
    avatar: input.avatar && input.avatar.trim() ? input.avatar : AVATARS[0],
    xp: 0,
    streak: 0,
    lastActiveDay: null,
    lessonStars: {},
    gameBest: {},
    ownedItems: [],
    equipped: {},
    createdAt: new Date().toISOString(),
  };
}

export function createAccountState(input: {
  mode: "account" | "device";
  familyName?: string;
  email?: string;
  pin?: string;
  firstChild: { name: string; grade: GradeId; avatar?: string };
}): LanternState {
  const child = createChildProfile(input.firstChild);
  const cleanPin = input.pin?.trim();
  const account: FamilyAccount = {
    id: makeId("fam"),
    mode: input.mode,
    familyName: (input.familyName?.trim() || (input.mode === "device" ? "My Device" : "Our Family")).slice(0, 32),
    email: input.email?.trim() || undefined,
    pinHash: cleanPin ? simpleHash(cleanPin) : undefined,
    createdAt: new Date().toISOString(),
  };
  return {
    version: 5,
    account,
    children: [child],
    activeChildId: child.id,
    sfxMuted: false,
  };
}

export function loadState(): LanternState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<LanternState>;
    if (!parsed || parsed.version !== 5 || !Array.isArray(parsed.children)) return emptyState();
    return {
      version: 5,
      account: parsed.account ?? null,
      children: parsed.children,
      activeChildId: parsed.activeChildId ?? parsed.children[0]?.id ?? null,
      sfxMuted: Boolean(parsed.sfxMuted),
    };
  } catch {
    return emptyState();
  }
}

export function saveState(state: LanternState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

function bumpStreak(child: ChildProfile, now = new Date()): { streak: number; lastActiveDay: string } {
  const today = todayKey(now);
  if (child.lastActiveDay === today) {
    return { streak: Math.max(1, child.streak), lastActiveDay: today };
  }
  // Any new day adds one, even after a break, so the count never resets.
  return { streak: child.streak + 1, lastActiveDay: today };
}

export function recordLessonResult(state: LanternState, childId: string, lessonId: string, starsEarned: number, xpEarned: number): LanternState {
  return {
    ...state,
    children: state.children.map((c) => {
      if (c.id !== childId) return c;
      const prev = c.lessonStars[lessonId] ?? 0;
      const nextStars = Math.max(prev, Math.min(3, Math.max(1, starsEarned)));
      const { streak, lastActiveDay } = bumpStreak(c);
      return {
        ...c,
        xp: c.xp + Math.max(0, xpEarned),
        streak,
        lastActiveDay,
        lessonStars: { ...c.lessonStars, [lessonId]: nextStars },
      };
    }),
  };
}

export function recordGameResult(state: LanternState, childId: string, gameId: GameId, score: number, xpEarned: number): LanternState {
  return {
    ...state,
    children: state.children.map((c) => {
      if (c.id !== childId) return c;
      const prev = c.gameBest[gameId] ?? 0;
      const { streak, lastActiveDay } = bumpStreak(c);
      return {
        ...c,
        xp: c.xp + Math.max(0, xpEarned),
        streak,
        lastActiveDay,
        gameBest: { ...c.gameBest, [gameId]: Math.max(prev, score) },
      };
    }),
  };
}

export function totalStars(child: ChildProfile): number {
  return Object.values(child.lessonStars).reduce((sum, s) => sum + s, 0);
}

const ITEM_COST_MAP = new Map(SHOP_ITEMS.map((i) => [i.id, i.cost]));

export function spentStars(child: ChildProfile): number {
  return (child.ownedItems ?? []).reduce((sum, id) => sum + (ITEM_COST_MAP.get(id) ?? 0), 0);
}

export function availableStars(child: ChildProfile): number {
  return Math.max(0, totalStars(child) - spentStars(child));
}

export function buyShopItem(state: LanternState, childId: string, itemId: string): LanternState {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return state;
  return {
    ...state,
    children: state.children.map((c) => {
      if (c.id !== childId) return c;
      const owned = c.ownedItems ?? [];
      if (owned.includes(item.id)) return c;
      if (availableStars(c) < item.cost) return c;
      return {
        ...c,
        ownedItems: [...owned, item.id],
        equipped: { ...(c.equipped ?? {}), [item.slot]: item.id },
      };
    }),
  };
}

export function equipShopItem(state: LanternState, childId: string, slot: ShopSlot, itemId: string | undefined): LanternState {
  return {
    ...state,
    children: state.children.map((c) => {
      if (c.id !== childId) return c;
      const owned = c.ownedItems ?? [];
      if (itemId && !owned.includes(itemId)) return c;
      const nextEq: EquippedItems = { ...(c.equipped ?? {}) };
      if (itemId) nextEq[slot] = itemId;
      else delete nextEq[slot];
      return { ...c, equipped: nextEq };
    }),
  };
}

export function saveRoomPlacement(
  state: LanternState,
  childId: string,
  itemId: string,
  pos: { x: number; y: number } | null,
): LanternState {
  return {
    ...state,
    children: state.children.map((c) => {
      if (c.id !== childId) return c;
      const next = { ...(c.roomLayout ?? {}) };
      if (pos) {
        next[itemId] = {
          x: Math.max(8, Math.min(92, Math.round(pos.x))),
          y: Math.max(16, Math.min(88, Math.round(pos.y))),
        };
      } else {
        delete next[itemId];
      }
      return { ...c, roomLayout: next };
    }),
  };
}

export function verifyPin(account: FamilyAccount | null, pin: string): boolean {
  if (!account?.pinHash) return true;
  return simpleHash(pin.trim()) === account.pinHash;
}

const CODE_KEY = "lantern-lane-family-transfer";

function xorBytes(bytes: Uint8Array): Uint8Array {
  const key = new TextEncoder().encode(CODE_KEY);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ key[i % key.length] ^ ((i * 31 + 7) & 0xff);
  return out;
}

function toB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromB64(text: string): Uint8Array {
  const bin = atob(text);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * Encodes the full family account + child progress into a portable Transfer Code
 * (prefix "LL5P:") so families can back up or move progress across devices at $0.
 * The code is scrambled so a child's name and grade are not readable as plain text.
 * This hides the details from casual reading; it is not strong encryption.
 */
export function exportTransferCode(state: LanternState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  return "LL5P:" + toB64(xorBytes(bytes));
}

/** Reads both the new scrambled codes (LL5P:) and older plain codes (LL5:). */
export function importTransferCode(code: string): LanternState | null {
  try {
    const trimmed = code.trim();
    let json: string;
    if (trimmed.startsWith("LL5P:")) {
      json = new TextDecoder().decode(xorBytes(fromB64(trimmed.slice(5))));
    } else if (trimmed.startsWith("LL5:")) {
      json = new TextDecoder().decode(fromB64(trimmed.slice(4)));
    } else {
      return null;
    }
    const parsed = JSON.parse(json) as Partial<LanternState>;
    if (!parsed || parsed.version !== 5 || !Array.isArray(parsed.children) || parsed.children.length === 0) {
      return null;
    }
    const validGrades = new Set<string>(GRADES.map((g) => g.id));
    const children: ChildProfile[] = parsed.children.map((c) => ({
      id: typeof c.id === "string" && c.id ? c.id : makeId("kid"),
      name: typeof c.name === "string" && c.name.trim() ? c.name.trim().slice(0, 24) : "Explorer",
      grade: validGrades.has(c.grade) ? c.grade : "K",
      avatar: typeof c.avatar === "string" && c.avatar ? c.avatar : AVATARS[0],
      xp: typeof c.xp === "number" && Number.isFinite(c.xp) ? Math.max(0, c.xp) : 0,
      streak: typeof c.streak === "number" && Number.isFinite(c.streak) ? Math.max(0, c.streak) : 0,
      lastActiveDay: typeof c.lastActiveDay === "string" ? c.lastActiveDay : null,
      lessonStars: c.lessonStars && typeof c.lessonStars === "object" ? c.lessonStars : {},
      gameBest: c.gameBest && typeof c.gameBest === "object" ? c.gameBest : {},
      ownedItems: Array.isArray(c.ownedItems) ? c.ownedItems.filter((x): x is string => typeof x === "string") : [],
      equipped: c.equipped && typeof c.equipped === "object" ? c.equipped : {},
      roomLayout: c.roomLayout && typeof c.roomLayout === "object" ? c.roomLayout : {},
      createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
    }));
    const activeChildId = children.some((c) => c.id === parsed.activeChildId)
      ? (parsed.activeChildId as string)
      : children[0].id;
    return {
      version: 5,
      account: parsed.account ?? {
        id: makeId("fam"),
        mode: "account",
        familyName: "Our Family",
        createdAt: new Date().toISOString(),
      },
      children,
      activeChildId,
      sfxMuted: Boolean(parsed.sfxMuted),
    };
  } catch {
    return null;
  }
}
