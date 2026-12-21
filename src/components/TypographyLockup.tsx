import {
  getFontMeta,
  getScaleFactor,
  splitBrandTitle,
  splitMainWords,
  type CalligraphyFontId,
  type TitleScale,
  type TypographySystemId,
} from '../types/card';

interface TypographyLockupProps {
  businessName: string;
  system: TypographySystemId;
  fontId: CalligraphyFontId;
  scale: TitleScale;
  align?: 'center' | 'right';
  tone: 'light' | 'gold' | 'dark';
  compact?: boolean;
}

/**
 * Renders Arabic typography lockups guided by Karim Attia's typography prompt library:
 * - stacked_water: Bold chunky vertical stack with subtle water-droplet accents
 * - geometric_grid: Tight geometric monoline with diagonal accent cuts & diamond mark
 * - wave_flow: Fluid stretched wordmark riding a graceful liquid wave ribbon
 * - alex_flow: Connected horizontal optical flow with smooth curved underline
 */
export function TypographyLockup({
  businessName,
  system,
  fontId,
  scale,
  align = 'right',
  tone,
  compact = false,
}: TypographyLockupProps) {
  const fontMeta = getFontMeta(fontId);
  const factor = getScaleFactor(scale) * (compact ? 0.78 : 1);
  const { kicker, main } = splitBrandTitle(businessName);
  const [word1, word2] = splitMainWords(main);

  const alignClass = align === 'center' ? 'items-center text-center' : 'items-start text-right';
  const accentColor =
    tone === 'gold' ? '#edd174' : tone === 'light' ? '#7dd3fc' : '#0284c7';
  const kickerClass =
    tone === 'gold'
      ? 'text-[#edd174]'
      : tone === 'light'
      ? 'text-sky-300'
      : 'text-wash-sky';
  const mainStyle =
    tone === 'gold'
      ? {
          background: 'linear-gradient(180deg, #ffffff 10%, #f4e2a1 95%)',
          WebkitBackgroundClip: 'text' as const,
          WebkitTextFillColor: 'transparent',
        }
      : undefined;
  const mainColorClass = tone === 'dark' ? 'text-wash-deep' : 'text-white';

  /* 1. Stacked Bold Chunky + Water Teardrop Accents (PDF p.3) */
  if (system === 'stacked_water') {
    return (
      <div className={`flex flex-col ${alignClass}`}>
        {kicker && (
          <span
            className={`font-display text-[clamp(0.62rem,1.45vw,0.92rem)] font-extrabold tracking-wide ${kickerClass}`}
          >
            {kicker}
          </span>
        )}
        <div
          className={`flex flex-col leading-[0.88] ${
            align === 'center' ? 'items-center' : 'items-start'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`font-bold ${mainColorClass}`}
              style={{
                fontFamily: fontMeta.cssFamily,
                fontSize: `clamp(${1.55 * factor}rem, ${4.3 * factor}vw, ${2.7 * factor}rem)`,
                textShadow: tone === 'dark' ? 'none' : '0 4px 16px rgba(0,0,0,0.45)',
                ...mainStyle,
              }}
            >
              {word1}
            </span>
            {/* Playful subtle water droplet integrated beside the stacked wordmark */}
            <svg
              viewBox="0 0 24 28"
              className="h-4 w-3.5 shrink-0 sm:h-5 sm:w-4"
              aria-hidden="true"
            >
              <path
                d="M12 1C12 1 3 11.2 3 17.5C3 22.7 7 26.5 12 26.5C17 26.5 21 22.7 21 17.5C21 11.2 12 1 12 1Z"
                fill={accentColor}
                fillOpacity="0.92"
              />
              <circle cx="9" cy="17" r="2.1" fill="#ffffff" fillOpacity="0.7" />
            </svg>
          </div>
          {word2 && (
            <span
              className={`-mt-0.5 font-bold ${mainColorClass}`}
              style={{
                fontFamily: fontMeta.cssFamily,
                fontSize: `clamp(${1.65 * factor}rem, ${4.7 * factor}vw, ${2.95 * factor}rem)`,
                textShadow: tone === 'dark' ? 'none' : '0 4px 16px rgba(0,0,0,0.45)',
                ...mainStyle,
              }}
            >
              {word2}
            </span>
          )}
        </div>
      </div>
    );
  }

  /* 2. Geometric Arabic Grid (PDF p.4-5) */
  if (system === 'geometric_grid') {
    return (
      <div className={`flex flex-col ${alignClass}`}>
        <div className="flex items-center gap-2">
          {kicker && (
            <span
              className={`font-display text-[clamp(0.62rem,1.4vw,0.9rem)] font-extrabold tracking-widest ${kickerClass}`}
            >
              {kicker}
            </span>
          )}
          <span
            className="inline-block h-1.5 w-1.5 rotate-45"
            style={{ backgroundColor: tone === 'gold' ? '#d4af37' : '#ef4444' }}
            aria-hidden="true"
          />
        </div>
        <span
          className={`font-bold tracking-tight leading-[1] ${mainColorClass}`}
          style={{
            fontFamily: fontMeta.cssFamily,
            fontSize: `clamp(${1.6 * factor}rem, ${4.8 * factor}vw, ${3.05 * factor}rem)`,
            textShadow: tone === 'dark' ? 'none' : '0 4px 16px rgba(0,0,0,0.42)',
            ...mainStyle,
          }}
        >
          {main}
        </span>
        {/* Crisp geometric diagonal cut divider */}
        <div
          className={`mt-2 flex items-center gap-1.5 ${
            align === 'center' ? 'justify-center' : 'justify-start'
          }`}
          aria-hidden="true"
        >
          <span
            className="h-1 w-16 -skew-x-[28deg] sm:w-24"
            style={{ backgroundColor: accentColor }}
          />
          <span
            className="h-1 w-3 -skew-x-[28deg]"
            style={{ backgroundColor: tone === 'gold' ? '#ffffff' : '#ef4444' }}
          />
        </div>
      </div>
    );
  }

  /* 3. Wave Flow & Stretch System (PDF p.8-9) */
  if (system === 'wave_flow') {
    return (
      <div className={`flex flex-col ${alignClass}`}>
        {kicker && (
          <span
            className={`font-display text-[clamp(0.62rem,1.4vw,0.9rem)] font-bold ${kickerClass}`}
          >
            {kicker}
          </span>
        )}
        <span
          className={`inline-block font-bold leading-[1.02] ${mainColorClass}`}
          style={{
            fontFamily: fontMeta.cssFamily,
            fontSize: `clamp(${1.65 * factor}rem, ${4.9 * factor}vw, ${3.1 * factor}rem)`,
            textShadow:
              tone === 'dark'
                ? 'none'
                : '0 0 18px rgba(56,189,248,0.42), 0 4px 14px rgba(0,0,0,0.45)',
            transform: 'skewX(-4deg)',
            ...mainStyle,
          }}
        >
          {main}
        </span>
        <svg
          viewBox="0 0 220 14"
          className="mt-1 h-2.5 w-36 sm:h-3 sm:w-48"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 9C36 2 70 14 112 7C154 0 188 12 216 5"
            stroke={accentColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  /* 4. Alexandria Connected Flow System (PDF p.10-11) */
  return (
    <div className={`flex flex-col ${alignClass}`}>
      {kicker && (
        <span
          className={`font-display text-[clamp(0.62rem,1.4vw,0.9rem)] font-bold ${kickerClass}`}
        >
          {kicker}
        </span>
      )}
      <span
        className={`font-bold leading-[1.02] ${mainColorClass}`}
        style={{
          fontFamily: fontMeta.cssFamily,
          fontSize: `clamp(${1.65 * factor}rem, ${4.8 * factor}vw, ${3.05 * factor}rem)`,
          textShadow: tone === 'dark' ? 'none' : '0 4px 14px rgba(0,0,0,0.4)',
          ...mainStyle,
        }}
      >
        {main}
      </span>
      <svg
        viewBox="0 0 180 10"
        className="mt-1.5 h-2 w-28 sm:w-40"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 6Q90 1 176 7"
          stroke={accentColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
