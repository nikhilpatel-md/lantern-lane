"use client";

import { ArrowLeft, BookOpen, Check, Gamepad2, RotateCcw, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";
import {
  RESULT_LINES,
  choiceOrder,
  promptSay,
  teachSay,
  type Lesson,
  type Question,
} from "@/content/lantern";
import { pickChant } from "@/content/street";
import {
  CHARACTERS,
  CONVERSATION_SPOKEN,
  storyFrameForLesson,
} from "@/content/story-lessons";
import type { ChildProfile } from "@/lib/accounts";
import { buddySkillPraise } from "@/lib/buddy";
import { cn } from "@/lib/cn";
import { hintForMiss, hintSpeech } from "@/lib/hints";
import { LESSON_BONUS, starsForFirstTry, xpForQuestion } from "@/lib/rewards";
import { playChantMelody, playChime, playFanfare, playMiss, playPop } from "@/lib/sfx";
import { say, sayAll, stopVoice } from "@/lib/speech";
import { SpeakButton, useAutoSpeak } from "./Speak";
import { ThreeStageLazy, type CharacterPose } from "./ThreeStageLazy";
import { VisualView } from "./Visuals";

/** Derives a matching count of 3D props on stage from the current question's visual. */
function propCountForQuestion(q: Question, fallback: number): number {
  const v = q.visual;
  if (!v) return fallback;
  if (v.kind === "tenframe") return Math.max(2, Math.min(10, v.filled));
  if (v.kind === "add") return Math.max(2, Math.min(10, v.a + v.b));
  if (v.kind === "takeaway") return Math.max(2, Math.min(10, v.total));
  if (v.kind === "division") return Math.max(2, Math.min(10, v.divisor));
  if (v.kind === "pattern") return Math.max(3, Math.min(8, v.items.length));
  return fallback;
}

/**
 * Lantern Lane v8: Conversational 3D Story Lesson Player (Khan Academy Kids style).
 * Replaces flat quiz cards with an animated 3D character who teaches with a 3D demo,
 * invites the child ("Your turn!"), lets them tap 3D props & talk-back bubbles,
 * and responds warmly to what they actually did.
 */
export function StoryLessonPlayer({
  lesson,
  child,
  onBack,
  onOpenGames,
  onComplete,
  replayStart = false,
}: {
  lesson: Lesson;
  child: ChildProfile;
  onBack: () => void;
  onOpenGames: () => void;
  onComplete: (stars: number, xp: number) => void;
  replayStart?: boolean;
}) {
  const frame = useMemo(() => storyFrameForLesson(lesson), [lesson]);
  const hostInfo = CHARACTERS[frame.host];

  const [phase, setPhase] = useState<"teach" | "quiz" | "done">("teach");
  const [demoReplayKey, setDemoReplayKey] = useState(0);
  const [rotation, setRotation] = useState(() =>
    replayStart && lesson.questions.length > 1 ? 1 + Math.floor(Math.random() * (lesson.questions.length - 1)) : 0,
  );
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [firstTryRight, setFirstTryRight] = useState(0);
  const [triedWrongOnCurrent, setTriedWrongOnCurrent] = useState(false);
  const [missesNow, setMissesNow] = useState(0);
  const [questionXp, setQuestionXp] = useState(0);
  const [cheer, setCheer] = useState("");
  const [tappedCount, setTappedCount] = useState(0);
  const [seed, setSeed] = useState(() => Date.now() % 1_000_000);

  const nQ = lesson.questions.length;
  const q = lesson.questions[(qIdx + rotation) % nQ];
  const order = useMemo(() => choiceOrder(q, seed), [q, seed]);
  const readsAloud = lesson.grade === "K" || lesson.grade === "1" || lesson.grade === "2";

  // Auto-speak question on K-2 during child's turn
  useAutoSpeak(promptSay(q), `${phase}-${q.id}-${seed}`, phase === "quiz" && readsAloud);

  const handleChoice = (idx: number) => {
    if (solved) return;
    setPicked(idx);
    if (idx === q.answer) {
      setSolved(true);
      if (!triedWrongOnCurrent) setFirstTryRight((n) => n + 1);
      setQuestionXp((x) => x + xpForQuestion(missesNow));
      playChime(qIdx + 1);
      const praise = buddySkillPraise(q, missesNow);
      setCheer(praise.display);
      void say(praise.spoken);
    } else {
      const misses = missesNow + 1;
      setMissesNow(misses);
      setTriedWrongOnCurrent(true);
      setWrongCount((w) => w + 1);
      playMiss();
      void sayAll(hintSpeech(q, misses));
    }
  };

  const handleContinue = () => {
    playPop();
    stopVoice();
    setTappedCount(0);
    if (qIdx + 1 < nQ) {
      setQIdx((i) => i + 1);
      setPicked(null);
      setSolved(false);
      setTriedWrongOnCurrent(false);
      setMissesNow(0);
    } else {
      const earnedStars = starsForFirstTry(firstTryRight, nQ);
      const xpEarned = questionXp + LESSON_BONUS;
      onComplete(earnedStars, xpEarned);
      if (earnedStars === 3) {
        playChantMelody();
        void say(pickChant(xpEarned));
      } else {
        playFanfare();
        void say(RESULT_LINES[earnedStars].message);
      }
      setPhase("done");
    }
  };

  const replay = () => {
    playPop();
    stopVoice();
    setSeed((v) => v + 1);
    if (nQ > 1) setRotation((r) => (r + 1 + Math.floor(Math.random() * (nQ - 1))) % nQ);
    setPhase("teach");
    setQIdx(0);
    setPicked(null);
    setSolved(false);
    setWrongCount(0);
    setFirstTryRight(0);
    setTriedWrongOnCurrent(false);
    setMissesNow(0);
    setQuestionXp(0);
    setTappedCount(0);
  };

  const finalStars = starsForFirstTry(firstTryRight, nQ);
  const totalXp = questionXp + LESSON_BONUS;
  const help = hintForMiss(q ?? lesson.questions[0], missesNow);

  const stagePose: CharacterPose =
    phase === "done"
      ? "celebrating"
      : phase === "teach"
        ? "pointing"
        : solved
          ? "celebrating"
          : missesNow > 0
            ? "thinking"
            : "talking";

  const activePropCount = phase === "teach" ? frame.demoCount : propCountForQuestion(q, frame.demoCount);

  return (
    <main className="safe-bottom mx-auto min-h-dvh w-full max-w-2xl px-4 pt-3">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-hair bg-white px-4 text-sm font-extrabold text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Lessons
        </button>
        <div className="text-xs font-extrabold text-soft">
          {hostInfo.emoji} {hostInfo.name} &amp; {child.name} • Grade {lesson.grade}
        </div>
      </div>

      {/* Story Progress Bar */}
      <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full border border-hair bg-white">
        <div
          className="h-full rounded-full bg-marigold transition-all duration-300"
          style={{
            width:
              phase === "teach"
                ? "10%"
                : phase === "done"
                  ? "100%"
                  : `${Math.round(((qIdx + (solved ? 1 : 0)) / nQ) * 100)}%`,
          }}
        />
      </div>

      {/* LIVE 3D STORY STAGE */}
      <div className="mt-3">
        <ThreeStageLazy
          mode={phase === "done" ? "celebrate" : phase === "teach" ? "demo" : "turn"}
          host={frame.host}
          pose={stagePose}
          propKind={frame.propKind}
          propCount={activePropCount}
          highlightCount={phase === "quiz" && missesNow >= 2 ? activePropCount : 0}
          demoReplayKey={demoReplayKey + qIdx * 10}
          wearable={child.equipped?.wearable}
          onTapProp={(_idx, total) => setTappedCount(total)}
          className="h-52 sm:h-60"
        />
      </div>

      {/* ==================== PHASE 1: CHARACTER TEACHING WITH 3D DEMO ==================== */}
      {phase === "teach" && (
        <section data-testid="story-teach" className="card story-in mt-3 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow px-3 py-1 text-xs font-extrabold text-head">
              {hostInfo.emoji} {hostInfo.name}&apos;s Story • Watch First
            </span>
            <SpeakButton text={teachSay(lesson)} label="Hear the big idea" small />
          </div>

          <p className="mt-2 text-xs font-extrabold text-emerald-700">{frame.mission}</p>
          <h2 className="head mt-1 text-xl sm:text-2xl">{lesson.teach.title}</h2>
          <p className="mt-1.5 text-sm font-bold leading-relaxed text-ink sm:text-base">
            &ldquo;{lesson.teach.summary}&rdquo;
          </p>

          {lesson.teach.visual ? (
            <div className="mt-3">
              <VisualView visual={lesson.teach.visual} />
            </div>
          ) : null}

          <div className="mt-3 space-y-1.5 rounded-2xl border-2 border-hair bg-sand p-3.5">
            <div className="text-xs font-extrabold text-head">Watch How {hostInfo.name} Does It</div>
            <p className="text-sm font-bold text-ink">{lesson.teach.example}</p>
            <div className="border-t border-hair pt-1.5 text-xs font-bold text-soft">
              💡 {lesson.teach.tip}
            </div>
          </div>

          {/* Child Talk-Back Bubbles */}
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                playPop();
                setDemoReplayKey((k) => k + 1);
                void say(CONVERSATION_SPOKEN.showAgain);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border-2 border-hair bg-white px-4 text-sm font-extrabold text-ink"
            >
              <RotateCcw className="h-4 w-4" /> Show Me Again!
            </button>
            <button
              type="button"
              onClick={() => {
                playPop();
                stopVoice();
                setPhase("quiz");
              }}
              className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
            >
              Start Practice! My Turn →
            </button>
          </div>
        </section>
      )}

      {/* ==================== PHASE 2: CHILD'S TURN (CONVERSATIONAL + 3D PROPS) ==================== */}
      {phase === "quiz" && q && (
        <section data-testid="story-turn" className="card story-in mt-3 p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-extrabold text-soft">
            <span>
              {hostInfo.emoji} {hostInfo.name} says: &ldquo;Your turn!&rdquo;
            </span>
            <span className="rounded-full bg-sand px-3 py-1 text-head">
              Step {qIdx + 1} of {nQ}
            </span>
          </div>

          {/* Character Speech Bubble */}
          <div className="mt-2.5 flex items-start gap-3">
            <SpeakButton text={promptSay(q)} label="Hear the question" />
            <div className="min-w-0 flex-1">
              <h2 className="head text-lg leading-snug text-ink sm:text-xl">{q.prompt}</h2>
              <p className="mt-0.5 text-[11px] font-bold text-soft">
                Tap the 3D objects above to count or explore{tappedCount > 0 ? ` (counted ${tappedCount}!)` : ""}, then pick your reply below!
              </p>
            </div>
          </div>

          {q.visual ? (
            <div
              className={cn(
                "mt-3 rounded-3xl transition",
                !solved && missesNow === 2 && "ring-4 ring-marigold ring-offset-2 ring-offset-page",
              )}
            >
              <VisualView visual={q.visual} />
            </div>
          ) : null}

          {/* Big Kid-Friendly Talk-Back Bubbles */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {order.map((idx) => {
              const ch = q.choices[idx];
              const isPicked = picked === idx;
              const isCorrect = solved && idx === q.answer;
              const isWrongPick = !solved && isPicked && idx !== q.answer;
              const pictureOnly = Boolean(ch.emoji && ch.text.trim() === ch.emoji.trim());
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={solved}
                  onClick={() => handleChoice(idx)}
                  aria-label={pictureOnly ? (ch.say ?? "Picture choice") : undefined}
                  className={cn(
                    "flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-base font-extrabold transition active:scale-[0.97]",
                    isCorrect
                      ? "border-good bg-mint text-good"
                      : isWrongPick
                        ? "shake border-oops bg-lotus text-oops"
                        : "border-hair bg-white text-ink shadow-xs hover:border-edge hover:bg-sand",
                  )}
                >
                  {ch.emoji ? (
                    <span
                      aria-hidden={pictureOnly ? true : undefined}
                      className={pictureOnly ? "text-5xl leading-none" : "text-xl"}
                    >
                      {ch.emoji}
                    </span>
                  ) : null}
                  {pictureOnly ? null : <span>{ch.text}</span>}
                </button>
              );
            })}
          </div>

          {/* Character Response to a Miss (gentle, encouraging, deepening 3-step hint) */}
          {!solved && missesNow > 0 && picked !== null && picked !== q.answer ? (
            <div
              key={missesNow}
              data-hint-step={help.step}
              data-testid="buddy-hint"
              className={cn(
                "story-in mt-3.5 rounded-2xl border-2 p-3.5 text-sm font-bold text-ink",
                help.step === 3 ? "border-good bg-mint" : "border-edge bg-yellow",
              )}
            >
              <div className="text-xs font-black text-head">
                {hostInfo.emoji} {hostInfo.name} ({help.label}):
              </div>
              <p className="mt-0.5">&ldquo;{help.text}&rdquo;</p>
            </div>
          ) : null}

          {/* Character Response to a Right Answer */}
          {solved ? (
            <div
              data-testid="story-praise"
              className="story-in mt-3.5 space-y-2.5 rounded-2xl border-2 border-good bg-mint p-4"
            >
              <div className="flex items-center gap-2 text-base font-extrabold text-good">
                <Check className="h-5 w-5 shrink-0" />
                <span>
                  {hostInfo.name}: &ldquo;{cheer}&rdquo;
                </span>
              </div>
              <p className="text-sm font-bold text-ink">{q.explain}</p>
              <button
                type="button"
                onClick={handleContinue}
                className="w-full min-h-12 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
              >
                {qIdx + 1 < nQ ? "Continue →" : "Finish Lesson ✨"}
              </button>
            </div>
          ) : null}
        </section>
      )}

      {/* ==================== PHASE 3: 3D FRIENDS CELEBRATION ==================== */}
      {phase === "done" && (
        <section className="card story-in mt-3 p-5 text-center" data-stars={finalStars}>
          <h2 className="head text-3xl">{RESULT_LINES[finalStars].title}</h2>
          <p className="mt-1 text-base font-bold text-soft">{RESULT_LINES[finalStars].message}</p>

          <div className="mt-3 flex justify-center gap-2" aria-label={finalStars + " of 3 stars"}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={cn("h-10 w-10", n <= finalStars ? "fill-marigold text-head" : "text-hair")}
              />
            ))}
          </div>

          <p className="mt-2 text-sm font-extrabold text-soft">
            {firstTryRight} of {nQ} right on the first try • +{totalXp} XP
            {wrongCount === 0 ? " • Perfect first try!" : ""}
          </p>

          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {finalStars === 3 ? (
              <>
                <button
                  type="button"
                  onClick={onOpenGames}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
                >
                  <Gamepad2 className="h-5 w-5" /> Play a Game!
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  Back to Clubhouse
                </button>
              </>
            ) : finalStars === 2 ? (
              <>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
                >
                  <RotateCcw className="h-4 w-4" /> Practice Again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  Back to Clubhouse
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
                >
                  <BookOpen className="h-4 w-4" /> Learn It Again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  Back to Clubhouse
                </button>
              </>
            )}
          </div>
          <div className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" /> Milo, Dipa, Tara &amp; Pip are cheering for you!
          </div>
        </section>
      )}
    </main>
  );
}
