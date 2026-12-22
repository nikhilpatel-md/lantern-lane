"use client";

import { Check, Sparkles, Star } from "lucide-react";
import { SHOP_ITEMS, SHOP_SLOTS, STREET_SPOKEN, type ShopItem, type ShopSlot } from "@/content/street";
import { availableStars, totalStars, type ChildProfile } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { playFanfare, playPop } from "@/lib/sfx";
import { say } from "@/lib/speech";
import { Buddy } from "./Buddy";
import { SpeakButton } from "./Speak";

export function StarShop({
  child,
  onBuy,
  onEquip,
}: {
  child: ChildProfile;
  onBuy: (itemId: string) => void;
  onEquip: (slot: ShopSlot, itemId: string | undefined) => void;
}) {
  const spendable = availableStars(child);
  const earned = totalStars(child);
  const owned = new Set(child.ownedItems ?? []);
  const equipped = child.equipped ?? {};

  const handleBuy = (item: ShopItem) => {
    if (spendable < item.cost || owned.has(item.id)) return;
    playFanfare();
    onBuy(item.id);
    void say(STREET_SPOKEN.boughtItem);
  };

  return (
    <section className="story-in mt-4 space-y-5">
      {/* Shop Banner */}
      <div className="card flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#FFF7DF] to-[#FFEFD1] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Buddy
            avatar={child.avatar}
            wearable={equipped.wearable}
            mood="happy"
            className="h-16 w-16 shrink-0"
          />
          <div>
            <h2 className="head text-xl sm:text-2xl">Star Shop</h2>
            <p className="text-xs font-bold text-soft sm:text-sm">
              Spend earned stars on paint, gardens, pets, lights, and outfits.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SpeakButton text={STREET_SPOKEN.shopWelcome} label="Hear about the Star Shop" small />
          <div
            data-testid="shop-available-stars"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-edge bg-white px-3.5 py-2 text-sm font-extrabold text-head shadow-xs"
          >
            <Star className="h-4 w-4 fill-marigold text-head" />
            <span>{spendable} to spend</span>
          </div>
        </div>
      </div>

      {earned === 0 && (
        <div className="rounded-2xl border-2 border-hair bg-white p-4 text-center text-sm font-bold text-soft">
          Light a lantern on your street to earn stars! Your first item costs just 1 star.
        </div>
      )}

      {SHOP_SLOTS.map((group) => {
        const items = SHOP_ITEMS.filter((i) => i.slot === group.id);
        return (
          <div key={group.id} className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="head flex items-center gap-2 text-lg">
                <span>{group.emoji}</span>
                <span>{group.label}</span>
              </h3>
              {equipped[group.id] && (
                <button
                  type="button"
                  onClick={() => {
                    playPop();
                    onEquip(group.id, undefined);
                  }}
                  className="text-xs font-extrabold text-soft underline hover:text-head"
                >
                  Use default
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((item) => {
                const isOwned = owned.has(item.id);
                const isEquipped = equipped[item.slot] === item.id;
                const canAfford = spendable >= item.cost;

                return (
                  <div
                    key={item.id}
                    data-shop-item={item.id}
                    className={cn(
                      "card flex flex-col justify-between p-4 transition",
                      isEquipped && "border-head bg-[#FFF9E6] ring-2 ring-marigold",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border-2 border-hair bg-sand text-2xl">
                        {item.swatch ? (
                          <div className="flex h-8 w-8 overflow-hidden rounded-lg border border-black/15">
                            <span className="h-full w-1/2" style={{ backgroundColor: item.swatch[0] }} />
                            <span className="h-full w-1/2" style={{ backgroundColor: item.swatch[1] }} />
                          </div>
                        ) : (
                          item.emoji
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="head text-base leading-tight">{item.name}</span>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-yellow px-2.5 py-0.5 text-xs font-extrabold text-head">
                            <Star className="h-3.5 w-3.5 fill-marigold text-head" />
                            {item.cost}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-soft">{item.description}</p>
                      </div>
                    </div>

                    <div className="mt-3">
                      {isEquipped ? (
                        <button
                          type="button"
                          onClick={() => {
                            playPop();
                            onEquip(item.slot, undefined);
                          }}
                          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-emerald-400 bg-mint px-3 text-xs font-extrabold text-ink"
                        >
                          <Check className="h-4 w-4 text-emerald-700" /> On Your Street
                        </button>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => {
                            playPop();
                            onEquip(item.slot, item.id);
                          }}
                          className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-edge bg-yellow px-3 text-xs font-extrabold text-ink"
                        >
                          <Sparkles className="h-4 w-4 text-head" /> Put on Street
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => handleBuy(item)}
                          className={cn(
                            "inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold transition",
                            canAfford
                              ? "bg-marigold text-ink shadow-[0_3px_0_#D68224] active:translate-y-0.5"
                              : "cursor-not-allowed border-2 border-hair bg-sand text-soft opacity-75",
                          )}
                        >
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {canAfford ? `Buy for ${item.cost} ${item.cost === 1 ? "Star" : "Stars"}` : `Needs ${item.cost} Stars`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
