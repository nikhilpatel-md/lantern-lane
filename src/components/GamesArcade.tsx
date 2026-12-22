"use client";

import { ArrowLeft, Flame, RotateCcw, Sparkles, Star, Trophy } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GAMES_META,
  generateBridgeRound,
  generateFireflyRound,
  generateMathRound,
  getMemoryPairs,
  type BridgeRound,
  type FireflyRound,
  type MathRound,
} from "@/content/games";
import { GAME_WIN, TRY_AGAIN, pickCheer } from "@/content/lantern";
import { xpForQuestion } from "@/lib/rewards";
import { GRADES, type ChildProfile, type GameId, type GradeId } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playChime, playFanfare, playFlip, playMiss, playPop, playRocket } from "@/lib/sfx";
import { say, sayAll } from "@/lib/speech";
import { RotliKitchen } from "./RotliKitchen";
import { BridgeBuilderHandsOn, FireflyCatchHandsOn, LanternFloatHandsOn, MathRocketHandsOn } from "./HandsOnGames";

interface GamesArcadeProps {
  child: ChildProfile;
  onFinishGame: (gameId: GameId, score: number, xpEarned: number) => void;
  initialGame?: GameId | null;
  onConsumedInitialGame?: () => void;
}

const TOTAL_ROUNDS = 5;

export function GamesArcade({ child, onFinishGame, initialGame = null, onConsumedInitialGame }: GamesArcadeProps) {
  const [grade, setGrade] = useState<GradeId>(child.grade);
  const [activeGame, setActiveGame] = useState<GameId | null>(initialGame);

  useEffect(() => {
    if (initialGame) {
      setActiveGame(initialGame);
      onConsumedInitialGame?.();
    }
  }, [initialGame, onConsumedInitialGame]);

  useEffect(() => {
    setGrade(child.grade);
  }, [child.grade]);

  if (activeGame) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playPop();
              setActiveGame(null);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-hair bg-white px-4 text-sm font-extrabold text-ink shadow-sm active:translate-y-0.5"
          >
            <ArrowLeft className="h-4 w-4" /> All Games
          </button>
          <span className="rounded-full bg-yellow px-3 py-1 text-xs font-extrabold text-head">
            Grade {grade === "K" ? "K" : grade}
          </span>
        </div>

        {activeGame === "rotli-kitchen" && (
          <RotliKitchen child={{ ...child, grade }} onComplete={(score, xp) => onFinishGame("rotli-kitchen", score, xp)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === "lantern-float" && (
          <LanternFloatHandsOn child={child} grade={grade} onDone={(score, xp) => onFinishGame("lantern-float", score, xp)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === "firefly-catch" && (
          <FireflyCatchHandsOn child={child} grade={grade} onDone={(score, xp) => onFinishGame("firefly-catch", score, xp)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === "bridge-builder" && (
          <BridgeBuilderHandsOn child={child} grade={grade} onDone={(score, xp) => onFinishGame("bridge-builder", score, xp)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === "math-rocket" && (
          <MathRocketHandsOn child={child} grade={grade} onDone={(score, xp) => onFinishGame("math-rocket", score, xp)} onExit={() => setActiveGame(null)} />
        )}
        {activeGame === "memory-lanterns" && (
          <MemoryLanternsGame grade={grade} onDone={(score, xp) => onFinishGame("memory-lanterns", score, xp)} onExit={() => setActiveGame(null)} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="head text-2xl">Animated Games Arcade</h2>
            <p className="text-sm font-bold text-soft">Grade-matched fun for Math, Reading & Logic</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-yellow px-3 py-1 text-xs font-extrabold text-head">
            <Sparkles className="h-3.5 w-3.5" /> 6 Games
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Game difficulty grade">
          <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-soft">Level:</span>
          {GRADES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                playPop();
                setGrade(g.id);
              }}
              className={cn(
                "min-h-9 rounded-full border-2 px-3 text-xs font-extrabold transition",
                grade === g.id ? "border-head bg-marigold text-ink shadow-sm" : "border-hair bg-sand text-soft hover:bg-peach",
              )}
            >
              {g.short}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {GAMES_META.map((game) => {
          const best = child.gameBest[game.id] ?? 0;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                playPop();
                setActiveGame(game.id);
              }}
              className="group relative overflow-hidden rounded-3xl border-2 border-hair bg-white text-left shadow-[0_10px_24px_rgba(150,96,48,0.1)] transition active:translate-y-0.5"
            >
              <div className={cn("relative flex h-24 items-center justify-between bg-gradient-to-br px-4 text-white", game.gradient)}>
                <span className="text-4xl drop-shadow float-slow">{game.emoji}</span>
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-extrabold backdrop-blur-xs">
                  {game.subject}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="head text-xl text-ink">{game.title}</h3>
                  {best > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-yellow px-2.5 py-0.5 text-xs font-extrabold text-head">
                      <Trophy className="h-3.5 w-3.5" /> {best}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm font-semibold text-soft">{game.tagline}</p>
                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-marigold px-4 py-1.5 text-xs font-extrabold text-ink shadow-[0_3px_0_#D68224]">
                  Play Now
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ==================== Shared Game Finish Banner ==================== */
function GameWinCard({
  title,
  score,
  subtitle,
  onReplay,
  onExit,
}: {
  title: string;
  score: number;
  subtitle: string;
  onReplay: () => void;
  onExit: () => void;
}) {
  return (
    <div className="card story-in relative overflow-hidden p-6 text-center">
      <div className="text-5xl bob">🎆</div>
      <h3 className="head mt-2 text-2xl">{title}</h3>
      <p className="mt-1 text-sm font-bold text-soft">{subtitle}</p>
      <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-2xl border-2 border-edge bg-yellow px-5 py-2.5 text-xl font-extrabold text-head">
        <Star className="h-5 w-5 fill-marigold text-head" /> Score: {score}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
        >
          <RotateCcw className="h-4 w-4" /> Play Again
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex min-h-12 items-center gap-2 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
        >
          Back to Arcade
        </button>
      </div>
    </div>
  );
}

/* ==================== 1. LANTERN FLOAT (Math) ==================== */
function LanternFloatGame({ grade, onDone, onExit }: { grade: GradeId; onDone: (s: number, xp: number) => void; onExit: () => void }) {
  const [roundNum, setRoundNum] = useState(1);
  const [round, setRound] = useState<MathRound>(() => generateMathRound(grade));
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [status, setStatus] = useState<"playing" | "correct" | "wrong" | "done">("playing");
  const [lastCheer, setLastCheer] = useState("");
  const [sparkIdx, setSparkIdx] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [xp, setXp] = useState(0);

  const reset = useCallback(() => {
    setRoundNum(1);
    setRound(generateMathRound(grade));
    setScore(0);
    setCombo(0);
    setStatus("playing");
    setSparkIdx(null);
    setMisses(0);
    setXp(0);
  }, [grade]);

  const handleTap = (idx: number) => {
    if (status !== "playing") return;
    if (idx === round.answerIndex) {
      const nextCombo = combo + 1;
      const pts = 20 + nextCombo * 5;
      const nextScore = score + pts;
      setCombo(nextCombo);
      setScore(nextScore);
      setSparkIdx(idx);
      setStatus("correct");
      const nextXp = xp + xpForQuestion(misses);
      setXp(nextXp);
      setMisses(0);
      playChime(nextCombo);
      const cheer = pickCheer(lastCheer);
      setLastCheer(cheer);
      void say(cheer);
      if (roundNum >= TOTAL_ROUNDS) {
        setTimeout(() => {
          playFanfare();
          void say(GAME_WIN);
          onDone(nextScore, nextXp);
          setStatus("done");
        }, 700);
      }
    } else {
      setCombo(0);
      setMisses((m) => m + 1);
      setStatus("wrong");
      playMiss();
      setTimeout(() => setStatus("playing"), 550);
    }
  };

  const nextRound = () => {
    playPop();
    setRoundNum((r) => r + 1);
    setRound(generateMathRound(grade));
    setSparkIdx(null);
    setMisses(0);
    setStatus("playing");
  };

  if (status === "done") {
    return (
      <GameWinCard
        title="Sky Lit Up!"
        score={score}
        subtitle={`You floated ${TOTAL_ROUNDS} math lanterns into the twilight sky!`}
        onReplay={reset}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-indigo-900 bg-gradient-to-b from-indigo-950 via-purple-950 to-amber-950 p-4 text-white shadow-xl">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="rounded-full bg-white/15 px-3 py-1">🏮 Lantern {roundNum}/{TOTAL_ROUNDS}</span>
        <div className="flex items-center gap-2">
          {combo >= 2 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-1 text-amber-200">
              <Flame className="h-3.5 w-3.5" /> {combo}x Combo
            </span>
          ) : null}
          <span className="rounded-full bg-amber-400 px-3 py-1 text-indigo-950">Score: {score}</span>
        </div>
      </div>

      {/* Starry sky prompt */}
      <div className="relative mt-4 rounded-2xl border border-amber-300/30 bg-white/10 p-4 text-center backdrop-blur-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-200">Tap the matching sky lantern</div>
        <div className="head mt-1 text-3xl text-amber-100 sm:text-4xl">{round.prompt}</div>
      </div>

      {/* Animated Floating Lanterns Playfield */}
      <div className="relative mt-5 grid grid-cols-2 gap-4 py-2">
        {round.choices.map((choice, i) => {
          const isLit = sparkIdx === i;
          return (
            <button
              key={`${roundNum}-${i}`}
              type="button"
              onClick={() => handleTap(i)}
              style={{ animationDelay: `${i * 0.45}s` }}
              className={cn(
                "float-slow relative flex min-h-28 flex-col items-center justify-center rounded-3xl border-2 px-3 py-4 transition active:scale-95",
                isLit
                  ? "border-amber-200 bg-gradient-to-b from-amber-300 to-orange-500 text-indigo-950 shadow-[0_0_30px_rgba(251,191,36,0.9)]"
                  : "border-amber-400/60 bg-gradient-to-b from-amber-500/90 via-orange-600/90 to-rose-700/90 text-white shadow-[0_10px_25px_rgba(245,158,11,0.35)]",
                status === "wrong" && "shake",
              )}
            >
              <span className="text-2xl">{isLit ? "🎆" : "🏮"}</span>
              <span className="head mt-1 text-2xl text-current">{choice}</span>
            </button>
          );
        })}
      </div>

      {status === "correct" && roundNum < TOTAL_ROUNDS ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-500/25 px-4 py-3">
          <span className="text-sm font-extrabold text-emerald-100">✨ {lastCheer}</span>
          <button
            type="button"
            onClick={nextRound}
            className="min-h-10 rounded-xl bg-amber-300 px-4 text-sm font-extrabold text-indigo-950 shadow-sm"
          >
            Next Lantern →
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ==================== 2. FIREFLY WORD CATCH (Reading) ==================== */
function FireflyCatchGame({ grade, onDone, onExit }: { grade: GradeId; onDone: (s: number, xp: number) => void; onExit: () => void }) {
  const [roundNum, setRoundNum] = useState(1);
  const [round, setRound] = useState<FireflyRound>(() => generateFireflyRound(grade));
  const [score, setScore] = useState(0);
  const [caughtIdx, setCaughtIdx] = useState<number | null>(null);
  const [status, setStatus] = useState<"playing" | "correct" | "wrong" | "done">("playing");
  const [lastCheer, setLastCheer] = useState("");
  const [misses, setMisses] = useState(0);
  const [xp, setXp] = useState(0);

  const reset = useCallback(() => {
    setRoundNum(1);
    setRound(generateFireflyRound(grade));
    setScore(0);
    setCaughtIdx(null);
    setStatus("playing");
    setMisses(0);
    setXp(0);
  }, [grade]);

  const handleCatch = (idx: number) => {
    if (status !== "playing") return;
    if (idx === round.answerIndex) {
      const nextScore = score + 25;
      setScore(nextScore);
      setCaughtIdx(idx);
      setStatus("correct");
      const nextXp = xp + xpForQuestion(misses);
      setXp(nextXp);
      setMisses(0);
      playChime(roundNum);
      const cheer = pickCheer(lastCheer);
      setLastCheer(cheer);
      void say(cheer);
      if (roundNum >= TOTAL_ROUNDS) {
        setTimeout(() => {
          playFanfare();
          void say(GAME_WIN);
          onDone(nextScore, nextXp);
          setStatus("done");
        }, 700);
      }
    } else {
      setMisses((m) => m + 1);
      setStatus("wrong");
      playMiss();
      setTimeout(() => setStatus("playing"), 550);
    }
  };

  const nextRound = () => {
    playPop();
    setRoundNum((r) => r + 1);
    setRound(generateFireflyRound(grade));
    setCaughtIdx(null);
    setStatus("playing");
  };

  if (status === "done") {
    return (
      <GameWinCard
        title="Meadow Master!"
        score={score}
        subtitle={`You caught all ${TOTAL_ROUNDS} glowing word fireflies!`}
        onReplay={reset}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-emerald-900 bg-gradient-to-b from-teal-950 via-emerald-950 to-slate-950 p-4 text-white shadow-xl">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="rounded-full bg-white/15 px-3 py-1">✨ Firefly {roundNum}/{TOTAL_ROUNDS}</span>
        <span className="rounded-full bg-lime-300 px-3 py-1 text-emerald-950">Score: {score}</span>
      </div>

      <div className="mt-4 rounded-2xl border border-lime-300/30 bg-white/10 p-4 text-center">
        <div className="text-xs font-bold uppercase tracking-wider text-lime-200">Twilight Meadow Challenge</div>
        <div className="head mt-1 text-xl text-lime-100 sm:text-2xl">{round.prompt}</div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 py-2">
        {round.choices.map((word, i) => {
          const caught = caughtIdx === i;
          return (
            <button
              key={`${roundNum}-${i}`}
              type="button"
              onClick={() => handleCatch(i)}
              style={{ animationDelay: `${i * 0.35}s` }}
              className={cn(
                "firefly-bob flex min-h-24 flex-col items-center justify-center rounded-full border-2 px-3 py-3 transition active:scale-95",
                caught
                  ? "border-yellow-200 bg-lime-300 text-emerald-950 shadow-[0_0_28px_rgba(190,242,100,0.95)]"
                  : "border-lime-300/60 bg-emerald-800/80 text-lime-50 shadow-[0_0_18px_rgba(163,230,53,0.28)]",
                status === "wrong" && "shake",
              )}
            >
              <span className="text-xl">{caught ? "🌟" : "✨"}</span>
              <span className="head mt-0.5 text-xl text-current">{word}</span>
            </button>
          );
        })}
      </div>

      {status === "correct" && roundNum < TOTAL_ROUNDS ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-lime-400/20 px-4 py-3">
          <span className="text-sm font-extrabold text-lime-100">✨ {lastCheer}</span>
          <button
            type="button"
            onClick={nextRound}
            className="min-h-10 rounded-xl bg-lime-300 px-4 text-sm font-extrabold text-emerald-950"
          >
            Next Firefly →
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ==================== 3. BRIDGE BUILDER (Logic) ==================== */
function BridgeBuilderGame({ grade, onDone, onExit }: { grade: GradeId; onDone: (s: number, xp: number) => void; onExit: () => void }) {
  const [step, setStep] = useState(0); // 0..TOTAL_ROUNDS
  const [round, setRound] = useState<BridgeRound>(() => generateBridgeRound(grade));
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<"playing" | "correct" | "wrong" | "done">("playing");
  const [lastCheer, setLastCheer] = useState("");
  const [misses, setMisses] = useState(0);
  const [xp, setXp] = useState(0);

  const reset = useCallback(() => {
    setStep(0);
    setRound(generateBridgeRound(grade));
    setScore(0);
    setStatus("playing");
    setMisses(0);
    setXp(0);
  }, [grade]);

  const handlePick = (idx: number) => {
    if (status !== "playing") return;
    if (idx === round.answerIndex) {
      const nextStep = step + 1;
      const nextScore = score + 25;
      setStep(nextStep);
      setScore(nextScore);
      setStatus("correct");
      const nextXp = xp + xpForQuestion(misses);
      setXp(nextXp);
      setMisses(0);
      playChime(nextStep);
      const cheer = pickCheer(lastCheer);
      setLastCheer(cheer);
      void say(cheer);
      if (nextStep >= TOTAL_ROUNDS) {
        setTimeout(() => {
          playFanfare();
          void say(GAME_WIN);
          onDone(nextScore, nextXp);
          setStatus("done");
        }, 700);
      }
    } else {
      setMisses((m) => m + 1);
      setStatus("wrong");
      playMiss();
      setTimeout(() => setStatus("playing"), 550);
    }
  };

  const nextStone = () => {
    playPop();
    setRound(generateBridgeRound(grade));
    setStatus("playing");
  };

  if (status === "done") {
    return (
      <GameWinCard
        title="River Crossed!"
        score={score}
        subtitle="Your friendly owl crossed every stepping stone safely to the lantern pagoda!"
        onReplay={reset}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-cyan-900 bg-gradient-to-b from-sky-950 via-cyan-900 to-emerald-950 p-4 text-white shadow-xl">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="rounded-full bg-white/15 px-3 py-1">🦉 Stone {Math.min(step + 1, TOTAL_ROUNDS)}/{TOTAL_ROUNDS}</span>
        <span className="rounded-full bg-amber-300 px-3 py-1 text-sky-950">Score: {score}</span>
      </div>

      {/* Animated River Progress Track */}
      <div className="mt-4 rounded-2xl bg-sky-950/60 p-3">
        <div className="flex items-center justify-between gap-1">
          {Array.from({ length: TOTAL_ROUNDS + 1 }, (_, i) => (
            <div key={i} className="flex flex-1 flex-col items-center">
              <div className="h-7 text-xl">{step === i ? <span className="inline-block bob">🦉</span> : i === TOTAL_ROUNDS ? "🏯" : ""}</div>
              <div
                className={cn(
                  "h-3 w-full rounded-full transition-all",
                  i <= step ? "bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.8)]" : "bg-cyan-700/60",
                )}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Pattern Stones */}
      <div className="mt-4 rounded-2xl border border-cyan-300/30 bg-white/10 p-4 text-center">
        <div className="text-xs font-bold uppercase tracking-wider text-cyan-200">{round.prompt}</div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {round.stones.map((s, i) => (
            <span
              key={i}
              className={cn(
                "grid min-h-11 min-w-11 place-items-center rounded-xl border-2 px-2.5 text-lg font-extrabold",
                s === "?" ? "border-amber-300 bg-amber-300/20 text-amber-200" : "border-cyan-200/40 bg-white/15 text-white",
              )}
            >
              {s}
            </span>
          ))}
        </div>
      </div>

      {/* Choice Tiles */}
      <div className={cn("mt-4 grid grid-cols-2 gap-3", status === "wrong" && "shake")}>
        {round.choices.map((ch, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handlePick(i)}
            className="min-h-14 rounded-2xl border-2 border-cyan-200/50 bg-white/15 px-3 py-2 text-xl font-extrabold text-white transition hover:bg-white/25 active:scale-95"
          >
            {ch}
          </button>
        ))}
      </div>

      {status === "correct" && step < TOTAL_ROUNDS ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-400/25 px-4 py-3">
          <span className="text-sm font-extrabold text-emerald-100">🦉 {lastCheer}</span>
          <button
            type="button"
            onClick={nextStone}
            className="min-h-10 rounded-xl bg-amber-300 px-4 text-sm font-extrabold text-sky-950"
          >
            Hop Forward →
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ==================== 4. MATH ROCKET (Math Fluency) ==================== */
function MathRocketGame({ grade, onDone, onExit }: { grade: GradeId; onDone: (s: number, xp: number) => void; onExit: () => void }) {
  const [fuel, setFuel] = useState(0); // 0, 20, 40, 60, 80, 100
  const [round, setRound] = useState<MathRound>(() => generateMathRound(grade));
  const [score, setScore] = useState(0);
  const [launched, setLaunched] = useState(false);
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [misses, setMisses] = useState(0);
  const [xp, setXp] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const reset = useCallback(() => {
    setFuel(0);
    setRound(generateMathRound(grade));
    setScore(0);
    setLaunched(false);
    setDone(false);
    setWrong(false);
    setMisses(0);
    setXp(0);
    setShowHint(false);
  }, [grade]);

  const handleAnswer = (idx: number) => {
    if (launched || done) return;
    if (idx === round.answerIndex) {
      const nextFuel = Math.min(100, fuel + 20);
      const nextScore = score + 25;
      setFuel(nextFuel);
      setScore(nextScore);
      const nextXp = xp + xpForQuestion(misses);
      setXp(nextXp);
      setMisses(0);
      setShowHint(false);
      if (nextFuel >= 100) {
        setLaunched(true);
        playRocket();
        void say(GAME_WIN);
        setTimeout(() => {
          onDone(nextScore + 25, nextXp);
          setDone(true);
        }, 1250);
      } else {
        playChime(nextFuel / 20);
        setRound(generateMathRound(grade));
      }
    } else {
      setWrong(true);
      setMisses((m) => m + 1);
      setShowHint(true);
      playMiss();
      void sayAll([TRY_AGAIN, round.hint]);
      setTimeout(() => setWrong(false), 450);
    }
  };

  if (done) {
    return (
      <GameWinCard
        title="Blast-Off Complete!"
        score={score + 25}
        subtitle="You fueled the Math Rocket to 100% and zoomed past the stars!"
        onReplay={reset}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-indigo-900 bg-gradient-to-b from-slate-950 via-indigo-950 to-violet-950 p-4 text-white shadow-xl">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="rounded-full bg-white/15 px-3 py-1">⛽ Fuel: {fuel}%</span>
        <span className="rounded-full bg-amber-300 px-3 py-1 text-slate-950">Score: {score}</span>
      </div>

      {/* Launchpad & Fuel Gauge */}
      <div className="mt-4 flex items-center gap-4 rounded-2xl border border-indigo-400/30 bg-white/5 p-4">
        <div className="relative grid h-28 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-indigo-950/90">
          <span className={cn("text-5xl", launched ? "rocket-blast" : "bob")}>🚀</span>
          <div className="absolute bottom-1 h-2 w-16 rounded-full bg-slate-600/80" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-200">
            {launched ? "3... 2... 1... LIFTOFF!" : "Solve to fill the fuel tank!"}
          </div>
          <div className="h-5 w-full overflow-hidden rounded-full border border-indigo-300/40 bg-slate-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-lime-400 transition-all duration-300"
              style={{ width: `${fuel}%` }}
            />
          </div>
          <div className="head text-3xl text-amber-200">{round.prompt}</div>
        </div>
      </div>

      {showHint ? (
        <div className="story-in mt-4 rounded-2xl border-2 border-amber-300/70 bg-amber-100 px-4 py-3 text-sm font-bold text-slate-900" data-rocket-hint>
          <span className="font-extrabold">💡 Hint: </span>
          {round.hint}
        </div>
      ) : null}

      <div className={cn("mt-4 grid grid-cols-2 gap-3", wrong && "shake")}>
        {round.choices.map((ch, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleAnswer(i)}
            className="min-h-14 rounded-2xl border-2 border-indigo-300/40 bg-indigo-800/70 text-2xl font-extrabold text-white transition hover:bg-indigo-700 active:scale-95"
          >
            {ch}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ==================== 5. MEMORY LANTERNS (Reading & Logic) ==================== */
interface MemCard {
  uid: string;
  pairId: string;
  label: string;
}

function buildDeck(grade: GradeId): MemCard[] {
  const pairs = getMemoryPairs(grade);
  const cards: MemCard[] = [];
  for (const p of pairs) {
    cards.push({ uid: p.id + "-L", pairId: p.id, label: p.left });
    cards.push({ uid: p.id + "-R", pairId: p.id, label: p.right });
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function MemoryLanternsGame({ grade, onDone, onExit }: { grade: GradeId; onDone: (s: number, xp: number) => void; onExit: () => void }) {
  const [deck, setDeck] = useState<MemCard[]>(() => buildDeck(grade));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const reset = useCallback(() => {
    setDeck(buildDeck(grade));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setBusy(false);
    setDone(false);
  }, [grade]);

  const totalPairs = useMemo(() => deck.length / 2, [deck.length]);

  const handleFlip = (card: MemCard) => {
    if (busy || matched.includes(card.pairId) || flipped.includes(card.uid)) return;
    playFlip();
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstUid, secondUid] = nextFlipped;
      const c1 = deck.find((d) => d.uid === firstUid);
      const c2 = deck.find((d) => d.uid === secondUid);
      if (c1 && c2 && c1.pairId === c2.pairId) {
        const nextMatched = [...matched, c1.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        playChime(nextMatched.length);
        if (nextMatched.length === totalPairs) {
          const finalScore = Math.max(60, 160 - nextMoves * 8);
          const finalXp = Math.max(8, 10 * totalPairs - 2 * Math.max(0, nextMoves - totalPairs));
          setTimeout(() => {
            playFanfare();
            void say(GAME_WIN);
            onDone(finalScore, finalXp);
            setDone(true);
          }, 550);
        }
      } else {
        setBusy(true);
        playMiss();
        setTimeout(() => {
          setFlipped([]);
          setBusy(false);
        }, 780);
      }
    }
  };

  if (done) {
    const finalScore = Math.max(60, 160 - moves * 8);
    return (
      <GameWinCard
        title="All Pairs Matched!"
        score={finalScore}
        subtitle={`You matched all ${totalPairs} lantern pairs in ${moves} moves!`}
        onReplay={reset}
        onExit={onExit}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-amber-900 bg-gradient-to-b from-amber-950 via-orange-950 to-rose-950 p-4 text-white shadow-xl">
      <div className="flex items-center justify-between text-xs font-extrabold">
        <span className="rounded-full bg-white/15 px-3 py-1">🃏 Pairs: {matched.length}/{totalPairs}</span>
        <span className="rounded-full bg-amber-300 px-3 py-1 text-amber-950">Moves: {moves}</span>
      </div>

      <p className="mt-3 text-center text-sm font-bold text-amber-100">
        Flip two glowing lantern cards to find matching pairs!
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {deck.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.pairId);
          const isDone = matched.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className="flip-scene h-24 w-full text-left"
              aria-label={isOpen ? card.label : "Hidden lantern card"}
            >
              <div className={cn("flip-card", isOpen && "is-flipped")}>
                <div className="flip-face grid place-items-center rounded-2xl border-2 border-amber-400/70 bg-gradient-to-br from-amber-500 to-orange-700 text-3xl shadow-md">
                  🏮
                </div>
                <div
                  className={cn(
                    "flip-face flip-back grid place-items-center rounded-2xl border-2 p-2 text-center text-base font-extrabold shadow-md",
                    isDone ? "border-emerald-300 bg-emerald-100 text-emerald-950" : "border-amber-200 bg-page text-ink",
                  )}
                >
                  {isOpen ? card.label : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
