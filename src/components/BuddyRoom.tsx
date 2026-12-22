"use client";

import { Sparkles, Store, Volume2 } from "lucide-react";
import { useRef, useState } from "react";
import { ROOM_STARTER_ITEMS, SHOP_ITEMS, STREET_TAP_SPOKEN } from "@/content/street";
import type { ChildProfile } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playBounce, playPop, playSparkle } from "@/lib/sfx";
import { say } from "@/lib/speech";
import { Buddy, BuddyPet } from "./Buddy";

interface RoomDecorItem {
  id: string;
  name: string;
  emoji: string;
  defaultX: number;
  defaultY: number;
}

function roomPalette(paintId?: string): { wall: string; trim: string; floor: string; rug: string } {
  if (paintId === "paint-mint") return { wall: "#D7F3E7", trim: "#8AC4A8", floor: "#C69764", rug: "#F5B841" };
  if (paintId === "paint-mango") return { wall: "#FFE6C4", trim: "#E59866", floor: "#B57B4C", rug: "#E06D53" };
  if (paintId === "paint-sky") return { wall: "#D6ECFF", trim: "#7AB3E0", floor: "#C19263", rug: "#F4B942" };
  return { wall: "#FFF2D6", trim: "#E2B674", floor: "#C4915E", rug: "#E88B5A" };
}

/**
 * Interactive Buddy Room (v7): kids drag (or tap-to-place) starter decor and
 * Star Shop items anywhere in Buddy's cozy room! Positions persist in ChildProfile.
 */
export function BuddyRoom({
  child,
  onPlaceItem,
  onOpenShop,
}: {
  child: ChildProfile;
  onPlaceItem: (itemId: string, pos: { x: number; y: number } | null) => void;
  onOpenShop: () => void;
}) {
  const roomRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState<{ id: string; x: number; y: number; moved: boolean; startX: number; startY: number } | null>(null);
  const [wiggleId, setWiggleId] = useState<string | null>(null);
  const [note, setNote] = useState<string>("Drag any item into the room, or tap an item and tap a spot!");

  const equipped = child.equipped ?? {};
  const owned = new Set(child.ownedItems ?? []);
  const pal = roomPalette(equipped.paint);

  // Build available room items: 3 free starters + every owned Star Shop item (except house paint)
  const allDecor: RoomDecorItem[] = [
    ...ROOM_STARTER_ITEMS,
    ...SHOP_ITEMS.filter((i) => owned.has(i.id) && i.slot !== "paint").map((i, idx) => ({
      id: i.id,
      name: i.name,
      emoji: i.emoji,
      defaultX: 28 + ((idx * 17) % 48),
      defaultY: 52 + ((idx * 13) % 30),
    })),
  ];

  // Saved layout merged on top of cozy starter defaults so starter decor stays in the room
  const starterDefaults = Object.fromEntries(ROOM_STARTER_ITEMS.map((i) => [i.id, { x: i.defaultX, y: i.defaultY }]));
  const effectiveLayout: Record<string, { x: number; y: number }> = { ...starterDefaults, ...(child.roomLayout ?? {}) };

  const clientToPercent = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const el = roomRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 100;
    const y = ((clientY - rect.top) / rect.height) * 100;
    return {
      x: Math.max(8, Math.min(92, Math.round(x))),
      y: Math.max(16, Math.min(88, Math.round(y))),
    };
  };

  const handleRoomTap = (e: React.MouseEvent) => {
    if (!selectedId) return;
    const pos = clientToPercent(e.clientX, e.clientY);
    if (!pos) return;
    playSparkle();
    onPlaceItem(selectedId, pos);
    setWiggleId(selectedId);
    setSelectedId(null);
    setNote("Nice spot! Your Buddy Room looks so cozy!");
    void say(STREET_TAP_SPOKEN.roomPlaced);
    setTimeout(() => setWiggleId(null), 650);
  };

  const startDrag = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const pos = clientToPercent(e.clientX, e.clientY) ?? effectiveLayout[id] ?? { x: 50, y: 60 };
    setDragging({ id, x: pos.x, y: pos.y, moved: false, startX: e.clientX, startY: e.clientY });
  };

  const moveDrag = (e: React.PointerEvent) => {
    if (!dragging) return;
    const dist = Math.hypot(e.clientX - dragging.startX, e.clientY - dragging.startY);
    const moved = dragging.moved || dist > 6;
    const pos = clientToPercent(e.clientX, e.clientY);
    if (!pos) return;
    setDragging((prev) => (prev ? { ...prev, x: pos.x, y: pos.y, moved } : null));
  };

  const endDrag = () => {
    if (!dragging) return;
    const cur = dragging;
    setDragging(null);
    if (cur.moved) {
      playSparkle();
      onPlaceItem(cur.id, { x: cur.x, y: cur.y });
      setWiggleId(cur.id);
      setNote("Nice spot! Your Buddy Room looks so cozy!");
      void say(STREET_TAP_SPOKEN.roomPlaced);
      setTimeout(() => setWiggleId(null), 650);
    } else {
      // Tapped an already-placed item -> fun wiggle & chime!
      playBounce();
      setWiggleId(cur.id);
      setTimeout(() => setWiggleId(null), 650);
    }
  };

  return (
    <section data-testid="buddy-room" className="story-in mt-3 space-y-4">
      {/* Header */}
      <div className="card flex flex-wrap items-center justify-between gap-2 p-4">
        <div>
          <h2 className="head text-xl sm:text-2xl">{child.name}&apos;s Buddy Room</h2>
          <p className="text-xs font-bold text-soft">{note}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playPop();
              void say(STREET_TAP_SPOKEN.roomWelcome);
            }}
            aria-label="Hear about the Buddy Room"
            className="grid h-10 w-10 place-items-center rounded-full border-2 border-edge bg-marigold text-ink"
          >
            <Volume2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playPop();
              onOpenShop();
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-edge bg-yellow px-3.5 text-xs font-extrabold text-head"
          >
            <Store className="h-4 w-4" /> More Items
          </button>
        </div>
      </div>

      {/* Interactive Cozy Room Canvas */}
      <div
        ref={roomRef}
        data-testid="buddy-room-canvas"
        onClick={handleRoomTap}
        className={cn(
          "relative h-72 w-full select-none overflow-hidden rounded-[26px] border-3 shadow-md sm:h-80",
          selectedId ? "cursor-crosshair border-head ring-3 ring-marigold/60" : "border-[#D9A76A]",
        )}
        style={{ backgroundColor: pal.wall }}
      >
        {/* Starry Night Window looking out at Lantern Lane */}
        <div className="pointer-events-none absolute top-5 left-1/2 h-24 w-36 -translate-x-1/2 overflow-hidden rounded-t-full border-4 border-[#9E6B3B] bg-gradient-to-b from-[#1D1947] to-[#2F2A6E] shadow-inner">
          <div className="absolute top-3 right-5 h-5 w-5 rounded-full bg-[#FFE8A3]" />
          <div className="absolute top-2 right-4 h-4 w-4 rounded-full bg-[#221D52]" />
          <span className="twinkle absolute top-5 left-6 text-xs text-amber-200">✦</span>
          <span className="twinkle absolute top-11 left-14 text-[10px] text-amber-100">✦</span>
          <div className="absolute inset-x-0 bottom-0 h-5 bg-[#1B4A42]" />
          <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-[#9E6B3B]" />
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 bg-[#9E6B3B]" />
        </div>

        {/* Wall wainscoting trim */}
        <div className="pointer-events-none absolute inset-x-0 bottom-24 h-2.5" style={{ backgroundColor: pal.trim }} />

        {/* Wooden Floor */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 border-t-2 border-black/10"
          style={{ backgroundColor: pal.floor }}
        />

        {/* Cozy Woven Rug */}
        <div
          className="pointer-events-none absolute bottom-4 left-1/2 h-14 w-56 -translate-x-1/2 rounded-full border-4 border-white/50 opacity-90"
          style={{ backgroundColor: pal.rug }}
        />

        {/* Buddy Standing in the Room (tappable!) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playBounce();
            setWiggleId("room-buddy");
            setNote(`${child.name}'s buddy loves this room!`);
            void say(STREET_TAP_SPOKEN.buddy);
            setTimeout(() => setWiggleId(null), 650);
          }}
          className={cn(
            "absolute bottom-6 left-1/2 -translate-x-1/2 transition-transform active:scale-95",
            wiggleId === "room-buddy" && "scale-110",
          )}
          aria-label="Tap your buddy"
        >
          <div className="flex items-end gap-1">
            <Buddy
              avatar={child.avatar}
              wearable={equipped.wearable}
              mood={wiggleId ? "celebrating" : "happy"}
              className="h-24 w-24 drop-shadow-md"
            />
            {equipped.pet && <BuddyPet petId={equipped.pet} className="mb-1 h-12 w-14 drop-shadow-sm" />}
          </div>
        </button>

        {/* Draggable Placed Decor Items */}
        {allDecor.map((item) => {
          const pos = dragging?.id === item.id ? { x: dragging.x, y: dragging.y } : effectiveLayout[item.id];
          if (!pos) return null;
          return (
            <button
              key={item.id}
              type="button"
              data-room-placed={item.id}
              onPointerDown={(e) => startDrag(e, item.id)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onClick={(e) => e.stopPropagation()}
              style={{ left: `${pos.x}%`, top: `${pos.y}%`, touchAction: "none" }}
              aria-label={`${item.name} in room (drag to move)`}
              className={cn(
                "absolute z-10 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border-2 border-white/80 bg-white/85 text-3xl shadow-md transition-transform",
                dragging?.id === item.id && "z-20 scale-115 ring-3 ring-marigold",
                wiggleId === item.id && "scale-115 ring-3 ring-emerald-400",
              )}
            >
              <span>{item.emoji}</span>
            </button>
          );
        })}
      </div>

      {/* Decorate Tray */}
      <div className="card space-y-2.5 p-4">
        <div className="flex items-center justify-between">
          <span className="head flex items-center gap-1.5 text-base">
            <Sparkles className="h-4 w-4 text-head" /> Your Room Items
          </span>
          <span className="text-xs font-bold text-soft">
            {selectedId ? "Now tap anywhere in the room!" : "Tap an item to place or move it"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {allDecor.map((item) => {
            const placed = Boolean(effectiveLayout[item.id]);
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-room-tray-item={item.id}
                onClick={() => {
                  playPop();
                  if (isSelected) {
                    setSelectedId(null);
                  } else {
                    setSelectedId(item.id);
                    setNote(`Tap anywhere inside the room to place ${item.name}!`);
                  }
                }}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 px-3 py-1.5 text-xs font-extrabold transition",
                  isSelected
                    ? "border-head bg-marigold text-ink ring-2 ring-marigold"
                    : placed
                      ? "border-emerald-300 bg-mint text-ink"
                      : "border-hair bg-sand text-ink hover:border-edge",
                )}
              >
                <span className="text-lg">{item.emoji}</span>
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
