import {
  STUDIO_IMAGES,
  buildWhatsAppLink,
  resolveLogoInitial,
  splitPhone,
  type CardFinishId,
  type CardSizePresetId,
  type CardTemplateId,
  type DesignData,
} from '../types/card';
import { QrCodeImg } from './QrCodeImg';
import { TypographyLockup } from './TypographyLockup';
import { BrandLogoMark, VectorServiceIcon } from './BrandLogoMark';
import { TextureOverlay } from './TextureOverlay';

interface CardProps {
  data: DesignData;
  template: CardTemplateId;
  sizePreset: CardSizePresetId;
  showQr?: boolean;
  showCropMarks?: boolean;
  showSafeZoneGuide?: boolean;
  includeBleed3mm?: boolean;
  finishPreset?: CardFinishId;
  roundedCorners?: boolean;
}

function FinishSheen({ finish }: { finish: CardFinishId }) {
  if (finish === 'spot_uv') {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-20"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(122deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.16) 40%, rgba(255,255,255,0.03) 48%, rgba(255,255,255,0) 62%)',
        }}
      />
    );
  }
  if (finish === 'gold_foil') {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-20"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(128deg, rgba(212,175,55,0) 20%, rgba(244,226,161,0.16) 38%, rgba(212,175,55,0.04) 52%, rgba(212,175,55,0) 68%)',
          boxShadow: 'inset 0 0 0 2px rgba(212,175,55,0.45)',
        }}
      />
    );
  }
  return null;
}

function CropMarks() {
  return (
    <div className="pointer-events-none absolute -inset-3" aria-hidden="true">
      <span className="absolute right-3 top-0 h-2.5 w-px bg-slate-600" />
      <span className="absolute right-0 top-3 h-px w-2.5 bg-slate-600" />
      <span className="absolute left-3 top-0 h-2.5 w-px bg-slate-600" />
      <span className="absolute left-0 top-3 h-px w-2.5 bg-slate-600" />
      <span className="absolute bottom-0 right-3 h-2.5 w-px bg-slate-600" />
      <span className="absolute bottom-3 right-0 h-px w-2.5 bg-slate-600" />
      <span className="absolute bottom-0 left-3 h-2.5 w-px bg-slate-600" />
      <span className="absolute bottom-3 left-0 h-px w-2.5 bg-slate-600" />
    </div>
  );
}

function PrintGuides({
  showSafeZone,
  includeBleed,
}: {
  showSafeZone: boolean;
  includeBleed: boolean;
}) {
  if (!showSafeZone && !includeBleed) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-30" aria-hidden="true">
      {includeBleed && showSafeZone && (
        <div className="absolute inset-[3%] border border-dashed border-rose-400/75" />
      )}
      {showSafeZone && (
        <div className="absolute inset-[6.5%] rounded-sm border border-dashed border-emerald-400/80" />
      )}
    </div>
  );
}

const SERVICE_THUMBS: Array<{
  label: string;
  src: string;
  icon: 'carpet' | 'blanket' | 'car' | 'scooter';
}> = [
  { label: 'سجاد', src: STUDIO_IMAGES.carpet, icon: 'carpet' },
  { label: 'بطاطين', src: STUDIO_IMAGES.blanket, icon: 'blanket' },
  { label: 'سيارات', src: STUDIO_IMAGES.car, icon: 'car' },
  { label: 'اسكوتر', src: STUDIO_IMAGES.scooter, icon: 'scooter' },
];

export function BusinessCardFront({
  data,
  template,
  sizePreset,
  showCropMarks = false,
  showSafeZoneGuide = false,
  includeBleed3mm = true,
  finishPreset = 'matte',
  roundedCorners = false,
}: CardProps) {
  const { prefix, rest } = splitPhone(data.phone);
  const aspectClass =
    sizePreset === 'iso_85x55'
      ? 'aspect-[85/55]'
      : sizePreset === 'eg_90x60'
      ? 'aspect-[90/60]'
      : 'aspect-[90/50]';
  const radiusClass = roundedCorners ? 'rounded-2xl' : 'rounded-md';
  const logoInitial = resolveLogoInitial(data);
  const logoSize =
    data.logoScale === 'lg'
      ? 'h-12 w-12 sm:h-14 sm:w-14'
      : data.logoScale === 'sm'
      ? 'h-8 w-8 sm:h-9 sm:w-9'
      : 'h-10 w-10 sm:h-12 sm:w-12';
  const compactLogoSize =
    data.logoScale === 'lg'
      ? 'h-10 w-10 sm:h-12 sm:w-12'
      : data.logoScale === 'sm'
      ? 'h-7 w-7 sm:h-8 sm:w-8'
      : 'h-8 w-8 sm:h-10 sm:w-10';
  const placeTopLeft = data.logoPlacement === 'top_left';
  const placeTopCenter = data.logoPlacement === 'top_center';

  /* 1. Cinematic Photo Dark Template */
  if (template === 'photo_dark') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#05162b] shadow-2xl shadow-slate-950/40 select-none`}
        >
          <img
            src={STUDIO_IMAGES.heroWash}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-left"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(256deg, rgba(3,15,32,0.98) 0%, rgba(6,28,58,0.95) 50%, rgba(11,58,120,0.45) 78%, rgba(4,18,38,0.22) 100%)',
            }}
          />
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-sky-400 via-cyan-300 to-transparent" />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />

          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {data.logoMark !== 'none' && placeTopLeft && (
            <div className="pointer-events-none absolute top-3.5 left-4 z-20 rounded-full bg-[#05162b]/55 p-1 backdrop-blur-sm sm:top-4 sm:left-5">
              <BrandLogoMark mark={data.logoMark} initial={logoInitial} tone="light" sizeClass={logoSize} />
            </div>
          )}

          <div className="relative z-10 flex h-[84%] flex-col justify-between px-6 py-4 text-right sm:px-9 sm:py-5">
            <div
              className={`flex items-center gap-3 ${
                placeTopCenter ? 'justify-center' : 'justify-start'
              }`}
            >
              {data.logoMark !== 'none' && !placeTopLeft && (
                <BrandLogoMark
                  mark={data.logoMark}
                  initial={logoInitial}
                  tone="light"
                  sizeClass={logoSize}
                />
              )}
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align={placeTopCenter ? 'center' : 'right'}
                tone="light"
              />
            </div>

            <div className="max-w-[70%] space-y-0.5">
              <p className="font-display text-[clamp(0.68rem,1.7vw,1.02rem)] font-bold leading-snug text-sky-50">
                {data.servicesLine1}
              </p>
              <p className="font-display text-[clamp(0.68rem,1.7vw,1.02rem)] font-bold leading-snug text-sky-300">
                {data.servicesLine2}
              </p>
            </div>

            <div className="space-y-0.5">
              <p className="font-display text-[clamp(0.65rem,1.55vw,0.95rem)] font-extrabold text-rose-400">
                {data.managerLabel}
              </p>
              <p className="font-display text-[clamp(0.95rem,2.6vw,1.6rem)] font-black leading-none text-white">
                <span className="ml-2 text-[clamp(0.64rem,1.4vw,0.9rem)] font-bold text-sky-200">
                  {data.deliveryLabel} :
                </span>
                <span className="tabular-nums" dir="ltr">
                  <span className="text-rose-400">{prefix}</span>
                  {rest}
                </span>
              </p>
            </div>
          </div>

          <div className="relative z-10 flex h-[16%] items-center justify-center border-t border-sky-400/45 bg-[#0b3a78]/95 px-4 text-center backdrop-blur-sm">
            <p className="font-display text-[clamp(0.58rem,1.55vw,0.95rem)] font-bold text-white whitespace-nowrap">
              {data.address}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 2. Upgraded Classic Aqua Template */
  if (template === 'classic') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} shadow-2xl shadow-sky-900/20 select-none`}
          style={{
            background:
              'radial-gradient(circle at 22% 20%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 38%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 42%), linear-gradient(135deg, #86cef0 0%, #ccecfb 52%, #6abfe8 100%)',
          }}
        >
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-[84%] grid-cols-12 items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
            <div className="col-span-8 flex h-full flex-col justify-between text-center">
              <div
                className={`flex items-center justify-center rounded-2xl bg-wash-deep px-3 py-2 shadow-lg shadow-sky-950/25 ring-2 ring-white/45 sm:px-5 sm:py-2.5 ${
                  placeTopCenter ? 'flex-col gap-1' : 'gap-2.5'
                }`}
              >
                {data.logoMark !== 'none' && (
                  <BrandLogoMark
                    mark={data.logoMark}
                    initial={logoInitial}
                    tone="light"
                    sizeClass={compactLogoSize}
                    className={placeTopLeft ? 'order-2' : ''}
                  />
                )}
                <TypographyLockup
                  businessName={data.businessName}
                  system={data.typographySystem}
                  fontId={data.brandFont}
                  scale={data.titleScale}
                  align="center"
                  tone="light"
                  compact
                />
              </div>

              <div className="space-y-0.5">
                <p className="font-display text-[clamp(0.6rem,1.55vw,0.96rem)] font-extrabold text-wash-navy">
                  {data.servicesLine1}
                </p>
                <p className="font-display text-[clamp(0.6rem,1.55vw,0.96rem)] font-extrabold text-wash-deep">
                  {data.servicesLine2}
                </p>
              </div>

              <div>
                <p className="font-display text-[clamp(0.62rem,1.55vw,0.94rem)] font-extrabold text-wash-red">
                  {data.managerLabel}
                </p>
                <p className="mt-0.5 font-display text-[clamp(0.8rem,2.2vw,1.4rem)] font-black text-wash-navy">
                  <span className="ml-1.5 text-[clamp(0.6rem,1.4vw,0.88rem)] text-wash-deep">
                    {data.deliveryLabel} :
                  </span>
                  <span className="tabular-nums" dir="ltr">
                    <span className="text-wash-red">{prefix}</span>
                    {rest}
                  </span>
                </p>
              </div>
            </div>

            <div className="col-span-4 flex h-full flex-col items-center justify-center gap-2 sm:gap-2.5">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border-2 border-white shadow-md">
                <img
                  src={STUDIO_IMAGES.car}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border-2 border-white shadow-md">
                <img
                  src={STUDIO_IMAGES.carpet}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="relative z-10 flex h-[16%] items-center justify-center bg-wash-deep px-4 text-center">
            <p className="font-display text-[clamp(0.58rem,1.55vw,0.95rem)] font-bold text-white whitespace-nowrap">
              {data.address}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 3. Luxury Navy & Foil Gold Template */
  if (template === 'navy') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-gradient-to-br from-[#061529] via-[#0a2540] to-[#040f1f] shadow-2xl shadow-slate-950/40 select-none`}
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-[#d4af37]/50 sm:inset-3" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-[13px] rounded-md border border-[#d4af37]/20 sm:inset-[16px]" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {data.logoMark !== 'none' && (placeTopLeft || data.logoPlacement === 'top_right') && (
            <div
              className={`pointer-events-none absolute top-4 z-20 sm:top-5 ${
                placeTopLeft ? 'left-4 sm:left-6' : 'right-4 sm:right-6'
              }`}
            >
              <BrandLogoMark mark={data.logoMark} initial={logoInitial} tone="gold" sizeClass={logoSize} />
            </div>
          )}

          <div className="relative z-10 flex h-[84%] flex-col items-center justify-between px-6 py-4 text-center sm:px-10 sm:py-5">
            <div className="flex flex-col items-center gap-1">
              {data.logoMark !== 'none' && !placeTopLeft && data.logoPlacement !== 'top_right' && (
                <BrandLogoMark
                  mark={data.logoMark}
                  initial={logoInitial}
                  tone="gold"
                  sizeClass={compactLogoSize}
                />
              )}
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="center"
                tone="gold"
              />
            </div>

            <div className="space-y-0.5">
              <p className="font-display text-[clamp(0.68rem,1.75vw,1.05rem)] font-bold text-sky-100">
                {data.servicesLine1}
              </p>
              <p className="font-display text-[clamp(0.68rem,1.75vw,1.05rem)] font-bold text-[#edd174]">
                {data.servicesLine2}
              </p>
            </div>

            <div>
              <p className="font-display text-[clamp(0.64rem,1.55vw,0.95rem)] font-bold text-[#edd174]">
                {data.managerLabel}
              </p>
              <p className="mt-0.5 font-display text-[clamp(0.95rem,2.6vw,1.6rem)] font-black text-white">
                <span className="ml-2 text-[clamp(0.64rem,1.4vw,0.9rem)] font-semibold text-sky-200">
                  {data.deliveryLabel} :
                </span>
                <span className="tabular-nums" dir="ltr">
                  <span className="text-[#edd174]">{prefix}</span>
                  {rest}
                </span>
              </p>
            </div>
          </div>

          <div className="relative z-10 flex h-[16%] items-center justify-center border-t border-[#d4af37]/45 bg-[#040e1d] px-4 text-center">
            <p className="font-display text-[clamp(0.58rem,1.55vw,0.93rem)] font-bold text-[#f4e2a1] whitespace-nowrap">
              {data.address}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 5. Espresso & Cream Minimal Café Template (CMYK) */
  if (template === 'espresso_cream') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#fdf6e9] shadow-2xl shadow-stone-900/20 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {/* Oversized geometric espresso circle anchored off left edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-[22%] top-1/2 h-[108%] w-[54%] -translate-y-1/2 rounded-full bg-[#2c1a12]"
          />
          {data.logoMark !== 'none' && (
            <div className="pointer-events-none absolute left-[5.5%] top-1/2 z-10 -translate-y-1/2">
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="gold"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-20 w-20 sm:h-24 sm:w-24'
                    : data.logoScale === 'sm'
                    ? 'h-12 w-12 sm:h-16 sm:w-16'
                    : 'h-16 w-16 sm:h-20 sm:w-20'
                }
              />
            </div>
          )}

          <div className="relative z-10 flex h-full w-[66%] flex-col justify-center gap-2 pr-7 pl-4 text-right sm:pr-11">
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.5rem,1.05vw,0.68rem)] font-bold tracking-[0.22em] text-[#7a5d4b] uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="right"
              tone="dark"
            />
            <p className="font-display text-[clamp(0.72rem,1.9vw,1.18rem)] font-extrabold text-[#2c1a12]">
              {data.servicesLine1}
            </p>
            <div className="mr-auto h-1 w-14 rounded-full bg-[#e85d26]" />
            <p className="font-display text-[clamp(0.62rem,1.5vw,0.92rem)] font-bold text-[#6e5241]">
              {data.managerLabel}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 6. Deep Teal & Sand Clinic Template (CMYK) */
  if (template === 'teal_clinic') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#fcfbf7] shadow-2xl shadow-slate-900/15 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {/* Left deep teal panel */}
          <div className="absolute inset-y-0 left-0 flex w-[28%] flex-col items-center justify-center gap-2.5 bg-[#164a58] px-2 text-center">
            {data.logoMark !== 'none' && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="light"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-16 w-16 sm:h-20 sm:w-20'
                    : data.logoScale === 'sm'
                    ? 'h-10 w-10 sm:h-12 sm:w-12'
                    : 'h-12 w-12 sm:h-16 sm:w-16'
                }
              />
            )}
            <p className="font-display text-[clamp(0.55rem,1.25vw,0.82rem)] font-bold text-white/95">
              {data.posterBadgeText}
            </p>
          </div>

          <div className="relative z-10 flex h-full w-[72%] flex-col justify-center gap-2 pr-7 pl-5 text-right sm:pr-11">
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="right"
              tone="dark"
            />
            <p className="font-display text-[clamp(0.66rem,1.65vw,1.02rem)] font-bold text-[#164a58]">
              {data.servicesLine1}
            </p>
            <div className="mr-auto my-0.5 h-1 w-16 rounded-full bg-[#c9a24b]" />
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.5rem,1.15vw,0.74rem)] font-bold tracking-[0.16em] text-[#b8923f] uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
            <p className="mt-1 font-display text-[clamp(0.58rem,1.35vw,0.84rem)] font-bold text-[#4a626b]">
              {data.address}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 7. Charcoal & Aqua Tech / Mobile Template (CMYK) */
  if (template === 'charcoal_aqua') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#1b2023] shadow-2xl shadow-slate-950/45 select-none`}
        >
          <div className="absolute inset-y-0 left-0 w-[6.5%] bg-[#3ec5e5]" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {data.logoMark !== 'none' && (
            <div className="pointer-events-none absolute left-[12.5%] top-1/2 z-10 -translate-y-1/2">
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="light"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-24 w-24 sm:h-32 sm:w-32'
                    : data.logoScale === 'sm'
                    ? 'h-16 w-16 sm:h-20 sm:w-20'
                    : 'h-20 w-20 sm:h-28 sm:w-28'
                }
              />
            </div>
          )}

          <div className="relative z-10 flex h-full w-[64%] flex-col justify-center gap-2 pr-7 pl-4 text-right sm:pr-11">
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="right"
              tone="light"
            />
            <p className="font-display text-[clamp(0.68rem,1.7vw,1.06rem)] font-bold text-[#3ec5e5]">
              {data.servicesLine1}
            </p>
            <div className="mr-auto my-0.5 h-1.5 w-14 rounded-full bg-[#3ec5e5]" />
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.5rem,1.1vw,0.72rem)] font-bold tracking-[0.2em] text-slate-300 uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
            <p className="font-display text-[clamp(0.6rem,1.45vw,0.9rem)] font-semibold text-slate-300">
              {data.managerLabel}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 8. Obsidian & Champagne Gold Luxury Template */
  if (template === 'obsidian_gold') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#111214] shadow-2xl shadow-black/50 select-none`}
        >
          <div className="pointer-events-none absolute inset-3 rounded-sm border border-[#d4af37]/45 sm:inset-4" aria-hidden="true" />
          <div className="absolute inset-y-0 right-0 w-2 bg-[#d4af37]" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 px-8 text-center">
            {data.logoMark !== 'none' && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="gold"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-14 w-14 sm:h-16 sm:w-16'
                    : data.logoScale === 'sm'
                    ? 'h-9 w-9 sm:h-11 sm:w-11'
                    : 'h-12 w-12 sm:h-14 sm:w-14'
                }
              />
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="center"
              tone="gold"
            />
            <div className="my-0.5 h-px w-24 bg-[#d4af37]/80" />
            <p className="font-display text-[clamp(0.64rem,1.6vw,1rem)] font-bold text-[#f7f4ed]">
              {data.servicesLine1}
            </p>
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="font-sans text-[clamp(0.48rem,1.05vw,0.68rem)] font-bold tracking-[0.22em] text-[#d4af37] uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* 9. Emerald & Ivory Luxury Boutique Template */
  if (template === 'emerald_ivory') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#fbf9f3] shadow-2xl shadow-emerald-950/20 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {/* Right deep emerald band */}
          <div className="absolute inset-y-0 right-0 flex w-[31%] flex-col items-center justify-center gap-2 bg-[#0d3b2e] px-2 text-center">
            <div className="pointer-events-none absolute inset-y-3 right-3 left-3 border border-[#c6a15b]/40" aria-hidden="true" />
            {data.logoMark !== 'none' && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="gold"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-16 w-16 sm:h-20 sm:w-20'
                    : data.logoScale === 'sm'
                    ? 'h-10 w-10 sm:h-12 sm:w-12'
                    : 'h-14 w-14 sm:h-16 sm:w-16'
                }
              />
            )}
            <p className="relative z-10 font-display text-[clamp(0.5rem,1.15vw,0.75rem)] font-bold text-[#e5cfa0]">
              {data.posterBadgeText}
            </p>
          </div>

          <div className="relative z-10 mr-[31%] flex h-full flex-col justify-center gap-2 px-6 text-right sm:px-9">
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.48rem,1.05vw,0.68rem)] font-bold tracking-[0.2em] text-[#a07f3f] uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="right"
              tone="dark"
            />
            <p className="font-display text-[clamp(0.66rem,1.65vw,1.04rem)] font-bold text-[#0d3b2e]">
              {data.servicesLine1}
            </p>
            <div className="mr-auto h-1 w-14 rounded-full bg-[#c6a15b]" />
            <p className="font-display text-[clamp(0.58rem,1.4vw,0.86rem)] font-semibold text-[#3f5951]">
              {data.managerLabel}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 10. Terracotta & Warm Sand Artisan Template */
  if (template === 'terracotta_sand') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#f7efe5] shadow-2xl shadow-orange-950/20 select-none`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[34%] bg-[#b84a2d]"
            style={{ clipPath: 'polygon(0 0, 100% 0, 74% 100%, 0 100%)' }}
          />
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          {data.logoMark !== 'none' && (
            <div className="pointer-events-none absolute left-[6.5%] top-1/2 z-10 -translate-y-1/2">
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="gold"
                sizeClass={
                  data.logoScale === 'lg'
                    ? 'h-16 w-16 sm:h-20 sm:w-20'
                    : data.logoScale === 'sm'
                    ? 'h-10 w-10 sm:h-12 sm:w-12'
                    : 'h-14 w-14 sm:h-16 sm:w-16'
                }
              />
            </div>
          )}

          <div className="relative z-10 flex h-full w-[68%] flex-col justify-center gap-2 pr-7 pl-3 text-right sm:pr-11">
            {data.servicesLine2 && (
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.48rem,1.05vw,0.68rem)] font-bold tracking-[0.2em] text-[#b84a2d] uppercase"
              >
                {data.servicesLine2}
              </p>
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="right"
              tone="dark"
            />
            <p className="font-display text-[clamp(0.68rem,1.75vw,1.08rem)] font-extrabold text-[#2b1e19]">
              {data.servicesLine1}
            </p>
            <div className="mr-auto h-1.5 w-14 rounded-full bg-[#b84a2d]" />
            <p className="font-display text-[clamp(0.58rem,1.4vw,0.86rem)] font-bold text-[#6d4f43]">
              {data.managerLabel}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 11. Crimson & Graphite High-Impact Template */
  if (template === 'crimson_graphite') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#1c1e22] shadow-2xl shadow-black/50 select-none`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[16%] bg-[#c81e2b]"
            style={{ clipPath: 'polygon(0 0, 100% 0, 62% 100%, 0 100%)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-[14.5%] w-1.5 bg-white/85"
            style={{ transform: 'skewX(-12deg)' }}
          />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 flex h-full w-[82%] flex-col justify-between py-5 pr-7 pl-5 text-right sm:py-6 sm:pr-11">
            <div className="flex items-center gap-3">
              {data.logoMark !== 'none' && (
                <BrandLogoMark
                  mark={data.logoMark}
                  initial={logoInitial}
                  tone="light"
                  sizeClass={compactLogoSize}
                />
              )}
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="light"
              />
            </div>

            <div className="space-y-1">
              <p className="font-display text-[clamp(0.68rem,1.75vw,1.08rem)] font-bold text-white">
                {data.servicesLine1}
              </p>
              <div className="h-1.5 w-16 rounded-full bg-[#c81e2b]" />
              {data.servicesLine2 && (
                <p
                  dir="ltr"
                  className="text-right font-sans text-[clamp(0.5rem,1.1vw,0.72rem)] font-bold tracking-[0.2em] text-rose-300 uppercase"
                >
                  {data.servicesLine2}
                </p>
              )}
            </div>

            <p className="font-display text-[clamp(0.86rem,2.3vw,1.42rem)] font-black text-white">
              <span className="ml-2 text-[clamp(0.58rem,1.35vw,0.84rem)] font-bold text-rose-400">
                {data.deliveryLabel} :
              </span>
              <span className="tabular-nums" dir="ltr">
                {data.phone}
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* 4. Modern Swiss White + Angled Real Photo Panel */
  return (
    <div className="relative mx-auto w-full max-w-[700px]">
      {showCropMarks && <CropMarks />}
      <div
        dir="rtl"
        className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} border border-wash-line bg-white shadow-xl shadow-slate-300/60 select-none`}
      >
        <div
          className="absolute inset-y-0 left-0 w-[38%]"
          style={{ clipPath: 'polygon(0 0, 82% 0, 100% 100%, 0 100%)' }}
        >
          <img
            src={STUDIO_IMAGES.heroWash}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-wash-deep/55 via-transparent to-transparent" />
        </div>

        <div className="absolute inset-y-0 right-0 w-2 bg-wash-deep" />
        <TextureOverlay texture={data.texture} isDark={false} />
        <FinishSheen finish={finishPreset} />
        <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

        {data.logoMark !== 'none' && placeTopLeft && (
          <div className="pointer-events-none absolute top-3.5 left-4 z-20 rounded-full bg-white/85 p-1 shadow-md sm:top-4 sm:left-5">
            <BrandLogoMark mark={data.logoMark} initial={logoInitial} tone="dark" sizeClass={logoSize} />
          </div>
        )}

        <div className="relative z-10 flex h-[84%] w-[65%] flex-col justify-between py-4 pr-6 pl-3 text-right sm:py-5 sm:pr-9 sm:pl-4">
          <div
            className={`flex items-center gap-2.5 ${
              placeTopCenter ? 'justify-center' : 'justify-start'
            }`}
          >
            {data.logoMark !== 'none' && !placeTopLeft && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone="dark"
                sizeClass={compactLogoSize}
              />
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align={placeTopCenter ? 'center' : 'right'}
              tone="dark"
            />
          </div>

          <div className="space-y-0.5">
            <p className="font-display text-[clamp(0.62rem,1.55vw,0.96rem)] font-extrabold text-wash-navy">
              {data.servicesLine1}
            </p>
            <p className="font-display text-[clamp(0.62rem,1.55vw,0.96rem)] font-extrabold text-wash-sky">
              {data.servicesLine2}
            </p>
          </div>

          <div>
            <p className="font-display text-[clamp(0.64rem,1.5vw,0.94rem)] font-extrabold text-wash-red">
              {data.managerLabel}
            </p>
            <p className="mt-0.5 font-display text-[clamp(0.9rem,2.45vw,1.5rem)] font-black text-wash-navy">
              <span className="tabular-nums" dir="ltr">
                <span className="text-wash-red">{prefix}</span>
                {rest}
              </span>
            </p>
          </div>
        </div>

        <div className="relative z-10 flex h-[16%] items-center justify-center bg-wash-deep px-4 text-center">
          <p className="font-display text-[clamp(0.58rem,1.55vw,0.95rem)] font-bold text-white whitespace-nowrap">
            {data.address}
          </p>
        </div>
      </div>
    </div>
  );
}

export function BusinessCardBack({
  data,
  template,
  sizePreset,
  showQr = true,
  showCropMarks = false,
  showSafeZoneGuide = false,
  includeBleed3mm = true,
  finishPreset = 'matte',
  roundedCorners = false,
}: CardProps) {
  const { prefix, rest } = splitPhone(data.phone);
  const isDark =
    template === 'navy' ||
    template === 'photo_dark' ||
    template === 'charcoal_aqua' ||
    template === 'espresso_cream' ||
    template === 'obsidian_gold' ||
    template === 'crimson_graphite';
  const isGold = template === 'navy' || template === 'obsidian_gold';
  const waLink = buildWhatsAppLink(data.phone);
  const aspectClass =
    sizePreset === 'iso_85x55'
      ? 'aspect-[85/55]'
      : sizePreset === 'eg_90x60'
      ? 'aspect-[90/60]'
      : 'aspect-[90/50]';
  const radiusClass = roundedCorners ? 'rounded-2xl' : 'rounded-md';

  /* Minimal Back: Obsidian & Gold */
  if (template === 'obsidian_gold') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#111214] shadow-2xl shadow-black/50 select-none`}
        >
          <div className="pointer-events-none absolute inset-3 rounded-sm border border-[#d4af37]/45 sm:inset-4" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-full grid-cols-12 items-center gap-4 px-8 sm:px-12">
            <div className="col-span-8 flex flex-col justify-center gap-1.5 text-right">
              <p className="font-display text-[clamp(0.56rem,1.25vw,0.8rem)] font-bold text-[#d4af37]">
                {data.managerLabel}
              </p>
              <p className="font-display text-[clamp(0.95rem,2.4vw,1.45rem)] font-black text-white">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <div className="my-0.5 h-px w-16 bg-[#d4af37]/75" />
              <p className="font-display text-[clamp(0.6rem,1.4vw,0.88rem)] font-medium text-[#e5e0d4]">
                {data.address}
              </p>
              <p dir="ltr" className="text-right font-sans text-[clamp(0.52rem,1.15vw,0.74rem)] text-[#b8a261]">
                {data.tagline}
              </p>
            </div>
            <div className="col-span-4 flex flex-col items-center justify-center gap-2">
              {showQr ? (
                <div className="rounded-lg border border-[#d4af37]/60 bg-white p-1.5">
                  <QrCodeImg value={waLink} size={200} darkColor="#111214" className="h-14 w-14 sm:h-20 sm:w-20" />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark mark={data.logoMark} initial={resolveLogoInitial(data)} tone="gold" sizeClass="h-14 w-14 sm:h-20 sm:w-20" />
                )
              )}
              <span className="font-display text-[clamp(0.54rem,1.15vw,0.74rem)] font-bold text-[#d4af37]">
                {data.deliveryLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Emerald & Ivory */
  if (template === 'emerald_ivory') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#fbf9f3] shadow-2xl shadow-emerald-950/20 select-none`}
        >
          <div className="absolute inset-x-0 top-0 h-2 bg-[#0d3b2e]" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-[81%] grid-cols-12 items-center gap-4 px-7 pt-4 sm:px-11">
            <div className="col-span-8 space-y-1.5 text-right">
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="dark"
                compact
              />
              <div className="h-0.5 w-14 bg-[#c6a15b]" />
              <p className="font-display text-[clamp(0.9rem,2.3vw,1.38rem)] font-black text-[#0d3b2e]">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <p className="font-display text-[clamp(0.6rem,1.4vw,0.88rem)] font-semibold text-[#3f5951]">
                {data.address}
              </p>
            </div>
            <div className="col-span-4 flex flex-col items-center justify-center gap-2">
              {showQr ? (
                <div className="rounded-lg border border-[#c6a15b]/60 bg-white p-1.5 shadow-sm">
                  <QrCodeImg value={waLink} size={200} darkColor="#0d3b2e" className="h-14 w-14 sm:h-20 sm:w-20" />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark mark={data.logoMark} initial={resolveLogoInitial(data)} tone="dark" sizeClass="h-14 w-14 sm:h-20 sm:w-20" />
                )
              )}
              <span className="font-display text-[clamp(0.54rem,1.15vw,0.74rem)] font-bold text-[#a07f3f]">
                {data.deliveryLabel}
              </span>
            </div>
          </div>

          <div className="relative z-10 flex h-[19%] items-center justify-between bg-[#0d3b2e] px-7 text-white sm:px-11">
            <span dir="ltr" className="font-sans text-[clamp(0.54rem,1.2vw,0.78rem)] font-semibold text-[#e5cfa0]">
              {data.tagline}
            </span>
            <span className="font-display text-[clamp(0.54rem,1.2vw,0.78rem)] font-bold text-white/95">
              {data.managerLabel}
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Terracotta & Sand */
  if (template === 'terracotta_sand') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#b84a2d] shadow-2xl shadow-orange-950/35 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-full grid-cols-12 items-center gap-4 px-7 sm:px-11">
            <div className="col-span-7 space-y-1.5 text-right">
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="light"
                compact
              />
              <div className="h-1 w-14 rounded-full bg-[#f7efe5]" />
              <p className="font-display text-[clamp(0.9rem,2.3vw,1.38rem)] font-black text-white">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <p className="font-display text-[clamp(0.6rem,1.4vw,0.88rem)] font-semibold text-[#f7efe5]">
                {data.address}
              </p>
              <p dir="ltr" className="text-right font-sans text-[clamp(0.54rem,1.15vw,0.76rem)] text-[#f5d0c5]">
                {data.tagline}
              </p>
            </div>
            <div className="col-span-5 flex flex-col items-center justify-center gap-2">
              {showQr ? (
                <div className="rounded-xl bg-[#f7efe5] p-2 shadow-lg">
                  <QrCodeImg value={waLink} size={200} darkColor="#8c331c" className="h-14 w-14 sm:h-20 sm:w-20" />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark mark={data.logoMark} initial={resolveLogoInitial(data)} tone="gold" sizeClass="h-16 w-16 sm:h-24 sm:w-24" />
                )
              )}
              <span className="font-display text-[clamp(0.56rem,1.2vw,0.8rem)] font-bold text-[#f7efe5]">
                {data.deliveryLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Crimson & Graphite */
  if (template === 'crimson_graphite') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#1c1e22] shadow-2xl shadow-black/50 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-[82%] grid-cols-12 items-center gap-4 px-7 sm:px-11">
            <div className="col-span-7 space-y-1.5 text-right">
              <p className="font-display text-[clamp(0.58rem,1.3vw,0.84rem)] font-bold text-rose-400">
                {data.managerLabel}
              </p>
              <p className="font-display text-[clamp(0.95rem,2.4vw,1.45rem)] font-black text-white">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <div className="h-1 w-14 rounded-full bg-[#c81e2b]" />
              <p className="font-display text-[clamp(0.6rem,1.4vw,0.88rem)] font-medium text-slate-200">
                {data.address}
              </p>
            </div>
            <div className="col-span-5 flex flex-col items-center justify-center gap-2">
              {showQr ? (
                <div className="rounded-xl bg-white p-1.5 shadow-lg">
                  <QrCodeImg value={waLink} size={200} darkColor="#1c1e22" className="h-14 w-14 sm:h-20 sm:w-20" />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark mark={data.logoMark} initial={resolveLogoInitial(data)} tone="light" sizeClass="h-16 w-16 sm:h-24 sm:w-24" />
                )
              )}
              <span className="font-display text-[clamp(0.54rem,1.15vw,0.78rem)] font-bold text-rose-400">
                {data.deliveryLabel}
              </span>
            </div>
          </div>

          <div className="relative z-10 flex h-[18%] items-center justify-between bg-[#c81e2b] px-7 text-white sm:px-11">
            <span dir="ltr" className="font-sans text-[clamp(0.54rem,1.2vw,0.78rem)] font-bold tracking-[0.12em]">
              {data.tagline}
            </span>
            <span className="font-display text-[clamp(0.56rem,1.25vw,0.8rem)] font-black">
              {data.businessName}
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Espresso & Cream (CMYK) */
  if (template === 'espresso_cream') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#2c1a12] shadow-2xl shadow-stone-950/35 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-full grid-cols-12 items-center gap-4 px-7 py-6 sm:px-11">
            <div className="col-span-7 flex flex-col justify-center gap-2 text-right">
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="light"
                compact
              />
              <div className="h-1 w-14 rounded-full bg-[#e85d26]" />
              <p className="font-display text-[clamp(0.9rem,2.3vw,1.38rem)] font-black text-[#fdf6e9]">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <p className="font-display text-[clamp(0.62rem,1.45vw,0.92rem)] font-medium text-[#e9dccc]">
                {data.address}
              </p>
              <p
                dir="ltr"
                className="text-right font-sans text-[clamp(0.56rem,1.2vw,0.78rem)] font-medium text-[#bca391]"
              >
                {data.tagline}
              </p>
            </div>

            <div className="col-span-5 flex flex-col items-center justify-center gap-3">
              {showQr ? (
                <div className="rounded-xl bg-[#fdf6e9] p-2 shadow-lg">
                  <QrCodeImg
                    value={waLink}
                    size={220}
                    darkColor="#2c1a12"
                    className="h-16 w-16 sm:h-24 sm:w-24"
                  />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark
                    mark={data.logoMark}
                    initial={resolveLogoInitial(data)}
                    tone="gold"
                    sizeClass="h-16 w-16 sm:h-24 sm:w-24"
                  />
                )
              )}
              <span className="font-sans text-[clamp(0.5rem,1vw,0.68rem)] font-bold tracking-[0.2em] text-[#d6beaa] uppercase">
                {data.deliveryLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Deep Teal & Sand Clinic (CMYK) */
  if (template === 'teal_clinic') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#fcfbf7] shadow-2xl shadow-slate-900/15 select-none`}
        >
          <div className="absolute inset-x-0 top-0 h-2.5 bg-[#164a58]" aria-hidden="true" />
          <TextureOverlay texture={data.texture} isDark={false} />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 flex h-[81%] items-center justify-between gap-6 px-7 pt-5 sm:px-11">
            <div className="space-y-2.5 text-right">
              <div>
                <p className="font-display text-[clamp(0.54rem,1.2vw,0.75rem)] font-bold text-[#c9a24b]">
                  الهاتف
                </p>
                <p className="font-display text-[clamp(0.9rem,2.3vw,1.38rem)] font-black text-[#1a2e38]">
                  <span className="tabular-nums" dir="ltr">
                    {data.phone}
                  </span>
                </p>
              </div>
              <div>
                <p className="font-display text-[clamp(0.54rem,1.2vw,0.75rem)] font-bold text-[#c9a24b]">
                  العنوان
                </p>
                <p className="max-w-[260px] font-display text-[clamp(0.62rem,1.45vw,0.92rem)] font-bold text-[#1a2e38]">
                  {data.address}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start justify-center gap-2 text-right">
              <div>
                <p className="font-display text-[clamp(0.54rem,1.2vw,0.75rem)] font-bold text-[#c9a24b]">
                  المواعيد
                </p>
                <p className="max-w-[200px] font-display text-[clamp(0.62rem,1.4vw,0.88rem)] font-bold text-[#1a2e38]">
                  {data.managerLabel}
                </p>
              </div>
              {showQr && (
                <div className="rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
                  <QrCodeImg
                    value={waLink}
                    size={180}
                    darkColor="#164a58"
                    className="h-12 w-12 sm:h-16 sm:w-16"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="relative z-10 flex h-[19%] items-center justify-between bg-[#164a58] px-7 text-white sm:px-11">
            <span dir="ltr" className="font-sans text-[clamp(0.54rem,1.2vw,0.78rem)] font-semibold text-white/95">
              {data.tagline}
            </span>
            <span className="font-display text-[clamp(0.56rem,1.25vw,0.8rem)] font-bold text-[#edd174]">
              {data.businessName}
            </span>
          </div>
        </div>
      </div>
    );
  }

  /* Minimal Back: Charcoal & Aqua Mobile Tech (CMYK) */
  if (template === 'charcoal_aqua') {
    return (
      <div className="relative mx-auto w-full max-w-[700px]">
        {showCropMarks && <CropMarks />}
        <div
          dir="rtl"
          className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} bg-[#1b2023] shadow-2xl shadow-slate-950/45 select-none`}
        >
          <TextureOverlay texture={data.texture} isDark />
          <FinishSheen finish={finishPreset} />
          <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

          <div className="relative z-10 grid h-[82%] grid-cols-12 items-center gap-4 px-7 sm:px-11">
            <div className="col-span-7 flex flex-col justify-center gap-1.5 text-right">
              <TypographyLockup
                businessName={data.businessName}
                system={data.typographySystem}
                fontId={data.brandFont}
                scale={data.titleScale}
                align="right"
                tone="light"
                compact
              />
              <div className="h-1 w-14 rounded-full bg-[#3ec5e5]" />
              <p className="font-display text-[clamp(0.9rem,2.3vw,1.38rem)] font-black text-white">
                <span className="tabular-nums" dir="ltr">
                  {data.phone}
                </span>
              </p>
              <p className="font-display text-[clamp(0.6rem,1.4vw,0.88rem)] font-medium text-slate-300">
                {data.address}
              </p>
            </div>

            <div className="col-span-5 flex flex-col items-center justify-center gap-2 text-center">
              {showQr ? (
                <div className="rounded-xl bg-white p-1.5 shadow-lg">
                  <QrCodeImg
                    value={waLink}
                    size={200}
                    darkColor="#1b2023"
                    className="h-14 w-14 sm:h-20 sm:w-20"
                  />
                </div>
              ) : (
                data.logoMark !== 'none' && (
                  <BrandLogoMark
                    mark={data.logoMark}
                    initial={resolveLogoInitial(data)}
                    tone="light"
                    sizeClass="h-14 w-14 sm:h-20 sm:w-20"
                  />
                )
              )}
              <span className="font-display text-[clamp(0.56rem,1.25vw,0.8rem)] font-bold text-[#3ec5e5]">
                {data.deliveryLabel}
              </span>
            </div>
          </div>

          <div className="relative z-10 flex h-[18%] items-center justify-center bg-[#3ec5e5] px-5 text-center">
            <p dir="ltr" className="font-sans text-[clamp(0.56rem,1.3vw,0.82rem)] font-extrabold tracking-[0.14em] text-[#0f172a] uppercase">
              {data.tagline}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto w-full max-w-[700px]">
      {showCropMarks && <CropMarks />}
      <div
        dir="rtl"
        className={`relative ${aspectClass} w-full overflow-hidden ${radiusClass} shadow-2xl select-none ${
          template === 'photo_dark'
            ? 'bg-gradient-to-br from-[#06182c] via-[#0b3a78] to-[#051529] shadow-slate-950/40'
            : template === 'navy'
            ? 'bg-gradient-to-br from-[#061529] via-[#0a2540] to-[#040f1f] shadow-slate-950/40'
            : template === 'classic'
            ? 'shadow-sky-900/20'
            : 'border border-wash-line bg-white shadow-slate-300/60'
        }`}
        style={
          template === 'classic'
            ? {
                background:
                  'linear-gradient(135deg, #8ed3f4 0%, #cdebfb 55%, #75c3ea 100%)',
              }
            : undefined
        }
      >
        {isGold && (
          <div
            className="pointer-events-none absolute inset-2.5 rounded-lg border border-[#d4af37]/45 sm:inset-3"
            aria-hidden="true"
          />
        )}
        <TextureOverlay texture={data.texture} isDark={isDark} />
        <FinishSheen finish={finishPreset} />
        <PrintGuides showSafeZone={showSafeZoneGuide} includeBleed={includeBleed3mm} />

        <div className="relative z-10 flex h-[84%] flex-col justify-between px-5 py-3.5 sm:px-8 sm:py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="text-right">
              <div className="flex items-center gap-2.5">
                {data.logoMark !== 'none' && (
                  <BrandLogoMark
                    mark={data.logoMark}
                    initial={resolveLogoInitial(data)}
                    tone={isGold ? 'gold' : isDark ? 'light' : 'dark'}
                    sizeClass={
                      data.logoScale === 'lg'
                        ? 'h-10 w-10 sm:h-12 sm:w-12'
                        : data.logoScale === 'sm'
                        ? 'h-7 w-7 sm:h-8 sm:w-8'
                        : 'h-8 w-8 sm:h-10 sm:w-10'
                    }
                  />
                )}
                <TypographyLockup
                  businessName={data.businessName}
                  system={data.typographySystem}
                  fontId={data.brandFont}
                  scale={data.titleScale}
                  align="right"
                  tone={isGold ? 'gold' : isDark ? 'light' : 'dark'}
                  compact
                />
              </div>
              <p
                className={`mt-1 text-[clamp(0.6rem,1.35vw,0.85rem)] font-bold ${
                  isGold ? 'text-sky-100' : isDark ? 'text-sky-200' : 'text-slate-600'
                }`}
              >
                {data.tagline}
              </p>
              <p
                className={`mt-1 font-display text-[clamp(0.88rem,2.2vw,1.35rem)] font-black ${
                  isDark ? 'text-white' : 'text-wash-navy'
                }`}
              >
                <span className="tabular-nums" dir="ltr">
                  <span className={isGold ? 'text-[#edd174]' : isDark ? 'text-rose-400' : 'text-wash-red'}>
                    {prefix}
                  </span>
                  {rest}
                </span>
              </p>
            </div>

            {showQr && (
              <div className="flex shrink-0 flex-col items-center">
                <div className="rounded-xl border border-wash-line bg-white p-1.5 shadow-md">
                  <QrCodeImg
                    value={waLink}
                    size={240}
                    darkColor="#0b3a78"
                    className="h-14 w-14 sm:h-24 sm:w-24"
                  />
                </div>
                <span
                  className={`mt-1 text-[clamp(0.5rem,1vw,0.68rem)] font-bold whitespace-nowrap ${
                    isDark ? 'text-sky-100' : 'text-wash-navy'
                  }`}
                >
                  امسح للتواصل واتساب
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
            {SERVICE_THUMBS.map((item) => (
              <div key={item.label} className="text-center">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-white/80 shadow-sm">
                  <img
                    src={item.src}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <span
                  className={`mt-1 inline-flex items-center justify-center gap-1 font-display text-[clamp(0.52rem,1.1vw,0.72rem)] font-bold ${
                    isDark ? 'text-sky-50' : 'text-wash-navy'
                  }`}
                >
                  <VectorServiceIcon
                    kind={item.icon}
                    className={`h-3 w-3 ${isGold ? 'text-[#edd174]' : isDark ? 'text-sky-300' : 'text-wash-deep'}`}
                  />
                  <span>{item.label}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`relative z-10 flex h-[16%] items-center justify-center px-4 text-center ${
            isGold
              ? 'border-t border-[#d4af37]/45 bg-[#040e1d] text-[#f4e2a1]'
              : 'bg-wash-deep text-white'
          }`}
        >
          <p className="font-display text-[clamp(0.58rem,1.55vw,0.95rem)] font-bold whitespace-nowrap">
            {data.address}
          </p>
        </div>
      </div>
    </div>
  );
}
