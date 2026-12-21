/** Dipa, the little paper lantern who lights the lane. Original art. */
export function Mascot({ className, lit = true }: { className?: string; lit?: boolean }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden>
      {lit ? <circle cx="60" cy="82" r="56" fill="#FFE296" className="glow" /> : null}
      <path d="M60 4v18" stroke="#966030" strokeWidth="4" strokeLinecap="round" />
      <rect x="40" y="20" width="40" height="12" rx="5" fill="#D68224" />
      <path d="M28 46c0-10 14-14 32-14s32 4 32 14v60c0 10-14 14-32 14s-32-4-32-14z" fill={lit ? "#F2B03A" : "#E7D2B5"} stroke="#E89428" strokeWidth="3" />
      <path d="M44 34c-6 20-6 58 0 84M76 34c6 20 6 58 0 84M60 32v88" stroke="#E89428" strokeWidth="2" fill="none" opacity="0.7" />
      <ellipse cx="60" cy="74" rx="22" ry="26" fill={lit ? "#FFF6D6" : "#F5EBDD"} opacity="0.85" />
      <circle cx="51" cy="70" r="3.6" fill="#4A3428" />
      <circle cx="69" cy="70" r="3.6" fill="#4A3428" />
      <circle cx="52.2" cy="68.8" r="1.2" fill="#fff" />
      <circle cx="70.2" cy="68.8" r="1.2" fill="#fff" />
      <path d="M52 80c4 5 12 5 16 0" stroke="#4A3428" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="44" cy="80" r="4" fill="#FFAABA" opacity="0.8" />
      <circle cx="76" cy="80" r="4" fill="#FFAABA" opacity="0.8" />
      <rect x="40" y="118" width="40" height="10" rx="5" fill="#D68224" />
      <path d="M52 128l-3 16M60 128v18M68 128l3 16" stroke="#C95C24" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
