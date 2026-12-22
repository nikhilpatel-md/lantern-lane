"use client";

import { Volume2 } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { say, sayAll, voice } from "@/lib/speech";

/** Says the text when it appears (after the first tap has unlocked audio on iPhone). */
export function useAutoSpeak(text: string | undefined, key: string, enabled = true) {
  useEffect(() => {
    if (!text || !enabled) return;
    if (!voice.isUnlocked()) return;
    const id = window.setTimeout(() => void say(text), 300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
}

export function SpeakButton({ text, label = "Hear it", className, big = false, small = false }: { text: string | string[]; label?: string; className?: string; big?: boolean; small?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      data-say={typeof text === "string" ? text : text.join(" ")}
      onClick={(event) => {
        event.stopPropagation();
        void (typeof text === "string" ? say(text) : sayAll(text));
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-marigold font-bold text-ink shadow-[0_4px_0_#D68224] transition active:translate-y-0.5 touch-manipulation",
        big ? "min-h-14 px-6 text-lg" : small ? "h-10 w-10" : "h-12 w-12",
        className,
      )}
    >
      <Volume2 className={big ? "h-6 w-6" : "h-5 w-5"} />
      {big ? label : null}
    </button>
  );
}
