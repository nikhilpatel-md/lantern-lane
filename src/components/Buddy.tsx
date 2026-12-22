"use client";

import { cn } from "@/lib/cn";

export type BuddyMood = "happy" | "thinking" | "celebrating";

/** Maps a child's chosen avatar emoji to a warm buddy palette & ear style. */
function buddyStyle(avatar: string): {
  body: string;
  belly: string;
  accent: string;
  ears: "fox" | "owl" | "round" | "elephant" | "lantern";
} {
  switch (avatar) {
    case "🦊":
      return { body: "#F08B3E", belly: "#FFF3D9", accent: "#C65A1E", ears: "fox" };
    case "🦉":
      return { body: "#9E7858", belly: "#F7E7CE", accent: "#6B4E37", ears: "owl" };
    case "🐢":
      return { body: "#6DB888", belly: "#E4F7D8", accent: "#3C8258", ears: "round" };
    case "🐼":
      return { body: "#F8F6F2", belly: "#FFFFFF", accent: "#3D3530", ears: "round" };
    case "🦁":
      return { body: "#F4B441", belly: "#FFF6D6", accent: "#C9751F", ears: "round" };
    case "🐘":
      return { body: "#9BB5D0", belly: "#E6F0FA", accent: "#6A87A6", ears: "elephant" };
    case "🦚":
      return { body: "#2D9A9E", belly: "#CFF5EE", accent: "#1D6973", ears: "owl" };
    case "🦋":
      return { body: "#A98AE8", belly: "#F2EBFF", accent: "#7152B5", ears: "owl" };
    default:
      return { body: "#F5C451", belly: "#FFF7DB", accent: "#D68224", ears: "lantern" };
  }
}

/**
 * Original SVG Buddy character who walks the lane, acts out hints, celebrates effort,
 * and wears items bought with stars. Never looks sad, begs, or scolds.
 */
export function Buddy({
  avatar,
  wearable,
  mood = "happy",
  className,
  walking = false,
}: {
  avatar: string;
  wearable?: string;
  mood?: BuddyMood;
  className?: string;
  walking?: boolean;
}) {
  const s = buddyStyle(avatar);
  const isCelebrating = mood === "celebrating";
  const isThinking = mood === "thinking";

  return (
    <svg
      viewBox="0 0 120 126"
      className={cn(walking ? "bob" : isCelebrating ? "bob" : "", className)}
      aria-hidden
    >
      {/* Soft warm glow behind Buddy */}
      <circle
        cx="60"
        cy="68"
        r={isCelebrating ? "48" : "42"}
        fill={isCelebrating ? "#FFE694" : "#FFF3C4"}
        opacity={isCelebrating ? "0.6" : "0.35"}
      />

      {/* Explorer Cape (behind body) */}
      {wearable === "wear-cape" && (
        <path
          d="M34 64 L16 106 Q40 114 60 106 Q80 114 104 106 L86 64 Z"
          fill="#269A8E"
          stroke="#186E65"
          strokeWidth="2.5"
        />
      )}

      {/* Ears / Crest */}
      {s.ears === "fox" && (
        <>
          <polygon points="30,44 26,18 48,34" fill={s.body} stroke={s.accent} strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="32,40 30,24 43,35" fill="#FFE3C2" />
          <polygon points="90,44 94,18 72,34" fill={s.body} stroke={s.accent} strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="88,40 90,24 77,35" fill="#FFE3C2" />
        </>
      )}
      {s.ears === "owl" && (
        <>
          <path d="M32 38 Q30 22 44 30" fill={s.accent} />
          <path d="M88 38 Q90 22 76 30" fill={s.accent} />
        </>
      )}
      {s.ears === "round" && (
        <>
          <circle cx="34" cy="34" r="11" fill={s.accent} />
          <circle cx="86" cy="34" r="11" fill={s.accent} />
          <circle cx="34" cy="34" r="5" fill={s.belly} opacity="0.65" />
          <circle cx="86" cy="34" r="5" fill={s.belly} opacity="0.65" />
        </>
      )}
      {s.ears === "elephant" && (
        <>
          <ellipse cx="22" cy="60" rx="14" ry="20" fill={s.body} stroke={s.accent} strokeWidth="2.5" />
          <ellipse cx="98" cy="60" rx="14" ry="20" fill={s.body} stroke={s.accent} strokeWidth="2.5" />
          <ellipse cx="23" cy="61" rx="7" ry="12" fill="#F8C8D4" opacity="0.6" />
          <ellipse cx="97" cy="61" rx="7" ry="12" fill="#F8C8D4" opacity="0.6" />
        </>
      )}
      {s.ears === "lantern" && (
        <>
          <rect x="46" y="24" width="28" height="8" rx="4" fill="#D68224" />
          <path d="M60 14 V24" stroke="#966030" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      {/* Little feet */}
      <ellipse cx="46" cy="108" rx="10" ry="6" fill={s.accent} />
      <ellipse cx="74" cy="108" rx="10" ry="6" fill={s.accent} />

      {/* Main round Buddy body */}
      <ellipse cx="60" cy="68" rx="34" ry="37" fill={s.body} stroke={s.accent} strokeWidth="3" />
      {/* Soft belly patch */}
      <ellipse cx="60" cy="78" rx="22" ry="22" fill={s.belly} opacity="0.92" />

      {/* Little arms */}
      {isCelebrating ? (
        <>
          <path d="M29 66 Q16 50 22 40" stroke={s.accent} strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M91 66 Q104 50 98 40" stroke={s.accent} strokeWidth="7" strokeLinecap="round" fill="none" />
        </>
      ) : isThinking ? (
        <>
          <path d="M29 70 Q20 76 26 84" stroke={s.accent} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M90 68 Q98 58 88 50" stroke={s.accent} strokeWidth="6.5" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M29 70 Q19 78 26 84" stroke={s.accent} strokeWidth="6.5" strokeLinecap="round" fill="none" />
          <path d="M91 70 Q101 78 94 84" stroke={s.accent} strokeWidth="6.5" strokeLinecap="round" fill="none" />
        </>
      )}

      {/* Star Scarf */}
      {wearable === "wear-scarf" && (
        <g>
          <path d="M32 82 Q60 94 88 82 L85 92 Q60 103 35 92 Z" fill="#E85D3B" stroke="#B83B1E" strokeWidth="2" />
          <path d="M68 88 L76 108 L64 106 L60 90 Z" fill="#E85D3B" stroke="#B83B1E" strokeWidth="2" />
          <circle cx="48" cy="89" r="2.3" fill="#FFE680" />
          <circle cx="60" cy="92" r="2.3" fill="#FFE680" />
          <circle cx="71" cy="89" r="2.3" fill="#FFE680" />
        </g>
      )}

      {/* Expressive Face (always warm, never sad!) */}
      {isCelebrating ? (
        <>
          <path d="M43 58 Q48 52 53 58" stroke="#3B291E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M67 58 Q72 52 77 58" stroke="#3B291E" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M49 67 Q60 79 71 67" stroke="#3B291E" strokeWidth="3.2" fill="#FF9AA2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="48" cy="58" r="4.2" fill="#3B291E" />
          <circle cx="72" cy="58" r="4.2" fill="#3B291E" />
          <circle cx="49.5" cy="56.5" r="1.4" fill="#FFFFFF" />
          <circle cx="73.5" cy="56.5" r="1.4" fill="#FFFFFF" />
          {isThinking ? (
            <path d="M53 69 Q60 73 67 68" stroke="#3B291E" strokeWidth="3" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M51 67 Q60 75 69 67" stroke="#3B291E" strokeWidth="3" fill="none" strokeLinecap="round" />
          )}
        </>
      )}

      {/* Rosy cheeks */}
      <circle cx="39" cy="65" r="4.5" fill="#FF9EB5" opacity="0.7" />
      <circle cx="81" cy="65" r="4.5" fill="#FF9EB5" opacity="0.7" />

      {/* Sunny Hat */}
      {wearable === "wear-sunhat" && (
        <g>
          <ellipse cx="60" cy="31" rx="34" ry="8" fill="#F6C85F" stroke="#C98A22" strokeWidth="2.5" />
          <path d="M39 30 Q42 12 60 12 Q78 12 81 30 Z" fill="#F8D678" stroke="#C98A22" strokeWidth="2.5" />
          <path d="M40 27 Q60 32 80 27" stroke="#E26D5A" strokeWidth="4" fill="none" />
        </g>
      )}

      {/* Lantern Crown */}
      {wearable === "wear-crown" && (
        <g>
          <path
            d="M38 33 L42 13 L53 24 L60 9 L67 24 L78 13 L82 33 Z"
            fill="#FFD447"
            stroke="#C78214"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="24" r="3" fill="#FF6B57" />
          <circle cx="48" cy="27" r="2.2" fill="#38BDF8" />
          <circle cx="72" cy="27" r="2.2" fill="#38BDF8" />
        </g>
      )}

      {/* Thinking lightbulb bubble (acts out hints!) */}
      {isThinking && (
        <g>
          <circle cx="101" cy="26" r="14" fill="#FFF7D6" stroke="#F0A500" strokeWidth="2.2" />
          <path d="M101 18 A6 6 0 1 0 101 30 A6 6 0 1 0 101 18" fill="#FFD447" />
          <rect x="98" y="30" width="6" height="4" rx="1.5" fill="#B5751A" />
          <circle cx="88" cy="39" r="3" fill="#FFF7D6" stroke="#F0A500" strokeWidth="1.5" />
        </g>
      )}

      {/* Celebration sparkles */}
      {isCelebrating && (
        <g fill="#FFD447">
          <path d="M16 26 L19 20 L22 26 L28 29 L22 32 L19 38 L16 32 L10 29 Z" />
          <path d="M101 22 L103 17 L105 22 L110 24 L105 26 L103 31 L101 26 L96 24 Z" />
          <circle cx="24" cy="52" r="3" fill="#FF9EB5" />
          <circle cx="104" cy="48" r="3" fill="#7DD3FC" />
        </g>
      )}
    </svg>
  );
}

/** Cute companion pet that walks beside Buddy on the street when equipped. */
export function BuddyPet({ petId, className }: { petId: string; className?: string }) {
  if (petId === "pet-turtle") {
    return (
      <svg viewBox="0 0 64 48" className={className} aria-hidden>
        <ellipse cx="32" cy="30" rx="19" ry="13" fill="#3B8E60" stroke="#245B3D" strokeWidth="2.5" />
        <path d="M22 24 L32 20 L42 24 L38 33 L26 33 Z" fill="#63B884" />
        <circle cx="53" cy="27" r="7" fill="#7ED39B" stroke="#245B3D" strokeWidth="2" />
        <circle cx="55" cy="25.5" r="1.6" fill="#23322A" />
        <path d="M53 29.5 Q56 31 58 29" stroke="#23322A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <ellipse cx="22" cy="41" rx="5" ry="3.5" fill="#7ED39B" stroke="#245B3D" strokeWidth="2" />
        <ellipse cx="42" cy="41" rx="5" ry="3.5" fill="#7ED39B" stroke="#245B3D" strokeWidth="2" />
      </svg>
    );
  }
  if (petId === "pet-peacock") {
    return (
      <svg viewBox="0 0 64 56" className={className} aria-hidden>
        <circle cx="24" cy="26" r="18" fill="#1F8A8C" opacity="0.9" />
        <circle cx="14" cy="18" r="4" fill="#FFD447" />
        <circle cx="24" cy="13" r="4" fill="#FFD447" />
        <circle cx="34" cy="18" r="4" fill="#FFD447" />
        <circle cx="14" cy="18" r="1.8" fill="#1E3A8A" />
        <circle cx="24" cy="13" r="1.8" fill="#1E3A8A" />
        <circle cx="34" cy="18" r="1.8" fill="#1E3A8A" />
        <ellipse cx="36" cy="36" rx="11" ry="12" fill="#1B6CA8" stroke="#12456E" strokeWidth="2" />
        <circle cx="43" cy="23" r="6.5" fill="#1B6CA8" stroke="#12456E" strokeWidth="2" />
        <circle cx="45" cy="22" r="1.5" fill="#FFFFFF" />
        <polygon points="49,23 56,25 49,27" fill="#F5B041" />
      </svg>
    );
  }
  // pet-elephant
  return (
    <svg viewBox="0 0 68 54" className={className} aria-hidden>
      <ellipse cx="30" cy="32" rx="18" ry="14" fill="#9BB5D0" stroke="#5A7899" strokeWidth="2.5" />
      <circle cx="47" cy="26" r="11" fill="#9BB5D0" stroke="#5A7899" strokeWidth="2.5" />
      <ellipse cx="39" cy="27" rx="6" ry="9" fill="#B5CCE2" stroke="#5A7899" strokeWidth="2" />
      <path d="M56 28 Q63 32 59 38" stroke="#9BB5D0" strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="51" cy="24" r="1.8" fill="#2A3947" />
      <rect x="19" y="42" width="7" height="8" rx="3" fill="#82A0BF" />
      <rect x="36" y="42" width="7" height="8" rx="3" fill="#82A0BF" />
    </svg>
  );
}
