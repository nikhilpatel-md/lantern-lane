"use client";

import { ArrowRight, Gamepad2, Home, Sparkles, Star, Store, Volume2 } from "lucide-react";
import { useState } from "react";
import { LESSONS, lessonsForGrade, type Lesson } from "@/content/lantern";
import { GRADE_STREETS, LANDMARKS, NEIGHBORHOODS, streetNudge } from "@/content/street";
import {
  CHARACTERS,
  CONVERSATION_SPOKEN,
  hostForSubject,
  storyFrameForLesson,
  type CharacterId,
} from "@/content/story-lessons";
import { GRADES, type ChildProfile, type GradeId } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playPop } from "@/lib/sfx";
import { say } from "@/lib/speech";
import { ThreeStageLazy } from "./ThreeStageLazy";

/**
 * Lantern Lane v8: Khan Academy Kids-style 3D Clubhouse Home.
 * Animated 3D characters greet the child on a cozy storybook stage (no walk-around avatar),
 * with one big icon-first button to start the next conversational 3D story.
 */
export function ClubhouseHome({
  child,
  browseGrade,
  onSelectGrade,
  onOpenLesson,
  onOpenGames,
  onOpenShop,
  onOpenRoom,
}: {
  child: ChildProfile;
  browseGrade: GradeId;
  onSelectGrade: (g: GradeId) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenGames: () => void;
  onOpenShop: () => void;
  onOpenRoom: () => void;
}) {
  const streetLessons: Lesson[] = lessonsForGrade(browseGrade);
  const litLessons = streetLessons.filter((l) => (child.lessonStars[l.id] ?? 0) > 0);
  const litCount = litLessons.length;
  const totalCount = streetLessons.length;
  const nextIndex = streetLessons.findIndex((l) => (child.lessonStars[l.id] ?? 0) === 0);
  const nextLesson = nextIndex >= 0 ? streetLessons[nextIndex] : streetLessons[0];
  const nextFrame = nextLesson ? storyFrameForLesson(nextLesson) : null;
  const nextHost = nextFrame ? CHARACTERS[nextFrame.host] : CHARACTERS.dipa;

  const [activeSpeaker, setActiveSpeaker] = useState<CharacterId>(nextFrame?.host ?? "dipa");
  const [bubbleText, setBubbleText] = useState<string | null>(null);

  const streetInfo = GRADE_STREETS[browseGrade];
  const nudge = streetNudge(litCount, totalCount);
  const equipped = child.equipped ?? {};

  const speakerInfo = CHARACTERS[activeSpeaker];
  const displayedLine =
    bubbleText ??
    (nextIndex >= 0 && nextFrame
      ? `Hi ${child.name}! ${nextFrame.mission}`
      : `Amazing, ${child.name}! Every story on ${streetInfo.name} is lit!`);

  const handleTapCharacter = (cid: CharacterId) => {
    setActiveSpeaker(cid);
    const info = CHARACTERS[cid];
    setBubbleText(info.greeting);
    void say(info.greeting);
  };

  const replayVoice = () => {
    playPop();
    void say(bubbleText ? speakerInfo.greeting : CONVERSATION_SPOKEN.homePrompt);
  };

  return (
    <section data-testid="living-street" className="story-in mt-3 space-y-4">
      {/* Grade Switcher (K to 5 kept on separate streets) */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Choose grade">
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
                setBubbleText(null);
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

      {/* HERO: 3D Friends Clubhouse Stage */}
      <div className="overflow-hidden rounded-[28px] border-2 border-[#39306B] bg-gradient-to-b from-[#2A235E] to-[#1A433B] p-3 text-white shadow-[0_8px_0_rgba(29,25,71,0.18)] sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="head text-lg leading-tight text-white sm:text-xl">{streetInfo.name}</h2>
            <p className="text-[11px] font-bold text-amber-200/90">
              3D Story Clubhouse • {nudge.display}
            </p>
          </div>
          <span
            data-testid="lantern-counter"
            className="rounded-full border border-amber-300/40 bg-white/10 px-3 py-1 text-xs font-extrabold text-amber-100"
          >
            {litCount} of {totalCount} lanterns lit
          </span>
        </div>

        {/* Interactive 3D Friends Stage */}
        <ThreeStageLazy
          mode="home"
          host={activeSpeaker}
          pose="talking"
          wearable={equipped.wearable}
          onTapCharacter={handleTapCharacter}
          className="h-72 rounded-2xl sm:h-80"
        />

        {/* Character Conversational Bubble + Big Replay Speaker */}
        <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-white p-3 text-ink shadow-md">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-2xl shadow-xs"
            style={{ backgroundColor: `${speakerInfo.color}28` }}
          >
            {speakerInfo.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-black uppercase tracking-wide text-head">
              {speakerInfo.name} • {speakerInfo.role}
            </div>
            <p className="text-sm font-extrabold leading-snug text-ink">{displayedLine}</p>
          </div>
          <button
            type="button"
            onClick={replayVoice}
            aria-label="Hear what to do on the street"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-edge bg-marigold text-ink shadow-xs active:scale-95"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Friend Chips (tap any friend to hear them say hello!) */}
        <div className="mt-2.5 flex items-center justify-center gap-2">
          {(["milo", "dipa", "tara", "pip"] as CharacterId[]).map((cid) => {
            const c = CHARACTERS[cid];
            const isSel = activeSpeaker === cid;
            return (
              <button
                key={cid}
                type="button"
                data-friend-chip={cid}
                onClick={() => handleTapCharacter(cid)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1 rounded-full border px-3 text-xs font-extrabold transition",
                  isSel
                    ? "border-amber-300 bg-amber-300 text-[#2B1F14]"
                    : "border-white/20 bg-white/10 text-amber-100 hover:bg-white/20",
                )}
              >
                <span>{c.emoji}</span>
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BIG ICON-FIRST NEXT STORY LAUNCH CARD (for 6-year-olds without reading) */}
      {nextLesson && nextFrame && (
        <div
          data-next-lantern="true"
          onClick={() => {
            playPop();
            onOpenLesson(nextLesson.id);
          }}
          className="card flex cursor-pointer flex-wrap items-center justify-between gap-3 border-edge bg-gradient-to-r from-[#FFF9E6] to-[#FFEFD1] p-4 transition hover:border-head"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="lantern-pulse grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-head bg-marigold text-3xl shadow-xs">
              {nextHost.emoji}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-head px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                  {nextIndex >= 0 ? "Next 3D Story" : "Replay Story"}
                </span>
                <span className="text-xs font-extrabold text-soft">with {nextHost.name}</span>
              </div>
              <h3 className="head mt-0.5 truncate text-lg leading-tight text-ink sm:text-xl">
                {nextLesson.title}
              </h3>
              <p className="truncate text-xs font-bold text-soft">{nextFrame.mission}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="next-lantern-btn"
            onClick={(e) => {
              e.stopPropagation();
              playPop();
              onOpenLesson(nextLesson.id);
            }}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-marigold px-5 text-base font-extrabold text-ink shadow-[0_4px_0_#D68224] active:translate-y-0.5 sm:w-auto"
          >
            <span>Start Story</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Quick Play / Room / Shop Strip */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            playPop();
            onOpenGames();
          }}
          className="card flex min-h-12 items-center justify-center gap-1.5 px-2 text-xs font-extrabold text-ink transition hover:border-edge sm:text-sm"
        >
          <Gamepad2 className="h-4 w-4 text-head" /> Play Games
        </button>
        <button
          type="button"
          onClick={() => {
            playPop();
            onOpenRoom();
          }}
          className="card flex min-h-12 items-center justify-center gap-1.5 px-2 text-xs font-extrabold text-ink transition hover:border-edge sm:text-sm"
        >
          <Home className="h-4 w-4 text-head" /> Buddy Room
        </button>
        <button
          type="button"
          onClick={() => {
            playPop();
            onOpenShop();
          }}
          className="card flex min-h-12 items-center justify-center gap-1.5 px-2 text-xs font-extrabold text-ink transition hover:border-edge sm:text-sm"
        >
          <Store className="h-4 w-4 text-head" /> Star Shop
        </button>
      </div>

      {/* 3 CHARACTER STORY PATHS (Math with Milo, Reading with Tara, Logic with Pip) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="head text-lg text-ink">Stories on {streetInfo.name}</h3>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-soft">
            <Sparkles className="h-3.5 w-3.5 text-head" /> Pick any story
          </span>
        </div>

        <div className="space-y-3">
          {NEIGHBORHOODS.map((nb) => {
            const nbLessons = streetLessons.filter((l) => l.subject === nb.id);
            const nbHost = CHARACTERS[hostForSubject(nb.id)];
            return (
              <div key={nb.id} className="space-y-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold", nb.badgeClass)}>
                  <span>{nbHost.emoji}</span>
                  <span>
                    {nb.name} with {nbHost.name}
                  </span>
                </span>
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
                              {isLit ? `🏮 ${lm?.buildingName ?? "Lit"}` : isNext ? "✨ Up Next" : lm?.buildingName ?? "Story"}
                            </span>
                            <span className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className={cn("h-3.5 w-3.5", n <= stars ? "fill-marigold text-head" : "text-hair")}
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
