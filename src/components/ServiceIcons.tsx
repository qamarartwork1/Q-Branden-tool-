/**
 * Minimal domain-specific inline SVG artwork matching the blue foam & clean
 * industrial aesthetic of مغسلة أولاد كتانه.
 */

export function CarpetArtwork() {
  return (
    <svg
      viewBox="0 0 240 160"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="carpetBg" x1="0" y1="0" x2="240" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <rect width="240" height="160" rx="14" fill="url(#carpetBg)" />
      {/* Rolled carpet perspective lines */}
      <path d="M24 114L68 58H198L164 114H24Z" fill="#0b3a78" fillOpacity="0.14" stroke="#0b3a78" strokeWidth="1.5" />
      <path d="M42 104L76 66H180L152 104H42Z" fill="#0284c7" fillOpacity="0.18" />
      <path d="M58 94L84 74H162L140 94H58Z" stroke="#0b3a78" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.5" />
      {/* Rotary scrubber head */}
      <ellipse cx="138" cy="86" rx="28" ry="12" fill="#ffffff" stroke="#0b3a78" strokeWidth="2" />
      <ellipse cx="138" cy="86" rx="16" ry="6.5" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.5" />
      <path d="M138 74V36" stroke="#0b3a78" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M126 36H150" stroke="#0b3a78" strokeWidth="3.5" strokeLinecap="round" />
      {/* Clean water droplets & foam rings */}
      <circle cx="94" cy="78" r="7" fill="#ffffff" fillOpacity="0.85" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="176" cy="72" r="5" fill="#ffffff" fillOpacity="0.85" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="164" cy="100" r="8" fill="#ffffff" fillOpacity="0.75" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="80" cy="96" r="4.5" fill="#ffffff" fillOpacity="0.8" />
      {/* Subtle floor wave */}
      <path d="M36 130C62 122 88 136 116 128C144 120 170 135 204 126" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.5" />
    </svg>
  );
}

export function BlanketArtwork() {
  return (
    <svg viewBox="0 0 120 76" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="120" height="76" rx="10" fill="#e8f3fb" />
      {/* Folded soft blanket stack */}
      <rect x="20" y="38" width="76" height="16" rx="6" fill="#0b3a78" fillOpacity="0.18" stroke="#0b3a78" strokeWidth="1.5" />
      <rect x="24" y="25" width="72" height="15" rx="6" fill="#ffffff" stroke="#0284c7" strokeWidth="1.5" />
      <path d="M34 32.5H86" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />
      {/* Fresh foam bubbles */}
      <circle cx="96" cy="20" r="6" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="84" cy="15" r="3.5" fill="#ffffff" fillOpacity="0.9" stroke="#0284c7" strokeWidth="1" />
      <circle cx="25" cy="20" r="4.5" fill="#ffffff" fillOpacity="0.85" stroke="#0284c7" strokeWidth="1" />
    </svg>
  );
}

export function CarArtwork() {
  return (
    <svg viewBox="0 0 120 76" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="120" height="76" rx="10" fill="#e8f3fb" />
      {/* Minimal clean car profile */}
      <path
        d="M22 46L30 31C32 27.5 35.5 25.5 39.5 25.5H72C76 25.5 79.5 27.5 82 31L90 42L98 44C100.5 44.5 102 46.5 102 49V52H20V48.5C20 47.4 20.8 46.4 22 46Z"
        fill="#0b3a78"
        fillOpacity="0.16"
        stroke="#0b3a78"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M34 39L39 30.5H71L77 39H34Z" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="36" cy="52" r="7" fill="#ffffff" stroke="#0b3a78" strokeWidth="1.8" />
      <circle cx="84" cy="52" r="7" fill="#ffffff" stroke="#0b3a78" strokeWidth="1.8" />
      {/* Water spray arc */}
      <path d="M98 18C90 22 86 27 83 32" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 3" />
      <circle cx="96" cy="18" r="3" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="26" cy="20" r="4" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
    </svg>
  );
}

export function ScooterArtwork() {
  return (
    <svg viewBox="0 0 120 76" className="h-full w-full" fill="none" aria-hidden="true">
      <rect width="120" height="76" rx="10" fill="#e8f3fb" />
      {/* Minimal clean scooter silhouette */}
      <circle cx="32" cy="52" r="8" fill="#ffffff" stroke="#0b3a78" strokeWidth="1.8" />
      <circle cx="88" cy="52" r="8" fill="#ffffff" stroke="#0b3a78" strokeWidth="1.8" />
      <path
        d="M32 52L40 38H64L74 52H88"
        stroke="#0b3a78"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M74 52L69 24H60" stroke="#0b3a78" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M38 35H58C60 35 61.5 36.5 61.5 38.5H38V35Z" fill="#0284c7" fillOpacity="0.28" stroke="#0b3a78" strokeWidth="1.4" />
      <circle cx="92" cy="22" r="4.5" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
      <circle cx="80" cy="17" r="3" fill="#ffffff" stroke="#0284c7" strokeWidth="1" />
    </svg>
  );
}
