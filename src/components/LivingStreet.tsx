"use client";

import { ArrowRight, Gamepad2, Home, Sparkles, Star, Store, Volume2 } from "lucide-react";
import { useState } from "react";
import { LESSONS, lessonsForGrade, type Lesson } from "@/content/lantern";
import {
  GRADE_STREETS,
  LANDMARKS,
  NEIGHBORHOODS,
  SHOP_ITEMS,
  STREET_TAP_SPOKEN,
  streetNudge,
  type StreetLandmark,
} from "@/content/street";
import { GRADES, type ChildProfile, type GradeId } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playBounce, playPop, playSparkle, playTwinkle } from "@/lib/sfx";
import { say } from "@/lib/speech";
import { Buddy, BuddyPet } from "./Buddy";

/** Returns wall & roof colors for lit houses based on equipped paint. */
function houseColors(paintId?: string): { wall: string; wallAlt: string; roof: string; door: string } {
  if (paintId === "paint-mint") return { wall: "#B8E6D2", wallAlt: "#D6F3E5", roof: "#C96A3B", door: "#E9B872" };
  if (paintId === "paint-mango") return { wall: "#FFD59E", wallAlt: "#FFE4BA", roof: "#B84A58", door: "#D47A3C" };
  if (paintId === "paint-sky") return { wall: "#BAE0FF", wallAlt: "#D6ECFF", roof: "#D98A2B", door: "#E5A54B" };
  return { wall: "#EED0A8", wallAlt: "#BCE3D5", roof: "#C95B2B", door: "#E8B968" };
}

/** X positions (in 0..600 SVG viewBox) for the 6 lanterns/buildings along the street. */
const STOPS = [
  { x: 58, houseY: 146, lanternY: 196 },
  { x: 156, houseY: 140, lanternY: 188 },
  { x: 256, houseY: 136, lanternY: 182 },
  { x: 356, houseY: 134, lanternY: 180 },
  { x: 454, houseY: 138, lanternY: 186 },
  { x: 544, houseY: 144, lanternY: 194 },
] as const;

export function LivingStreet({
  child,
  browseGrade,
  onSelectGrade,
  onOpenLesson,
  onOpenRotliKitchen,
  onOpenShop,
  onOpenRoom,
}: {
  child: ChildProfile;
  browseGrade: GradeId;
  onSelectGrade: (g: GradeId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenRotliKitchen: () => void;
  onOpenShop: () => void;
  onOpenRoom: () => void;
}) {
  const streetLessons: Lesson[] = lessonsForGrade(browseGrade);
  const litLessons = streetLessons.filter((l) => (child.lessonStars[l.id] ?? 0) > 0);
  const litCount = litLessons.length;
  const totalCount = streetLessons.length;
  const nextIndex = streetLessons.findIndex((l) => (child.lessonStars[l.id] ?? 0) === 0);
  const nextLesson = nextIndex >= 0 ? streetLessons[nextIndex] : streetLessons[0];
  const activeStopIndex = nextIndex >= 0 ? nextIndex : Math.max(0, totalCount - 1);

  const [selectedNeighborId, setSelectedNeighborId] = useState<string | null>(null);
  const [tapReaction, setTapReaction] = useState<{ emoji: string; text: string } | null>(null);
  const [shootingStar, setShootingStar] = useState(false);
  const [moonWink, setMoonWink] = useState(false);
  const [fireflyBurst, setFireflyBurst] = useState(false);
  const [buddyBounce, setBuddyBounce] = useState(false);
  const [bouncedHouse, setBouncedHouse] = useState<string | null>(null);

  const streetInfo = GRADE_STREETS[browseGrade];
  const nudge = streetNudge(litCount, totalCount);
  const equipped = child.equipped ?? {};
  const colors = houseColors(equipped.paint);
  const bakeryLit = litLessons.some((l) => LANDMARKS[l.id]?.opensGame === "rotli-kitchen");

  const spotlightLesson =
    (selectedNeighborId && litLessons.find((l) => l.id === selectedNeighborId)) ||
    litLessons[litLessons.length - 1] ||
    null;
  const spotlightLandmark: StreetLandmark | null = spotlightLesson ? LANDMARKS[spotlightLesson.id] ?? null : null;

  const buddyX = STOPS[activeStopIndex]?.x ?? 256;
  const buddyPercent = Math.max(10, Math.min(82, (buddyX / 600) * 100));

  const triggerReaction = (emoji: string, text: string, spoken: string) => {
    setTapReaction({ emoji, text });
    void say(spoken);
  };

  const handleMoonTap = () => {
    playSparkle();
    setMoonWink(true);
    triggerReaction("🌙", "The crescent moon winks at you!", STREET_TAP_SPOKEN.moon);
    setTimeout(() => setMoonWink(false), 1100);
  };

  const handleStarTap = () => {
    playTwinkle();
    setShootingStar(true);
    triggerReaction("🌠", "Make a wish! A shooting star zoomed across the sky!", STREET_TAP_SPOKEN.stars);
    setTimeout(() => setShootingStar(false), 1100);
  };

  const handleFireflySurprise = () => {
    playSparkle();
    setFireflyBurst(true);
    triggerReaction("✨", "Surprise! You found the secret fireflies hiding by the lane!", STREET_TAP_SPOKEN.fireflies);
    setTimeout(() => setFireflyBurst(false), 1400);
  };

  const handleBuddyTap = () => {
    playBounce();
    setBuddyBounce(true);
    triggerReaction("👋", "Hi friend! Tap the pulsing lantern and let's go learn!", STREET_TAP_SPOKEN.buddy);
    setTimeout(() => setBuddyBounce(false), 800);
  };

  const handlePetTap = () => {
    playBounce();
    triggerReaction("💛", "Your pet is so happy to walk the lane with you!", STREET_TAP_SPOKEN.pet);
  };

  const speakStreet = () => {
    playPop();
    void say(nudge.spoken);
  };

  const paintName = equipped.paint ? SHOP_ITEMS.find((i) => i.id === equipped.paint)?.name : null;

  return (
    <section className="story-in mt-3 space-y-4">
      {/* Grade Street Switcher */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Choose grade street">
        {GRADES.map((g) => {
          const active = browseGrade === g.id;
          const gLessons = LESSONS.filter((l) => l.grade === g.id);
          const gLit = gLessons.filter((l) => (child.lessonStars[l.id] ?? 0) > 0).length;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                playPop();
                setSelectedNeighborId(null);
                setTapReaction(null);
                onSelectGrade(g.id);
              }}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-extrabold transition",
                active
                  ? "border-head bg-marigold text-ink shadow-xs"
                  : "border-hair bg-white text-soft hover:border-edge",
              )}
            >
              <span>{g.id === "K" ? "K Street" : `${g.short} St`}</span>
              <span className="rounded-full bg-white/75 px-1.5 py-0.5 text-[10px] text-head">
                {gLit}/{gLessons.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* HERO: Tap-Anything Living Night Street Scene */}
      <div
        data-testid="living-street"
        data-paint={equipped.paint ?? "default"}
        data-garden={equipped.garden ?? "none"}
        data-pet={equipped.pet ?? "none"}
        data-lights={equipped.lights ?? "none"}
        className="relative overflow-hidden rounded-[26px] border-2 border-[#39306B] bg-gradient-to-b from-[#1D1947] via-[#27215B] to-[#173B35] text-white shadow-[0_8px_0_rgba(29,25,71,0.18)]"
      >
        {/* Top Street Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
          <div>
            <h2 className="head text-lg leading-tight text-white sm:text-xl">{streetInfo.name}</h2>
            <p className="text-[11px] font-bold text-amber-200/90">
              Tap the moon, stars, houses, or lanterns!
              {paintName ? ` • ${paintName}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              data-testid="lantern-counter"
              className="rounded-full border border-amber-300/40 bg-white/10 px-3 py-1 text-xs font-extrabold text-amber-100 backdrop-blur-xs"
            >
              {litCount} of {totalCount} lanterns lit
            </span>
            <button
              type="button"
              onClick={speakStreet}
              aria-label="Hear what to do on the street"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-amber-300/70 bg-amber-400 text-[#2B1F14] shadow-xs active:scale-95"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive Street SVG */}
        <div className="relative w-full">
          <svg
            viewBox="0 0 600 265"
            className="block h-auto w-full select-none"
            role="img"
            aria-label={`${streetInfo.name} with ${litCount} of ${totalCount} lanterns lit`}
          >
            <defs>
              <radialGradient id="lanternHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFE17D" stopOpacity="0.85" />
                <stop offset="55%" stopColor="#F5A623" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="pulseHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF0A6" stopOpacity="0.95" />
                <stop offset="60%" stopColor="#FFB830" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFB830" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Tappable Starry Night Sky */}
            <g
              role="button"
              tabIndex={0}
              data-tap-target="stars"
              aria-label="Tap the starry sky for a shooting star"
              onClick={handleStarTap}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleStarTap();
                }
              }}
              className="cursor-pointer"
            >
              <rect x="0" y="0" width="510" height="88" fill="transparent" />
              {[
                [42, 26], [96, 48], [134, 20], [188, 38], [232, 18], [286, 44], [338, 22],
                [395, 36], [442, 18], [492, 42], [72, 74], [268, 66], [468, 64],
              ].map(([cx, cy], i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={i % 3 === 0 ? 2.4 : 1.5}
                  fill="#FFF4C2"
                  opacity={i % 2 === 0 ? 0.92 : 0.65}
                  className="twinkle"
                  style={{ animationDelay: `${(i % 5) * 0.4}s` }}
                />
              ))}
              {shootingStar && (
                <g data-testid="shooting-star">
                  <line x1="80" y1="26" x2="260" y2="62" stroke="#FFF4B8" strokeWidth="3.5" strokeLinecap="round" />
                  <circle cx="260" cy="62" r="6" fill="#FFE88A" />
                </g>
              )}
            </g>

            {/* Tappable Crescent Moon */}
            <g
              role="button"
              tabIndex={0}
              data-tap-target="moon"
              aria-label="Tap the crescent moon"
              onClick={handleMoonTap}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleMoonTap();
                }
              }}
              className="cursor-pointer"
            >
              <circle cx="548" cy="36" r="24" fill="transparent" />
              <circle cx="548" cy="36" r={moonWink ? "18" : "15"} fill="#FFE8A3" opacity="0.95" />
              <circle cx="554" cy="32" r="13" fill="#211C4F" />
              {moonWink && (
                <text x="536" y="42" fontSize="12" fill="#FFF7D6">✨</text>
              )}
            </g>

            {/* Equipped Festival Lights: String Lights */}
            {equipped.lights === "lights-string" && (
              <g
                data-equipped-visual="lights-string"
                onClick={() => {
                  playTwinkle();
                  triggerReaction("✨", "Your twinkle lights shimmer across the lane!", STREET_TAP_SPOKEN.lights);
                }}
                className="cursor-pointer"
              >
                <path d="M0 54 Q150 92 300 58 Q450 92 600 54" stroke="#E2B96F" strokeWidth="1.8" fill="none" opacity="0.8" />
                {[40, 90, 145, 200, 255, 315, 370, 425, 480, 540].map((lx, i) => (
                  <g key={lx}>
                    <circle cx={lx} cy={66 + (i % 3) * 6} r="6" fill="#FFE27A" opacity="0.35" />
                    <circle cx={lx} cy={66 + (i % 3) * 6} r="3" fill={i % 2 === 0 ? "#FFE98A" : "#FF9EB5"} />
                  </g>
                ))}
              </g>
            )}

            {/* Equipped Festival Lights: Floating Sky Lanterns */}
            {equipped.lights === "lights-sky" && (
              <g
                data-equipped-visual="lights-sky"
                onClick={() => {
                  playSparkle();
                  triggerReaction("🏮", "Floating sky lanterns drift gently among the stars!", STREET_TAP_SPOKEN.lights);
                }}
                className="cursor-pointer"
              >
                {[
                  [118, 42], [292, 34], [430, 46], [510, 28],
                ].map(([sx, sy], i) => (
                  <g key={i} className="float-slow" style={{ animationDelay: `${i * 0.5}s` }}>
                    <circle cx={sx} cy={sy} r="13" fill="url(#lanternHalo)" />
                    <rect x={sx - 5} y={sy - 7} width="10" height="13" rx="3" fill="#FFB84D" stroke="#FFE699" strokeWidth="1" />
                    <circle cx={sx} cy={sy + 2} r="2.2" fill="#FFF7D6" />
                  </g>
                ))}
              </g>
            )}

            {/* Rolling Night Hills */}
            <path d="M0 175 Q150 144 300 162 Q450 180 600 156 L600 265 L0 265 Z" fill="#1A453E" />
            <path d="M0 194 Q170 168 350 182 Q490 192 600 176 L600 265 L0 265 Z" fill="#143631" />

            {/* Hidden Surprise: Secret Firefly Bush on the hillside */}
            <g
              role="button"
              tabIndex={0}
              data-tap-target="surprise-firefly"
              aria-label="Hidden firefly bush surprise"
              onClick={handleFireflySurprise}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleFireflySurprise();
                }
              }}
              className="cursor-pointer"
            >
              <circle cx="578" cy="244" r="18" fill="#1E5C4B" />
              <circle cx="566" cy="250" r="12" fill="#246B56" />
              <circle cx="574" cy="240" r="2.5" fill="#E8FF7A" className="twinkle" />
              <circle cx="585" cy="246" r="2" fill="#FFE66D" className="twinkle" />
              {fireflyBurst && (
                <g data-testid="firefly-burst">
                  <circle cx="560" cy="218" r="4" fill="#E8FF7A" />
                  <circle cx="576" cy="210" r="3.5" fill="#FFF282" />
                  <circle cx="548" cy="228" r="3" fill="#B7FF8A" />
                  <circle cx="588" cy="222" r="3.5" fill="#FFE875" />
                </g>
              )}
            </g>

            {/* Equipped Garden: Lotus Pond */}
            {equipped.garden === "garden-lotus" && (
              <g
                data-equipped-visual="garden-lotus"
                onClick={() => {
                  playSparkle();
                  triggerReaction("🪷", "The lotus pond shimmers with gentle ripples!", STREET_TAP_SPOKEN.garden);
                }}
                className="cursor-pointer"
              >
                <ellipse cx="305" cy="242" rx="46" ry="12" fill="#298096" opacity="0.85" />
                <ellipse cx="290" cy="241" rx="8" ry="3.5" fill="#4BB57D" />
                <circle cx="290" cy="239" r="3.5" fill="#FF9EB5" />
                <ellipse cx="322" cy="244" rx="9" ry="3.8" fill="#4BB57D" />
                <circle cx="322" cy="241" r="3.5" fill="#FFD1DC" />
              </g>
            )}

            {/* Equipped Garden: Mango Tree */}
            {equipped.garden === "garden-mango" && (
              <g
                data-equipped-visual="garden-mango"
                onClick={() => {
                  playBounce();
                  triggerReaction("🥭", "Sweet golden mangoes rustle in the evening breeze!", STREET_TAP_SPOKEN.garden);
                }}
                className="cursor-pointer"
              >
                <rect x="14" y="132" width="9" height="44" rx="3" fill="#7D4E2D" />
                <circle cx="18" cy="120" r="22" fill="#2B7A54" />
                <circle cx="30" cy="128" r="16" fill="#236646" />
                <circle cx="12" cy="118" r="3.5" fill="#FFB830" />
                <circle cx="25" cy="124" r="3.5" fill="#FF9F1C" />
                <circle cx="19" cy="132" r="3.5" fill="#FFD447" />
              </g>
            )}

            {/* Winding Warm Tan Lane */}
            <path
              d="M-10 218 Q130 236 270 212 Q420 186 610 210 L610 236 Q420 212 270 238 Q130 262 -10 242 Z"
              fill="#C7A26B"
            />
            <path
              d="M-10 229 Q130 248 270 224 Q420 198 610 222"
              stroke="#E3C492"
              strokeWidth="2.5"
              strokeDasharray="10 10"
              fill="none"
              opacity="0.7"
            />

            {/* Equipped Garden: Marigold Pots */}
            {equipped.garden === "garden-marigold" && (
              <g
                data-equipped-visual="garden-marigold"
                onClick={() => {
                  playSparkle();
                  triggerReaction("🌼", "Your bright marigold pots glow along the lane!", STREET_TAP_SPOKEN.garden);
                }}
                className="cursor-pointer"
              >
                {[98, 206, 405, 500].map((mx) => (
                  <g key={mx}>
                    <rect x={mx - 6} y="232" width="12" height="9" rx="2" fill="#C46234" />
                    <circle cx={mx - 4} cy="229" r="4" fill="#FFA62B" />
                    <circle cx={mx + 4} cy="229" r="4" fill="#FFD147" />
                    <circle cx={mx} cy="225" r="4.5" fill="#FF8C24" />
                  </g>
                ))}
              </g>
            )}

            {/* Equipped Festival Lights: Clay Diyas */}
            {equipped.lights === "lights-diyas" && (
              <g
                data-equipped-visual="lights-diyas"
                onClick={() => {
                  playSparkle();
                  triggerReaction("🪔", "Warm clay diyas flicker all along the path!", STREET_TAP_SPOKEN.lights);
                }}
                className="cursor-pointer"
              >
                {[42, 128, 218, 312, 408, 498, 568].map((dx) => (
                  <g key={dx}>
                    <circle cx={dx} cy="240" r="8" fill="#FFE17D" opacity="0.32" />
                    <path d={`M${dx - 6} 244 Q${dx} 251 ${dx + 6} 244 Z`} fill="#C95E2B" />
                    <path d={`M${dx} 236 Q${dx + 3} 241 ${dx} 244 Q${dx - 3} 241 ${dx} 236 Z`} fill="#FFE478" />
                  </g>
                ))}
              </g>
            )}

            {/* 6 Buildings / Landmarks + Interactive Lanterns */}
            {streetLessons.map((lesson, idx) => {
              const stop = STOPS[idx] ?? STOPS[0];
              const stars = child.lessonStars[lesson.id] ?? 0;
              const isLit = stars > 0;
              const isNext = idx === nextIndex;
              const lm = LANDMARKS[lesson.id];
              const wallColor = idx % 2 === 0 ? colors.wall : colors.wallAlt;
              const isBridge = lm?.buildingKind === "bridge";
              const isHouseBouncing = bouncedHouse === lesson.id;

              const onHouseTap = () => {
                playBounce();
                setBouncedHouse(lesson.id);
                setTimeout(() => setBouncedHouse(null), 600);
                if (isLit) {
                  setSelectedNeighborId(lesson.id);
                  triggerReaction(
                    lm?.neighborEmoji ?? "🏡",
                    `${lm?.neighborName ?? "Your neighbor"} waves from ${lm?.buildingName ?? "the house"}!`,
                    STREET_TAP_SPOKEN.houseLit,
                  );
                } else {
                  triggerReaction(
                    "🏮",
                    `Tap the glowing lantern to open ${lm?.buildingName ?? "this house"}!`,
                    STREET_TAP_SPOKEN.houseUnlit,
                  );
                }
              };

              return (
                <g key={lesson.id}>
                  {/* Building or Bridge */}
                  {isBridge ? (
                    <g
                      role="button"
                      tabIndex={0}
                      data-tap-target={`house-${idx}`}
                      onClick={onHouseTap}
                      opacity={isLit ? 1 : 0.6}
                      className="cursor-pointer"
                    >
                      <path
                        d={`M${stop.x - 36} ${stop.houseY + 26} Q${stop.x} ${stop.houseY - 6} ${stop.x + 36} ${stop.houseY + 26}`}
                        stroke={isLit ? "#F0B95B" : "#565382"}
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M${stop.x - 32} ${stop.houseY + 14} Q${stop.x} ${stop.houseY - 18} ${stop.x + 32} ${stop.houseY + 14}`}
                        stroke={isLit ? "#FFDF85" : "#494673"}
                        strokeWidth="2.5"
                        fill="none"
                      />
                      {isLit && (
                        <>
                          <circle cx={stop.x - 16} cy={stop.houseY + 4} r="4" fill="#FFE07D" />
                          <circle cx={stop.x} cy={stop.houseY - 4} r="4.5" fill="#FFE07D" />
                          <circle cx={stop.x + 16} cy={stop.houseY + 4} r="4" fill="#FFE07D" />
                        </>
                      )}
                    </g>
                  ) : (
                    <g
                      role="button"
                      tabIndex={0}
                      data-tap-target={`house-${idx}`}
                      aria-label={`Tap ${lm?.buildingName ?? "house"}`}
                      onClick={onHouseTap}
                      transform={isHouseBouncing ? `translate(0, -6)` : undefined}
                      className="cursor-pointer transition-transform"
                    >
                      <rect x={stop.x - 28} y={stop.houseY - 18} width="56" height="44" rx="3" fill={isLit ? wallColor : "#474470"} />
                      <polygon
                        points={`${stop.x - 34},${stop.houseY - 16} ${stop.x},${stop.houseY - 42} ${stop.x + 34},${stop.houseY - 16}`}
                        fill={isLit ? colors.roof : "#3A3761"}
                      />
                      {isLit && lm?.buildingKind === "bakery" && (
                        <>
                          <rect x={stop.x + 14} y={stop.houseY - 38} width="7" height="14" rx="1.5" fill="#A64E27" />
                          <circle cx={stop.x + 18} cy={stop.houseY - 44} r="4" fill="#FFF7DF" opacity="0.55" />
                          <circle cx={stop.x + 22} cy={stop.houseY - 52} r="5.5" fill="#FFF7DF" opacity="0.35" />
                        </>
                      )}
                      <rect x={stop.x - 20} y={stop.houseY - 8} width="13" height="12" rx="2" fill={isLit ? "#FFE066" : "#2D2A50"} />
                      <rect x={stop.x + 7} y={stop.houseY - 8} width="13" height="12" rx="2" fill={isLit ? "#FFE066" : "#2D2A50"} />
                      <rect x={stop.x - 6} y={stop.houseY + 8} width="12" height="18" rx="2" fill={isLit ? colors.door : "#322F57"} />
                    </g>
                  )}

                  {/* Interactive Lantern on Post */}
                  <g
                    role="button"
                    tabIndex={0}
                    data-lantern-id={lesson.id}
                    data-next-lantern={isNext ? "true" : undefined}
                    aria-label={`${lesson.title} (${isLit ? `${stars} stars, lit` : isNext ? "next lantern" : "unlit"})`}
                    onClick={() => {
                      playPop();
                      onOpenLesson(lesson.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        playPop();
                        onOpenLesson(lesson.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <circle cx={stop.x} cy={stop.lanternY} r="28" fill="transparent" />
                    <rect x={stop.x - 2} y={stop.lanternY + 8} width="4" height="16" rx="2" fill={isLit || isNext ? "#9C6934" : "#3E3B63"} />

                    {isLit && <circle cx={stop.x} cy={stop.lanternY} r={stars === 3 ? 28 : 22} fill="url(#lanternHalo)" className="glow" />}
                    {isNext && (
                      <>
                        <circle cx={stop.x} cy={stop.lanternY} r="32" fill="url(#pulseHalo)" className="lantern-pulse" />
                        <circle
                          cx={stop.x}
                          cy={stop.lanternY}
                          r="21"
                          fill="none"
                          stroke="#FFE27A"
                          strokeWidth="2.5"
                          strokeDasharray="5 4"
                          className="lantern-pulse"
                        />
                        {/* Guided bouncing arrow for 6-year-olds */}
                        <text x={stop.x} y={stop.lanternY - 26} textAnchor="middle" fontSize="16" className="bob">
                          👇
                        </text>
                      </>
                    )}

                    <rect
                      x={stop.x - 10}
                      y={stop.lanternY - 12}
                      width="20"
                      height="24"
                      rx="7"
                      fill={isLit ? "#FFB830" : isNext ? "#FFD166" : "#4E4B78"}
                      stroke={isLit ? "#FFE699" : isNext ? "#FFF3B0" : "#656194"}
                      strokeWidth="2"
                    />
                    <rect x={stop.x - 7} y={stop.lanternY - 15} width="14" height="4" rx="2" fill={isLit || isNext ? "#B8661A" : "#38355E"} />

                    {(isLit || isNext) && (
                      <ellipse cx={stop.x} cy={stop.lanternY} rx="5" ry="7" fill="#FFF7D6" opacity={isLit ? 0.92 : 0.78} />
                    )}

                    {isLit && (
                      <text x={stop.x} y={stop.lanternY + 34} textAnchor="middle" fontSize="10" fill="#FFE066">
                        {"★".repeat(stars)}
                      </text>
                    )}
                    {isNext && (
                      <text x={stop.x} y={stop.lanternY + 35} textAnchor="middle" fontSize="10" fontWeight="800" fill="#FFF0A6">
                        NEXT
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Tap-Reaction Pop-up Toast right on the street! */}
          {tapReaction && (
            <div
              data-testid="street-tap-reaction"
              className="story-in mx-3 mb-2 flex items-center justify-between gap-2 rounded-2xl border border-amber-300/60 bg-white/95 px-3.5 py-2 text-xs font-extrabold text-ink shadow-md sm:mx-5"
            >
              <span className="flex items-center gap-2">
                <span className="text-base">{tapReaction.emoji}</span>
                <span>{tapReaction.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setTapReaction(null)}
                className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-black text-soft"
                aria-label="Close reaction"
              >
                ✕
              </button>
            </div>
          )}

          {/* Buddy walking along the lane + speech bubble with built-in replay speaker */}
          <div className="relative z-10 -mt-2 flex items-end gap-2 px-3 pb-3.5 sm:-mt-4 sm:px-5">
            <div
              className="flex items-end gap-1 transition-all duration-500"
              style={{ marginLeft: `min(${Math.max(0, buddyPercent - 18)}%, 22%)` }}
            >
              <button
                type="button"
                data-tap-target="buddy"
                aria-label="Tap your buddy on the lane"
                onClick={handleBuddyTap}
                className={cn("transition-transform active:scale-95", buddyBounce && "-translate-y-2 scale-110")}
              >
                <Buddy
                  avatar={child.avatar}
                  wearable={equipped.wearable}
                  mood={buddyBounce || (litCount === totalCount && totalCount > 0) ? "celebrating" : "happy"}
                  walking
                  className="h-16 w-16 shrink-0 drop-shadow-md sm:h-20 sm:w-20"
                />
              </button>
              {equipped.pet && (
                <button
                  type="button"
                  data-tap-target="pet"
                  aria-label="Tap your pet on the lane"
                  onClick={handlePetTap}
                  className="transition-transform active:scale-95"
                >
                  <BuddyPet petId={equipped.pet} className="mb-1 h-10 w-12 shrink-0 drop-shadow-sm" />
                </button>
              )}
            </div>
            <div className="mb-1.5 flex-1">
              <div className="inline-flex max-w-full items-center gap-2 rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-xs font-extrabold text-ink shadow-md sm:text-sm">
                <span>{nudge.display}</span>
                <button
                  type="button"
                  onClick={speakStreet}
                  aria-label="Replay buddy voice"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-yellow text-head"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BIG ICON-FIRST NEXT LANTERN CARD (guided path for 6-year-olds without reading) */}
      {nextLesson && (
        <div
          onClick={() => {
            playPop();
            onOpenLesson(nextLesson.id);
          }}
          className="card flex cursor-pointer flex-wrap items-center justify-between gap-3 border-edge bg-gradient-to-r from-[#FFF9E6] to-[#FFEFD1] p-4 transition hover:border-head"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="lantern-pulse grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-head bg-marigold text-3xl shadow-xs">
              {nextLesson.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-head px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  {nextIndex >= 0 ? "Next Lantern" : "Replay"}
                </span>
                <span className="text-xs font-extrabold text-soft">
                  {LANDMARKS[nextLesson.id]?.buildingName}
                </span>
              </div>
              <h3 className="head mt-0.5 truncate text-lg leading-tight text-ink sm:text-xl">
                {nextLesson.title}
              </h3>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playPop();
                onOpenLesson(nextLesson.id);
              }}
              data-testid="next-lantern-btn"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5 sm:flex-none"
            >
              <span>{nextIndex >= 0 ? "Light Lantern" : "Play Again"}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* LIT NEIGHBOR STORY CARD + QUICK ROOM/GAME SHORTCUTS */}
      {spotlightLandmark && spotlightLesson && (
        <div
          data-testid="neighbor-story"
          className="card flex flex-wrap items-center justify-between gap-3 border-emerald-200 bg-[#F3FCF6] p-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-emerald-300 bg-white text-2xl">
              {spotlightLandmark.neighborEmoji}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-emerald-800">
                ✨ {spotlightLandmark.buildingName} is open! Meet {spotlightLandmark.neighborName}:
              </div>
              <p className="mt-0.5 text-sm font-bold text-ink">{spotlightLandmark.story}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {bakeryLit && (
              <button
                type="button"
                onClick={() => {
                  playPop();
                  onOpenRotliKitchen();
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-ink shadow-[0_3px_0_#B86B14]"
              >
                <Gamepad2 className="h-4 w-4" /> Play Rotli Kitchen
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playPop();
                onOpenRoom();
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-edge bg-white px-3 text-xs font-extrabold text-head"
            >
              <Home className="h-4 w-4" /> Buddy Room
            </button>
            <button
              type="button"
              onClick={() => {
                playPop();
                onOpenShop();
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-edge bg-white px-3 text-xs font-extrabold text-head"
            >
              <Store className="h-4 w-4" /> Star Shop
            </button>
          </div>
        </div>
      )}

      {/* 3 NEIGHBORHOODS (FULL LESSON LIST FOR THIS STREET) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="head text-lg text-ink">Neighborhoods on {streetInfo.name}</h3>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-soft">
            <Sparkles className="h-3.5 w-3.5 text-head" /> Tap any lantern
          </span>
        </div>

        <div className="space-y-3">
          {NEIGHBORHOODS.map((nb) => {
            const nbLessons = streetLessons.filter((l) => l.subject === nb.id);
            return (
              <div key={nb.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-extrabold", nb.badgeClass)}>
                    {nb.emoji} {nb.name}
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {nbLessons.map((lesson) => {
                    const stars = child.lessonStars[lesson.id] ?? 0;
                    const isLit = stars > 0;
                    const isNext = nextLesson?.id === lesson.id && nextIndex >= 0;
                    const lm = LANDMARKS[lesson.id];
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          playPop();
                          onOpenLesson(lesson.id);
                        }}
                        className={cn(
                          "card flex items-center gap-3 p-3.5 text-left transition hover:-translate-y-0.5",
                          isNext && "border-head bg-[#FFF9E6] ring-2 ring-marigold",
                        )}
                      >
                        <div
                          className={cn(
                            "grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 text-2xl",
                            isLit
                              ? "border-amber-400 bg-yellow"
                              : isNext
                                ? "border-head bg-marigold"
                                : "border-hair bg-sand",
                          )}
                        >
                          {lesson.emoji}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-extrabold text-soft">
                              {isLit ? `🏮 ${lm?.buildingName ?? "Lit"}` : isNext ? "✨ Next Lantern" : lm?.buildingName ?? "Unlit"}
                            </span>
                            <span className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={cn(
                                    "h-3.5 w-3.5",
                                    n <= stars ? "fill-marigold text-head" : "text-hair",
                                  )}
                                />
                              ))}
                            </span>
                          </div>
                          <div className="head mt-0.5 truncate text-base leading-tight text-ink">
                            {lesson.title}
                          </div>
                          <div className="truncate text-xs font-bold text-soft">{lesson.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
