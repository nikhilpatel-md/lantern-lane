"use client";

import { Check, RotateCcw, Scissors, Sparkles, Utensils } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ROTLI_SPOKEN,
  formatQuarters,
  generateRotliRounds,
  type RotliPieceSize,
} from "@/content/rotli-kitchen";
import type { ChildProfile } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { xpForQuestion } from "@/lib/rewards";
import { playChime, playFanfare, playMiss, playPop } from "@/lib/sfx";
import { say, stopVoice } from "@/lib/speech";
import { Buddy } from "./Buddy";
import { SpeakButton } from "./Speak";

interface RotliPiece {
  id: string;
  size: RotliPieceSize; // 4 = whole, 2 = 1/2, 1 = 1/4
}

type TrayStatus = "idle" | "ok" | "high" | "low";

/** Warm golden SVG rotli (whole, half, or quarter piece). */
function RotliSvg({ size, className }: { size: RotliPieceSize; className?: string }) {
  if (size === 4) {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden>
        <circle cx="32" cy="32" r="28" fill="#F2C97D" stroke="#C58B3B" strokeWidth="3" />
        <circle cx="32" cy="32" r="22" fill="#F8DBA0" opacity="0.8" />
        <ellipse cx="24" cy="24" rx="5" ry="3.2" fill="#B97629" opacity="0.45" transform="rotate(-15 24 24)" />
        <ellipse cx="41" cy="37" rx="6" ry="3.5" fill="#B97629" opacity="0.42" transform="rotate(18 41 37)" />
        <ellipse cx="27" cy="43" rx="4" ry="2.6" fill="#B97629" opacity="0.35" />
      </svg>
    );
  }
  if (size === 2) {
    return (
      <svg viewBox="0 0 64 40" className={className} aria-hidden>
        <path d="M6 34 A26 26 0 0 1 58 34 Z" fill="#F2C97D" stroke="#C58B3B" strokeWidth="3" strokeLinejoin="round" />
        <ellipse cx="26" cy="22" rx="4.5" ry="2.6" fill="#B97629" opacity="0.42" />
        <ellipse cx="40" cy="26" rx="4" ry="2.3" fill="#B97629" opacity="0.38" />
        <text x="32" y="31" textAnchor="middle" fontSize="11" fontWeight="900" fill="#6E4114">½</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path d="M8 40 L8 8 A32 32 0 0 1 40 40 Z" fill="#F2C97D" stroke="#C58B3B" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="20" cy="28" rx="3.5" ry="2.4" fill="#B97629" opacity="0.42" />
      <text x="20" y="35" textAnchor="middle" fontSize="11" fontWeight="900" fill="#6E4114">¼</text>
    </svg>
  );
}

function makeStartTawa(wholeCount: number, roundKey: string): RotliPiece[] {
  return Array.from({ length: wholeCount }, (_, i) => ({
    id: `${roundKey}-w-${i}`,
    size: 4 as RotliPieceSize,
  }));
}

export function RotliKitchen({
  child,
  onExit,
  onComplete,
}: {
  child: ChildProfile;
  onExit: () => void;
  onComplete: (score: number, xp: number) => void;
}) {
  const rounds = useMemo(() => generateRotliRounds(child.grade), [child.grade]);
  const [roundIdx, setRoundIdx] = useState(0);
  const round = rounds[roundIdx];

  const [tawa, setTawa] = useState<RotliPiece[]>(() => makeStartTawa(rounds[0].startWholeRotlis, rounds[0].id));
  const [trays, setTrays] = useState<RotliPiece[][]>(() => Array.from({ length: rounds[0].trays }, () => []));
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [trayStatuses, setTrayStatuses] = useState<TrayStatus[]>(() => Array.from({ length: rounds[0].trays }, () => "idle"));
  const [tawaAlert, setTawaAlert] = useState(false);

  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [done, setDone] = useState(false);

  // Pointer drag state (works on touch phone/iPad and mouse desktop)
  const [drag, setDrag] = useState<{
    piece: RotliPiece;
    from: "tawa" | number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const [hoverTray, setHoverTray] = useState<number | "tawa" | null>(null);
  const trayRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tawaRef = useRef<HTMLDivElement | null>(null);
  const nextCutId = useRef(1);

  const setupRound = (idx: number) => {
    const r = rounds[idx];
    setRoundIdx(idx);
    setTawa(makeStartTawa(r.startWholeRotlis, `${r.id}-${Date.now()}`));
    setTrays(Array.from({ length: r.trays }, () => []));
    setTrayStatuses(Array.from({ length: r.trays }, () => "idle"));
    setSelectedPieceId(null);
    setTawaAlert(false);
    setMisses(0);
    setFeedback(null);
    setSolved(false);
  };

  useEffect(() => {
    void say(ROTLI_SPOKEN.intro);
    return () => stopVoice();
  }, []);

  const clearAlerts = () => {
    setTrayStatuses(Array.from({ length: round.trays }, () => "idle"));
    setTawaAlert(false);
  };

  const movePiece = (piece: RotliPiece, from: "tawa" | number, to: "tawa" | number) => {
    if (solved || from === to) return;
    playPop();
    clearAlerts();
    if (from === "tawa") {
      setTawa((prev) => prev.filter((p) => p.id !== piece.id));
    } else {
      setTrays((prev) => prev.map((t, idx) => (idx === from ? t.filter((p) => p.id !== piece.id) : t)));
    }
    if (to === "tawa") {
      setTawa((prev) => [...prev, piece]);
    } else {
      setTrays((prev) => prev.map((t, idx) => (idx === to ? [...t, piece] : t)));
    }
    setSelectedPieceId(null);
  };

  /** Tap a tray: moves the selected tawa piece (or the first available tawa piece) onto that tray. */
  const handleTrayTap = (trayIdx: number) => {
    if (solved || tawa.length === 0) return;
    const piece = (selectedPieceId ? tawa.find((p) => p.id === selectedPieceId) : null) ?? tawa[0];
    if (!piece) return;
    movePiece(piece, "tawa", trayIdx);
  };

  /** Cut one whole rotli on the tawa into 2 halves or 4 quarters. */
  const handleCut = (into: "half" | "quarter") => {
    if (solved) return;
    const wholeIdx = tawa.findIndex((p) => p.size === 4);
    if (wholeIdx < 0) return;
    playPop();
    clearAlerts();
    const count = into === "half" ? 2 : 4;
    const newSize: RotliPieceSize = into === "half" ? 2 : 1;
    const pieces: RotliPiece[] = Array.from({ length: count }, () => ({
      id: `cut-${nextCutId.current++}`,
      size: newSize,
    }));
    setTawa((prev) => {
      const next = [...prev];
      next.splice(wholeIdx, 1, ...pieces);
      return next;
    });
    setSelectedPieceId(pieces[0].id);
  };

  const hitTest = (clientX: number, clientY: number): number | "tawa" | null => {
    for (let i = 0; i < round.trays; i++) {
      const el = trayRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return i;
      }
    }
    const tEl = tawaRef.current;
    if (tEl) {
      const rect = tEl.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return "tawa";
      }
    }
    return null;
  };

  const handlePiecePointerDown = (
    e: React.PointerEvent,
    piece: RotliPiece,
    from: "tawa" | number,
  ) => {
    if (solved) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    setDrag({
      piece,
      from,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
  };

  const handlePiecePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const moved = drag.moved || dist > 8;
    setDrag((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY, moved } : null));
    if (moved) {
      setHoverTray(hitTest(e.clientX, e.clientY));
    }
  };

  const handlePiecePointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const current = drag;
    setDrag(null);
    setHoverTray(null);

    if (current.moved) {
      const target = hitTest(e.clientX, e.clientY);
      if (target !== null && target !== current.from) {
        movePiece(current.piece, current.from, target);
      }
    } else {
      // Tap fallback!
      if (current.from === "tawa") {
        setSelectedPieceId((prev) => (prev === current.piece.id ? null : current.piece.id));
        playPop();
      } else {
        // Tapping inside a tray adds another rotli from the tawa (use drag or the − button to take back)
        handleTrayTap(current.from);
      }
    }
  };

  const handleCheck = () => {
    if (solved) return;
    const totals = trays.map((t) => t.reduce((sum, p) => sum + p.size, 0));
    const allMatchTarget = totals.every((t) => t === round.targetQuartersPerTray);
    const tawaMustBeEmpty = round.mode === "share";

    if (tawaMustBeEmpty && tawa.length > 0 && !allMatchTarget) {
      const nextMiss = misses + 1;
      setMisses(nextMiss);
      setTawaAlert(true);
      setTrayStatuses(
        totals.map((t) =>
          t > round.targetQuartersPerTray ? "high" : t < round.targetQuartersPerTray ? "low" : "ok",
        ),
      );
      playMiss();
      const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
      setFeedback(`There are still rotlis on the tawa! ${hintText}`);
      void say(nextMiss === 1 ? ROTLI_SPOKEN.leftOnTawa : round.allowCut ? ROTLI_SPOKEN.hintFrac2 : ROTLI_SPOKEN.hintShare1);
      return;
    }

    if (allMatchTarget && (!tawaMustBeEmpty || tawa.length === 0)) {
      const gained = xpForQuestion(misses);
      setSolved(true);
      setTrayStatuses(Array.from({ length: round.trays }, () => "ok"));
      setScore((s) => s + (misses === 0 ? 1 : 0));
      setXpEarned((x) => x + gained);
      setFeedback(round.successNote);
      playChime(roundIdx + 1);
      const spoken =
        misses === 0
          ? ROTLI_SPOKEN.perfectRound
          : misses < 3
            ? ROTLI_SPOKEN.hintRound
            : ROTLI_SPOKEN.workedRound;
      void say(spoken);
      return;
    }

    // Unequal or wrong count -> show WHERE it is unequal + progressive Buddy hint!
    const nextMiss = misses + 1;
    setMisses(nextMiss);
    playMiss();
    const minT = Math.min(...totals);
    const maxT = Math.max(...totals);
    const isUnequal = minT !== maxT;

    setTrayStatuses(
      totals.map((t) => {
        if (isUnequal) {
          if (t === maxT) return "high";
          if (t === minT) return "low";
          return t > round.targetQuartersPerTray ? "high" : t < round.targetQuartersPerTray ? "low" : "ok";
        }
        return t > round.targetQuartersPerTray ? "high" : "low";
      }),
    );

    const hintText = nextMiss === 1 ? round.hint1 : nextMiss === 2 ? round.hint2 : round.hint3;
    setFeedback(hintText);
    const spokenHint = isUnequal
      ? nextMiss === 1
        ? ROTLI_SPOKEN.unequal
        : round.allowCut
          ? ROTLI_SPOKEN.hintFrac2
          : ROTLI_SPOKEN.hintShare2
      : ROTLI_SPOKEN.wrongCount;
    void say(spokenHint);
  };

  const handleNext = () => {
    playPop();
    stopVoice();
    if (roundIdx + 1 < rounds.length) {
      setupRound(roundIdx + 1);
    } else {
      setDone(true);
      playFanfare();
      onComplete(score, xpEarned);
      void say(ROTLI_SPOKEN.gameDone);
    }
  };

  if (done) {
    return (
      <section className="card story-in p-6 text-center">
        <Buddy
          avatar={child.avatar}
          wearable={child.equipped?.wearable}
          mood="celebrating"
          className="mx-auto h-28 w-28"
        />
        <h2 className="head mt-2 text-3xl">Rotli Kitchen Complete!</h2>
        <p className="mt-1 text-base font-bold text-soft">
          {score} of {rounds.length} served right on the first try!
        </p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-edge bg-yellow px-4 py-2 text-base font-extrabold text-head">
          <Sparkles className="h-5 w-5" /> +{xpEarned} XP
        </div>
        <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              playPop();
              setScore(0);
              setXpEarned(0);
              setDone(false);
              setupRound(0);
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
            Back to Street
          </button>
        </div>
      </section>
    );
  }

  const hasWholeOnTawa = tawa.some((p) => p.size === 4);

  return (
    <section
      data-testid="rotli-kitchen"
      className="story-in overflow-hidden rounded-[26px] border-2 border-[#D9A76A] bg-gradient-to-b from-[#FFF7E8] to-[#FCEBD2] p-4 shadow-[0_6px_0_rgba(166,102,38,0.14)] sm:p-5"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-head">
          🫓 Rotli Kitchen
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-head">
            Round {roundIdx + 1} / {rounds.length}
          </span>
          <span className="rounded-full bg-yellow px-3 py-1 text-xs font-extrabold text-head">
            +{xpEarned} XP
          </span>
        </div>
      </div>

      {/* Prompt Card */}
      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border-2 border-[#E6C596] bg-white p-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-0.5 text-xs font-extrabold text-head">
              <Utensils className="h-3.5 w-3.5" /> Rotli Kitchen
            </span>
            <span className="rounded-full bg-sky px-2.5 py-0.5 text-xs font-extrabold text-ink">
              {round.mathBadge}
            </span>
          </div>
          <h2 className="head mt-1.5 text-xl leading-snug text-ink sm:text-2xl">{round.prompt}</h2>
          <p className="mt-0.5 text-xs font-bold text-soft">
            Drag rotlis onto trays, or tap a tray to add one. Drag off or tap − to take one back.
          </p>
        </div>
        <SpeakButton text={ROTLI_SPOKEN.intro} label="Hear how to play Rotli Kitchen" small />
      </div>

      {/* Tawa (Stack of warm rotlis) */}
      <div
        ref={tawaRef}
        data-testid="rotli-tawa"
        className={cn(
          "mt-3 rounded-2xl border-2 p-3.5 transition",
          tawaAlert
            ? "border-coral bg-[#FFF0EC] ring-2 ring-coral/40"
            : hoverTray === "tawa"
              ? "border-head bg-[#FFF6DF]"
              : "border-[#96735B] bg-[#5B473C] text-white",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn("text-xs font-extrabold", tawaAlert ? "text-coral" : "text-amber-100")}>
            🔥 Warm Tawa ({formatQuarters(tawa.reduce((s, p) => s + p.size, 0))} rotlis here)
          </span>
          {round.allowCut && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!hasWholeOnTawa || solved}
                onClick={() => handleCut("half")}
                data-testid="cut-half-btn"
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-amber-300 px-3 text-xs font-extrabold text-ink disabled:opacity-40"
              >
                <Scissors className="h-3.5 w-3.5" /> Cut 1 in ½
              </button>
              {round.allowCut === "quarter" && (
                <button
                  type="button"
                  disabled={!hasWholeOnTawa || solved}
                  onClick={() => handleCut("quarter")}
                  data-testid="cut-quarter-btn"
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-amber-300 px-3 text-xs font-extrabold text-ink disabled:opacity-40"
                >
                  <Scissors className="h-3.5 w-3.5" /> Cut 1 in ¼
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-2.5 flex min-h-14 flex-wrap items-center gap-1.5">
          {tawa.length === 0 ? (
            <span className={cn("text-xs font-bold", tawaAlert ? "text-coral" : "text-amber-200/80")}>
              All rotlis are on the trays!
            </span>
          ) : (
            tawa.map((piece) => {
              const isSelected = selectedPieceId === piece.id;
              const isDraggingThis = drag?.piece.id === piece.id && drag.moved;
              return (
                <button
                  key={piece.id}
                  type="button"
                  data-tawa-piece={piece.id}
                  onPointerDown={(e) => handlePiecePointerDown(e, piece, "tawa")}
                  onPointerMove={handlePiecePointerMove}
                  onPointerUp={handlePiecePointerUp}
                  style={{ touchAction: "none" }}
                  aria-label={`${piece.size === 4 ? "Whole" : piece.size === 2 ? "Half" : "Quarter"} rotli on tawa`}
                  className={cn(
                    "grid h-12 w-12 place-items-center rounded-full transition active:scale-95",
                    isSelected && "ring-3 ring-amber-300 bg-white/20",
                    isDraggingThis && "opacity-30",
                  )}
                >
                  <RotliSvg size={piece.size} className="h-11 w-11 drop-shadow-sm" />
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Serving Trays (Thalis) */}
      <div
        className={cn(
          "mt-3.5 grid gap-3",
          round.trays === 2 ? "grid-cols-2" : round.trays === 3 ? "grid-cols-3" : "grid-cols-2 sm:grid-cols-4",
        )}
      >
        {trays.map((pieces, idx) => {
          const totalQ = pieces.reduce((s, p) => s + p.size, 0);
          const status = trayStatuses[idx] ?? "idle";
          const isHover = hoverTray === idx;

          return (
            <div
              key={idx}
              ref={(el) => {
                trayRefs.current[idx] = el;
              }}
              data-testid={`rotli-tray-${idx}`}
              data-tray-status={status}
              onClick={() => handleTrayTap(idx)}
              className={cn(
                "flex min-h-32 cursor-pointer flex-col justify-between rounded-2xl border-3 p-3 transition",
                isHover && "scale-[1.02] border-head bg-[#FFF5D6] ring-2 ring-marigold",
                !isHover && status === "idle" && "border-[#C49E72] bg-white hover:border-head",
                status === "ok" && "border-emerald-500 bg-[#ECFDF3]",
                status === "high" && "border-coral bg-[#FFF0EC] shake",
                status === "low" && "border-sky-500 bg-[#EDF7FF] shake",
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold text-soft">Tray {idx + 1}</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-extrabold",
                    status === "ok"
                      ? "bg-emerald-200 text-emerald-900"
                      : status === "high"
                        ? "bg-red-200 text-red-900"
                        : status === "low"
                          ? "bg-sky-200 text-sky-900"
                          : "bg-sand text-ink",
                  )}
                >
                  {formatQuarters(totalQ)}
                </span>
              </div>

              <div className="my-2 flex min-h-14 flex-wrap items-center justify-center gap-1">
                {pieces.length === 0 ? (
                  <span className="text-[11px] font-bold text-soft/80">Drop or tap</span>
                ) : (
                  pieces.map((piece) => (
                    <button
                      key={piece.id}
                      type="button"
                      onPointerDown={(e) => handlePiecePointerDown(e, piece, idx)}
                      onPointerMove={handlePiecePointerMove}
                      onPointerUp={handlePiecePointerUp}
                      onClick={(e) => e.stopPropagation()}
                      style={{ touchAction: "none" }}
                      aria-label={`${piece.size === 4 ? "Whole" : piece.size === 2 ? "Half" : "Quarter"} rotli on tray ${idx + 1}`}
                      className="grid h-10 w-10 place-items-center rounded-full active:scale-90"
                    >
                      <RotliSvg size={piece.size} className="h-9 w-9 drop-shadow-xs" />
                    </button>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold">
                <span className="flex-1 text-center">
                  {status === "high" && <span className="text-coral">Too many</span>}
                  {status === "low" && <span className="text-sky-700">Needs more</span>}
                  {status === "ok" && <span className="text-emerald-700">Just right! ✓</span>}
                  {status === "idle" && <span className="text-soft">+ Tap</span>}
                </span>
                {pieces.length > 0 && !solved && (
                  <button
                    type="button"
                    aria-label={`Remove rotli from tray ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      const last = pieces[pieces.length - 1];
                      if (last) movePiece(last, idx, "tawa");
                    }}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-hair bg-sand text-xs font-black text-ink hover:bg-peach"
                  >
                    −
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Buddy Feedback / Hint Strip */}
      {feedback && (
        <div
          data-testid="rotli-feedback"
          className={cn(
            "mt-3.5 flex items-center gap-3 rounded-2xl border-2 p-3",
            solved ? "border-emerald-400 bg-[#ECFDF3]" : "border-edge bg-[#FFF9E6]",
          )}
        >
          <Buddy
            avatar={child.avatar}
            wearable={child.equipped?.wearable}
            mood={solved ? "celebrating" : "thinking"}
            className="h-14 w-14 shrink-0"
          />
          <p className="text-sm font-extrabold text-ink">{feedback}</p>
        </div>
      )}

      {/* Action Button */}
      <div className="mt-4">
        {!solved ? (
          <button
            type="button"
            onClick={handleCheck}
            data-testid="serve-trays-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
          >
            <Check className="h-5 w-5" /> Serve Trays!
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            data-testid="rotli-next-btn"
            className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-base font-extrabold text-white shadow-[0_4px_0_#1D7A4C] active:translate-y-0.5"
          >
            {roundIdx + 1 < rounds.length ? "Next Order →" : "Finish Kitchen 🎉"}
          </button>
        )}
      </div>

      {/* Floating Dragged Rotli */}
      {drag && drag.moved && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
          style={{ left: drag.x, top: drag.y }}
        >
          <RotliSvg size={drag.piece.size} className="h-14 w-14 drop-shadow-xl" />
        </div>
      )}
    </section>
  );
}
