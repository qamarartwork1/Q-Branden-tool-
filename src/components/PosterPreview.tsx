import type { ReactNode } from 'react';
import {
  CUTOUT_IMAGES,
  STUDIO_IMAGES,
  buildWhatsAppLink,
  resolveLogoInitial,
  splitBrandTitle,
  splitPhone,
  type CardTemplateId,
  type DesignData,
  type PosterFormat,
  type PosterLayoutId,
} from '../types/card';
import { QrCodeImg } from './QrCodeImg';
import { TypographyLockup } from './TypographyLockup';
import { BrandLogoMark, VectorServiceIcon } from './BrandLogoMark';
import { TextureOverlay } from './TextureOverlay';

interface PosterPreviewProps {
  data: DesignData;
  template: CardTemplateId;
  format: PosterFormat;
  layout: PosterLayoutId;
  showQr?: boolean;
}

const POSTER_SERVICES: Array<{
  label: string;
  sub: string;
  src: string;
  icon: 'carpet' | 'blanket' | 'car' | 'scooter';
}> = [
  { label: 'غسيل السجاد', sub: 'ماكينات دوّارة وتعقيم عميق', src: STUDIO_IMAGES.carpet, icon: 'carpet' },
  { label: 'غسيل البطاطين', sub: 'نظافة وتعطير وتغليف فاخر', src: STUDIO_IMAGES.blanket, icon: 'blanket' },
  { label: 'غسيل السيارات', sub: 'فوم خارجي وتنظيف داخلي', src: STUDIO_IMAGES.car, icon: 'car' },
  { label: 'الاسكوتر والموتوسيكلات', sub: 'غسيل آمن ولمعان فوري', src: STUDIO_IMAGES.scooter, icon: 'scooter' },
];

export function PosterPreview({
  data,
  template,
  format,
  layout,
  showQr = true,
}: PosterPreviewProps) {
  const { prefix, rest } = splitPhone(data.phone);
  const isDark =
    template === 'photo_dark' ||
    template === 'navy' ||
    template === 'charcoal_aqua' ||
    template === 'obsidian_gold' ||
    template === 'crimson_graphite';
  const isGold = template === 'navy' || template === 'obsidian_gold';
  const isSquare = format === 'square';
  const waLink = buildWhatsAppLink(data.phone);
  const logoInitial = resolveLogoInitial(data);
  const logoSizeClass =
    data.logoScale === 'lg'
      ? 'h-12 w-12 sm:h-14 sm:w-14'
      : data.logoScale === 'sm'
      ? 'h-8 w-8 sm:h-9 sm:w-9'
      : 'h-10 w-10 sm:h-11 sm:w-11';
  const posterLogoPos =
    data.logoPlacement === 'top_left'
      ? 'left-4 top-4'
      : data.logoPlacement === 'top_right'
      ? 'right-4 top-4'
      : '';

  const aspectClass =
    format === 'a5'
      ? 'aspect-[148/210] max-w-[460px]'
      : format === 'a4'
      ? 'aspect-[210/297] max-w-[490px]'
      : format === 'square'
      ? 'aspect-square max-w-[580px]'
      : 'aspect-[4/5] max-w-[520px]';

  const canvasBg =
    template === 'photo_dark'
      ? 'bg-[#06182c]'
      : template === 'navy'
      ? 'bg-[#061529]'
      : template === 'obsidian_gold'
      ? 'bg-[#111214]'
      : template === 'crimson_graphite'
      ? 'bg-[#1c1e22]'
      : template === 'emerald_ivory'
      ? 'bg-[#fbf9f3] border border-[#d6e0db]'
      : template === 'terracotta_sand'
      ? 'bg-[#f7efe5] border border-[#e3cec0]'
      : template === 'charcoal_aqua'
      ? 'bg-[#1b2023]'
      : template === 'espresso_cream'
      ? 'bg-[#fdf6e9] border border-[#e6d6c3]'
      : template === 'teal_clinic'
      ? 'bg-[#fcfbf7] border border-[#d6e4e8]'
      : template === 'classic'
      ? 'bg-gradient-to-b from-[#0b3a78] via-[#d7f0fc] to-[#b5e4fa]'
      : 'bg-white border border-wash-line';

  /* LAYOUT 00: Master Layered Studio Collage Poster (11 Real Transparent RGBA Cutouts!) */
  if (layout === 'studio_collage') {
    const isSq = format === 'square';
    const collageServices: Array<{ label: string; src: string; scaleClass?: string }> = [
      { label: 'غسيل الكراسي', src: CUTOUT_IMAGES.seats, scaleClass: 'scale-110' },
      { label: 'الموتوسيكلات', src: CUTOUT_IMAGES.motorcycle, scaleClass: 'scale-115' },
      { label: 'البطاطين', src: CUTOUT_IMAGES.blankets, scaleClass: 'scale-105' },
      { label: 'غسيل السجاد', src: CUTOUT_IMAGES.carpet, scaleClass: 'scale-110' },
      { label: 'تعقيم بالماكينة', src: CUTOUT_IMAGES.machine, scaleClass: 'scale-110' },
    ];

    return (
      <div
        dir="rtl"
        className={`relative mx-auto flex w-full flex-col overflow-hidden rounded-2xl shadow-2xl select-none ${aspectClass}`}
        style={{
          background:
            'radial-gradient(circle at 52% 41%, #0d62c9 0%, #07397d 34%, #031938 68%, #020c1e 100%)',
        }}
      >
        {/* Subtle volumetric studio light beams */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'conic-gradient(from 195deg at 52% 18%, rgba(56,189,248,0.16) 0deg, transparent 22deg, rgba(125,211,252,0.10) 40deg, transparent 62deg, transparent 360deg)',
          }}
        />
        {/* Glowing wet floor reflection ellipse under car */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[12%] right-[4%] top-[48%] h-[14%] rounded-full opacity-55 blur-xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(56,189,248,0.75) 0%, rgba(2,132,199,0.22) 55%, transparent 80%)',
          }}
        />

        <TextureOverlay texture={data.texture} isDark />

        {/* TOP WATER CROWN SPLASH behind BMW hero */}
        <img
          src={CUTOUT_IMAGES.crownSplash}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 object-contain opacity-90 drop-shadow-[0_0_24px_rgba(56,189,248,0.45)] ${
            isSq ? 'top-[14%] w-[94%]' : 'top-[19%] w-[108%]'
          }`}
        />

        {/* ACTION SPRAY GUN mist accent flanking right edge */}
        <img
          src={CUTOUT_IMAGES.sprayGun}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="pointer-events-none absolute -right-[8%] top-[23%] z-10 w-[40%] -rotate-6 object-contain opacity-85 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
        />

        {/* TOP HEADER: Brand Emblem Drop Cutout + Typography Lockup + Yellow Brush Ribbon */}
        <div
          className={`relative z-20 flex flex-col items-center px-3 text-center ${
            isSq ? 'pt-2.5' : 'pt-3.5 sm:pt-4'
          }`}
        >
          <div className="flex w-full items-center justify-center gap-2">
            {/* Iconic Water-Drop Car Wash Emblem (real transparent cutout!) */}
            <img
              src={CUTOUT_IMAGES.emblemDrop}
              alt="شعار المغسلة"
              referrerPolicy="no-referrer"
              className={`shrink-0 object-contain drop-shadow-[0_4px_16px_rgba(56,189,248,0.7)] ${
                isSq ? 'h-12 w-12' : 'h-14 w-14 sm:h-16 sm:w-16'
              }`}
            />
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="center"
              tone={isGold ? 'gold' : 'light'}
              compact={isSq}
            />
          </div>

          <div
            aria-hidden="true"
            className="mt-1 h-[3px] w-[58%] rounded-full bg-gradient-to-l from-[#d91e2b] via-[#38bdf8] to-[#0284c7]"
          />

          {data.tagline && (
            <div
              className="mt-1.5 inline-block -rotate-1 rounded-sm bg-[#ffd028] px-5 py-0.5 shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
              style={{
                clipPath: 'polygon(2% 6%, 98% 0%, 100% 90%, 0% 100%)',
              }}
            >
              <p className="font-display text-[clamp(0.64rem,1.85vw,0.92rem)] font-black text-[#06182c]">
                {data.tagline}
              </p>
            </div>
          )}
        </div>

        {/* HERO STAGE: BMW Foaming Cutout + Technician Aiming Pressure Washer */}
        <div className={`relative z-10 w-full ${isSq ? 'h-[34%]' : 'h-[36%]'} mt-1`}>
          {/* Contact floor shadow under car */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6%] left-[20%] right-[4%] h-[11%] rounded-full bg-black/75 blur-md"
          />
          {/* Foaming BMW Hero Cutout */}
          <img
            src={CUTOUT_IMAGES.bmwFoam}
            alt="غسيل سيارات بالفوم"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute bottom-[4%] right-[1%] z-10 w-[78%] object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.72)]"
          />
          {/* Technician with Pressure Washer on Left Flank */}
          <img
            src={CUTOUT_IMAGES.technician}
            alt="فني غسيل محترف"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute bottom-[2%] left-[1%] z-20 h-[96%] w-auto max-w-[44%] object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.7)]"
          />
        </div>

        {/* DYNAMIC BLUE WATER WAVE DIVIDER spanning full width */}
        <div className="pointer-events-none relative z-20 -mt-[12%] h-[11%] w-full">
          <img
            src={CUTOUT_IMAGES.waveSplash}
            alt=""
            referrerPolicy="no-referrer"
            aria-hidden="true"
            className="h-full w-full scale-x-110 object-cover object-center opacity-95 drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]"
          />
        </div>

        {/* 5 FLOATING REAL-CUTOUT SERVICE SHOWCASE PEDESTALS */}
        <div className={`relative z-30 -mt-1 px-2.5 sm:px-3 ${isSq ? 'pb-1.5' : 'pb-2'}`}>
          <div className="grid grid-cols-5 gap-1.5">
            {collageServices.map((svc) => (
              <div
                key={svc.label}
                className="flex flex-col items-center rounded-xl border border-[#38bdf8]/65 bg-gradient-to-b from-[#072e63]/92 to-[#031530]/96 p-1 pt-1.5 text-center shadow-[0_0_16px_rgba(56,189,248,0.28)] backdrop-blur-sm"
              >
                <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-visible">
                  <img
                    src={svc.src}
                    alt={svc.label}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-contain drop-shadow-[0_5px_8px_rgba(0,0,0,0.65)] ${svc.scaleClass ?? ''}`}
                  />
                </div>
                <span className="mt-1 font-display text-[clamp(0.46rem,1.2vw,0.64rem)] font-black leading-tight text-white whitespace-nowrap">
                  {svc.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Spacer push CTA cleanly to bottom */}
        <div className="flex-1" />

        {/* LOWER CTA ZONE: Red Brush Manager Bar + Glowing Phone Pill + QR Card */}
        <div className={`relative z-30 px-3.5 sm:px-4 ${isSq ? 'pb-1.5' : 'pb-2'}`}>
          <div className="flex flex-col items-center gap-1.5">
            {data.managerLabel && (
              <div
                className="inline-block -rotate-1 rounded-sm bg-[#d91e2b] px-5 py-0.5 shadow-lg"
                style={{
                  clipPath: 'polygon(1% 8%, 99% 0%, 98% 92%, 0% 100%)',
                }}
              >
                <p className="font-display text-[clamp(0.6rem,1.5vw,0.82rem)] font-black text-white">
                  {data.managerLabel}
                </p>
              </div>
            )}

            <div className="flex w-full max-w-[390px] items-center justify-center gap-2 rounded-full border-2 border-[#38bdf8] bg-[#041d42]/95 px-3.5 py-1.5 shadow-[0_0_24px_rgba(56,189,248,0.55)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#38bdf8]/70 bg-gradient-to-br from-sky-400 to-blue-800 text-white sm:h-8 sm:w-8">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
                </svg>
              </span>
              <span
                dir="ltr"
                className="font-display text-[clamp(1.18rem,3.5vw,1.88rem)] font-black tracking-wide text-white tabular-nums leading-none"
              >
                <span className="text-[#ffd028]">{prefix}</span>
                {rest}
              </span>
            </div>
          </div>

          {showQr && (
            <div className="mt-1.5 flex items-center justify-between gap-2" dir="ltr">
              <div className="flex items-center gap-2 rounded-xl border border-[#38bdf8]/50 bg-[#031630]/92 p-1.5 backdrop-blur-sm">
                <div className="rounded-lg bg-white p-1 shadow-md">
                  <QrCodeImg
                    value={waLink}
                    size={180}
                    darkColor="#06182c"
                    className={isSq ? 'h-10 w-10' : 'h-12 w-12 sm:h-14 sm:w-14'}
                  />
                </div>
                <div className="flex flex-col items-start pr-1 text-right" dir="rtl">
                  <svg
                    viewBox="0 0 28 16"
                    className="h-3 w-5 text-[#ffd028] -scale-x-100"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 12 C8 2, 18 2, 24 9" />
                    <path d="M20 9 H24 V5" />
                  </svg>
                  <p className="font-display text-[10px] font-black leading-tight text-[#ffd028]">
                    امسح للتواصل
                  </p>
                  <p className="font-display text-[9px] font-bold leading-tight text-sky-100">
                    والاستفسار واتساب
                  </p>
                </div>
              </div>

              {/* Clean mini emblem badge on bottom-right for balanced composition */}
              <div className="flex items-center gap-1.5 pr-1" dir="rtl">
                <img
                  src={CUTOUT_IMAGES.emblemDrop}
                  alt=""
                  referrerPolicy="no-referrer"
                  aria-hidden="true"
                  className="h-11 w-11 object-contain opacity-95 drop-shadow-[0_4px_12px_rgba(56,189,248,0.55)]"
                />
                <div className="text-right leading-tight">
                  <p className="font-display text-[10px] font-black text-[#ffd028]">
                    {data.deliveryLabel || 'استلام وتوصيل'}
                  </p>
                  <p className="font-display text-[9px] font-bold text-sky-100/90">
                    أعلى جودة ولمعان
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rounded Deep Navy Address Bar with Gold Border */}
        <div className="relative z-30 px-3 pb-2">
          <div className="flex items-center justify-center gap-1.5 rounded-full border border-[#ffd028]/80 bg-[#03152e]/97 px-3.5 py-1.5 text-center shadow-lg">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-[#ffd028]" aria-hidden="true">
              <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5Z" />
            </svg>
            <p className="font-display text-[clamp(0.54rem,1.4vw,0.76rem)] font-extrabold text-white truncate">
              {data.address}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* LAYOUT 0A: Final Approved Reference A5 Poster (Matched 1:1 with Spelling Fixed!) */
  if (layout === 'splash_icons') {
    const isSq = format === 'square';
    const { kicker, main } = splitBrandTitle(data.businessName);
    const iconItems: Array<{ label: string; icon: ReactNode }> = [
      {
        label: 'لغسيل السيارات',
        icon: (
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] fill-white" aria-hidden="true">
            <path d="M5 11l1.5-4.5h11L19 11M6.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18.92 6.01A1.49 1.49 0 0 0 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8l-2.08-5.99Z" />
          </svg>
        ),
      },
      {
        label: 'الموتوسيكلات',
        icon: (
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] fill-none stroke-white stroke-[1.9]" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="5.5" cy="17" r="3" />
            <circle cx="18.5" cy="17" r="3" />
            <path d="M5.5 17h4l3.5-6h3.5l2 6M10 11h4l1.5-3H18M9 11l2 6" />
          </svg>
        ),
      },
      {
        label: 'الاسكوتر',
        icon: (
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] fill-none stroke-white stroke-[1.9]" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="6.5" cy="17.5" r="2.5" />
            <circle cx="17.5" cy="17.5" r="2.5" />
            <path d="M9 17.5h6M16 15l-1.5-8H12M11 10h2.5M6.5 15c.6-2.5 2-4 4-4h2" />
          </svg>
        ),
      },
      {
        label: 'غسيل الكراسي',
        icon: (
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] fill-none stroke-white stroke-[1.9]" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 5a2 2 0 0 1 4 0v7h6a2 2 0 0 1 2 2v3H8a3 3 0 0 1-3-3V5h2ZM8 17v3M17 17v3" />
          </svg>
        ),
      },
      {
        label: 'غسيل داخلي',
        icon: (
          <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] fill-none stroke-white stroke-[1.9]" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 3h5l1 3H9V3ZM10 6v3M8 9h6l2 4v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7l2-4ZM16 8l2-1M17 10l2 .5M15 5l3-1.5" />
          </svg>
        ),
      },
    ];

    return (
      <div
        dir="rtl"
        className={`relative mx-auto flex w-full flex-col overflow-hidden rounded-2xl bg-[#04142b] shadow-2xl select-none ${aspectClass}`}
      >
        {/* Clean text-free high-res final reference artwork (BMW + technician + bucket/spray/towels) */}
        <img
          src={STUDIO_IMAGES.posterSplashHero}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-[50%_28%]"
        />
        {/* Top sapphire sky atmospheric scrim keeping side water splashes bright */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[29%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,13,34,0.94) 0%, rgba(4,21,50,0.72) 56%, rgba(4,21,50,0) 100%)',
          }}
        />
        {/* Targeted mid-band sapphire scrim over the 4 baked photo tiles so the 5 glowing icons + phone pop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[55%] h-[29%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(3,18,48,0) 0%, rgba(3,19,52,0.9) 24%, rgba(2,16,44,0.95) 68%, rgba(2,16,44,0.55) 100%)',
          }}
        />
        {/* Soft left-to-right scrim ONLY behind the bottom-left QR card — keeps bucket/spray/sponge vivid on right! */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[20%]"
          style={{
            background:
              'linear-gradient(90deg, rgba(2,14,34,0.92) 0%, rgba(2,14,34,0.68) 48%, rgba(2,14,34,0.08) 76%, rgba(2,14,34,0) 100%)',
          }}
        />

        <TextureOverlay texture={data.texture} isDark />

        {/* Corner logo override when user picks top_left / top_right */}
        {data.logoMark !== 'none' && posterLogoPos && (
          <div className={`pointer-events-none absolute z-20 ${posterLogoPos}`}>
            <BrandLogoMark
              mark={data.logoMark}
              initial={logoInitial}
              tone={isGold ? 'gold' : 'light'}
              sizeClass={logoSizeClass}
            />
          </div>
        )}

        {/* TOP HEADER: Clean Cairo 900 Stacked Brand Title + Top-Right Drop Emblem + Cyan/Red Rule + Yellow Ribbon */}
        <div
          className={`relative z-10 flex flex-col items-center px-3.5 text-center ${
            isSq ? 'pt-2.5' : 'pt-3 sm:pt-3.5'
          }`}
        >
          {/* Iconic Water Drop Emblem tucked in top-right sky corner */}
          {data.logoPlacement === 'auto' && (
            <img
              src={CUTOUT_IMAGES.emblemDrop}
              alt="شعار المغسلة"
              referrerPolicy="no-referrer"
              className={`pointer-events-none absolute right-2.5 top-2 object-contain drop-shadow-[0_0_16px_rgba(56,189,248,0.85)] ${
                isSq ? 'h-11 w-11' : 'h-13 w-13 sm:h-15 sm:w-15'
              }`}
            />
          )}

          {kicker && (
            <span
              className="font-display text-[clamp(0.95rem,2.8vw,1.38rem)] font-black leading-none text-[#38bdf8]"
              style={{
                textShadow: '0 2px 0 #03152e, 0 5px 14px rgba(0,0,0,0.65)',
              }}
            >
              {kicker}
            </span>
          )}
          <h2
            className="mt-0.5 font-display text-[clamp(1.65rem,5.2vw,2.65rem)] font-black leading-[1.02] text-white whitespace-nowrap"
            style={{
              textShadow: '0 3px 0 #031838, 0 6px 18px rgba(0,0,0,0.8)',
              WebkitTextStroke: '1px rgba(3,21,46,0.65)',
            }}
          >
            {main}
          </h2>

          {/* Single crisp cyan-to-red underline matching final reference */}
          <div
            aria-hidden="true"
            className="mt-1.5 h-[3px] w-[54%] rounded-full bg-gradient-to-l from-[#d91e2b] via-[#38bdf8] to-[#0284c7] shadow-[0_0_10px_rgba(56,189,248,0.7)]"
          />

          {/* Tilted yellow brush ribbon with guaranteed dark navy contrast */}
          {data.tagline && (
            <div
              className="mt-1.5 inline-block -rotate-1 rounded-sm bg-[#ffd028] px-5 py-0.5 shadow-[0_6px_16px_rgba(0,0,0,0.5)]"
              style={{
                clipPath: 'polygon(2% 6%, 98% 0%, 100% 90%, 0% 100%)',
              }}
            >
              <p className="font-display text-[clamp(0.62rem,1.75vw,0.88rem)] font-black text-[#06182c]">
                {data.tagline}
              </p>
            </div>
          )}
        </div>

        {/* MIDDLE SPACER: Technician + foaming blue BMW completely unobstructed */}
        <div className="flex-1" />

        {/* 5 GLOWING CIRCULAR SERVICE ICON BADGES (RTL right-to-left, spelling fixed!) */}
        <div className={`relative z-10 px-2.5 sm:px-3.5 ${isSq ? 'pb-1.5' : 'pb-2'}`}>
          <div className="grid grid-cols-5 items-start divide-x divide-x-reverse divide-[#38bdf8]/40">
            {iconItems.map((item) => (
              <div key={item.label} className="flex flex-col items-center px-0.5 text-center">
                <div className="flex aspect-square w-[clamp(2.25rem,8vw,3.3rem)] items-center justify-center rounded-full border-2 border-[#38bdf8] bg-gradient-to-b from-[#073a78] to-[#031838] shadow-[0_0_16px_rgba(56,189,248,0.65)]">
                  {item.icon}
                </div>
                <span className="mt-1 font-display text-[clamp(0.46rem,1.25vw,0.66rem)] font-black leading-tight text-white whitespace-nowrap">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* LOWER CTA ZONE: Red Brush Manager Bar + Glowing Cyan Phone Pill */}
        <div className={`relative z-10 px-3.5 sm:px-5 ${isSq ? 'pb-1.5' : 'pb-2'}`}>
          <div className="flex flex-col items-center gap-1">
            {data.managerLabel && (
              <div
                className="inline-block -rotate-1 rounded-sm bg-[#d91e2b] px-5 py-0.5 shadow-md"
                style={{
                  clipPath: 'polygon(1% 8%, 99% 0%, 98% 92%, 0% 100%)',
                }}
              >
                <p className="font-display text-[clamp(0.58rem,1.45vw,0.8rem)] font-black text-white">
                  {data.managerLabel}
                </p>
              </div>
            )}

            <div className="flex w-full max-w-[385px] items-center justify-center gap-2 rounded-full border-2 border-[#38bdf8] bg-[#041d42]/94 px-3 py-1 shadow-[0_0_24px_rgba(56,189,248,0.58)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#7dd3fc]/80 bg-gradient-to-br from-sky-400 to-blue-800 text-white sm:h-8 sm:w-8">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
                </svg>
              </span>
              <span
                dir="ltr"
                className="font-display text-[clamp(1.15rem,3.4vw,1.82rem)] font-black tracking-wide text-white tabular-nums leading-none"
              >
                <span className="text-[#ffd028]">{prefix}</span>
                {rest}
              </span>
            </div>
          </div>

          {/* Bottom-left QR box + curved yellow arrow (right side stays OPEN for real bucket/towels/spray!) */}
          {showQr && (
            <div className="mt-1.5 flex items-center justify-start" dir="ltr">
              <div className="flex items-center gap-2 rounded-xl border border-[#38bdf8]/45 bg-[#031630]/82 p-1.5 backdrop-blur-[2px]">
                <div className="rounded-lg bg-white p-1 shadow-md">
                  <QrCodeImg
                    value={waLink}
                    size={180}
                    darkColor="#06182c"
                    className={isSq ? 'h-10 w-10' : 'h-12 w-12 sm:h-14 sm:w-14'}
                  />
                </div>
                <div className="flex flex-col items-start pr-1 text-right" dir="rtl">
                  <svg viewBox="0 0 28 16" className="h-3.5 w-6 text-[#ffd028] -scale-x-100" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12 C8 2, 18 2, 24 9" />
                    <path d="M20 9 H24 V5" />
                  </svg>
                  <p className="font-display text-[11px] font-black leading-tight text-[#ffd028] whitespace-nowrap">
                    امسح للتواصل
                  </p>
                  <p className="font-display text-[10px] font-bold leading-tight text-sky-100 whitespace-nowrap">
                    والاستفسار واتساب
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Glowing Curved Cyan Wave Bottom Address Bar */}
        <div className="relative z-10 w-full bg-[#03152e] border-t-2 border-[#38bdf8] px-3 py-1.5 text-center shadow-[0_-4px_18px_rgba(56,189,248,0.45)]">
          <p className="font-display text-[clamp(0.54rem,1.4vw,0.76rem)] font-extrabold text-white truncate">
            {data.address}
          </p>
        </div>
      </div>
    );
  }

  /* LAYOUT 0: Flagship Full Campaign Poster (Clean Splash Artwork + Real Typography & QR) */
  if (layout === 'campaign') {
    const isSq = format === 'square';
    const campaignLabels = ['غسيل داخلي', 'موتوسيكلات', 'بطاطين', 'سجاد'];
    return (
      <div
        dir="rtl"
        className={`relative mx-auto flex w-full flex-col overflow-hidden rounded-2xl bg-[#04142b] shadow-2xl select-none ${aspectClass}`}
      >
        {/* Text-free high-res car wash splash artwork */}
        <img
          src={STUDIO_IMAGES.posterSplashHero}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Subtle top & bottom gradient scrims for print-sharp Arabic contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[34%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(2,12,28,0.88) 0%, rgba(4,18,40,0.58) 58%, rgba(4,18,40,0) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%]"
          style={{
            background:
              'linear-gradient(0deg, rgba(2,14,34,0.96) 0%, rgba(5,26,58,0.72) 55%, rgba(5,26,58,0) 100%)',
          }}
        />

        <TextureOverlay texture={data.texture} isDark />

        {/* Optional corner logo override */}
        {data.logoMark !== 'none' && posterLogoPos && (
          <div className={`pointer-events-none absolute z-20 ${posterLogoPos}`}>
            <BrandLogoMark
              mark={data.logoMark}
              initial={logoInitial}
              tone={isGold ? 'gold' : 'light'}
              sizeClass={logoSizeClass}
            />
          </div>
        )}

        {/* TOP ZONE: Brand Logo Lockup + Golden Yellow Tagline Brush */}
        <div
          className={`relative z-10 flex flex-col items-center px-5 text-center ${
            isSq ? 'pt-3' : 'pt-4 sm:pt-5'
          }`}
        >
          <div className="flex items-center justify-center gap-2.5">
            {data.logoMark !== 'none' && !posterLogoPos && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone={isGold ? 'gold' : 'light'}
                sizeClass={isSq ? 'h-9 w-9' : logoSizeClass}
              />
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="center"
              tone={isGold ? 'gold' : 'light'}
              compact={isSq}
            />
          </div>

          {data.tagline && (
            <div
              className="mt-1.5 inline-block -rotate-1 rounded-sm bg-[#ffd028] px-4 py-1 shadow-lg shadow-black/40 sm:mt-2 sm:px-5"
              style={{
                clipPath: 'polygon(2% 6%, 98% 0%, 100% 90%, 0% 100%)',
              }}
            >
              <p className="font-display text-[clamp(0.68rem,2vw,1.02rem)] font-black text-[#06182c]">
                {data.tagline}
              </p>
            </div>
          )}
        </div>

        {/* MIDDLE SPACER: Lets the BMW foam wash & technician shine unobstructed */}
        <div className="flex-1" />

        {/* 4 Service Frame Labels (LTR grid matches actual photo order left-to-right!) */}
        {!isSq && (
          <div
            dir="ltr"
            className="relative z-10 grid grid-cols-4 gap-1.5 px-3 pb-1.5 sm:px-4"
          >
            {campaignLabels.map((lbl) => (
              <div
                key={lbl}
                className="rounded-md border border-[#ffd028]/70 bg-[#051a38]/92 px-1 py-0.5 text-center shadow-md backdrop-blur-sm"
              >
                <span className="font-display text-[clamp(0.5rem,1.25vw,0.7rem)] font-black text-white whitespace-nowrap">
                  {lbl}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* LOWER CTA ZONE: Manager Red Brush + Glowing Blue Phone Pill + Bottom-Left QR */}
        <div className={`relative z-10 px-4 sm:px-5 ${isSq ? 'pb-2' : 'pb-2.5'}`}>
          <div className="flex flex-col items-center gap-1.5">
            {data.managerLabel && (
              <div
                className="inline-block -rotate-1 rounded-sm bg-[#d91e2b] px-4 py-0.5 shadow-md"
                style={{
                  clipPath: 'polygon(1% 8%, 99% 0%, 98% 92%, 0% 100%)',
                }}
              >
                <p className="font-display text-[clamp(0.62rem,1.6vw,0.88rem)] font-black text-white">
                  {data.managerLabel}
                </p>
              </div>
            )}

            <div className="flex w-full max-w-[390px] items-center justify-center gap-2.5 rounded-full border-2 border-[#38bdf8] bg-[#041d42]/92 px-4 py-1.5 shadow-[0_0_24px_rgba(56,189,248,0.45)] backdrop-blur-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-blue-700 text-white shadow-inner sm:h-9 sm:w-9">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current sm:h-5 sm:w-5" aria-hidden="true">
                  <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
                </svg>
              </span>
              <span
                dir="ltr"
                className="font-display text-[clamp(1.25rem,3.8vw,1.95rem)] font-black tracking-wide text-white tabular-nums leading-none"
              >
                <span className="text-[#ffd028]">{prefix}</span>
                {rest}
              </span>
            </div>
          </div>

          {/* QR pinned bottom-left, leaving bucket/sponge/towel clear on bottom-right */}
          {showQr && (
            <div className="mt-2 flex items-end justify-end" dir="ltr">
              <div className="flex items-center gap-2 rounded-xl border border-[#38bdf8]/50 bg-[#041a38]/85 px-2.5 py-1.5 backdrop-blur-sm mr-auto">
                <div className="rounded-lg bg-white p-1 shadow-md">
                  <QrCodeImg
                    value={waLink}
                    size={160}
                    darkColor="#0b3a78"
                    className={isSq ? 'h-10 w-10' : 'h-12 w-12 sm:h-14 sm:w-14'}
                  />
                </div>
                <div className="text-right" dir="rtl">
                  <p className="font-display text-[11px] font-black leading-tight text-[#ffd028]">
                    امسح للتواصل
                  </p>
                  <p className="font-display text-[10px] font-bold leading-tight text-sky-100">
                    واتساب مباشر
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER: Address Bar */}
        <div className="relative z-10 flex items-center justify-center gap-2 border-t-2 border-[#ffd028]/75 bg-[#03152e]/96 px-4 py-2 text-center">
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 fill-[#ffd028]"
            aria-hidden="true"
          >
            <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5Z" />
          </svg>
          <p className="font-display text-[clamp(0.58rem,1.55vw,0.85rem)] font-extrabold text-white">
            {data.address}
          </p>
        </div>
      </div>
    );
  }

  /* LAYOUT 2: Editorial Dual-Row Showcase */
  if (layout === 'editorial') {
    return (
      <div
        dir="rtl"
        className={`relative mx-auto flex w-full flex-col justify-between overflow-hidden rounded-2xl shadow-2xl select-none ${canvasBg} ${aspectClass}`}
      >
        <TextureOverlay texture={data.texture} isDark={isDark} />
        <div
          className={`relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-7 ${
            isSquare ? 'pb-3' : 'pb-4 pt-6'
          } ${isDark ? '' : 'bg-wash-deep text-white'}`}
        >
          <div
            className={`flex gap-3 ${
              data.logoPlacement === 'top_center'
                ? 'flex-1 flex-col items-center text-center'
                : 'items-center'
            }`}
          >
            {data.logoMark !== 'none' && data.logoPlacement !== 'top_left' && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone={isGold ? 'gold' : 'light'}
                sizeClass={logoSizeClass}
              />
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align={data.logoPlacement === 'top_center' ? 'center' : 'right'}
              tone={isGold ? 'gold' : 'light'}
              compact
            />
          </div>
          <div className="flex shrink-0 items-center gap-3 text-left">
            <div>
              <p
                className={`font-display text-[11px] font-bold sm:text-xs ${
                  isGold ? 'text-[#edd174]' : 'text-sky-300'
                }`}
              >
                {data.posterBadgeText}
              </p>
              <p className="mt-1 font-display text-lg font-black text-white sm:text-xl">
                <span className="tabular-nums" dir="ltr">
                  <span className={isGold ? 'text-[#edd174]' : 'text-rose-400'}>
                    {prefix}
                  </span>
                  {rest}
                </span>
              </p>
            </div>
            {data.logoMark !== 'none' && data.logoPlacement === 'top_left' && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone={isGold ? 'gold' : 'light'}
                sizeClass={logoSizeClass}
              />
            )}
          </div>
        </div>

        {/* Stacked editorial horizontal strips */}
        <div
          className={`relative z-10 flex flex-1 flex-col justify-center px-4 sm:px-6 ${
            isSquare ? 'gap-2 py-2' : 'gap-2.5 py-3'
          }`}
        >
          {POSTER_SERVICES.map(({ label, sub, src, icon }, i) => (
            <div
              key={label}
              className={`grid grid-cols-12 items-center overflow-hidden rounded-xl ${
                isDark
                  ? isGold
                    ? 'border border-[#d4af37]/30 bg-[#0b203b]'
                    : 'border border-sky-400/20 bg-[#0b284c]'
                  : 'border border-wash-line bg-white shadow-sm'
              }`}
            >
              <div
                className={`col-span-5 overflow-hidden ${
                  isSquare ? 'aspect-[2.3/1]' : 'aspect-[1.95/1]'
                } ${i % 2 === 1 ? 'order-2' : ''}`}
              >
                <img
                  src={src}
                  alt={label}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div
                className={`col-span-7 px-3.5 py-2 text-right sm:px-4 ${
                  i % 2 === 1 ? 'order-1' : ''
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1 font-display text-[11px] font-bold tabular-nums ${
                    isGold ? 'text-[#edd174]' : 'text-wash-sky'
                  }`}
                >
                  <VectorServiceIcon kind={icon} className="h-3.5 w-3.5" />
                  <span>0{i + 1}</span>
                </span>
                <p
                  className={`font-display text-sm font-black sm:text-base ${
                    isDark ? 'text-white' : 'text-wash-navy'
                  }`}
                >
                  {label}
                </p>
                {!isSquare && (
                  <p
                    className={`mt-0.5 text-[11px] font-medium ${
                      isDark ? 'text-sky-200' : 'text-slate-500'
                    }`}
                  >
                    {sub}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom strip */}
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 sm:px-6 ${
            isGold ? 'border-t border-[#d4af37]/40 bg-[#040e1d]' : 'bg-wash-deep'
          }`}
        >
          <div className="text-right text-white">
            <p className="text-[11px] font-bold text-[#edd174] sm:text-xs">
              {data.managerLabel}
            </p>
            <p className="text-[11px] font-bold text-white sm:text-xs">{data.address}</p>
          </div>
          {showQr && (
            <div className="shrink-0 rounded-md bg-white p-1">
              <QrCodeImg
                value={waLink}
                size={160}
                darkColor="#0b3a78"
                className="h-10 w-10 sm:h-12 sm:w-12"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  /* LAYOUT 3: Bold Promo Delivery Flyer (Giant Phone Focus) */
  if (layout === 'promo') {
    return (
      <div
        dir="rtl"
        className={`relative mx-auto flex w-full flex-col justify-between overflow-hidden rounded-2xl shadow-2xl select-none ${canvasBg} ${aspectClass}`}
      >
        {/* Dramatic full-bleed background hero wash */}
        <div className="relative flex flex-1 flex-col justify-between overflow-hidden">
          <img
            src={STUDIO_IMAGES.heroWash}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: isGold
                ? 'linear-gradient(180deg, rgba(4,14,28,0.88) 0%, rgba(6,24,48,0.72) 48%, rgba(4,14,28,0.96) 100%)'
                : 'linear-gradient(180deg, rgba(5,20,40,0.9) 0%, rgba(11,58,120,0.68) 46%, rgba(4,16,32,0.97) 100%)',
            }}
          />

          {/* Top headline */}
          <TextureOverlay texture={data.texture} isDark />
          {data.logoMark !== 'none' && posterLogoPos && (
            <div className={`pointer-events-none absolute z-20 ${posterLogoPos}`}>
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone={isGold ? 'gold' : 'light'}
                sizeClass={logoSizeClass}
              />
            </div>
          )}
          <div className="relative z-10 flex flex-col items-center px-6 pt-5 text-center sm:pt-7">
            {data.logoMark !== 'none' && !posterLogoPos && (
              <BrandLogoMark
                mark={data.logoMark}
                initial={logoInitial}
                tone={isGold ? 'gold' : 'light'}
                sizeClass={logoSizeClass}
                className="mb-1.5"
              />
            )}
            <TypographyLockup
              businessName={data.businessName}
              system={data.typographySystem}
              fontId={data.brandFont}
              scale={data.titleScale}
              align="center"
              tone={isGold ? 'gold' : 'light'}
            />
            <p className="mt-2 font-display text-xs font-bold text-sky-200 sm:text-sm">
              {data.servicesLine1}
            </p>
            <p className="font-display text-xs font-bold text-white sm:text-sm">
              {data.servicesLine2}
            </p>
          </div>

          {/* Real Carpet Pickup & Delivery Van Showcase */}
          <div className="relative z-10 mx-auto w-full px-4 py-2 sm:px-6">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="overflow-hidden rounded-xl border-2 border-[#ffd028]/80 bg-[#051a38] shadow-xl">
                <div className={`relative w-full overflow-hidden ${isSquare ? 'aspect-[1.65/1]' : 'aspect-[1.45/1]'}`}>
                  <img
                    src={STUDIO_IMAGES.carpetVan}
                    alt="استلام السجاد بسيارة مجهزة"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <p className="bg-[#051a38] px-2 py-1 text-center font-display text-[11px] font-black text-[#ffd028]">
                  استلام من أمام بيتك
                </p>
              </div>
              <div className="overflow-hidden rounded-xl border-2 border-sky-300/85 bg-[#051a38] shadow-xl">
                <div className={`relative w-full overflow-hidden ${isSquare ? 'aspect-[1.65/1]' : 'aspect-[1.45/1]'}`}>
                  <img
                    src={STUDIO_IMAGES.carpetDeliver}
                    alt="تسليم السجاد نظيفاً لباب المنزل"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <p className="bg-[#051a38] px-2 py-1 text-center font-display text-[11px] font-black text-sky-200">
                  تسليم نظيف ومغلف
                </p>
              </div>
            </div>

            {/* Compact 4 service badges row */}
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {POSTER_SERVICES.map(({ label, src }) => (
                <div key={label} className="text-center">
                  <div
                    className={`mx-auto aspect-[4/3] w-full overflow-hidden rounded-lg border shadow-md ${
                      isGold ? 'border-[#d4af37]' : 'border-sky-300/80'
                    }`}
                  >
                    <img
                      src={src}
                      alt={label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="mt-1 block font-display text-[10px] font-bold text-white">
                    {label.replace('غسيل ', '').replace(' والموتوسيكلات', '')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Giant spotlight phone & delivery CTA block */}
          <div className="relative z-10 px-5 pb-5 sm:px-7">
            <div
              className={`rounded-2xl px-5 py-4 text-center shadow-xl ${
                isGold
                  ? 'border-2 border-[#d4af37] bg-[#061529]/95'
                  : 'border-2 border-sky-400/70 bg-white'
              }`}
            >
              <p
                className={`font-display text-xs font-extrabold sm:text-sm ${
                  isGold ? 'text-[#edd174]' : 'text-wash-red'
                }`}
              >
                {data.deliveryLabel} · {data.managerLabel}
              </p>
              <p
                className={`mt-1 font-display text-[clamp(1.75rem,5.4vw,3.1rem)] font-black leading-none ${
                  isGold ? 'text-white' : 'text-wash-navy'
                }`}
              >
                <span className="tabular-nums" dir="ltr">
                  <span className={isGold ? 'text-[#edd174]' : 'text-wash-red'}>
                    {prefix}
                  </span>
                  {rest}
                </span>
              </p>
              <p
                className={`mt-1.5 text-[11px] font-bold ${
                  isGold ? 'text-sky-200' : 'text-wash-deep'
                }`}
              >
                اتصل أو ابعتلنا على واتساب — نوصلك لحد باب البيت
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 text-center ${
            isGold ? 'border-t border-[#d4af37]/45 bg-[#040e1d] text-[#f4e2a1]' : 'bg-wash-deep text-white'
          }`}
        >
          <p className="flex-1 font-display text-xs font-extrabold sm:text-sm">
            {data.address}
          </p>
          {showQr && (
            <div className="shrink-0 rounded-md bg-white p-1">
              <QrCodeImg
                value={waLink}
                size={140}
                darkColor="#0b3a78"
                className="h-9 w-9 sm:h-11 sm:w-11"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  /* LAYOUT 1: Cinematic Hero + 2x2 Grid */
  return (
    <div
      dir="rtl"
      className={`relative mx-auto flex w-full flex-col justify-between overflow-hidden rounded-2xl shadow-2xl select-none ${canvasBg} ${aspectClass}`}
    >
      <div
        className={`relative w-full overflow-hidden ${
          isSquare ? 'h-[37%]' : 'h-[38%]'
        }`}
      >
        <img
          src={STUDIO_IMAGES.heroWash}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background: isGold
              ? 'linear-gradient(180deg, rgba(4,16,34,0.72) 0%, rgba(5,18,36,0.52) 45%, rgba(6,21,41,0.97) 100%)'
              : 'linear-gradient(180deg, rgba(5,20,40,0.72) 0%, rgba(11,58,120,0.44) 46%, rgba(6,24,44,0.95) 100%)',
          }}
        />
        <div
          className={`absolute inset-x-0 bottom-0 h-1 ${
            isGold ? 'bg-[#d4af37]' : 'bg-sky-400'
          }`}
        />

        {data.logoMark !== 'none' && posterLogoPos && (
          <div className={`pointer-events-none absolute z-20 ${posterLogoPos}`}>
            <BrandLogoMark
              mark={data.logoMark}
              initial={logoInitial}
              tone={isGold ? 'gold' : 'light'}
              sizeClass={logoSizeClass}
            />
          </div>
        )}
        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
          {data.logoMark !== 'none' && !posterLogoPos && (
            <BrandLogoMark
              mark={data.logoMark}
              initial={logoInitial}
              tone={isGold ? 'gold' : 'light'}
              sizeClass={logoSizeClass}
              className="mb-1.5"
            />
          )}
          <TypographyLockup
            businessName={data.businessName}
            system={data.typographySystem}
            fontId={data.brandFont}
            scale={data.titleScale}
            align="center"
            tone={isGold ? 'gold' : 'light'}
          />

          {data.posterBadgeText && (
            <p
              className={`mt-2 inline-flex items-center gap-1.5 font-display text-xs font-extrabold sm:text-sm ${
                isGold ? 'text-[#f4e2a1]' : 'text-sky-200'
              }`}
            >
              <VectorServiceIcon kind="truck" className="h-3.5 w-3.5" />
              <span>{data.posterBadgeText}</span>
            </p>
          )}
        </div>
      </div>

      <TextureOverlay texture={data.texture} isDark={isDark} />

      <div
        className={`relative z-10 grid grid-cols-2 px-4 sm:px-6 ${
          isSquare ? 'gap-2.5 py-2.5' : 'gap-3 py-3'
        }`}
      >
        {POSTER_SERVICES.map(({ label, sub, src }) => (
          <div
            key={label}
            className={`overflow-hidden rounded-xl ${
              isDark
                ? isGold
                  ? 'border border-[#d4af37]/35 bg-[#0c2340]'
                  : 'border border-sky-400/25 bg-[#0c284a]'
                : 'border border-wash-line bg-white shadow-md shadow-sky-900/10'
            }`}
          >
            <div
              className={`relative w-full overflow-hidden ${
                isSquare ? 'aspect-[2.2/1]' : 'aspect-[16/10]'
              }`}
            >
              <img
                src={src}
                alt={label}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className={isSquare ? 'px-2 py-1.5 text-center' : 'px-2.5 py-2 text-center'}>
              <p
                className={`inline-flex items-center justify-center gap-1 font-display text-xs font-black sm:text-sm ${
                  isDark ? 'text-white' : 'text-wash-navy'
                }`}
              >
                <VectorServiceIcon
                  kind={POSTER_SERVICES.find((s) => s.label === label)?.icon ?? 'carpet'}
                  className={`h-3.5 w-3.5 ${isGold ? 'text-[#edd174]' : 'text-wash-sky'}`}
                />
                <span>{label}</span>
              </p>
              {!isSquare && (
                <p
                  className={`mt-0.5 text-[10px] font-medium ${
                    isGold ? 'text-[#edd174]/90' : isDark ? 'text-sky-200' : 'text-slate-500'
                  }`}
                >
                  {sub}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={`relative z-10 px-4 sm:px-6 ${isSquare ? 'pb-2.5' : 'pb-3'}`}>
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3 ${
            isDark
              ? isGold
                ? 'border border-[#d4af37]/45 bg-[#081b33]'
                : 'border border-sky-400/35 bg-[#0b2a52]'
              : 'border border-wash-line bg-white shadow-md shadow-sky-900/10'
          }`}
        >
          <div className="text-right">
            <p
              className={`font-display text-xs font-extrabold sm:text-sm ${
                isGold ? 'text-[#edd174]' : isDark ? 'text-rose-400' : 'text-wash-red'
              }`}
            >
              {data.managerLabel}
            </p>
            <p
              className={`mt-0.5 font-display text-[11px] font-bold sm:text-xs ${
                isDark ? 'text-sky-200' : 'text-wash-deep'
              }`}
            >
              {data.deliveryLabel} · اتصال وواتساب
            </p>
            <p
              className={`mt-0.5 font-display font-black leading-none ${
                isSquare
                  ? 'text-[clamp(1.2rem,3.6vw,1.95rem)]'
                  : 'text-[clamp(1.35rem,4vw,2.15rem)]'
              } ${isDark ? 'text-white' : 'text-wash-navy'}`}
            >
              <span className="tabular-nums" dir="ltr">
                <span
                  className={
                    isGold ? 'text-[#edd174]' : isDark ? 'text-rose-400' : 'text-wash-red'
                  }
                >
                  {prefix}
                </span>
                {rest}
              </span>
            </p>
          </div>

          {showQr && (
            <div className="flex shrink-0 flex-col items-center">
              <div className="rounded-lg border border-wash-line bg-white p-1">
                <QrCodeImg
                  value={waLink}
                  size={200}
                  darkColor="#0b3a78"
                  className={isSquare ? 'h-12 w-12 sm:h-14 sm:w-14' : 'h-14 w-14 sm:h-16 sm:w-16'}
                />
              </div>
              <span
                className={`mt-0.5 text-[10px] font-bold ${
                  isDark ? 'text-sky-100' : 'text-wash-navy'
                }`}
              >
                واتساب
              </span>
            </div>
          )}
        </div>
      </div>

      <div
        className={`relative z-10 px-4 text-center ${
          isSquare ? 'py-2.5' : 'py-3'
        } ${
          isGold
            ? 'border-t border-[#d4af37]/45 bg-[#040e1d] text-[#f4e2a1]'
            : 'bg-wash-deep text-white'
        }`}
      >
        <p className="font-display text-xs font-extrabold sm:text-sm">{data.address}</p>
      </div>
    </div>
  );
}
