import type { LogoMarkId } from '../types/card';

export type BrandTone = 'light' | 'dark' | 'gold';

interface BrandLogoMarkProps {
  mark: LogoMarkId;
  initial?: string;
  tone?: BrandTone;
  sizeClass?: string;
  className?: string;
}

function tonePalette(tone: BrandTone) {
  if (tone === 'gold') {
    return {
      primary: '#edd174',
      secondary: '#b88a1e',
      accent: '#fff3c4',
      bg: 'rgba(212,175,55,0.14)',
      ring: 'rgba(212,175,55,0.65)',
      ink: '#061529',
    };
  }
  if (tone === 'dark') {
    return {
      primary: '#0b3a78',
      secondary: '#0284c7',
      accent: '#38bdf8',
      bg: 'rgba(11,58,120,0.08)',
      ring: 'rgba(11,58,120,0.32)',
      ink: '#ffffff',
    };
  }
  return {
    primary: '#38bdf8',
    secondary: '#0ea5e9',
    accent: '#ffffff',
    bg: 'rgba(56,189,248,0.16)',
    ring: 'rgba(125,211,252,0.55)',
    ink: '#05162b',
  };
}

/**
 * Precision agency-grade vector logo marks shared across business cards,
 * posters, and the logo studio picker. Scales crisply at any size.
 */
export function BrandLogoMark({
  mark,
  initial = 'ك',
  tone = 'light',
  sizeClass = 'h-10 w-10',
  className = '',
}: BrandLogoMarkProps) {
  if (mark === 'none') return null;
  const p = tonePalette(tone);
  const glyph = (initial || 'ك').slice(0, 2);

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${sizeClass} shrink-0 ${className}`}
    >
      {mark === 'droplet_spark' && (
        <>
          <circle cx="32" cy="32" r="29" fill={p.bg} stroke={p.ring} strokeWidth="2.2" />
          <path
            d="M32 11C32 11 16 28.5 16 39.2C16 47.9 23.16 54.5 32 54.5C40.84 54.5 48 47.9 48 39.2C48 28.5 32 11 32 11Z"
            fill={p.primary}
            fillOpacity={tone === 'dark' ? '0.96' : '0.92'}
          />
          <path
            d="M24.2 40.5C24.2 45.2 27.6 48.2 31.8 48.2"
            stroke={p.accent}
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d="M46 13L47.7 17.3L52 19L47.7 20.7L46 25L44.3 20.7L40 19L44.3 17.3L46 13Z"
            fill={p.accent}
          />
        </>
      )}

      {mark === 'wave_shield' && (
        <>
          <path
            d="M32 6L54 14V31C54 44.5 44.6 53.5 32 58C19.4 53.5 10 44.5 10 31V14L32 6Z"
            fill={p.bg}
            stroke={p.primary}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M32 12L48 18V30.5C48 40.5 41 47.5 32 51.2C23 47.5 16 40.5 16 30.5V18L32 12Z"
            stroke={p.ring}
            strokeWidth="1.6"
          />
          <path
            d="M17 31C21.5 26 26.5 26 32 31C37.5 36 42.5 36 47 31"
            stroke={p.primary}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M19 39.5C23 35.5 27.5 35.5 32 39.5C36.5 43.5 41 43.5 45 39.5"
            stroke={p.accent}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="32" cy="21.5" r="3.2" fill={p.accent} />
        </>
      )}

      {mark === 'crest_circle' && (
        <>
          <circle cx="32" cy="32" r="28" fill={p.bg} stroke={p.primary} strokeWidth="2.8" />
          <circle
            cx="32"
            cy="32"
            r="22.5"
            stroke={p.ring}
            strokeWidth="1.6"
            strokeDasharray="3.2 2.4"
          />
          <circle cx="32" cy="32" r="18" fill={p.primary} />
          <text
            x="32"
            y="33.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill={p.ink}
            fontSize={glyph.length > 1 ? '17' : '24'}
            fontWeight="800"
            fontFamily="Cairo, Tajawal, sans-serif"
          >
            {glyph}
          </text>
          <path d="M27 7.5L32 3.5L37 7.5" stroke={p.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {mark === 'diamond_q' && (
        <>
          <rect
            x="32"
            y="6"
            width="36.8"
            height="36.8"
            rx="6"
            transform="rotate(45 32 6)"
            fill={p.bg}
            stroke={p.primary}
            strokeWidth="3.2"
          />
          <rect
            x="32"
            y="14"
            width="25.5"
            height="25.5"
            rx="3.5"
            transform="rotate(45 32 14)"
            fill={p.primary}
          />
          <text
            x="32"
            y="33.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill={p.ink}
            fontSize={glyph.length > 1 ? '15' : '22'}
            fontWeight="800"
            fontFamily="Cairo, Tajawal, sans-serif"
          >
            {glyph}
          </text>
        </>
      )}

      {mark === 'hex_modern' && (
        <>
          <polygon
            points="32,5 55.5,18.5 55.5,45.5 32,59 8.5,45.5 8.5,18.5"
            fill={p.bg}
            stroke={p.primary}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon
            points="32,12.5 49,22.3 49,41.7 32,51.5 15,41.7 15,22.3"
            fill={p.primary}
          />
          <text
            x="32"
            y="33.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill={p.ink}
            fontSize={glyph.length > 1 ? '16' : '22'}
            fontWeight="800"
            fontFamily="Cairo, Tajawal, sans-serif"
          >
            {glyph}
          </text>
        </>
      )}

      {mark === 'coffee_bean' && (
        <>
          <circle cx="32" cy="32" r="28" fill={p.bg} stroke={p.primary} strokeWidth="2.4" />
          <g transform="rotate(-30 32 32)">
            <ellipse cx="32" cy="32" rx="18" ry="13.5" fill={p.primary} />
            <path
              d="M15.5 32C21.5 27.5 26.5 36.5 32 32C37.5 27.5 42.5 36.5 48.5 32"
              stroke={p.ink}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        </>
      )}

      {mark === 'medical_cross' && (
        <>
          <rect
            x="24"
            y="10"
            width="16"
            height="44"
            rx="8"
            fill={p.primary}
          />
          <rect
            x="10"
            y="24"
            width="44"
            height="16"
            rx="8"
            fill={p.primary}
          />
          <circle cx="32" cy="32" r="4.5" fill={p.accent} opacity="0.85" />
        </>
      )}

      {mark === 'mobile_signal' && (
        <>
          <rect
            x="18"
            y="6"
            width="28"
            height="52"
            rx="6"
            fill={p.bg}
            stroke={p.accent}
            strokeWidth="3"
          />
          <rect x="24" y="39" width="3.8" height="7" rx="1" fill={p.primary} />
          <rect x="30.1" y="33" width="3.8" height="13" rx="1" fill={p.primary} />
          <rect x="36.2" y="26" width="3.8" height="20" rx="1" fill={p.primary} />
          <circle cx="32" cy="51.5" r="2" fill={p.primary} />
        </>
      )}

      {mark === 'building_arch' && (
        <>
          <rect x="10" y="10" width="44" height="44" rx="6" fill={p.bg} stroke={p.primary} strokeWidth="2.6" />
          <path
            d="M20 46V26L32 16L44 26V46"
            stroke={p.primary}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M27 46V35C27 32.2 29.2 30 32 30C34.8 30 37 32.2 37 35V46"
            fill={p.primary}
          />
          <line x1="16" y1="46" x2="48" y2="46" stroke={p.accent} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {mark === 'leaf_organic' && (
        <>
          <circle cx="32" cy="32" r="28" fill={p.bg} stroke={p.ring} strokeWidth="2.2" />
          <path
            d="M19 46C19 29 31 16 47 16C47 33 35 46 19 46Z"
            fill={p.primary}
          />
          <path
            d="M19 46L39 24"
            stroke={p.ink}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M28 36L28 29M33 31L40 31"
            stroke={p.ink}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}

      {mark === 'crown_star' && (
        <>
          <circle cx="32" cy="32" r="28" fill={p.bg} stroke={p.primary} strokeWidth="2.4" />
          <path
            d="M15 41L18 23L26.5 31L32 18L37.5 31L46 23L49 41H15Z"
            fill={p.primary}
            stroke={p.primary}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="16" y="44" width="32" height="4.5" rx="2.2" fill={p.accent} />
        </>
      )}

      {mark === 'bolt_speed' && (
        <>
          <polygon
            points="32,4 56,18 56,46 32,60 8,46 8,18"
            fill={p.bg}
            stroke={p.primary}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon
            points="36,12 18,35 30,35 27,52 46,28 34,28"
            fill={p.primary}
          />
        </>
      )}
    </svg>
  );
}

/**
 * Unified crisp geometric service & contact icons (consistent 1.8 stroke weight)
 * for cards, posters, and brand identity previews.
 */
export function VectorServiceIcon({
  kind,
  className = 'h-3.5 w-3.5',
}: {
  kind: 'carpet' | 'blanket' | 'car' | 'scooter' | 'phone' | 'pin' | 'truck' | 'sparkles';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      {kind === 'carpet' && (
        <>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <rect x="7.5" y="7.5" width="9" height="9" rx="1" />
          <path d="M4 8H2M4 12H2M4 16H2M22 8h-2M22 12h-2M22 16h-2" />
        </>
      )}
      {kind === 'blanket' && (
        <>
          <path d="M4 9.5C4 7 6 5 8.5 5H17a3 3 0 0 1 0 6H8.5A4.5 4.5 0 0 0 4 15.5V9.5Z" />
          <path d="M4 15.5A3.5 3.5 0 0 0 7.5 19H18a2 2 0 0 0 0-4H9" />
          <path d="M12 8h4" />
        </>
      )}
      {kind === 'car' && (
        <>
          <path d="M4 16V11l2-5h12l2 5v5" />
          <path d="M2 16h20" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
          <path d="M6 11h12" />
        </>
      )}
      {kind === 'scooter' && (
        <>
          <circle cx="6.5" cy="17" r="2.5" />
          <circle cx="17.5" cy="17" r="2.5" />
          <path d="M9 17h4l3-7h-2.5" />
          <path d="M14.5 6.5h3l1 3.5" />
          <path d="M7 14.5c0-2 1.8-3 4-3h1.5" />
        </>
      )}
      {kind === 'phone' && (
        <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L9.1 10.9a16 16 0 0 0 4 4l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />
      )}
      {kind === 'pin' && (
        <>
          <path d="M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.7" />
        </>
      )}
      {kind === 'truck' && (
        <>
          <path d="M3 7h11v9H3z" />
          <path d="M14 10h4l3 3v3h-7z" />
          <circle cx="7" cy="17" r="2" />
          <circle cx="17" cy="17" r="2" />
        </>
      )}
      {kind === 'sparkles' && (
        <>
          <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
        </>
      )}
    </svg>
  );
}
