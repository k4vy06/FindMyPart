export function BrandLogo({ dark = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F04487] to-[#4169F5] text-white shadow-md">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="11" cy="11" r="6" />
          <circle cx="11" cy="11" r="2.2" />
          <path d="M20 20l-4.2-4.2" strokeLinecap="round" />
        </svg>
      </div>
      <span
        className={`text-lg font-extrabold tracking-tight ${
          dark ? 'text-[#101C54]' : 'text-white'
        }`}
      >
        FindMyPart
      </span>
    </div>
  );
}

export function BearingIllustration({ className = 'w-48 h-48', showWorkers = false }) {
  return (
    <svg viewBox="0 0 240 220" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="steelOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor="#CBD5E1" />
          <stop offset="75%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id="steelInnerGrad" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <radialGradient id="chromeBall" cx="32%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#E2E8F0" />
          <stop offset="80%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#1E293B" />
        </radialGradient>
      </defs>

      {/* Drop shadow */}
      <ellipse cx="120" cy="198" rx="76" ry="12" fill="#101C54" opacity="0.28" />

      {/* Outer Ring */}
      <circle cx="120" cy="108" r="84" fill="url(#steelOuterGrad)" />
      <circle cx="120" cy="108" r="68" fill="#1E293B" />
      <circle cx="120" cy="108" r="63" fill="#0F172A" />

      {/* Ball Cage & 8 Chrome Balls */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const cx = 120 + Math.cos(rad) * 51;
        const cy = 108 + Math.sin(rad) * 51;
        return (
          <g key={angle}>
            <circle cx={cx} cy={cy} r="14" fill="url(#chromeBall)" />
            <circle cx={cx - 4} cy={cy - 4} r="3.5" fill="#FFFFFF" opacity="0.85" />
          </g>
        );
      })}

      {/* Inner Ring */}
      <circle cx="120" cy="108" r="38" fill="url(#steelInnerGrad)" />
      <circle cx="120" cy="108" r="24" fill="#101C54" opacity="0.22" />
      <circle cx="120" cy="108" r="21" fill="#E2E8F0" opacity="0.92" />

      {/* Miniature Industrial Engineers (Hero Visual) */}
      {showWorkers && (
        <g>
          {/* Left inspecting engineer */}
          <g transform="translate(20, 136)">
            <rect x="6" y="24" width="14" height="22" rx="4" fill="#4169F5" />
            <rect x="7" y="44" width="5" height="12" rx="2" fill="#101C54" />
            <rect x="14" y="44" width="5" height="12" rx="2" fill="#101C54" />
            <circle cx="13" cy="16" r="7" fill="#FDBA74" />
            <path d="M5 14 Q13 4 21 14 Z" fill="#FACC15" />
            <rect x="18" y="26" width="14" height="4" rx="2" fill="#F04487" />
          </g>

          {/* Right seated engineer with tablet */}
          <g transform="translate(174, 126)">
            <rect x="4" y="42" width="38" height="22" rx="4" fill="#FFF3D6" />
            <rect x="12" y="20" width="14" height="20" rx="4" fill="#F04487" />
            <circle cx="19" cy="12" r="7" fill="#FDBA74" />
            <path d="M11 10 Q19 1 27 10 Z" fill="#FACC15" />
            <rect x="2" y="25" width="13" height="9" rx="2" fill="#101C54" />
            <rect x="4" y="27" width="9" height="5" rx="1" fill="#60A5FA" />
          </g>
        </g>
      )}
    </svg>
  );
}

export function IndustrialPartIcon({ type = 'gear', className = 'h-12 w-12' }) {
  if (type === 'sensor') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="14" y="20" width="32" height="18" rx="4" fill="#4169F5" />
        <rect x="44" y="23" width="10" height="12" rx="2" fill="#F04487" />
        <rect x="6" y="26" width="8" height="6" rx="2" fill="#101C54" />
        <circle cx="24" cy="29" r="3" fill="#FFF3D6" />
        <path d="M56 20 Q62 29 56 38" stroke="#F04487" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'valve') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="30" width="40" height="14" rx="4" fill="#2450D8" />
        <rect x="26" y="18" width="12" height="14" rx="2" fill="#101C54" />
        <rect x="16" y="12" width="32" height="7" rx="3.5" fill="#F04487" />
        <rect x="8" y="27" width="6" height="20" rx="2" fill="#94A3B8" />
        <rect x="50" y="27" width="6" height="20" rx="2" fill="#94A3B8" />
      </svg>
    );
  }
  if (type === 'motor') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="18" width="34" height="26" rx="5" fill="#101C54" />
        <rect x="46" y="26" width="10" height="10" rx="2" fill="#94A3B8" />
        <rect x="20" y="12" width="16" height="7" rx="2" fill="#4169F5" />
        <line x1="18" y1="25" x2="38" y2="25" stroke="#4169F5" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="18" y1="31" x2="38" y2="31" stroke="#F04487" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="18" y1="37" x2="38" y2="37" stroke="#4169F5" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'conveyor') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="6" y="34" width="52" height="14" rx="7" fill="#101C54" />
        <circle cx="15" cy="41" r="4" fill="#FFF3D6" />
        <circle cx="32" cy="41" r="4" fill="#FFF3D6" />
        <circle cx="49" cy="41" r="4" fill="#FFF3D6" />
        <rect x="22" y="18" width="16" height="14" rx="3" fill="#F04487" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="18" fill="#4169F5" />
      <circle cx="32" cy="32" r="8" fill="#FFF3D6" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <rect
          key={deg}
          x="29"
          y="7"
          width="6"
          height="10"
          rx="2"
          fill="#2450D8"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
    </svg>
  );
}
