"use client";

import { useEffect } from "react";
import { playTicketFly } from "@/lib/sfx";

export interface FlyingBurst {
  id: number;
  label: string;
  count: number;
}

/**
 * Celebratory stars/tickets that visibly fly up to the top counter when a child earns rewards!
 */
export function FlyingRewards({ burst, onDone }: { burst: FlyingBurst | null; onDone: () => void }) {
  useEffect(() => {
    if (!burst) return;
    playTicketFly();
    const timer = setTimeout(onDone, 1250);
    return () => clearTimeout(timer);
  }, [burst, onDone]);

  if (!burst) return null;

  const stars = Array.from({ length: Math.min(8, Math.max(3, burst.count)) }, (_, i) => i);

  return (
    <div
      data-testid="flying-rewards"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden
    >
      {stars.map((i) => (
        <span
          key={i}
          className="fly-star absolute text-2xl drop-shadow-md"
          style={{
            left: `${25 + ((i * 11) % 50)}%`,
            top: "58%",
            animationDelay: `${i * 0.08}s`,
          }}
        >
          {i % 2 === 0 ? "⭐" : "🎟️"}
        </span>
      ))}
      <div className="story-in fixed top-16 left-1/2 -translate-x-1/2 rounded-full border-2 border-head bg-marigold px-4 py-1.5 text-sm font-black text-ink shadow-lg">
        ✨ {burst.label}
      </div>
    </div>
  );
}
