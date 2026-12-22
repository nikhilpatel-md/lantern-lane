"use client";

import { Check, Flame, RotateCcw, Rocket, Sparkles, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  HANDSON_GAMES_SPOKEN,
  generateBridgePatternRounds,
  generateFireflyWordRounds,
  generateNumberLineRounds,
  generateRocketPodRounds,
} from "@/content/hands-on-games";
import { pickChant } from "@/content/street";
import type { ChildProfile, GradeId } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { xpForQuestion } from "@/lib/rewards";
import {
  playBounce,
  playChantMelody,
  playChime,
  playMiss,
  playPop,
  playRocket,
  playSparkle,
  playTicketFly,
} from "@/lib/sfx";
import { say, stopVoice } from "@/lib/speech";
import { Buddy } from "./Buddy";
import { SpeakButton } from "./Speak";

interface GameShellProps {
  child: ChildProfile;
  grade: GradeId;
  onDone: (score: number, xp: number) => void;
  onExit: () => void;
}

function GameCompleteCard({
  child,
  title,
  score,
  total,
  xp,
  onReplay,
  onExit,
}: {
  child: ChildProfile;
  title: string;
  score: number;
  total: number;
  xp: number;
  onReplay: () => void;
  onExit: () => void;
}) {
  return (
    <section className="card story-in p-6 text-center">
      <Buddy
        avatar={child.avatar}
        wearable={child.equipped?.wearable}
        mood="celebrating"
        className="mx-auto h-28 w-28"
      />
      <h2 className="head mt-2 text-3xl">{title}</h2>
      <p className="mt-1 text-base font-bold text-soft">
        {score} of {total} solved on the first try!
      </p>
      <div className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-edge bg-yellow px-4 py-2 text-base font-extrabold text-head">
        <Sparkles className="h-5 w-5" /> +{xp} XP
      </div>
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            playPop();
            onReplay();
          }}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-hair bg-white px-4 font-extrabold text-ink"
        >
          <RotateCcw className="h-4 w-4" /> Play Again
        </button>
        <button
          type="button"
          onClick={() => {
            playPop();
            onExit();
          }}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-marigold px-4 font-extrabold text-ink shadow-[0_4px_0_#D68224]"
        >
          All Games
        </button>
      </div>
    </section>
  );
}

/* ==================== 1. MATH ROCKET (LOAD FUEL PODS & LAUNCH) ==================== */
export function MathRocketHandsOn({ child, grade, onDone, onExit }: GameShellProps) {
  const rounds = useMemo(() => generateRocketPodRounds(grade), [grade]);
  const [idx, setIdx] = useState(0);
  const [pods, setPods] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "low" | "high" | "launched">("idle");
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [done, setDone] = useState(false);

  const round = rounds[idx];
  const currentFuel = pods.reduce((sum, v) => sum + v, 0);
  const fillPct = Math.min(100, Math.round((currentFuel / Math.max(1, round.target)) * 100));

  useEffect(() => {
    void say(HANDSON_GAMES_SPOKEN.rocketIntro);
    return () => stopVoice();
  }, []);

  const addPod = (val: number) => {
    if (status === "launched") return;
    playPop();
    setStatus("idle");
    setPods((prev) => [...prev, val]);
  };

  const removePod = (podIndex: number) => {
    if (status === "launched") return;
    playPop();
    setStatus("idle");
    setPods((prev) => prev.filter((_, i) => i !== podIndex));
  };

  const ignite = () => {
    if (status === "launched") return;
    if (currentFuel === round.target) {
      const gained = xpForQuestion(misses);
      setStatus("launched");
      setScore((s) => s + (misses === 0 ? 1 : 0));
      setXp((x) => x + gained);
      setFeedback(round.successNote);
      playRocket();
      playTicketFly();
      void say(HANDSON_GAMES_SPOKEN.rocketWin);
      return;
    }

    const nextMiss = misses + 1;
    setMisses(nextMiss);
    playMiss();
    const isLow = currentFuel < round.target;
    setStatus(isLow ? "low" : "high");
    const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
    setFeedback(`${isLow ? "Too low" : "Too high"} (${currentFuel} fuel). ${hintText}`);
    void say(isLow ? HANDSON_GAMES_SPOKEN.rocketLow : HANDSON_GAMES_SPOKEN.rocketHigh);
  };

  const next = () => {
    playPop();
    stopVoice();
    if (idx + 1 < rounds.length) {
      setIdx((i) => i + 1);
      setPods([]);
      setMisses(0);
      setFeedback(null);
      setStatus("idle");
    } else {
      setDone(true);
      playChantMelody();
      onDone(score, xp);
      void say(pickChant(idx + xp));
    }
  };

  if (done) {
    return (
      <GameCompleteCard
        child={child}
        title="Rocket Mission Complete!"
        score={score}
        total={rounds.length}
        xp={xp}
        onReplay={() => {
          setIdx(0);
          setPods([]);
          setMisses(0);
          setFeedback(null);
          setStatus("idle");
          setScore(0);
          setXp(0);
          setDone(false);
        }}
        onExit={onExit}
      />
    );
  }

  return (
    <section
      data-testid="math-rocket-game"
      className="story-in overflow-hidden rounded-[26px] border-2 border-[#3C3478] bg-gradient-to-b from-[#131130] via-[#211B52] to-[#2C215C] p-4 text-white shadow-lg sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold text-amber-200">
          🚀 Math Rocket • Next stop: {round.planetEmoji} {round.planet}
        </span>
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#2B1F14]">
          {idx + 1}/{rounds.length} • +{xp} XP
        </span>
      </div>

      {/* Prompt */}
      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5">
        <div>
          <span className="rounded-full bg-amber-400/25 px-2.5 py-0.5 text-xs font-extrabold text-amber-200">
            {round.badge}
          </span>
          <h2 className="head mt-1 text-xl text-white sm:text-2xl">{round.prompt}</h2>
        </div>
        <SpeakButton text={HANDSON_GAMES_SPOKEN.rocketIntro} label="Hear how to play Math Rocket" small />
      </div>

      {/* Launchpad Stage */}
      <div className="relative mt-3 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/15 bg-[#0F0D28] px-4 py-4">
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-sky-200">Fuel Loaded</span>
            <span
              data-testid="rocket-fuel-value"
              className={cn(
                "rounded-full px-2.5 py-0.5 text-sm",
                status === "launched"
                  ? "bg-emerald-400 text-[#13291E]"
                  : status === "high"
                    ? "bg-rose-400 text-white"
                    : "bg-amber-300 text-[#2B1F14]",
              )}
            >
              {currentFuel}
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                status === "high" ? "bg-rose-400" : status === "launched" ? "bg-emerald-400" : "bg-amber-400",
              )}
              style={{ width: `${fillPct}%` }}
            />
          </div>

          {/* Loaded pods bay */}
          <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl bg-white/10 p-2">
            {pods.length === 0 ? (
              <span className="text-xs font-bold text-indigo-200/80">Tap fuel pods below to load!</span>
            ) : (
              pods.map((val, pIdx) => (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => removePod(pIdx)}
                  aria-label={`Remove ${val} fuel pod`}
                  className="rounded-lg border border-amber-300 bg-amber-400 px-2.5 py-1 text-xs font-black text-[#2B1F14] shadow-xs active:scale-95"
                >
                  +{val}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Animated Rocket */}
        <div className="relative flex h-32 w-20 shrink-0 flex-col items-center justify-end">
          <div className={cn("text-5xl transition-all duration-700", status === "launched" && "rocket-blast", (status === "low" || status === "high") && "shake")}>
            🚀
          </div>
          {status === "launched" && (
            <div className="mt-1 flex items-center gap-1 text-amber-300">
              <Flame className="h-6 w-6 fill-amber-400" />
            </div>
          )}
          <div className="mt-1 h-2 w-16 rounded-full bg-white/25" />
        </div>
      </div>

      {/* Fuel Pod Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {round.podValues.map((val) => (
            <button
              key={val}
              type="button"
              disabled={status === "launched"}
              data-pod-value={val}
              onClick={() => addPod(val)}
              className="inline-flex min-h-12 items-center gap-1 rounded-2xl border-2 border-amber-300 bg-amber-400 px-4 text-base font-black text-[#2B1F14] shadow-[0_4px_0_#B86B14] active:translate-y-0.5 disabled:opacity-40"
            >
              ⚡ +{val}
            </button>
          ))}
        </div>
        {pods.length > 0 && status !== "launched" && (
          <button
            type="button"
            onClick={() => {
              playPop();
              setPods([]);
              setStatus("idle");
            }}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-extrabold text-white"
          >
            <Undo2 className="h-4 w-4" /> Clear
          </button>
        )}
      </div>

      {/* Buddy Hint / Celebration */}
      {feedback && (
        <div
          data-testid="rocket-feedback"
          className={cn(
            "mt-3 flex items-center gap-3 rounded-2xl border-2 p-3 text-ink",
            status === "launched" ? "border-emerald-400 bg-[#ECFDF3]" : "border-amber-300 bg-[#FFF9E6]",
          )}
        >
          <Buddy
            avatar={child.avatar}
            wearable={child.equipped?.wearable}
            mood={status === "launched" ? "celebrating" : "thinking"}
            className="h-14 w-14 shrink-0"
          />
          <p className="text-sm font-extrabold">{feedback}</p>
        </div>
      )}

      {/* Ignite / Next Button */}
      <div className="mt-4">
        {status !== "launched" ? (
          <button
            type="button"
            onClick={ignite}
            data-testid="ignite-rocket-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 text-base font-black text-[#112A1D] shadow-[0_4px_0_#1D8A56] active:translate-y-0.5"
          >
            <Rocket className="h-5 w-5" /> Ignite Rocket!
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            data-testid="rocket-next-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-black text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
          >
            {idx + 1 < rounds.length ? "Next Planet →" : "Finish Mission 🎉"}
          </button>
        )}
      </div>
    </section>
  );
}

/* ==================== 2. LANTERN FLOAT (NUMBER LINE PLACEMENT) ==================== */
export function LanternFloatHandsOn({ child, grade, onDone, onExit }: GameShellProps) {
  const rounds = useMemo(() => generateNumberLineRounds(grade), [grade]);
  const [idx, setIdx] = useState(0);
  const [selectedTick, setSelectedTick] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [done, setDone] = useState(false);

  const round = rounds[idx];

  useEffect(() => {
    void say(HANDSON_GAMES_SPOKEN.floatIntro);
    return () => stopVoice();
  }, []);

  const release = () => {
    if (solved || selectedTick === null) return;
    if (selectedTick === round.targetIndex) {
      const gained = xpForQuestion(misses);
      setSolved(true);
      setScore((s) => s + (misses === 0 ? 1 : 0));
      setXp((x) => x + gained);
      setFeedback(round.successNote);
      playSparkle();
      playTicketFly();
      void say(HANDSON_GAMES_SPOKEN.floatWin);
      return;
    }

    const nextMiss = misses + 1;
    setMisses(nextMiss);
    playMiss();
    const goRight = selectedTick < round.targetIndex;
    const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
    setFeedback(`${goRight ? "Slide right →" : "← Slide left"} ${hintText}`);
    void say(goRight ? HANDSON_GAMES_SPOKEN.floatLow : HANDSON_GAMES_SPOKEN.floatHigh);
  };

  const next = () => {
    playPop();
    stopVoice();
    if (idx + 1 < rounds.length) {
      setIdx((i) => i + 1);
      setSelectedTick(null);
      setMisses(0);
      setFeedback(null);
      setSolved(false);
    } else {
      setDone(true);
      playChantMelody();
      onDone(score, xp);
      void say(pickChant(idx + xp + 1));
    }
  };

  if (done) {
    return (
      <GameCompleteCard
        child={child}
        title="Sky Full of Lanterns!"
        score={score}
        total={rounds.length}
        xp={xp}
        onReplay={() => {
          setIdx(0);
          setSelectedTick(null);
          setMisses(0);
          setFeedback(null);
          setSolved(false);
          setScore(0);
          setXp(0);
          setDone(false);
        }}
        onExit={onExit}
      />
    );
  }

  return (
    <section
      data-testid="lantern-float-game"
      className="story-in overflow-hidden rounded-[26px] border-2 border-[#4C347A] bg-gradient-to-b from-[#1A1642] via-[#2C1E5E] to-[#4A2D54] p-4 text-white shadow-lg sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold text-amber-200">
          🏮 Lantern Float • Number Line
        </span>
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#2B1F14]">
          {idx + 1}/{rounds.length} • +{xp} XP
        </span>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5">
        <div>
          <h2 className="head text-xl text-white sm:text-2xl">{round.prompt}</h2>
          <p className="mt-0.5 text-xs font-bold text-amber-100/90">
            Tap a glowing post on the number line to move your lantern, then release it!
          </p>
        </div>
        <SpeakButton text={HANDSON_GAMES_SPOKEN.floatIntro} label="Hear how to play Lantern Float" small />
      </div>

      {/* Floating Lantern Preview */}
      <div className="mt-4 flex flex-col items-center">
        <div
          className={cn(
            "flex flex-col items-center transition-all duration-700",
            solved ? "-translate-y-6 scale-110" : "float-slow",
          )}
        >
          <div className="grid h-18 w-16 place-items-center rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 to-orange-400 text-lg font-black text-[#3B210B] shadow-[0_0_24px_rgba(255,204,77,0.7)]">
            {round.lanternLabel}
          </div>
          {solved && <span className="mt-1 text-lg">✨🎆✨</span>}
        </div>
      </div>

      {/* Interactive Number Line */}
      <div className="mt-4 rounded-2xl border border-white/15 bg-black/25 p-3">
        <div className="relative flex items-center justify-between gap-1 overflow-x-auto pb-1">
          {round.ticks.map((tick, tIdx) => {
            const isPicked = selectedTick === tIdx;
            const isRight = solved && tIdx === round.targetIndex;
            return (
              <button
                key={tick.label}
                type="button"
                disabled={solved}
                data-tick-index={tIdx}
                onClick={() => {
                  playPop();
                  setSelectedTick(tIdx);
                }}
                className={cn(
                  "flex min-h-16 min-w-8 flex-1 flex-col items-center justify-end rounded-xl border-2 px-1 py-1.5 text-xs font-extrabold transition active:scale-95",
                  isRight
                    ? "border-emerald-300 bg-emerald-500/40 text-white"
                    : isPicked
                      ? "border-amber-300 bg-amber-400/30 text-amber-100 ring-2 ring-amber-300"
                      : "border-white/15 bg-white/5 text-indigo-100 hover:bg-white/15",
                )}
              >
                <span className="text-base leading-none">{isPicked ? "🏮" : "•"}</span>
                <span className="mt-1.5 text-[11px] font-black">{tick.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          data-testid="float-feedback"
          className={cn(
            "mt-3 flex items-center gap-3 rounded-2xl border-2 p-3 text-ink",
            solved ? "border-emerald-400 bg-[#ECFDF3]" : "border-amber-300 bg-[#FFF9E6]",
          )}
        >
          <Buddy
            avatar={child.avatar}
            wearable={child.equipped?.wearable}
            mood={solved ? "celebrating" : "thinking"}
            className="h-14 w-14 shrink-0"
          />
          <p className="text-sm font-extrabold">{feedback}</p>
        </div>
      )}

      <div className="mt-4">
        {!solved ? (
          <button
            type="button"
            disabled={selectedTick === null}
            onClick={release}
            data-testid="release-lantern-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-black text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5 disabled:opacity-45"
          >
            <Check className="h-5 w-5" /> Release Lantern!
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            data-testid="float-next-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 text-base font-black text-[#112A1D] shadow-[0_4px_0_#1D8A56]"
          >
            {idx + 1 < rounds.length ? "Next Lantern →" : "Finish Festival 🎉"}
          </button>
        )}
      </div>
    </section>
  );
}

/* ==================== 3. FIREFLY WORD CATCH (MOVING FIREFLIES) ==================== */
export function FireflyCatchHandsOn({ child, grade, onDone, onExit }: GameShellProps) {
  const rounds = useMemo(() => generateFireflyWordRounds(grade), [grade]);
  const [idx, setIdx] = useState(0);
  const [caughtCount, setCaughtCount] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [wobbleIdx, setWobbleIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [done, setDone] = useState(false);

  const round = rounds[idx];
  const solved = caughtCount >= round.parts.length;

  // Deterministic shuffled meadow fireflies per round
  const fireflies = useMemo(() => {
    const all = [
      ...round.parts.map((text, i) => ({ id: `p-${i}`, text, order: i })),
      ...round.distractors.map((text, i) => ({ id: `d-${i}`, text, order: -1 })),
    ];
    // Deterministic shuffle by round id
    return all
      .map((item, i) => ({ item, k: ((i * 7 + round.word.length * 3) % 11) }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.item);
  }, [round]);

  useEffect(() => {
    void say(HANDSON_GAMES_SPOKEN.fireflyIntro);
    return () => stopVoice();
  }, []);

  const catchFly = (fly: { id: string; text: string; order: number }, fIdx: number) => {
    if (solved) return;
    const expected = round.parts[caughtCount];
    if (fly.text === expected) {
      playBounce();
      const nextCount = caughtCount + 1;
      setCaughtCount(nextCount);
      setWobbleIdx(null);
      if (nextCount >= round.parts.length) {
        const gained = xpForQuestion(misses);
        setScore((s) => s + (misses === 0 ? 1 : 0));
        setXp((x) => x + gained);
        setFeedback(`You built "${round.word}"! The whole word jar is glowing!`);
        playChime(idx + 1);
        playTicketFly();
        void say(HANDSON_GAMES_SPOKEN.fireflyWin);
      } else {
        setFeedback(`Nice catch! Now catch part ${nextCount + 1} of ${round.parts.length}.`);
      }
    } else {
      const nextMiss = misses + 1;
      setMisses(nextMiss);
      setWobbleIdx(fIdx);
      playMiss();
      const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
      setFeedback(hintText);
      void say(HANDSON_GAMES_SPOKEN.fireflyMiss);
    }
  };

  const next = () => {
    playPop();
    stopVoice();
    if (idx + 1 < rounds.length) {
      setIdx((i) => i + 1);
      setCaughtCount(0);
      setMisses(0);
      setFeedback(null);
      setWobbleIdx(null);
    } else {
      setDone(true);
      playChantMelody();
      onDone(score, xp);
      void say(pickChant(idx + xp + 2));
    }
  };

  if (done) {
    return (
      <GameCompleteCard
        child={child}
        title="Firefly Jar Glowing!"
        score={score}
        total={rounds.length}
        xp={xp}
        onReplay={() => {
          setIdx(0);
          setCaughtCount(0);
          setMisses(0);
          setFeedback(null);
          setScore(0);
          setXp(0);
          setDone(false);
        }}
        onExit={onExit}
      />
    );
  }

  return (
    <section
      data-testid="firefly-catch-game"
      className="story-in overflow-hidden rounded-[26px] border-2 border-[#1F5E5B] bg-gradient-to-b from-[#0E2F36] via-[#134245] to-[#1A3550] p-4 text-white shadow-lg sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold text-lime-200">
          ✨ Firefly Word Catch
        </span>
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#2B1F14]">
          {idx + 1}/{rounds.length} • +{xp} XP
        </span>
      </div>

      {/* Clue & Word Jar */}
      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 text-3xl">
            {round.emoji}
          </span>
          <div>
            <h2 className="head text-lg leading-snug text-white sm:text-xl">{round.clue}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {round.parts.map((part, pIdx) => {
                const filled = pIdx < caughtCount;
                return (
                  <span
                    key={pIdx}
                    className={cn(
                      "grid min-h-9 min-w-10 place-items-center rounded-xl border-2 px-2.5 text-base font-black",
                      filled
                        ? "border-lime-300 bg-lime-300 text-[#16301C]"
                        : pIdx === caughtCount
                          ? "border-amber-300 bg-white/15 text-amber-200 lantern-pulse"
                          : "border-white/20 bg-white/5 text-white/40",
                    )}
                  >
                    {filled ? part : "?"}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
        <SpeakButton text={HANDSON_GAMES_SPOKEN.fireflyIntro} label="Hear how to play Firefly Catch" small />
      </div>

      {/* Twilight Meadow with Moving Fireflies */}
      <div className="mt-3 grid grid-cols-3 gap-2.5 rounded-2xl border border-emerald-400/25 bg-[#092026] p-4">
        {fireflies.map((fly, fIdx) => {
          const alreadyCaught = fly.order >= 0 && fly.order < caughtCount;
          return (
            <button
              key={fly.id}
              type="button"
              disabled={alreadyCaught || solved}
              data-firefly-text={fly.text}
              onClick={() => catchFly(fly, fIdx)}
              style={{ animationDelay: `${(fIdx % 4) * 0.45}s` }}
              className={cn(
                "firefly-bob flex min-h-16 flex-col items-center justify-center rounded-full border-2 px-3 py-2 text-base font-black transition active:scale-90",
                alreadyCaught
                  ? "scale-75 border-emerald-600/30 bg-emerald-950/30 text-emerald-500/40"
                  : wobbleIdx === fIdx
                    ? "shake border-rose-300 bg-rose-400/30 text-white"
                    : "border-lime-200 bg-gradient-to-b from-[#E8FF8A] to-[#B7E84A] text-[#1D3212] shadow-[0_0_18px_rgba(210,255,110,0.55)]",
              )}
            >
              <span className="text-xs leading-none">✨</span>
              <span>{fly.text}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          data-testid="firefly-feedback"
          className={cn(
            "mt-3 flex items-center gap-3 rounded-2xl border-2 p-3 text-ink",
            solved ? "border-emerald-400 bg-[#ECFDF3]" : "border-amber-300 bg-[#FFF9E6]",
          )}
        >
          <Buddy
            avatar={child.avatar}
            wearable={child.equipped?.wearable}
            mood={solved ? "celebrating" : "thinking"}
            className="h-14 w-14 shrink-0"
          />
          <p className="text-sm font-extrabold">{feedback}</p>
        </div>
      )}

      {solved && (
        <button
          type="button"
          onClick={next}
          data-testid="firefly-next-btn"
          className="mt-4 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-black text-ink shadow-[0_4px_0_#D68224]"
        >
          {idx + 1 < rounds.length ? "Next Word →" : "Finish Meadow 🎉"}
        </button>
      )}
    </section>
  );
}

/* ==================== 4. BRIDGE BUILDER (PLACE PATTERN STONES) ==================== */
export function BridgeBuilderHandsOn({ child, grade, onDone, onExit }: GameShellProps) {
  const rounds = useMemo(() => generateBridgePatternRounds(grade), [grade]);
  const [idx, setIdx] = useState(0);
  const [placed, setPlaced] = useState<(string | null)[]>(() => rounds[0].answers.map(() => null));
  const [badGapIndices, setBadGapIndices] = useState<number[]>([]);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [xp, setXp] = useState(0);
  const [done, setDone] = useState(false);

  const round = rounds[idx];

  useEffect(() => {
    void say(HANDSON_GAMES_SPOKEN.bridgeIntro);
    return () => stopVoice();
  }, []);

  const placeStone = (stone: string) => {
    if (solved) return;
    const emptyGap = placed.findIndex((p) => p === null);
    if (emptyGap < 0) return;
    playPop();
    setBadGapIndices([]);
    setPlaced((prev) => prev.map((v, i) => (i === emptyGap ? stone : v)));
  };

  const clearGap = (gapIdx: number) => {
    if (solved) return;
    playPop();
    setBadGapIndices([]);
    setPlaced((prev) => prev.map((v, i) => (i === gapIdx ? null : v)));
  };

  const testBridge = () => {
    if (solved || placed.some((p) => p === null)) return;
    const wrong = placed
      .map((val, i) => (val !== round.answers[i] ? i : -1))
      .filter((i) => i >= 0);

    if (wrong.length === 0) {
      const gained = xpForQuestion(misses);
      setSolved(true);
      setBadGapIndices([]);
      setScore((s) => s + (misses === 0 ? 1 : 0));
      setXp((x) => x + gained);
      setFeedback("Every stone locked in! Your buddy hopped across the lantern river!");
      playSparkle();
      playTicketFly();
      void say(HANDSON_GAMES_SPOKEN.bridgeWin);
      return;
    }

    const nextMiss = misses + 1;
    setMisses(nextMiss);
    setBadGapIndices(wrong);
    playMiss();
    const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
    setFeedback(`Tap a wobbling stone to swap it! ${hintText}`);
    void say(HANDSON_GAMES_SPOKEN.bridgeMiss);
  };

  const next = () => {
    playPop();
    stopVoice();
    if (idx + 1 < rounds.length) {
      const nextRound = rounds[idx + 1];
      setIdx((i) => i + 1);
      setPlaced(nextRound.answers.map(() => null));
      setBadGapIndices([]);
      setMisses(0);
      setFeedback(null);
      setSolved(false);
    } else {
      setDone(true);
      playChantMelody();
      onDone(score, xp);
      void say(pickChant(idx + xp + 3));
    }
  };

  if (done) {
    return (
      <GameCompleteCard
        child={child}
        title="River Crossed!"
        score={score}
        total={rounds.length}
        xp={xp}
        onReplay={() => {
          setIdx(0);
          setPlaced(rounds[0].answers.map(() => null));
          setBadGapIndices([]);
          setMisses(0);
          setFeedback(null);
          setSolved(false);
          setScore(0);
          setXp(0);
          setDone(false);
        }}
        onExit={onExit}
      />
    );
  }

  let gapCounter = 0;

  return (
    <section
      data-testid="bridge-builder-game"
      className="story-in overflow-hidden rounded-[26px] border-2 border-[#1F6A73] bg-gradient-to-b from-[#0E3647] via-[#135163] to-[#17686B] p-4 text-white shadow-lg sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-extrabold text-cyan-100">
          🌉 Bridge Builder • Pattern Stones
        </span>
        <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#2B1F14]">
          {idx + 1}/{rounds.length} • +{xp} XP
        </span>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5">
        <div>
          <h2 className="head text-lg leading-snug text-white sm:text-xl">{round.prompt}</h2>
          <p className="mt-0.5 text-xs font-bold text-cyan-100/90">
            Tap stones below to snap them into the glowing gaps. Tap a placed stone to remove it.
          </p>
        </div>
        <SpeakButton text={HANDSON_GAMES_SPOKEN.bridgeIntro} label="Hear how to play Bridge Builder" small />
      </div>

      {/* Lantern River & Stepping Stones */}
      <div className="mt-3 rounded-2xl border border-cyan-300/25 bg-[#0A2B38] p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div className={cn("transition-all duration-700", solved && "translate-x-48 opacity-0")}>
            <Buddy avatar={child.avatar} wearable={child.equipped?.wearable} mood="happy" className="h-12 w-12" />
          </div>
          <div className="flex items-center gap-1">
            {solved && (
              <Buddy avatar={child.avatar} wearable={child.equipped?.wearable} mood="celebrating" className="h-12 w-12" />
            )}
            <span className="text-2xl">🏮</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {round.slots.map((slot, sIdx) => {
            if (slot !== null) {
              return (
                <div
                  key={sIdx}
                  className="grid h-13 min-w-12 place-items-center rounded-2xl border-2 border-cyan-200/40 bg-cyan-900/70 px-2.5 text-lg font-black text-white"
                >
                  {slot}
                </div>
              );
            }
            const thisGap = gapCounter++;
            const val = placed[thisGap];
            const isBad = badGapIndices.includes(thisGap);
            return (
              <button
                key={sIdx}
                type="button"
                data-bridge-gap={thisGap}
                onClick={() => val && clearGap(thisGap)}
                className={cn(
                  "grid h-13 min-w-13 place-items-center rounded-2xl border-2 border-dashed px-2.5 text-lg font-black transition",
                  solved
                    ? "border-emerald-300 bg-emerald-400 text-[#112A1D]"
                    : isBad
                      ? "shake border-rose-300 bg-rose-500/40 text-white"
                      : val
                        ? "border-amber-300 bg-amber-300 text-[#2B1F14]"
                        : "border-amber-300/80 bg-white/10 text-amber-200 lantern-pulse",
                )}
              >
                {val ?? "?"}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stone Bank */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {round.tray.map((stone, tIdx) => (
          <button
            key={`${stone}-${tIdx}`}
            type="button"
            disabled={solved || !placed.includes(null)}
            data-bridge-stone={stone}
            onClick={() => placeStone(stone)}
            className="grid min-h-12 min-w-14 place-items-center rounded-2xl border-2 border-amber-200 bg-amber-300 px-3.5 text-lg font-black text-[#2B1F14] shadow-[0_4px_0_#B8741C] active:translate-y-0.5 disabled:opacity-45"
          >
            {stone}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          data-testid="bridge-feedback"
          className={cn(
            "mt-3 flex items-center gap-3 rounded-2xl border-2 p-3 text-ink",
            solved ? "border-emerald-400 bg-[#ECFDF3]" : "border-amber-300 bg-[#FFF9E6]",
          )}
        >
          <Buddy
            avatar={child.avatar}
            wearable={child.equipped?.wearable}
            mood={solved ? "celebrating" : "thinking"}
            className="h-14 w-14 shrink-0"
          />
          <p className="text-sm font-extrabold">{feedback}</p>
        </div>
      )}

      <div className="mt-4">
        {!solved ? (
          <button
            type="button"
            disabled={placed.includes(null)}
            onClick={testBridge}
            data-testid="test-bridge-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-black text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5 disabled:opacity-45"
          >
            <Check className="h-5 w-5" /> Test Bridge!
          </button>
        ) : (
          <button
            type="button"
            onClick={next}
            data-testid="bridge-next-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 text-base font-black text-[#112A1D] shadow-[0_4px_0_#1D8A56]"
          >
            {idx + 1 < rounds.length ? "Next River →" : "Finish Bridge 🎉"}
          </button>
        )}
      </div>
    </section>
  );
}
