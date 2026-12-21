import {
  BRAND_COLOR_PALETTES,
  STUDIO_IMAGES,
  buildWhatsAppLink,
  computeSignagePrintSpec,
  resolveLogoInitial,
  splitPhone,
  type CardTemplateId,
  type DesignData,
  type PrintSettings,
  type SignageLayoutId,
  type StudioLayers,
} from '../types/card';
import { BrandLogoMark } from './BrandLogoMark';
import { QrCodeImg } from './QrCodeImg';
import { TextureOverlay } from './TextureOverlay';
import { TypographyLockup } from './TypographyLockup';

interface SignagePreviewProps {
  data: DesignData;
  template: CardTemplateId;
  layout: SignageLayoutId;
  printSettings: PrintSettings;
  layers: StudioLayers;
  showQr: boolean;
}

function resolvePalette(data: DesignData, template: CardTemplateId): { primary: string; accent: string; isDark: boolean } {
  const defaultByTemplate: Record<CardTemplateId, { primary: string; accent: string }> = {
    photo_dark: { primary: '#06182c', accent: '#38bdf8' },
    classic: { primary: '#0b3a78', accent: '#7dd3fc' },
    navy: { primary: '#061529', accent: '#d4af37' },
    clean: { primary: '#0b3a78', accent: '#d91e2b' },
    espresso_cream: { primary: '#2c1a12', accent: '#e85d26' },
    teal_clinic: { primary: '#164a58', accent: '#c9a24b' },
    charcoal_aqua: { primary: '#1b2023', accent: '#3ec5e5' },
    obsidian_gold: { primary: '#111214', accent: '#d4af37' },
    emerald_ivory: { primary: '#0d3b2e', accent: '#c6a15b' },
    terracotta_sand: { primary: '#8c331c', accent: '#f5b041' },
    crimson_graphite: { primary: '#1c1e22', accent: '#d91e2b' },
  };
  const fallback = defaultByTemplate[template] ?? BRAND_COLOR_PALETTES[0];
  return {
    primary: data.primaryOverride || fallback.primary,
    accent: data.accentOverride || fallback.accent,
    isDark: true,
  };
}

function EyeletsOverlay({ widthCm, heightCm }: { widthCm: number; heightCm: number }) {
  const cols = Math.max(2, Math.min(7, Math.round(widthCm / 65) + 1));
  const rows = Math.max(2, Math.min(5, Math.round(heightCm / 75) + 1));
  const points: Array<{ x: string; y: string }> = [];

  for (let i = 0; i < cols; i++) {
    const pct = `${4 + (i / (cols - 1)) * 92}%`;
    points.push({ x: pct, y: '4.5%' });
    points.push({ x: pct, y: '95.5%' });
  }
  for (let j = 1; j < rows - 1; j++) {
    const pct = `${4.5 + (j / (rows - 1)) * 91}%`;
    points.push({ x: '2.6%', y: pct });
    points.push({ x: '97.4%', y: pct });
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-30" aria-hidden="true">
      {points.map((pt, idx) => (
        <span
          key={idx}
          style={{ left: pt.x, top: pt.y }}
          className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-300 bg-slate-900/65 shadow-sm ring-1 ring-white/50"
        />
      ))}
    </div>
  );
}

export function SignagePreview({
  data,
  template,
  layout,
  printSettings,
  layers,
  showQr,
}: SignagePreviewProps) {
  const spec = computeSignagePrintSpec(printSettings);
  const { primary, accent } = resolvePalette(data, template);
  const { prefix, rest } = splitPhone(data.phone);
  const waLink = buildWhatsAppLink(data.phone);
  const logoInitial = resolveLogoInitial(data);
  const isVertical = spec.heightCm > spec.widthCm * 1.15 || layout === 'rollup_vertical';
  const effectiveQr = showQr && layers.qr;
  const bgImage = data.customBgUrl || STUDIO_IMAGES.heroWash;
  const ratio = spec.widthCm / spec.heightCm;
  const maxWidthClass =
    ratio >= 2.2
      ? 'max-w-[780px]'
      : ratio >= 1.3
      ? 'max-w-[680px]'
      : 'max-w-[340px]';

  const renderLogo = (sizeClass: string) => {
    if (!layers.logo) return null;
    if (data.customLogoUrl) {
      return (
        <img
          src={data.customLogoUrl}
          alt={data.businessName}
          className={`${sizeClass} rounded-xl bg-white/10 object-contain p-1 shadow-lg`}
        />
      );
    }
    if (data.logoMark === 'none') return null;
    return (
      <BrandLogoMark
        mark={data.logoMark}
        initial={logoInitial}
        tone="gold"
        sizeClass={sizeClass}
      />
    );
  };

  /* Vertical Roll-Up or Portrait Hanging Banner */
  if (isVertical) {
    return (
      <div className="mx-auto w-full space-y-2.5">
        <div
          dir="rtl"
          style={{
            aspectRatio: `${spec.widthCm} / ${spec.heightCm}`,
            backgroundColor: primary,
          }}
          className={`relative mx-auto flex w-full ${maxWidthClass} flex-col justify-between overflow-hidden rounded-xl border-2 border-slate-300 shadow-2xl select-none`}
        >
          {layers.bgPhoto && (
            <img
              src={bgImage}
              alt=""
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${primary}eb 0%, ${primary}cc 46%, ${primary}f5 100%)`,
            }}
          />
          {layers.texture && <TextureOverlay texture={data.texture} isDark />}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-2.5"
            style={{ backgroundColor: accent }}
          />
          {spec.hasEyelets && <EyeletsOverlay widthCm={spec.widthCm} heightCm={spec.heightCm} />}
          {printSettings.showSafeZoneGuide && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[4%] z-20 rounded-sm border border-dashed border-emerald-300/80"
            />
          )}

          {/* Top logo + brand title */}
          <div className="relative z-10 flex flex-col items-center gap-3 px-6 pt-8 text-center">
            {renderLogo('h-16 w-16')}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="center"
              tone="light"
            />
            {data.tagline && (
              <div
                style={{ backgroundColor: accent }}
                className="rounded-md px-4 py-1 text-xs font-black text-slate-950 shadow-md"
              >
                {data.tagline}
              </div>
            )}
          </div>

          {/* Center services showcase */}
          {layers.services && (
            <div className="relative z-10 my-auto space-y-2.5 px-6 text-center">
              <div className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-xs">
                <p className="font-display text-sm font-extrabold text-white">
                  {data.servicesLine1}
                </p>
                <p
                  style={{ color: accent }}
                  className="mt-1 font-display text-xs font-bold"
                >
                  {data.servicesLine2}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="overflow-hidden rounded-lg border border-white/30">
                  <img
                    src={STUDIO_IMAGES.carpet}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-lg border border-white/30">
                  <img
                    src={STUDIO_IMAGES.carpetVan}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Contact & QR */}
          <div className="relative z-10 flex flex-col items-center gap-2 px-5 pb-4 text-center">
            {effectiveQr && (
              <div className="rounded-xl bg-white p-1.5 shadow-lg">
                <QrCodeImg value={waLink} size={180} darkColor={primary} className="h-16 w-16" />
              </div>
            )}
            <p
              style={{ borderColor: accent }}
              className="w-full rounded-full border-2 bg-black/35 px-3 py-1.5 font-display text-xl font-black text-white tabular-nums"
              dir="ltr"
            >
              <span style={{ color: accent }}>{prefix}</span>
              {rest}
            </p>
            <p className="font-display text-[11px] font-bold text-white/95">
              {data.managerLabel}
            </p>
            <p className="font-display text-[10px] font-semibold text-white/80">
              {data.address}
            </p>
          </div>

          {/* Roll-Up Cassette safe zone (bottom 10 cm) */}
          {spec.isRollUp && (
            <div className="relative z-20 flex h-[6%] items-center justify-center border-t border-dashed border-amber-300/85 bg-black/65 text-[9px] font-bold text-amber-200">
              منطقة الكاسيت السفلية (10 سم — بدون نصوص)
            </div>
          )}
        </div>

        <p className="text-center text-xs font-bold text-slate-600">
          {spec.label} · {spec.materialNote}
        </p>
      </div>
    );
  }

  /* Horizontal Storefront Shop Sign & Vinyl Banner */
  const isPromo = layout === 'banner_promo';

  return (
    <div className="mx-auto w-full space-y-2.5">
      <div
        dir="rtl"
        style={{
          aspectRatio: `${spec.widthCm} / ${spec.heightCm}`,
          backgroundColor: primary,
        }}
        className={`relative mx-auto flex w-full ${maxWidthClass} flex-col justify-between overflow-hidden rounded-xl border-2 border-slate-300 shadow-2xl select-none`}
      >
        {layers.bgPhoto && (
          <img
            src={bgImage}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `linear-gradient(255deg, ${primary}f5 0%, ${primary}dc 55%, ${primary}ad 100%)`,
          }}
        />
        {layers.texture && <TextureOverlay texture={data.texture} isDark />}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2"
          style={{ backgroundColor: accent }}
        />
        {spec.hasEyelets && <EyeletsOverlay widthCm={spec.widthCm} heightCm={spec.heightCm} />}
        {printSettings.showSafeZoneGuide && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5%] z-20 rounded-sm border border-dashed border-emerald-300/85"
          />
        )}

        {/* Main horizontal composition */}
        <div className="relative z-10 flex flex-1 items-center justify-between gap-4 px-6 py-3 sm:px-9">
          {/* Brand Logo + Title */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            {renderLogo(ratio >= 2.4 ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-14 w-14 sm:h-18 sm:w-18')}
            <div className="min-w-0 text-right">
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="light"
                compact={ratio >= 2.6}
              />
              {layers.services && (
                <p
                  style={{ color: accent }}
                  className="mt-1 truncate font-display text-[clamp(0.65rem,1.6vw,1.02rem)] font-extrabold"
                >
                  {data.servicesLine1}
                </p>
              )}
              {isPromo && data.tagline && (
                <span
                  style={{ backgroundColor: accent }}
                  className="mt-1.5 inline-block rounded-sm px-3 py-0.5 font-display text-[clamp(0.6rem,1.25vw,0.85rem)] font-black text-slate-950"
                >
                  {data.tagline}
                </span>
              )}
            </div>
          </div>

          {/* Left Callout: Big Readable Phone + QR */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <div className="text-left">
              <p className="font-display text-[clamp(0.58rem,1.25vw,0.82rem)] font-bold text-white/90">
                {data.deliveryLabel} · {data.managerLabel}
              </p>
              <p
                style={{ borderColor: accent }}
                dir="ltr"
                className="mt-1 rounded-full border-2 bg-black/35 px-3.5 py-1 font-display text-[clamp(0.95rem,2.7vw,1.75rem)] font-black text-white tabular-nums leading-none"
              >
                <span style={{ color: accent }}>{prefix}</span>
                {rest}
              </p>
            </div>
            {effectiveQr && (
              <div className="rounded-lg bg-white p-1 shadow-lg">
                <QrCodeImg
                  value={waLink}
                  size={180}
                  darkColor={primary}
                  className="h-12 w-12 sm:h-16 sm:w-16"
                />
              </div>
            )}
          </div>
        </div>

        {/* Storefront Footer Strip */}
        <div
          style={{ borderColor: `${accent}99` }}
          className="relative z-10 flex items-center justify-between gap-4 border-t-2 bg-black/40 px-6 py-1.5 text-white sm:px-9"
        >
          <p className="truncate font-display text-[clamp(0.56rem,1.35vw,0.85rem)] font-bold">
            {data.address}
          </p>
          <p
            style={{ color: accent }}
            className="shrink-0 font-display text-[clamp(0.55rem,1.2vw,0.8rem)] font-extrabold"
          >
            {data.servicesLine2}
          </p>
        </div>
      </div>

      <p className="text-center text-xs font-bold text-slate-600">
        {spec.label} · {spec.materialNote}
      </p>
    </div>
  );
}
