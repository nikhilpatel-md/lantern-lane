import type { Visual } from "@/content/lantern";
import { cn } from "@/lib/cn";

const box = "box mx-auto w-full max-w-md bg-sand p-4";

function Dots({ n, emoji, faded = 0 }: { n: number; emoji: string; faded?: number }) {
  return (
    <div className="flex max-w-[15rem] flex-wrap justify-center gap-1.5">
      {Array.from({ length: n }, (_, i) => {
        const gone = i >= n - faded;
        return (
          <span key={i} className={cn("relative text-3xl leading-none sm:text-4xl", gone && "opacity-35")}>
            {emoji}
            {gone ? <span className="absolute inset-0 grid place-items-center text-4xl font-black text-oops">╱</span> : null}
          </span>
        );
      })}
    </div>
  );
}

function Clock({ hour, minute = 0 }: { hour: number; minute?: number }) {
  const hourAngle = (((hour % 12) + minute / 60) / 12) * 2 * Math.PI;
  const minAngle = (minute / 60) * 2 * Math.PI;
  return (
    <svg viewBox="0 0 200 200" className="mx-auto h-40 w-40" role="img" aria-label={`${hour}:${String(minute).padStart(2, "0")}`}>
      <circle cx="100" cy="100" r="92" fill="#fff" stroke="#E89428" strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const t = ((i + 1) / 12) * 2 * Math.PI;
        return (
          <text key={i} x={100 + 72 * Math.sin(t)} y={100 - 72 * Math.cos(t) + 8} textAnchor="middle" fontSize="22" fontWeight="800" fill="#4A3428" fontFamily="Nunito">
            {i + 1}
          </text>
        );
      })}
      <line x1="100" y1="100" x2={100 + 66 * Math.sin(minAngle)} y2={100 - 66 * Math.cos(minAngle)} stroke="#D68224" strokeWidth="6" strokeLinecap="round" />
      <line x1="100" y1="100" x2={100 + 46 * Math.sin(hourAngle)} y2={100 - 46 * Math.cos(hourAngle)} stroke="#4A3428" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="100" r="7" fill="#C95C24" />
    </svg>
  );
}

function FractionBar({ num, den, label }: { num: number; den: number; label?: string }) {
  return (
    <div className="w-full">
      {label ? <div className="mb-1 text-sm font-bold text-soft">{label}</div> : null}
      <div className="flex h-11 overflow-hidden rounded-xl border-2 border-edge bg-white">
        {Array.from({ length: den }, (_, i) => (
          <div key={i} className={cn("flex-1 border-r border-edge/60 last:border-r-0", i < num ? "bg-marigold" : "bg-white")} />
        ))}
      </div>
    </div>
  );
}

export function VisualView({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case "tenframe":
      return (
        <div className={box}>
          <div className="mx-auto grid max-w-xs grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="grid aspect-square place-items-center rounded-xl border-2 border-edge bg-white text-2xl">
                {i < visual.filled ? visual.emoji : ""}
              </div>
            ))}
          </div>
        </div>
      );
    case "add":
      return (
        <div className={cn(box, "flex flex-wrap items-center justify-center gap-3")}>
          <Dots n={visual.a} emoji={visual.emoji} />
          <span className="head text-3xl text-head">+</span>
          <Dots n={visual.b} emoji={visual.emoji} />
        </div>
      );
    case "takeaway":
      return (
        <div className={cn(box, "flex justify-center")}>
          <Dots n={visual.total} emoji={visual.emoji} faded={visual.gone} />
        </div>
      );
    case "clock":
      return (
        <div className={box}>
          <Clock hour={visual.hour} minute={visual.minute} />
        </div>
      );
    case "word":
      return (
        <div className={cn(box, "text-center")}>
          <div className="head text-3xl tracking-wide text-ink sm:text-4xl">{visual.text}</div>
        </div>
      );
    case "sentence":
      return (
        <div className={cn(box, "text-center")}>
          <div className="text-lg font-extrabold leading-relaxed text-ink sm:text-xl">{visual.text}</div>
        </div>
      );
    case "numbers":
      return (
        <div className={cn(box, "flex flex-wrap items-center justify-center gap-2")}>
          {visual.items.map((item, i) => (
            <span key={i} className={cn("rounded-xl border-2 px-3 py-1.5 text-lg font-extrabold", item === "?" ? "border-head bg-yellow text-head" : "border-hair bg-white text-ink")}>
              {item}
            </span>
          ))}
        </div>
      );
    case "column":
      return (
        <div className={cn(box, "flex justify-center")}>
          <div className="inline-grid grid-cols-[auto_auto] items-center gap-x-3 font-mono text-3xl font-extrabold text-ink">
            <span />
            <span className="text-right">{visual.top}</span>
            <span className="text-head">{visual.op}</span>
            <span className="text-right">{visual.bottom}</span>
            <span className="col-span-2 my-1 h-1 rounded bg-ink" />
            <span />
            <span className="text-right text-head">?</span>
          </div>
        </div>
      );
    case "division":
      return (
        <div className={cn(box, "text-center")}>
          <div className="head text-3xl text-ink">
            {visual.dividend} ÷ {visual.divisor} = <span className="text-head">?</span>
          </div>
          <div className="mt-1 text-sm font-bold text-soft">
            Split {visual.dividend} into {visual.divisor} equal groups
          </div>
        </div>
      );
    case "bar":
      return (
        <div className={box}>
          <div className="mb-2 flex items-center justify-between text-sm font-bold text-soft">
            <span>{visual.label}</span>
            {visual.total ? <span className="rounded-full bg-yellow px-2.5 py-0.5 text-ink">Total: {visual.total}</span> : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visual.parts.map((p, i) => (
              <div key={i} className="min-w-[3.2rem] flex-1 rounded-xl border-2 border-edge bg-white px-2 py-2 text-center text-sm font-extrabold text-ink">
                {p}
              </div>
            ))}
          </div>
          {visual.note ? <div className="mt-2 text-center text-xs font-bold text-soft">{visual.note}</div> : null}
        </div>
      );
    case "fraction":
      return (
        <div className={box}>
          <FractionBar num={visual.num} den={visual.den} />
        </div>
      );
    case "fractions":
      return (
        <div className={cn(box, "space-y-3")}>
          {visual.items.map((item, i) => (
            <FractionBar key={i} num={item.num} den={item.den} label={item.label} />
          ))}
        </div>
      );
    case "rect":
      return (
        <div className={cn(box, "flex flex-col items-center")}>
          <div className="text-sm font-extrabold text-soft">{visual.w} {visual.unit}</div>
          <div className="mt-1 flex items-center gap-2">
            <div className="grid h-20 w-36 place-items-center rounded-xl border-2 border-edge bg-yellow/70 text-sm font-extrabold text-head">
              Area = ?
            </div>
            <div className="text-sm font-extrabold text-soft">{visual.h} {visual.unit}</div>
          </div>
        </div>
      );
    case "price":
      return (
        <div className={cn(box, "flex flex-wrap justify-center gap-2")}>
          {visual.items.map((it, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl border-2 border-hair bg-white px-3 py-2 text-sm font-extrabold">
              <span className="text-xl">{it.emoji}</span>
              <span>{it.label}:</span>
              <span className="text-head">{it.price}</span>
            </div>
          ))}
        </div>
      );
    case "times":
      return (
        <div className={cn(box, "text-center")}>
          <div className="head text-2xl text-ink">
            {visual.start} {visual.end ? `→ ${visual.end}` : ""}
          </div>
          {visual.note ? <div className="mt-1 text-sm font-bold text-soft">{visual.note}</div> : null}
        </div>
      );
    case "pattern":
      return (
        <div className={cn(box, "flex flex-wrap items-center justify-center gap-2")}>
          {visual.items.map((it, i) => (
            <span key={i} className={cn("grid min-h-11 min-w-11 place-items-center rounded-xl border-2 px-2.5 text-xl font-extrabold", it === "?" ? "border-head bg-yellow text-head" : "border-hair bg-white text-ink")}>
              {it}
            </span>
          ))}
        </div>
      );
    case "analogy":
      return (
        <div className={cn(box, "text-center")}>
          <div className="flex flex-wrap items-center justify-center gap-2 text-base font-extrabold">
            <span className="rounded-xl border-2 border-hair bg-white px-3 py-1.5">{visual.a}</span>
            <span className="text-soft">is to</span>
            <span className="rounded-xl border-2 border-hair bg-white px-3 py-1.5">{visual.b}</span>
          </div>
          <div className="my-1 text-xs font-extrabold uppercase tracking-wider text-soft">as</div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-base font-extrabold">
            <span className="rounded-xl border-2 border-hair bg-white px-3 py-1.5">{visual.c}</span>
            <span className="text-soft">is to</span>
            <span className="rounded-xl border-2 border-head bg-yellow px-4 py-1.5 text-head">?</span>
          </div>
        </div>
      );
    case "matrix":
      return (
        <div className={box}>
          <div className="mx-auto grid max-w-xs gap-1.5">
            {visual.rows.map((row, r) => (
              <div key={r} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
                {row.map((cell, c) => (
                  <div key={c} className={cn("grid min-h-11 place-items-center rounded-xl border-2 px-1 text-base font-extrabold", cell === "?" ? "border-head bg-yellow text-head" : "border-hair bg-white text-ink")}>
                    {cell}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
  }
}
