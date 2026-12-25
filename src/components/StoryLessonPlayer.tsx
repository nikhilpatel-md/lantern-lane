"use client";

import {
  ArrowLeft,
  Check,
  HelpCircle,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHEERS,
  choiceOrder,
  HINT_PRAISE,
  promptSay,
  teachSay,
  WORKED_PRAISE,
  type Lesson,
  type Question,
} from "@/content/lantern";
import {
  activityForQuestion,
  CHARACTERS,
  CONVERSATION_SPOKEN,
  COUNT_WORDS,
  propEmoji,
  propLabel,
  fullLine,
  storyFrameForLesson,
  type QuestionActivity,
} from "@/content/story-lessons";
import type { ChildProfile } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { hintForMiss as hintForMissRaw } from "@/lib/hints";

/** Story-lesson help with leftover "picture" wording swapped for the 3D stage. */
function hintForMiss(q: Question, misses: number) {
  const h = hintForMissRaw(q, misses);
  return { ...h, text: h.text.replace(/at the picture/g, "at the stage") };
}
import { LESSON_BONUS, starsForFirstTry, xpForQuestion } from "@/lib/rewards";
import { RESULT_LINES } from "@/content/lantern";
import { isSfxMuted, playBounce, playFanfare, playMiss, playPop, playSparkle, setSfxMuted } from "@/lib/sfx";
import { say, sayAll, stopVoice } from "@/lib/speech";
import { ThreeStageLazy } from "./ThreeStageLazy";
import type { CharacterPose } from "./ThreeStage";

type Phase = "teach" | "play" | "done";

/** Compact tactile story clue for place-prop / clock-dial (never a giant text card). */
function StorySlotVisual({
  q,
  placedText,
  onClearSlot,
}: {
  q: Question;
  placedText: string | null;
  onClearSlot: () => void;
}) {
  const v = q.visual;

  if (v?.kind === "pattern") {
    return (
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2">
        {v.items.map((item, i) =>
          item === "?" ? (
            <button
              key={i}
              type="button"
              onClick={placedText ? onClearSlot : undefined}
              data-testid="drop-slot"
              className={cn(
                "flex min-h-10 min-w-12 items-center justify-center rounded-xl border-2 px-2.5 text-base font-black transition",
                placedText
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900 shadow-sm"
                  : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
              )}
            >
              {placedText ?? "?"}
            </button>
          ) : (
            <span
              key={i}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-xl bg-white px-2 text-base font-extrabold text-ink shadow-xs"
            >
              {item}
            </span>
          ),
        )}
      </div>
    );
  }

  if (v?.kind === "word" || v?.kind === "sentence") {
    const hasBlank = v.text.includes("___") || v.text.includes("_");
    if (hasBlank) {
      const parts = v.text.split(/___+|_/);
      return (
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2 text-center text-base font-extrabold text-ink">
          <span>{parts[0]}</span>
          <button
            type="button"
            onClick={placedText ? onClearSlot : undefined}
            data-testid="drop-slot"
            className={cn(
              "inline-flex min-h-9 min-w-14 items-center justify-center rounded-xl border-2 px-2.5 text-base font-black transition",
              placedText
                ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
            )}
          >
            {placedText ?? "?"}
          </button>
          <span>{parts.slice(1).join("")}</span>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2">
        <span className="text-base font-extrabold text-ink">{v.text}</span>
        <button
          type="button"
          onClick={placedText ? onClearSlot : undefined}
          data-testid="drop-slot"
          className={cn(
            "inline-flex min-h-9 min-w-16 items-center justify-center rounded-xl border-2 px-2.5 text-sm font-black transition",
            placedText
              ? "border-emerald-400 bg-emerald-50 text-emerald-900"
              : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
          )}
        >
          {placedText ?? "Place here"}
        </button>
      </div>
    );
  }

  if (v?.kind === "analogy") {
    return (
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2 text-sm font-extrabold text-ink">
        <span className="rounded-lg bg-white px-2 py-1">{v.a}</span>
        <span className="text-amber-600">→</span>
        <span className="rounded-lg bg-white px-2 py-1">{v.b}</span>
        <span className="text-amber-600">•</span>
        <span className="rounded-lg bg-white px-2 py-1">{v.c}</span>
        <span className="text-amber-600">→</span>
        <button
          type="button"
          onClick={placedText ? onClearSlot : undefined}
          data-testid="drop-slot"
          className={cn(
            "inline-flex min-h-9 min-w-16 items-center justify-center rounded-xl border-2 px-2.5 text-sm font-black",
            placedText
              ? "border-emerald-400 bg-emerald-50 text-emerald-900"
              : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
          )}
        >
          {placedText ?? "?"}
        </button>
      </div>
    );
  }

  if (v?.kind === "matrix") {
    return (
      <div className="mx-auto grid w-fit grid-cols-3 gap-1 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 p-2">
        {v.rows.flat().map((cell, i) =>
          cell === "?" ? (
            <button
              key={i}
              type="button"
              onClick={placedText ? onClearSlot : undefined}
              data-testid="drop-slot"
              className={cn(
                "flex h-9 w-10 items-center justify-center rounded-lg border-2 text-sm font-black",
                placedText
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
              )}
            >
              {placedText ?? "?"}
            </button>
          ) : (
            <span
              key={i}
              className="flex h-9 w-10 items-center justify-center rounded-lg bg-white text-sm font-extrabold text-ink"
            >
              {cell}
            </span>
          ),
        )}
      </div>
    );
  }

  if (v?.kind === "numbers") {
    return (
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2 text-base font-extrabold text-ink">
        {v.items.map((item, i) =>
          item.includes("?") ? (
            <button
              key={i}
              type="button"
              onClick={placedText ? onClearSlot : undefined}
              data-testid="drop-slot"
              className={cn(
                "inline-flex min-h-9 min-w-12 items-center justify-center rounded-xl border-2 px-2.5 text-base font-black",
                placedText
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
              )}
            >
              {placedText ?? item}
            </button>
          ) : (
            <span key={i} className="rounded-lg bg-white px-2.5 py-1">
              {item}
            </span>
          ),
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-amber-50/90 px-3 py-2">
      <span className="text-xs font-extrabold uppercase tracking-wide text-amber-800">Glowing Spot:</span>
      <button
        type="button"
        onClick={placedText ? onClearSlot : undefined}
        data-testid="drop-slot"
        className={cn(
          "inline-flex min-h-9 min-w-24 items-center justify-center rounded-xl border-2 px-3 text-sm font-black transition",
          placedText
            ? "border-emerald-400 bg-emerald-50 text-emerald-900"
            : "animate-pulse border-dashed border-amber-500 bg-white text-amber-600",
        )}
      >
        {placedText ?? "Tap a piece"}
      </button>
    </div>
  );
}

/** Simple SVG clock face for interactive clock-dial activity. */
function MiniClock({ hour, label }: { hour: number; label: string }) {
  const angle = ((hour % 12) / 12) * 360;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 100 100" className="h-20 w-20 drop-shadow-xs">
        <circle cx="50" cy="50" r="45" fill="#FFFDF7" stroke="#E89E36" strokeWidth="5" />
        {[12, 3, 6, 9].map((n) => {
          const a = ((n % 12) / 12) * Math.PI * 2 - Math.PI / 2;
          return (
            <text
              key={n}
              x={50 + Math.cos(a) * 33}
              y={54 + Math.sin(a) * 33}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill="#5A3E24"
            >
              {n}
            </text>
          );
        })}
        {/* Minute hand at 12 */}
        <line x1="50" y1="50" x2="50" y2="18" stroke="#8C6D4F" strokeWidth="3" strokeLinecap="round" />
        {/* Hour hand */}
        <line
          x1="50"
          y1="50"
          x2={50 + Math.sin((angle * Math.PI) / 180) * 24}
          y2={50 - Math.cos((angle * Math.PI) / 180) * 24}
          stroke="#D96834"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="50" cy="50" r="4" fill="#D96834" />
      </svg>
      <span className="mt-0.5 text-[11px] font-extrabold text-amber-900">{label}</span>
    </div>
  );
}

/**
 * Lantern Lane v8.1: Khan Academy Kids-style hands-on 3D conversational lesson player.
 * Huge 3D stage, floating character speech bubble (1 short line, everything spoken),
 * direct 3D object interactions & tactile manipulatives (zero multiple-choice quiz feel),
 * warm re-demonstration on miss (never red), and honest first-try stars.
 */
export function StoryLessonPlayer({
  lesson,
  child,
  replayStart = false,
  sfxMuted: sfxMutedProp,
  onToggleMute,
  onComplete,
  onOpenGames,
  onBack,
}: {
  lesson: Lesson;
  child: ChildProfile;
  replayStart?: boolean;
  sfxMuted?: boolean;
  onToggleMute?: () => void;
  onComplete: (stars: number, xpEarned: number) => void;
  onOpenGames: () => void;
  onBack: () => void;
}) {
  const [localMuted, setLocalMuted] = useState(() => isSfxMuted());
  const sfxMuted = sfxMutedProp ?? localMuted;
  const handleToggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      const next = !localMuted;
      setLocalMuted(next);
      setSfxMuted(next);
    }
  };
  const frame = useMemo(() => storyFrameForLesson(lesson), [lesson]);
  const hostInfo = CHARACTERS[frame.host];
  const wearable = child.equipped?.wearable;

  const [phase, setPhase] = useState<Phase>(replayStart ? "play" : "teach");
  const [idx, setIdx] = useState(0);
  const [pose, setPose] = useState<CharacterPose>("talking");
  const [demoReplayKey, setDemoReplayKey] = useState(0);
  const [hintPulseKey, setHintPulseKey] = useState(0);

  // Per-question hands-on state
  const [litSet, setLitSet] = useState<Set<number>>(() => new Set());
  const [buildCount, setBuildCount] = useState(0);
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);
  const [dialHour, setDialHour] = useState(12);
  const [placedChoiceIdx, setPlacedChoiceIdx] = useState<number | null>(null);

  const [misses, setMisses] = useState(0);
  const [solved, setSolved] = useState(false);
  const [bubbleLine, setBubbleLine] = useState<string>(frame.shortTeachLine);
  const [isWarmHint, setIsWarmHint] = useState(false);

  const [firstTryCount, setFirstTryCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [seed, setSeed] = useState(() => lesson.id.length * 13 + 7);
  const completedRef = useRef(false);

  const total = lesson.questions.length;
  const q: Question | undefined = lesson.questions[idx];

  const activity: QuestionActivity | null = useMemo(
    () => (q ? activityForQuestion(lesson, q) : null),
    [lesson, q],
  );

  const order = useMemo(() => (q ? choiceOrder(q, seed + idx) : []), [q, seed, idx]);

  // Reset per-question interactive state cleanly
  const resetQuestionState = useCallback((act: QuestionActivity | null) => {
    setMisses(0);
    setSolved(false);
    setIsWarmHint(false);
    setPlacedChoiceIdx(null);
    setBuildCount(0);
    setTens(0);
    setOnes(0);
    setDialHour(12);
    if (act?.mode === "tap-count" && act.submode === "fill-to-10" && act.preLitCount) {
      const pre = new Set<number>();
      for (let i = 0; i < act.preLitCount; i++) pre.add(i);
      setLitSet(pre);
    } else {
      setLitSet(new Set());
    }
    if (act) {
      setBubbleLine(act.shortPrompt);
    }
  }, []);

  // Auto-speak in Teach Demo
  useEffect(() => {
    if (phase !== "teach") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPose("talking");
    setBubbleLine(frame.shortTeachLine);
    setIsWarmHint(false);
    void sayAll([frame.introLine, ...teachSay(lesson)]);
    return () => stopVoice();
  }, [phase, lesson, frame, demoReplayKey]);

  // Auto-speak each question when entering or advancing in Play phase
  useEffect(() => {
    if (phase !== "play" || !q || !activity) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    resetQuestionState(activity);
    setPose("talking");
    void say(promptSay(q));
    return () => stopVoice();
  }, [phase, idx, q, activity, resetQuestionState]);

  const speakCount = useCallback((n: number) => {
    if (n >= 1 && n <= COUNT_WORDS.length) {
      void say(COUNT_WORDS[n - 1]);
    }
  }, []);

  const handleTapProp3D = useCallback(
    (propIdx: number) => {
      if (phase !== "play" || solved || !activity) return;

      if (activity.mode === "tap-count") {
        // Don't toggle already-dimmed takeaway items
        if (
          activity.submode === "count-left" &&
          activity.goneCount &&
          propIdx >= activity.stageCount - activity.goneCount
        ) {
          return;
        }
        // In fill-to-10, preLit items stay lit
        if (
          activity.submode === "fill-to-10" &&
          activity.preLitCount &&
          propIdx < activity.preLitCount
        ) {
          return;
        }

        setLitSet((prev) => {
          const next = new Set(prev);
          if (next.has(propIdx)) {
            next.delete(propIdx);
          } else {
            next.add(propIdx);
            const counted =
              activity.submode === "fill-to-10" && activity.preLitCount
                ? next.size - activity.preLitCount
                : next.size;
            speakCount(counted);
          }
          return next;
        });
        setPose("pointing");
        return;
      }

      if (activity.mode === "build-count") {
        // Tapping the 3D prop removes the top one or adds one
        setBuildCount((c) => {
          const next = Math.min(12, c + 1);
          speakCount(next);
          return next;
        });
        setPose("pointing");
      }
    },
    [phase, solved, activity, speakCount],
  );

  const handleShowHint = () => {
    if (!q || !activity || solved) return;
    playBounce();
    setPose("thinking");
    setIsWarmHint(true);
    setHintPulseKey((k) => k + 1);
    const h = hintForMiss(q, Math.max(1, misses + 1));
    setBubbleLine(fullLine(h.text, CONVERSATION_SPOKEN.missGentle1));
    void say(h.text || CONVERSATION_SPOKEN.missGentle1);
  };

  const handleSuccess = () => {
    if (!q) return;
    const isFirstTry = misses === 0;
    const gained = xpForQuestion(misses);
    setSolved(true);
    setIsWarmHint(false);
    setPose("celebrating");
    playSparkle();

    const praise =
      misses === 0
        ? CHEERS[idx % CHEERS.length]
        : misses === 1
          ? HINT_PRAISE[idx % HINT_PRAISE.length]
          : WORKED_PRAISE;

    setBubbleLine(praise);
    void say(praise);

    const nextFirstTry = firstTryCount + (isFirstTry ? 1 : 0);
    const nextXp = xpEarned + gained;
    setFirstTryCount(nextFirstTry);
    setXpEarned(nextXp);

    setTimeout(() => {
      if (idx + 1 < total) {
        setIdx((n) => n + 1);
      } else {
        const finalStars = starsForFirstTry(nextFirstTry, total);
        const totalXp = nextXp + LESSON_BONUS;
        setXpEarned(totalXp);
        setPhase("done");
        playFanfare();
        void say(CONVERSATION_SPOKEN.storyDone);
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete(finalStars, totalXp);
        }
      }
    }, 1150);
  };

  const handleWarmMiss = () => {
    if (!q || !activity) return;
    playMiss();
    const nextMisses = misses + 1;
    setMisses(nextMisses);
    setPose("thinking");
    setIsWarmHint(true);
    setHintPulseKey((k) => k + 1);

    // Gently hop placed tile back to tray (never red!)
    if (activity.mode === "place-prop") {
      setPlacedChoiceIdx(null);
    }

    const h = hintForMiss(q, nextMisses);
    setBubbleLine(fullLine(h.text, CONVERSATION_SPOKEN.missGentle1));
    const gentleLead =
      nextMisses === 1
        ? CONVERSATION_SPOKEN.missGentle1
        : nextMisses === 2
          ? CONVERSATION_SPOKEN.missGentle2
          : CONVERSATION_SPOKEN.missGentle3;
    void sayAll([gentleLead, ...(h.text ? [h.text] : [])]);
  };

  const handleCheckDone = () => {
    if (!q || !activity || solved) return;

    if (activity.mode === "tap-count") {
      const counted =
        activity.submode === "fill-to-10" && activity.preLitCount
          ? Math.max(0, litSet.size - activity.preLitCount)
          : litSet.size;
      if (counted === 0) {
        setBubbleLine("Tap the glowing props first!");
        void say(CONVERSATION_SPOKEN.needOneFirst);
        return;
      }
      if (counted === activity.targetNumber) {
        handleSuccess();
      } else {
        handleWarmMiss();
      }
      return;
    }

    if (activity.mode === "build-count") {
      if (buildCount === 0) {
        setBubbleLine("Tap + to put props on the tray!");
        void say(CONVERSATION_SPOKEN.needOneFirst);
        return;
      }
      if (buildCount === activity.targetNumber) {
        handleSuccess();
      } else {
        handleWarmMiss();
      }
      return;
    }

    if (activity.mode === "tens-ones") {
      const val = tens * 10 + ones;
      if (val === 0) {
        setBubbleLine("Add 10s lanterns or 1s diyas first!");
        void say(CONVERSATION_SPOKEN.needOneFirst);
        return;
      }
      if (val === activity.targetNumber) {
        handleSuccess();
      } else {
        handleWarmMiss();
      }
      return;
    }

    if (activity.mode === "clock-dial") {
      if (dialHour === activity.targetNumber) {
        handleSuccess();
      } else {
        handleWarmMiss();
      }
      return;
    }

    if (activity.mode === "place-prop") {
      if (placedChoiceIdx === null) {
        setBubbleLine("Pick a piece from the tray first!");
        void say(CONVERSATION_SPOKEN.needOneFirst);
        return;
      }
      if (placedChoiceIdx === q.answer) {
        handleSuccess();
      } else {
        handleWarmMiss();
      }
    }
  };

  const replay = () => {
    stopVoice();
    completedRef.current = false;
    setPhase("teach");
    setIdx(0);
    setFirstTryCount(0);
    setXpEarned(0);
    setSeed((s) => s + 1);
    setDemoReplayKey((k) => k + 1);
  };

  // Compute current 3D stage props for Play phase
  const stagePropKind = phase === "play" && activity ? activity.propKind : frame.propKind;
  const stagePropCount =
    phase === "teach"
      ? frame.demoCount
      : activity?.mode === "build-count"
        ? buildCount
        : activity?.mode === "tens-ones"
          ? 0
          : (activity?.stageCount ?? 5);

  const stageLitIndices = useMemo(() => {
    if (phase !== "play" || !activity) return [];
    if (activity.mode === "tap-count") return [...litSet];
    if (activity.mode === "build-count") return Array.from({ length: buildCount }, (_, i) => i);
    if (activity.mode === "place-prop") {
      return placedChoiceIdx !== null
        ? Array.from({ length: stagePropCount }, (_, i) => i)
        : Array.from({ length: Math.max(0, stagePropCount - 1) }, (_, i) => i);
    }
    if (activity.mode === "clock-dial") return [0, 1, 2, 3];
    return [];
  }, [phase, activity, litSet, buildCount, placedChoiceIdx, stagePropCount]);

  const activeCountDisplay =
    activity?.mode === "tap-count"
      ? activity.submode === "fill-to-10" && activity.preLitCount
        ? Math.max(0, litSet.size - activity.preLitCount)
        : litSet.size
      : activity?.mode === "build-count"
        ? buildCount
        : activity?.mode === "tens-ones"
          ? tens * 10 + ones
          : null;

  const finalStars = starsForFirstTry(firstTryCount, total);
  const resultCopy = RESULT_LINES[finalStars];

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col px-3 pb-5 pt-2.5">
      {/* Slim Top Navigation & Lantern Progress Dots */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            stopVoice();
            onBack();
          }}
          className="inline-flex min-h-10 items-center gap-1 rounded-full border-2 border-hair bg-white px-3.5 text-sm font-extrabold text-ink shadow-xs active:scale-95"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="flex items-center gap-1.5" aria-label="Lesson progress">
          {Array.from({ length: total }).map((_, i) => {
            const lit = phase === "done" || (phase === "play" && i < idx) || (phase === "play" && i === idx && solved);
            const current = phase === "play" && i === idx && !solved;
            return (
              <span
                key={i}
                className={cn(
                  "h-3 w-3 rounded-full transition-all",
                  lit
                    ? "scale-110 bg-marigold shadow-[0_0_8px_#F5B83D]"
                    : current
                      ? "animate-pulse bg-amber-300 ring-2 ring-marigold"
                      : "bg-amber-200/70",
                )}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={sfxMuted ? "Unmute sound" : "Mute sound"}
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-hair bg-white text-ink shadow-xs active:scale-95"
        >
          {sfxMuted ? <VolumeX className="h-4 w-4 text-ink-soft" /> : <Volume2 className="h-4 w-4 text-amber-600" />}
        </button>
      </div>

      {/* HUGE 3D STAGE (Takes most of the phone screen) + Floating Character Speech Bubble */}
      <div className="relative h-[50vh] min-h-[340px] max-h-[520px] w-full overflow-hidden rounded-3xl border-2 border-amber-300/80 shadow-md sm:h-[52vh] md:min-h-[440px]">
        <ThreeStageLazy
          mode={phase === "done" ? "celebrate" : phase === "teach" ? "demo" : "turn"}
          host={frame.host}
          pose={pose}
          propKind={stagePropKind}
          propCount={stagePropCount}
          litIndices={stageLitIndices}
          dimmedFromIndex={
            phase === "play" && activity?.submode === "count-left" && activity.goneCount
              ? activity.stageCount - activity.goneCount
              : undefined
          }
          groupASize={
            phase === "teach"
              ? frame.demoGroupA
              : activity?.groupA
          }
          demoAnimation={frame.demoAnimation}
          tensCount={phase === "play" && activity?.mode === "tens-ones" ? tens : undefined}
          onesCount={phase === "play" && activity?.mode === "tens-ones" ? ones : undefined}
          demoReplayKey={demoReplayKey}
          hintPulseKey={hintPulseKey}
          hintTargetCount={activity?.targetNumber ?? 4}
          wearable={wearable}
          onTapCharacter={() => {
            setPose("talking");
            if (phase === "teach") {
              void sayAll([frame.introLine, ...teachSay(lesson)]);
            } else if (q) {
              if (activity && !solved) {
                setBubbleLine(activity.shortPrompt);
                setIsWarmHint(false);
              }
              void say(promptSay(q));
            }
          }}
          onTapProp={handleTapProp3D}
        />

        {/* Floating Character Speech Bubble near the character's head */}
        <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 z-10">
          <div
            data-testid="speech-bubble"
            className={cn(
              "pointer-events-auto relative flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 shadow-md backdrop-blur-xs transition-colors",
              isWarmHint
                ? "border-amber-400 bg-amber-50/95 text-amber-950"
                : "border-amber-200/90 bg-white/95 text-ink",
            )}
          >
            <span
              className={cn(
                "h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl",
                phase !== "done" && bubbleLine.length > 150 ? "hidden sm:flex" : "flex",
              )}
            >
              {hostInfo.emoji}
            </span>
            <p
              className={cn(
                "min-w-0 flex-1 font-extrabold leading-snug sm:text-base",
                phase !== "done" && bubbleLine.length > 110 ? "text-[13px]" : "text-sm",
              )}
            >
              {phase === "done" ? resultCopy.title + " " + resultCopy.message : bubbleLine}
            </p>
            <button
              type="button"
              onClick={() => {
                setPose("talking");
                if (phase === "teach") {
                  void sayAll([frame.introLine, ...teachSay(lesson)]);
                } else if (phase === "play" && q) {
                  if (activity && !solved) {
                    setBubbleLine(activity.shortPrompt);
                    setIsWarmHint(false);
                  }
                  void say(promptSay(q));
                } else {
                  void say(CONVERSATION_SPOKEN.storyDone);
                }
              }}
              aria-label={phase === "teach" ? "Hear the big idea" : "Hear again"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marigold text-ink shadow-xs active:scale-95"
            >
              <Volume2 className="h-4 w-4" />
            </button>
            {/* Cute speech bubble tail pointing toward the character on the left */}
            <span
              aria-hidden
              className={cn(
                "absolute -bottom-2 left-8 h-3.5 w-3.5 rotate-45 border-b-2 border-r-2",
                isWarmHint ? "border-amber-400 bg-amber-50" : "border-amber-200/90 bg-white",
              )}
            />
          </div>
        </div>

        {/* Live Count Badge tucked cleanly in bottom-right corner of 3D stage */}
        {phase === "play" && activeCountDisplay !== null && (
          <div
            data-testid="live-count-badge"
            className="pointer-events-none absolute bottom-3 right-3 z-10 flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-white/95 px-3.5 py-1.5 text-base font-black text-ink shadow-md"
          >
            <span>{propEmoji(stagePropKind)}</span>
            <span>{activeCountDisplay}</span>
          </div>
        )}
      </div>

      {/* BOTTOM TACTILE INTERACTION DOCK (Compact, zero quiz cards!) */}
      {phase === "teach" && (
        <section className="mt-3 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              playPop();
              setDemoReplayKey((k) => k + 1);
              setPose("talking");
              void sayAll([CONVERSATION_SPOKEN.showAgain, ...teachSay(lesson)]);
            }}
            className="inline-flex min-h-13 items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-white px-4 text-sm font-extrabold text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5"
          >
            <RotateCcw className="h-4 w-4 text-amber-600" /> Show me again
          </button>
          <button
            type="button"
            data-testid="my-turn-btn"
            onClick={() => {
              playPop();
              setPhase("play");
              setPose("pointing");
            }}
            className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-black text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
          >
            My turn! <Sparkles className="h-5 w-5" />
          </button>
        </section>
      )}

      {phase === "play" && q && activity && (
        <section className="mt-2.5 flex flex-col gap-2.5">
          {/* MODE 1: TAP-COUNT (Tap 3D props on stage OR matching glowing prop pills below) */}
          {activity.mode === "tap-count" && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 p-2">
                {Array.from({ length: activity.stageCount }).map((_, i) => {
                  const isGone =
                    activity.submode === "count-left" &&
                    activity.goneCount !== undefined &&
                    i >= activity.stageCount - activity.goneCount;
                  const isPreLit =
                    activity.submode === "fill-to-10" &&
                    activity.preLitCount !== undefined &&
                    i < activity.preLitCount;
                  const isLit = litSet.has(i);
                  if (isGone) {
                    return (
                      <span
                        key={i}
                        className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-amber-200 bg-white/40 text-lg opacity-35"
                        aria-hidden
                      >
                        {propEmoji(activity.propKind)}
                      </span>
                    );
                  }
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={isPreLit || solved}
                      data-testid={`prop-pill-${i}`}
                      onClick={() => {
                        playPop();
                        handleTapProp3D(i);
                      }}
                      aria-label={`Tap ${propLabel(activity.propKind, false)} ${i + 1}`}
                      className={cn(
                        "flex h-11 w-11 items-center justify-center rounded-full border-2 text-xl transition active:scale-90",
                        isPreLit
                          ? "border-amber-400 bg-amber-100 opacity-90"
                          : isLit
                            ? "scale-105 border-amber-500 bg-amber-200 shadow-[0_0_10px_#F5B83D]"
                            : "border-amber-300 bg-white shadow-xs hover:bg-amber-50",
                      )}
                    >
                      {propEmoji(activity.propKind)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 2: BUILD-COUNT (Add/remove 3D props onto the stage tray 1..12) */}
          {activity.mode === "build-count" && (
            <div className="flex flex-col gap-2">
              {q.visual && q.visual.kind === "numbers" && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 px-3 py-1.5 text-base font-extrabold text-ink">
                  {q.visual.items.map((item, i) => (
                    <span key={i} className="rounded-lg bg-white px-2.5 py-0.5">
                      {item}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 p-2.5">
                <button
                  type="button"
                  disabled={buildCount <= 0 || solved}
                  onClick={() => {
                    playPop();
                    setBuildCount((c) => Math.max(0, c - 1));
                  }}
                  aria-label="Remove one"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-amber-300 bg-white text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5 disabled:opacity-40"
                >
                  <Minus className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  disabled={buildCount >= 12 || solved}
                  data-testid="add-prop-btn"
                  onClick={() => {
                    playPop();
                    setBuildCount((c) => {
                      const next = Math.min(12, c + 1);
                      speakCount(next);
                      return next;
                    });
                    setPose("pointing");
                  }}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-amber-400 bg-white px-4 text-base font-black text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5"
                >
                  <Plus className="h-5 w-5 text-amber-600" />
                  Add {propEmoji(activity.propKind)} {propLabel(activity.propKind, false)}
                </button>
              </div>
            </div>
          )}

          {/* MODE 3: TENS & ONES 3D BUILDER (13..99) */}
          {activity.mode === "tens-ones" && (
            <div className="flex flex-col gap-2">
              {q.visual && q.visual.kind === "numbers" && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 px-3 py-1.5 text-sm font-extrabold text-ink">
                  {q.visual.items.map((item, i) => (
                    <span key={i} className="rounded-lg bg-white px-2 py-0.5">
                      {item}
                    </span>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 p-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={tens <= 0 || solved}
                    onClick={() => {
                      playPop();
                      setTens((t) => Math.max(0, t - 1));
                    }}
                    aria-label="Remove 10"
                    className="flex h-11 w-10 items-center justify-center rounded-xl border-2 border-amber-300 bg-white text-ink disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={tens >= 9 || solved}
                    data-testid="add-ten-btn"
                    onClick={() => {
                      playPop();
                      setTens((t) => Math.min(9, t + 1));
                      setPose("pointing");
                    }}
                    className="flex h-11 flex-1 items-center justify-center gap-1 rounded-xl border-2 border-amber-400 bg-white px-2 text-sm font-black text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5"
                  >
                    +10 🏮
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={ones <= 0 || solved}
                    onClick={() => {
                      playPop();
                      setOnes((o) => Math.max(0, o - 1));
                    }}
                    aria-label="Remove 1"
                    className="flex h-11 w-10 items-center justify-center rounded-xl border-2 border-amber-300 bg-white text-ink disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={ones >= 9 || solved}
                    data-testid="add-one-btn"
                    onClick={() => {
                      playPop();
                      setOnes((o) => Math.min(9, o + 1));
                      setPose("pointing");
                    }}
                    className="flex h-11 flex-1 items-center justify-center gap-1 rounded-xl border-2 border-amber-400 bg-white px-2 text-sm font-black text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5"
                  >
                    +1 🪔
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* MODE 4: INTERACTIVE CLOCK DIAL */}
          {activity.mode === "clock-dial" && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-200/80 bg-amber-50/80 px-3 py-2">
              <MiniClock hour={activity.clockHour ?? 5} label="Story Clock" />
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-sm font-black text-ink">{dialHour} o&apos;clock</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={solved}
                    onClick={() => {
                      playPop();
                      setDialHour((h) => (h <= 1 ? 12 : h - 1));
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-amber-300 bg-white font-black text-ink shadow-[0_3px_0_#E6B76E]"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    disabled={solved}
                    data-testid="clock-plus-btn"
                    onClick={() => {
                      playPop();
                      setDialHour((h) => (h >= 12 ? 1 : h + 1));
                    }}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-amber-400 bg-white font-black text-ink shadow-[0_3px_0_#E6B76E]"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <MiniClock hour={dialHour} label="Your Clock" />
            </div>
          )}

          {/* MODE 5: TACTILE MANIPULATIVE SLOT PLACEMENT (Wooden tiles / bridge gems into glowing slot) */}
          {activity.mode === "place-prop" && (
            <div className="flex flex-col gap-2">
              <StorySlotVisual
                q={q}
                placedText={
                  placedChoiceIdx !== null
                    ? (q.choices[placedChoiceIdx]?.emoji &&
                      q.choices[placedChoiceIdx].emoji !== q.choices[placedChoiceIdx].text
                        ? `${q.choices[placedChoiceIdx].emoji} `
                        : "") + q.choices[placedChoiceIdx].text
                    : null
                }
                onClearSlot={() => {
                  if (!solved) {
                    playPop();
                    setPlacedChoiceIdx(null);
                  }
                }}
              />
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-200/80 bg-[#FBF2DC] p-2">
                {order.map((choiceIdx) => {
                  const ch = q.choices[choiceIdx];
                  const isPlaced = placedChoiceIdx === choiceIdx;
                  return (
                    <button
                      key={choiceIdx}
                      type="button"
                      disabled={solved}
                      data-testid={`tray-piece-${choiceIdx}`}
                      onClick={() => {
                        playPop();
                        setPlacedChoiceIdx(isPlaced ? null : choiceIdx);
                        setPose("pointing");
                      }}
                      className={cn(
                        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 text-sm font-black transition active:translate-y-0.5",
                        isPlaced
                          ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-inner ring-2 ring-emerald-300"
                          : "border-amber-300 bg-white text-ink shadow-[0_3px_0_#D8A85C] hover:bg-amber-50",
                      )}
                    >
                      {ch.emoji && ch.emoji !== ch.text && <span className="text-lg">{ch.emoji}</span>}
                      <span>{ch.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Talk-back "Show me" + Big Green "Done!" action bar */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={solved}
              onClick={handleShowHint}
              className="inline-flex min-h-13 items-center justify-center gap-1.5 rounded-2xl border-2 border-amber-300 bg-white px-4 text-sm font-extrabold text-ink shadow-[0_3px_0_#E6B76E] active:translate-y-0.5 disabled:opacity-50"
            >
              <HelpCircle className="h-4 w-4 text-amber-600" /> Show me
            </button>
            <button
              type="button"
              disabled={solved}
              data-testid="done-btn"
              onClick={handleCheckDone}
              className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-base font-black text-white shadow-[0_4px_0_#1D8A56] active:translate-y-0.5 disabled:opacity-60"
            >
              <Check className="h-5 w-5 stroke-[3]" /> Done!
            </button>
          </div>
        </section>
      )}

      {/* CELEBRATION DOCK */}
      {phase === "done" && (
        <section className="mt-3 flex flex-col items-center rounded-3xl border-2 border-amber-300 bg-white p-4 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={cn(
                  "h-10 w-10 transition-transform",
                  n <= finalStars
                    ? "scale-110 fill-marigold text-amber-600 drop-shadow-xs"
                    : "fill-amber-100 text-amber-200",
                )}
              />
            ))}
          </div>
          <p className="mt-1.5 text-sm font-extrabold text-ink-soft">
            {firstTryCount} of {total} on the first try • +{xpEarned} XP
          </p>
          <div className="mt-3 flex w-full flex-wrap justify-center gap-2.5">
            {finalStars === 3 ? (
              <>
                <button
                  type="button"
                  onClick={onOpenGames}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-marigold px-4 text-base font-black text-ink shadow-[0_4px_0_#D68224]"
                >
                  🎮 Play a Game!
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 flex-1 rounded-2xl border-2 border-hair bg-white px-4 text-base font-extrabold text-ink"
                >
                  Clubhouse
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-marigold px-4 text-base font-black text-ink shadow-[0_4px_0_#D68224]"
                >
                  <RotateCcw className="h-4 w-4" /> Try Again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 flex-1 rounded-2xl border-2 border-hair bg-white px-4 text-base font-extrabold text-ink"
                >
                  Clubhouse
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
