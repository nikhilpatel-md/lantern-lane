"use client";

import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Flame,
  Gamepad2,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Upload,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  HINT_PRAISE,
  RESULT_LINES,
  WORKED_PRAISE,
  SETUP_ACCOUNT_LINE,
  SETUP_DEVICE_LINE,
  SUBJECTS,
  choiceOrder,
  promptSay,
  teachSay,
  WELCOME_LINE,
  lessonById,
  lessonsForGrade,
  pickCheer,
  type Lesson,
  type SubjectId,
} from "@/content/lantern";
import {
  AVATARS,
  GRADES,
  createAccountState,
  createChildProfile,
  emptyState,
  exportTransferCode,
  importTransferCode,
  loadState,
  recordGameResult,
  recordLessonResult,
  saveState,
  totalStars,
  type ChildProfile,
  type GameId,
  type GradeId,
  type LanternState,
} from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playChime, playFanfare, playMiss, playPop, setSfxMuted } from "@/lib/sfx";
import { say, sayAll, stopVoice, voice } from "@/lib/speech";
import { GamesArcade } from "./GamesArcade";
import { Mascot } from "./Mascot";
import { SpeakButton, useAutoSpeak } from "./Speak";
import { VisualView } from "./Visuals";
import { hintForMiss, hintSpeech } from "@/lib/hints";
import { LESSON_BONUS, starsForFirstTry, xpForQuestion } from "@/lib/rewards";

type Tab = "lessons" | "games";
type View =
  | { name: "welcome"; mode: "choose" | "create" | "device" | "signin" }
  | { name: "home" }
  | { name: "lesson"; id: string }
  | { name: "profiles" };

export function App() {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<LanternState>(() => emptyState());
  const [view, setView] = useState<View>({ name: "welcome", mode: "choose" });
  const [tab, setTab] = useState<Tab>("lessons");
  const [browseGrade, setBrowseGrade] = useState<GradeId>("K");
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | "all">("all");

  useEffect(() => {
    const saved = loadState();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(saved);
    setSfxMuted(saved.sfxMuted);
    if (saved.account && saved.children.length > 0) {
      const active = saved.children.find((c) => c.id === saved.activeChildId) ?? saved.children[0];
      setBrowseGrade(active.grade);
      setView({ name: "home" });
    } else {
      setView({ name: "welcome", mode: "choose" });
    }
    setReady(true);
    voice.preload();
    const unlock = () => voice.unlock();
    const opts = { capture: true, passive: true } as AddEventListenerOptions;
    document.addEventListener("touchend", unlock, opts);
    document.addEventListener("click", unlock, opts);
    document.addEventListener("keydown", unlock, opts);
    return () => {
      document.removeEventListener("touchend", unlock, opts);
      document.removeEventListener("click", unlock, opts);
      document.removeEventListener("keydown", unlock, opts);
    };
  }, []);

  const updateState = useCallback((updater: (prev: LanternState) => LanternState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const activeChild: ChildProfile | null = useMemo(() => {
    if (!state.children.length) return null;
    return state.children.find((c) => c.id === state.activeChildId) ?? state.children[0];
  }, [state.children, state.activeChildId]);

  const handleToggleMute = () => {
    updateState((prev) => {
      const nextMuted = !prev.sfxMuted;
      setSfxMuted(nextMuted);
      return { ...prev, sfxMuted: nextMuted };
    });
  };

  if (!ready) {
    return (
      <main className="grid min-h-dvh place-items-center bg-page p-6">
        <div className="text-center">
          <Mascot className="mx-auto h-24 w-20 bob" />
          <p className="head mt-2 text-2xl">Lantern Lane</p>
        </div>
      </main>
    );
  }

  if (view.name === "welcome" || !activeChild) {
    return (
      <WelcomeScreen
        mode={view.name === "welcome" ? view.mode : "choose"}
        setMode={(mode) => setView({ name: "welcome", mode })}
        hasSavedAccount={Boolean(state.account && state.children.length > 0)}
        onComplete={(next) => {
          saveState(next);
          setState(next);
          const child = next.children.find((c) => c.id === next.activeChildId) ?? next.children[0];
          if (child) setBrowseGrade(child.grade);
          setTab("lessons");
          setView({ name: "home" });
          playFanfare();
        }}
        onResumeSaved={() => {
          if (activeChild) setBrowseGrade(activeChild.grade);
          setView({ name: "home" });
        }}
      />
    );
  }

  if (view.name === "lesson") {
    const lesson = lessonById(view.id);
    if (!lesson) {
      setView({ name: "home" });
      return null;
    }
    return (
      <LessonPlayer
        lesson={lesson}
        child={activeChild}
        replayStart={(activeChild.lessonStars[lesson.id] ?? 0) > 0}
        onBack={() => {
          stopVoice();
          setView({ name: "home" });
        }}
        onComplete={(starsEarned, xpEarned) => {
          updateState((prev) => recordLessonResult(prev, activeChild.id, lesson.id, starsEarned, xpEarned));
        }}
      />
    );
  }

  if (view.name === "profiles") {
    return (
      <ProfilesScreen
        state={state}
        activeChild={activeChild}
        onBack={() => setView({ name: "home" })}
        onSelectChild={(id) => {
          const picked = state.children.find((c) => c.id === id);
          if (picked) setBrowseGrade(picked.grade);
          updateState((prev) => ({ ...prev, activeChildId: id }));
          setView({ name: "home" });
        }}
        onAddChild={(input) => {
          const kid = createChildProfile(input);
          setBrowseGrade(kid.grade);
          updateState((prev) => ({
            ...prev,
            children: [...prev.children, kid],
            activeChildId: kid.id,
          }));
        }}
        onEditChild={(id, patch) => {
          updateState((prev) => ({
            ...prev,
            children: prev.children.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          }));
          if (id === activeChild.id && patch.grade) setBrowseGrade(patch.grade);
        }}
        onImportState={(imported) => {
          saveState(imported);
          setState(imported);
          const kid = imported.children.find((c) => c.id === imported.activeChildId) ?? imported.children[0];
          if (kid) setBrowseGrade(kid.grade);
          setView({ name: "home" });
        }}
        onToggleMute={handleToggleMute}
        onSwitchToWelcome={() => setView({ name: "welcome", mode: "choose" })}
      />
    );
  }

  const visibleLessons = lessonsForGrade(browseGrade, subjectFilter === "all" ? undefined : subjectFilter);
  const childStars = totalStars(activeChild);

  return (
    <main className="safe-bottom mx-auto min-h-dvh w-full max-w-3xl px-4 pt-4">
      {/* Header */}
      <header className="card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex items-center gap-2.5">
          <Mascot className="h-12 w-10 shrink-0 bob" />
          <div>
            <h1 className="head text-xl leading-none">Lantern Lane</h1>
            <p className="mt-0.5 text-xs font-bold text-soft">K-5 Learning & Games</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={state.sfxMuted ? "Unmute sound effects" : "Mute sound effects"}
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-hair bg-sand text-ink"
          >
            {state.sfxMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              playPop();
              setView({ name: "profiles" });
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border-2 border-edge bg-yellow px-3 py-1 text-sm font-extrabold text-ink shadow-xs"
          >
            <span className="text-lg">{activeChild.avatar}</span>
            <span className="max-w-[7rem] truncate">{activeChild.name}</span>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-extrabold text-head">
              {activeChild.grade === "K" ? "K" : `G${activeChild.grade}`}
            </span>
          </button>
        </div>
      </header>

      {/* Child Stats Strip */}
      <section className="mt-3 grid grid-cols-3 gap-2.5">
        <div className="card flex items-center justify-center gap-1.5 px-3 py-2.5 text-center">
          <Star className="h-4 w-4 fill-marigold text-head" />
          <span className="text-sm font-extrabold">{childStars} Stars</span>
        </div>
        <div className="card flex items-center justify-center gap-1.5 px-3 py-2.5 text-center">
          <Sparkles className="h-4 w-4 text-head" />
          <span className="text-sm font-extrabold">{activeChild.xp} XP</span>
        </div>
        <div className="card flex items-center justify-center gap-1.5 px-3 py-2.5 text-center">
          <Flame className="h-4 w-4 text-orange-500" />
          <span className="text-sm font-extrabold">{activeChild.streak} {activeChild.streak === 1 ? "day" : "days"} on the lane</span>
        </div>
      </section>

      {/* Main Navigation Tabs */}
      <nav className="mt-4 grid grid-cols-2 gap-2.5" aria-label="Main sections">
        <button
          type="button"
          onClick={() => {
            playPop();
            setTab("lessons");
          }}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 text-base font-extrabold transition",
            tab === "lessons"
              ? "border-head bg-marigold text-ink shadow-[0_4px_0_#D68224]"
              : "border-hair bg-white text-soft hover:bg-sand",
          )}
        >
          <BookOpen className="h-5 w-5" /> Lessons (K-5)
        </button>
        <button
          type="button"
          onClick={() => {
            playPop();
            setTab("games");
          }}
          className={cn(
            "flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 text-base font-extrabold transition",
            tab === "games"
              ? "border-head bg-marigold text-ink shadow-[0_4px_0_#D68224]"
              : "border-hair bg-white text-soft hover:bg-sand",
          )}
        >
          <Gamepad2 className="h-5 w-5" /> Games Arcade
        </button>
      </nav>

      {/* Content */}
      <div className="mt-4">
        {tab === "lessons" ? (
          <div className="space-y-4">
            {/* Grade & Subject Controls */}
            <div className="card space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select grade">
                <span className="mr-1 text-xs font-extrabold uppercase tracking-wider text-soft">Grade:</span>
                {GRADES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      playPop();
                      setBrowseGrade(g.id);
                    }}
                    className={cn(
                      "min-h-9 rounded-full border-2 px-3 text-xs font-extrabold transition",
                      browseGrade === g.id ? "border-head bg-marigold text-ink shadow-xs" : "border-hair bg-sand text-soft hover:bg-peach",
                    )}
                  >
                    {g.short}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by subject">
                <button
                  type="button"
                  onClick={() => {
                    playPop();
                    setSubjectFilter("all");
                  }}
                  className={cn(
                    "min-h-9 rounded-full border-2 px-3.5 text-xs font-extrabold",
                    subjectFilter === "all" ? "border-ink bg-ink text-white" : "border-hair bg-white text-soft",
                  )}
                >
                  All Subjects
                </button>
                {SUBJECTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      playPop();
                      setSubjectFilter(s.id);
                    }}
                    className={cn(
                      "min-h-9 rounded-full border-2 px-3.5 text-xs font-extrabold",
                      subjectFilter === s.id ? "border-head bg-peach text-head" : "border-hair bg-white text-soft",
                    )}
                  >
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Lesson Grid */}
            <div className="grid gap-3.5 sm:grid-cols-2">
              {visibleLessons.map((lesson) => {
                const earned = activeChild.lessonStars[lesson.id] ?? 0;
                const subj = SUBJECTS.find((s) => s.id === lesson.subject);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      playPop();
                      setView({ name: "lesson", id: lesson.id });
                    }}
                    className="card group flex flex-col justify-between p-4 text-left transition hover:border-edge active:translate-y-0.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className={cn("grid h-12 w-12 place-items-center rounded-2xl text-2xl", lesson.accent)}>
                          {lesson.emoji}
                        </span>
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-extrabold", subj?.pill)}>
                          {subj?.emoji} {subj?.label}
                        </span>
                      </div>
                      <h3 className="head mt-3 text-xl text-ink">{lesson.title}</h3>
                      <p className="mt-1 text-sm font-semibold text-soft">{lesson.subtitle}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-hair/70 pt-3">
                      <div className="flex items-center gap-0.5" aria-label={`${earned} of 3 stars`}>
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={cn("h-4 w-4", n <= earned ? "fill-marigold text-head" : "text-hair")}
                          />
                        ))}
                      </div>
                      <span className="rounded-full bg-marigold px-3.5 py-1 text-xs font-extrabold text-ink shadow-[0_2px_0_#D68224]">
                        {earned > 0 ? "Practice Again" : "Start Lesson"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <GamesArcade
            child={activeChild}
            onFinishGame={(gameId: GameId, score: number, xpEarned: number) => {
              updateState((prev) => recordGameResult(prev, activeChild.id, gameId, score, xpEarned));
            }}
          />
        )}
      </div>
    </main>
  );
}

/* ==================== WELCOME & ONBOARDING ==================== */
function WelcomeScreen({
  mode,
  setMode,
  hasSavedAccount,
  onComplete,
  onResumeSaved,
}: {
  mode: "choose" | "create" | "device" | "signin";
  setMode: (m: "choose" | "create" | "device" | "signin") => void;
  hasSavedAccount: boolean;
  onComplete: (next: LanternState) => void;
  onResumeSaved: () => void;
}) {
  const [familyName, setFamilyName] = useState("");
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [childName, setChildName] = useState("");
  const [grade, setGrade] = useState<GradeId>("K");
  const [avatar, setAvatar] = useState<string>(AVATARS[0]);
  const [codeInput, setCodeInput] = useState("");
  const [error, setError] = useState("");

  const submitNew = (accountMode: "account" | "device") => {
    const cleanChild = childName.trim();
    if (!cleanChild) {
      setError("Please enter a child's first name or nickname.");
      return;
    }
    setError("");
    const next = createAccountState({
      mode: accountMode,
      familyName: accountMode === "account" ? familyName : undefined,
      email: accountMode === "account" ? email : undefined,
      pin: accountMode === "account" ? pin : undefined,
      firstChild: { name: cleanChild, grade, avatar },
    });
    onComplete(next);
  };

  const submitTransfer = () => {
    const imported = importTransferCode(codeInput);
    if (!imported) {
      setError("That transfer code did not look right. Double-check the full transfer code.");
      return;
    }
    setError("");
    onComplete(imported);
  };

  return (
    <main className="safe-bottom mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8">
      <div className="card story-in p-6">
        <div className="flex flex-col items-center text-center">
          <Mascot className="h-24 w-20 bob" />
          <h1 className="head mt-2 text-3xl">Welcome to Lantern Lane</h1>
          <p className="mt-1.5 text-sm font-bold text-soft">
            Warm Kindergarten through 5th Grade lessons in Math, Reading & Logic, plus animated learning games.
          </p>
          <div className="mt-3">
            <SpeakButton text={WELCOME_LINE} label="Hear welcome" big />
          </div>
        </div>

        {mode === "choose" && (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => {
                playPop();
                setError("");
                setMode("create");
              }}
              className="w-full min-h-13 rounded-2xl bg-marigold px-5 py-3 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
            >
              Create Free Account
            </button>
            <button
              type="button"
              onClick={() => {
                playPop();
                setError("");
                setMode("device");
              }}
              className="w-full min-h-13 rounded-2xl border-2 border-edge bg-yellow px-5 py-3 text-base font-extrabold text-ink active:translate-y-0.5"
            >
              Start on This Device
            </button>
            <button
              type="button"
              onClick={() => {
                playPop();
                setError("");
                setMode("signin");
              }}
              className="w-full min-h-12 rounded-2xl border-2 border-hair bg-white px-5 py-2.5 text-sm font-extrabold text-soft hover:bg-sand"
            >
              Sign In or Restore Transfer Code
            </button>
          </div>
        )}

        {(mode === "create" || mode === "device") && (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={() => setMode("choose")}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <h2 className="head text-xl">
              {mode === "create" ? "Create Your Family Account" : "Start on This Device"}
            </h2>
            <div className="-mt-2 flex items-center gap-2">
              <SpeakButton
                text={mode === "create" ? SETUP_ACCOUNT_LINE : SETUP_DEVICE_LINE}
                label="Hear how to start"
                small
              />
              <span className="text-xs font-extrabold text-soft">Hear how to start</span>
            </div>

            {mode === "create" && (
              <div className="space-y-3 rounded-2xl bg-sand p-3.5">
                <div>
                  <label className="block text-xs font-extrabold text-soft">Family Name (optional)</label>
                  <input
                    type="text"
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder="e.g. Maple Street Learners"
                    className="mt-1 w-full rounded-xl border-2 border-hair bg-white px-3 py-2 text-sm font-bold text-ink focus:border-edge focus:outline-none"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-extrabold text-soft">Parent Email (optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="parent@example.com"
                      className="mt-1 w-full rounded-xl border-2 border-hair bg-white px-3 py-2 text-sm font-bold text-ink focus:border-edge focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-soft">Optional Parent PIN</label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Choose your own"
                      className="mt-1 w-full rounded-xl border-2 border-hair bg-white px-3 py-2 text-sm font-bold text-ink focus:border-edge focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="child-name-input" className="block text-xs font-extrabold text-soft">
                  Child&apos;s Name
                </label>
                <input
                  id="child-name-input"
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Enter first name or nickname"
                  className="mt-1 w-full rounded-xl border-2 border-hair bg-white px-3.5 py-2.5 text-base font-bold text-ink focus:border-edge focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-extrabold text-soft">Choose Grade (K-5)</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {GRADES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        playPop();
                        setGrade(g.id);
                      }}
                      className={cn(
                        "rounded-xl border-2 px-2 py-2 text-center text-xs font-extrabold transition",
                        grade === g.id ? "border-head bg-marigold text-ink" : "border-hair bg-white text-soft",
                      )}
                    >
                      <div>{g.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-extrabold text-soft">Pick an Avatar</span>
                <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => {
                        playPop();
                        setAvatar(av);
                      }}
                      className={cn(
                        "grid h-11 place-items-center rounded-xl border-2 text-2xl transition",
                        avatar === av ? "border-head bg-yellow" : "border-hair bg-white",
                      )}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error ? <p className="text-sm font-extrabold text-oops">{error}</p> : null}

            <button
              type="button"
              onClick={() => submitNew(mode === "create" ? "account" : "device")}
              className="w-full min-h-13 rounded-2xl bg-marigold px-5 py-3 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
            >
              Let&apos;s Start Learning!
            </button>
          </div>
        )}

        {mode === "signin" && (
          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={() => setMode("choose")}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-soft"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <h2 className="head text-xl">Sign In / Transfer Progress</h2>

            {hasSavedAccount && (
              <button
                type="button"
                onClick={onResumeSaved}
                className="w-full min-h-12 rounded-2xl bg-mint border-2 border-good px-4 py-2.5 text-sm font-extrabold text-ink"
              >
                Continue Saved Account on This Device
              </button>
            )}

            <div>
              <label htmlFor="transfer-code-input" className="block text-xs font-extrabold text-soft">
                Paste a Family Transfer Code
              </label>
              <textarea
                id="transfer-code-input"
                rows={3}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="LL5:eyJ2ZXJzaW9uIjo1..."
                className="mt-1 w-full rounded-xl border-2 border-hair bg-white p-3 font-mono text-xs font-semibold text-ink focus:border-edge focus:outline-none"
              />
            </div>

            {error ? <p className="text-sm font-extrabold text-oops">{error}</p> : null}

            <button
              type="button"
              onClick={submitTransfer}
              className="w-full min-h-12 rounded-2xl bg-marigold px-5 py-3 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
            >
              Restore Family Progress
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

/* ==================== TEACH-FIRST LESSON PLAYER ==================== */
function LessonPlayer({
  lesson,
  child,
  onBack,
  onComplete,
  replayStart = false,
}: {
  lesson: Lesson;
  child: ChildProfile;
  onBack: () => void;
  onComplete: (stars: number, xp: number) => void;
  replayStart?: boolean;
}) {
  const [phase, setPhase] = useState<"teach" | "quiz" | "done">("teach");
  // Practice Again starts on a different question: the order turns by one or more places.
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
  const nQ = lesson.questions.length;
  const [cheer, setCheer] = useState("");
  const [seed, setSeed] = useState(() => Date.now() % 1_000_000);

  const q = lesson.questions[(qIdx + rotation) % nQ];
  const order = useMemo(() => choiceOrder(q, seed), [q, seed]);
  // Kindergarten to 2nd grade: each question is read aloud by itself. Older grades tap the speaker.
  const readsAloud = lesson.grade === "K" || lesson.grade === "1" || lesson.grade === "2";
  useAutoSpeak(promptSay(q), `${phase}-${q.id}-${seed}`, phase === "quiz" && readsAloud);

  const handleChoice = (idx: number) => {
    if (solved) return;
    setPicked(idx);
    if (idx === q.answer) {
      setSolved(true);
      if (!triedWrongOnCurrent) setFirstTryRight((n) => n + 1);
      setQuestionXp((x) => x + xpForQuestion(missesNow));
      playChime(qIdx + 1);
      let nextCheer: string;
      if (missesNow === 0) nextCheer = pickCheer(cheer);
      else if (missesNow < 3) nextCheer = HINT_PRAISE.find((h) => h !== cheer) ?? HINT_PRAISE[0];
      else nextCheer = WORKED_PRAISE;
      setCheer(nextCheer);
      void say(nextCheer);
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
      playFanfare();
      void say(RESULT_LINES[earnedStars].message);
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
  };

  const finalStars = starsForFirstTry(firstTryRight, nQ);
  const totalXp = questionXp + LESSON_BONUS;
  const help = hintForMiss(q ?? lesson.questions[0], missesNow);

  return (
    <main className="safe-bottom mx-auto min-h-dvh w-full max-w-2xl px-4 pt-4">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-hair bg-white px-4 text-sm font-extrabold text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Lessons
        </button>
        <div className="text-xs font-extrabold text-soft">
          {child.avatar} {child.name} • Grade {lesson.grade}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-3 w-full overflow-hidden rounded-full border border-hair bg-white">
        <div
          className="h-full rounded-full bg-marigold transition-all duration-300"
          style={{
            width:
              phase === "teach"
                ? "0%"
                : phase === "done"
                  ? "100%"
                  : `${Math.round(((qIdx + (solved ? 1 : 0)) / nQ) * 100)}%`,
          }}
        />
      </div>

      {phase === "teach" && (
        <section className="card story-in mt-4 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow px-3 py-1 text-xs font-extrabold text-head">
              <Lightbulb className="h-4 w-4" /> Learn First
            </span>
            <SpeakButton text={teachSay(lesson)} label="Hear the big idea" small />
          </div>

          <h2 className="head mt-3 text-2xl sm:text-3xl">{lesson.teach.title}</h2>
          <p className="mt-2 text-base font-bold leading-relaxed text-ink">{lesson.teach.summary}</p>

          {lesson.teach.visual ? <div className="mt-4"><VisualView visual={lesson.teach.visual} /></div> : null}

          <div className="mt-4 space-y-2.5 rounded-2xl border-2 border-hair bg-sand p-4">
            <div className="text-sm font-extrabold text-head">Worked Example</div>
            <p className="text-base font-bold text-ink">{lesson.teach.example}</p>
            <div className="border-t border-hair pt-2 text-sm font-bold text-soft">
              💡 Tip: {lesson.teach.tip}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playPop();
              stopVoice();
              setPhase("quiz");
            }}
            className="mt-5 w-full min-h-14 rounded-2xl bg-marigold px-5 text-lg font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5"
          >
            Start Practice ({nQ} Questions) →
          </button>
        </section>
      )}

      {phase === "quiz" && q && (
        <section className="card story-in mt-4 p-5 sm:p-6">
          <div className="flex items-center justify-between text-xs font-extrabold text-soft">
            <span>
              {lesson.emoji} {lesson.title}
            </span>
            <span className="rounded-full bg-sand px-3 py-1 text-head">
              Question {qIdx + 1} of {lesson.questions.length}
            </span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            <SpeakButton text={promptSay(q)} label="Hear the question" />
            <h2 className="head min-w-0 flex-1 text-xl leading-snug text-ink sm:text-2xl">{q.prompt}</h2>
          </div>

          {q.visual ? (
            <div
              className={cn(
                "mt-4 rounded-3xl transition",
                !solved && missesNow === 2 && "ring-4 ring-marigold ring-offset-2 ring-offset-page",
              )}
            >
              <VisualView visual={q.visual} />
            </div>
          ) : null}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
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
                    "flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 text-base font-extrabold transition active:scale-[0.98]",
                    isCorrect
                      ? "border-good bg-mint text-good"
                      : isWrongPick
                        ? "shake border-oops bg-lotus text-oops"
                        : "border-hair bg-white text-ink hover:border-edge hover:bg-sand",
                  )}
                >
                  {ch.emoji ? (
                    <span aria-hidden={pictureOnly ? true : undefined} className={pictureOnly ? "text-5xl leading-none sm:text-6xl" : "text-xl"}>
                      {ch.emoji}
                    </span>
                  ) : null}
                  {pictureOnly ? null : <span>{ch.text}</span>}
                </button>
              );
            })}
          </div>

          {!solved && missesNow > 0 && picked !== null && picked !== q.answer ? (
            <div
              key={missesNow}
              data-hint-step={help.step}
              className={cn(
                "story-in mt-4 rounded-2xl border-2 p-3.5 text-sm font-bold text-ink",
                help.step === 3 ? "border-good bg-mint" : "border-edge bg-yellow",
              )}
            >
              <span className="font-extrabold text-head">{help.label}: </span>
              {help.text}
            </div>
          ) : null}

          {solved ? (
            <div className="mt-4 space-y-3 rounded-2xl border-2 border-good bg-mint p-4">
              <div className="flex items-center gap-2 text-base font-extrabold text-good">
                <Check className="h-5 w-5" /> {cheer}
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

      {phase === "done" && (
        <section className="card story-in mt-4 p-6 text-center" data-stars={finalStars}>
          <Mascot className="mx-auto h-24 w-20 bob" />
          <h2 className="head mt-2 text-3xl">{RESULT_LINES[finalStars].title}</h2>
          <p className="mt-1 text-base font-bold text-soft">{RESULT_LINES[finalStars].message}</p>

          <div className="mt-4 flex justify-center gap-2" aria-label={finalStars + " of 3 stars"}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={cn("h-10 w-10", n <= finalStars ? "fill-marigold text-head" : "text-hair")}
              />
            ))}
          </div>

          <p className="mt-2 text-sm font-extrabold text-soft">
            {firstTryRight} of {nQ} right on the first try
          </p>
          <p className="mt-1 text-sm font-extrabold text-soft">
            +{totalXp} XP earned{wrongCount === 0 ? " • Perfect first try!" : ""}
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {finalStars === 3 ? (
              <>
                <button type="button" onClick={onBack} className="min-h-12 rounded-2xl bg-marigold px-6 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]">
                  Back to Lessons
                </button>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  <RotateCcw className="h-4 w-4" /> Practice Again
                </button>
              </>
            ) : finalStars === 2 ? (
              <>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl bg-marigold px-6 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
                >
                  <RotateCcw className="h-4 w-4" /> Practice Again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  Back to Lessons
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={replay}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl bg-marigold px-6 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224]"
                >
                  <BookOpen className="h-4 w-4" /> Learn It Again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="min-h-12 rounded-2xl border-2 border-hair bg-white px-5 text-base font-extrabold text-ink"
                >
                  Back to Lessons
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

/* ==================== FAMILY PROFILES & BACKUP CODE ==================== */
function ProfilesScreen({
  state,
  activeChild,
  onBack,
  onSelectChild,
  onAddChild,
  onEditChild,
  onImportState,
  onToggleMute,
  onSwitchToWelcome,
}: {
  state: LanternState;
  activeChild: ChildProfile;
  onBack: () => void;
  onSelectChild: (id: string) => void;
  onAddChild: (input: { name: string; grade: GradeId; avatar: string }) => void;
  onEditChild: (id: string, patch: Partial<Pick<ChildProfile, "name" | "grade" | "avatar">>) => void;
  onImportState: (next: LanternState) => void;
  onToggleMute: () => void;
  onSwitchToWelcome: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGrade, setNewGrade] = useState<GradeId>("K");
  const [newAvatar, setNewAvatar] = useState<string>(AVATARS[1]);
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState("");

  const transferCode = useMemo(() => exportTransferCode(state), [state]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transferCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="safe-bottom mx-auto min-h-dvh w-full max-w-2xl px-4 pt-4 space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-hair bg-white px-4 text-sm font-extrabold text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-head">
          <Users className="h-4 w-4" /> {state.account?.familyName ?? "Family"}
        </span>
      </div>

      {/* Child Profiles */}
      <section className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="head text-2xl">Child Profiles</h2>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex min-h-10 items-center gap-1 rounded-full bg-marigold px-3.5 text-xs font-extrabold text-ink shadow-[0_2px_0_#D68224]"
          >
            <Plus className="h-4 w-4" /> Add Child
          </button>
        </div>

        <div className="space-y-2.5">
          {state.children.map((kid) => {
            const isActive = kid.id === activeChild.id;
            return (
              <div
                key={kid.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3",
                  isActive ? "border-head bg-yellow/60" : "border-hair bg-white",
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectChild(kid.id)}
                  className="flex items-center gap-3 text-left"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sand text-2xl">{kid.avatar}</span>
                  <div>
                    <div className="font-extrabold text-ink">
                      {kid.name} {isActive ? <span className="text-xs text-head">(Active)</span> : null}
                    </div>
                    <div className="text-xs font-bold text-soft">
                      Grade {kid.grade} • {totalStars(kid)} stars • {kid.xp} XP
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5">
                  <select
                    aria-label={`Change grade for ${kid.name}`}
                    value={kid.grade}
                    onChange={(e) => onEditChild(kid.id, { grade: e.target.value as GradeId })}
                    className="rounded-xl border-2 border-hair bg-white px-2.5 py-1.5 text-xs font-extrabold text-ink"
                  >
                    {GRADES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        {adding && (
          <div className="mt-3 space-y-3 rounded-2xl border-2 border-edge bg-sand p-4">
            <h3 className="head text-lg">Add a Child Profile</h3>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Child's name"
              className="w-full rounded-xl border-2 border-hair bg-white px-3 py-2 text-sm font-bold text-ink"
            />
            <div className="grid grid-cols-3 gap-1.5">
              {GRADES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setNewGrade(g.id)}
                  className={cn(
                    "rounded-xl border-2 py-1.5 text-xs font-extrabold",
                    newGrade === g.id ? "border-head bg-marigold text-ink" : "border-hair bg-white text-soft",
                  )}
                >
                  {g.short}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setNewAvatar(av)}
                  className={cn(
                    "grid h-10 place-items-center rounded-xl border-2 text-xl",
                    newAvatar === av ? "border-head bg-yellow" : "border-hair bg-white",
                  )}
                >
                  {av}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newName.trim()) return;
                onAddChild({ name: newName, grade: newGrade, avatar: newAvatar });
                setNewName("");
                setAdding(false);
              }}
              className="w-full min-h-11 rounded-xl bg-marigold text-sm font-extrabold text-ink shadow-[0_3px_0_#D68224]"
            >
              Save Child Profile
            </button>
          </div>
        )}
      </section>

      {/* Transfer Code Backup */}
      <section className="card p-5 space-y-3">
        <h2 className="head text-xl">Move Progress to Another Device</h2>
        <p className="text-xs font-bold text-soft">
          Copy your family&apos;s Transfer Code to back up progress or open it on another phone or tablet. No cloud account required.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={transferCode}
            aria-label="Family Transfer Code"
            className="flex-1 rounded-xl border-2 border-hair bg-sand px-3 py-2 font-mono text-xs text-ink"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-marigold px-3.5 text-xs font-extrabold text-ink"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        <div className="border-t border-hair pt-3 space-y-2">
          <label className="block text-xs font-extrabold text-soft">Or import a Transfer Code:</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste LL5:... code"
              className="flex-1 rounded-xl border-2 border-hair bg-white px-3 py-2 font-mono text-xs text-ink"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = importTransferCode(importText);
                if (!parsed) {
                  setImportMsg("Invalid transfer code.");
                  return;
                }
                setImportMsg("");
                onImportState(parsed);
              }}
              className="inline-flex min-h-10 items-center gap-1 rounded-xl border-2 border-edge bg-yellow px-3.5 text-xs font-extrabold text-ink"
            >
              <Upload className="h-4 w-4" /> Restore
            </button>
          </div>
          {importMsg ? <p className="text-xs font-extrabold text-oops">{importMsg}</p> : null}
        </div>
      </section>

      {/* Sound & Account Actions */}
      <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border-2 border-hair bg-sand px-4 text-xs font-extrabold text-ink"
        >
          {state.sfxMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          {state.sfxMuted ? "Sound Effects: Off" : "Sound Effects: On"}
        </button>
        <button
          type="button"
          onClick={onSwitchToWelcome}
          className="min-h-10 rounded-xl border-2 border-hair bg-white px-4 text-xs font-extrabold text-soft"
        >
          Welcome / Switch Account
        </button>
      </section>
    </main>
  );
}
