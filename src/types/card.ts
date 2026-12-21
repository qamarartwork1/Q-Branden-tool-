export type CardTemplateId =
  | 'photo_dark'
  | 'classic'
  | 'navy'
  | 'clean'
  | 'espresso_cream'
  | 'teal_clinic'
  | 'charcoal_aqua'
  | 'obsidian_gold'
  | 'emerald_ivory'
  | 'terracotta_sand'
  | 'crimson_graphite';
export type StudioMode = 'card' | 'poster' | 'signage' | 'print_lab';
export type CardSideView = 'front' | 'back' | 'both';
export type PosterFormat = 'a5' | 'a4' | 'portrait' | 'square';
export type PosterLayoutId =
  | 'studio_collage'
  | 'splash_icons'
  | 'campaign'
  | 'cinematic'
  | 'editorial'
  | 'promo';
export type SignagePresetId =
  | 'sign_300x100'
  | 'sign_200x80'
  | 'banner_200x100'
  | 'banner_100x200'
  | 'rollup_85x200'
  | 'sticker_120x60'
  | 'custom_cm';
export type SignageLayoutId = 'storefront_bold' | 'banner_promo' | 'rollup_vertical';
export type CanvasZoom = 50 | 75 | 100 | 125;
export type TypographySystemId = 'stacked_water' | 'geometric_grid' | 'wave_flow' | 'alex_flow';
export type CalligraphyFontId = 'lalezar' | 'aref_ruqaa' | 'reem_kufi' | 'marhey' | 'cairo';
export type TitleScale = 'normal' | 'large' | 'huge';
export type CardSizePresetId = 'eg_90x50' | 'eg_90x60' | 'iso_85x55';
export type PrintDpi = 300 | 600 | 900;
export type CardFinishId = 'matte' | 'spot_uv' | 'gold_foil';

export interface StudioLayers {
  bgPhoto: boolean;
  texture: boolean;
  logo: boolean;
  services: boolean;
  qr: boolean;
}

export const DEFAULT_STUDIO_LAYERS: StudioLayers = {
  bgPhoto: true,
  texture: true,
  logo: true,
  services: true,
  qr: true,
};

export interface BrandColorPalette {
  id: string;
  name: string;
  primary: string;
  accent: string;
}

export const BRAND_COLOR_PALETTES: BrandColorPalette[] = [
  { id: 'royal_blue', name: 'أزرق ملكي', primary: '#0b3a78', accent: '#38bdf8' },
  { id: 'luxury_gold', name: 'كحلي وذهبي', primary: '#091b33', accent: '#d4af37' },
  { id: 'crimson_pro', name: 'قرمزي جريء', primary: '#1c1e22', accent: '#d91e2b' },
  { id: 'emerald_vip', name: 'زمردي فاخر', primary: '#0d3b2e', accent: '#c6a15b' },
  { id: 'teal_med', name: 'تركواز طبي', primary: '#164a58', accent: '#c9a24b' },
  { id: 'espresso_warm', name: 'إسبريسو دافئ', primary: '#2c1a12', accent: '#e85d26' },
  { id: 'terra_artisan', name: 'تيراكوتا', primary: '#8c331c', accent: '#f5b041' },
  { id: 'aqua_tech', name: 'فحمي وأكوا', primary: '#14191d', accent: '#3ec5e5' },
];

export interface SignagePresetMeta {
  id: SignagePresetId;
  label: string;
  shortLabel: string;
  category: 'يافطة' | 'بانر' | 'رول أب' | 'ستيكر' | 'مخصص';
  widthCm: number;
  heightCm: number;
  bleedCm: number;
  hasEyelets: boolean;
  materialNote: string;
}

export const SIGNAGE_PRESETS: SignagePresetMeta[] = [
  {
    id: 'sign_300x100',
    label: 'يافطة محل 300 × 100 سم (3×1 م)',
    shortLabel: '300×100 سم',
    category: 'يافطة',
    widthCm: 300,
    heightCm: 100,
    bleedCm: 5,
    hasEyelets: false,
    materialNote: 'فليكس مضيء / كلادينج · هامش ثني 5 سم',
  },
  {
    id: 'sign_200x80',
    label: 'يافطة واجهة 200 × 80 سم',
    shortLabel: '200×80 سم',
    category: 'يافطة',
    widthCm: 200,
    heightCm: 80,
    bleedCm: 5,
    hasEyelets: false,
    materialNote: 'واجهة مدمجة PVC / فليكس',
  },
  {
    id: 'banner_200x100',
    label: 'بانر عرضي 200 × 100 سم (2×1 م)',
    shortLabel: '200×100 سم',
    category: 'بانر',
    widthCm: 200,
    heightCm: 100,
    bleedCm: 4,
    hasEyelets: true,
    materialNote: 'بانر فينيل 440 جم · حلقات تعليق نحاسية',
  },
  {
    id: 'banner_100x200',
    label: 'بانر طولي 100 × 200 سم',
    shortLabel: '100×200 سم',
    category: 'بانر',
    widthCm: 100,
    heightCm: 200,
    bleedCm: 4,
    hasEyelets: true,
    materialNote: 'بانر معلق طولي · حلقات تثبيت',
  },
  {
    id: 'rollup_85x200',
    label: 'رول أب ستاند 85 × 200 سم',
    shortLabel: '85×200 سم',
    category: 'رول أب',
    widthCm: 85,
    heightCm: 200,
    bleedCm: 0,
    hasEyelets: false,
    materialNote: 'منطقة كاسيت سفلية آمنة 10 سم',
  },
  {
    id: 'sticker_120x60',
    label: 'ستيكر سيارة / واجهة 120 × 60 سم',
    shortLabel: '120×60 سم',
    category: 'ستيكر',
    widthCm: 120,
    heightCm: 60,
    bleedCm: 1,
    hasEyelets: false,
    materialNote: 'فينيل لاصق مع سلوفان حماية ضد الشمس',
  },
  {
    id: 'custom_cm',
    label: 'مقاس حر مخصص (سم)',
    shortLabel: 'مقاس حر',
    category: 'مخصص',
    widthCm: 300,
    heightCm: 100,
    bleedCm: 5,
    hasEyelets: true,
    materialNote: 'أدخل العرض والارتفاع بالسنتيمتر للمطبعة',
  },
];

export const SIGNAGE_LAYOUTS: Array<{
  id: SignageLayoutId;
  name: string;
  subtitle: string;
}> = [
  {
    id: 'storefront_bold',
    name: 'واجهة محل ملكية',
    subtitle: 'اسم ضخم واضح من بعيد + شريط خدمات + رقم وعنوان',
  },
  {
    id: 'banner_promo',
    name: 'بانر إعلان وتوصيل',
    subtitle: 'شعار + عرض ترويجي بارز + باركود واتساب مباشر',
  },
  {
    id: 'rollup_vertical',
    name: 'رول أب ستاند احترافي',
    subtitle: 'تنسيق عمودي للمعارض ومداخل المحلات بأمان للكاسيت',
  },
];

export type ProofMode = 'rgb' | 'cmyk_soft' | 'grayscale' | 'ink_warning';

export interface PrintSettings {
  cardPreset: CardSizePresetId;
  cardDpi: PrintDpi;
  includeBleed3mm: boolean;
  showCropMarks: boolean;
  showSafeZoneGuide: boolean;
  posterDpi: 150 | 300 | 600;
  finishPreset: CardFinishId;
  roundedCorners: boolean;
  showColorBar: boolean;
  useBleedGutter: boolean;
  signagePreset: SignagePresetId;
  signageCustomWidthCm: number;
  signageCustomHeightCm: number;
  showEyelets: boolean;
  showRulers: boolean;
  canvasZoom: CanvasZoom;
  colorContrast: number;
  colorSaturation: number;
  colorBrightness: number;
  proofMode: ProofMode;
  printSharpen: boolean;
}

export interface SignagePrintSpec {
  widthCm: number;
  heightCm: number;
  bleedCm: number;
  totalWidthCm: number;
  totalHeightCm: number;
  pdfScaleDenominator: number;
  pdfPageWidthMm: number;
  pdfPageHeightMm: number;
  pixelWidth: number;
  pixelHeight: number;
  isRollUp: boolean;
  hasEyelets: boolean;
  materialNote: string;
  scaleLabel: string;
  label: string;
}

export function computeSignagePrintSpec(settings: PrintSettings): SignagePrintSpec {
  const preset =
    SIGNAGE_PRESETS.find((p) => p.id === settings.signagePreset) ?? SIGNAGE_PRESETS[0];
  const rawW =
    settings.signagePreset === 'custom_cm'
      ? Math.max(20, Math.min(2000, Number(settings.signageCustomWidthCm) || 300))
      : preset.widthCm;
  const rawH =
    settings.signagePreset === 'custom_cm'
      ? Math.max(20, Math.min(1000, Number(settings.signageCustomHeightCm) || 100))
      : preset.heightCm;
  const bleedCm = preset.bleedCm;
  const totalWidthCm = rawW + bleedCm * 2;
  const totalHeightCm = rawH + bleedCm * 2;

  // PDF 1.4 viewer ceiling is ~508 cm (14400 pt). Export 1:1 up to 480 cm, exact 1:10 above.
  const maxDimCm = Math.max(totalWidthCm, totalHeightCm);
  const pdfScaleDenominator = maxDimCm > 480 ? 10 : 1;
  const pdfPageWidthMm = (totalWidthCm * 10) / pdfScaleDenominator;
  const pdfPageHeightMm = (totalHeightCm * 10) / pdfScaleDenominator;

  // High-resolution browser-safe raster dimensions (long edge 3600px)
  const longPx = 3600;
  const pixelWidth =
    totalWidthCm >= totalHeightCm
      ? longPx
      : Math.max(1000, Math.round(longPx * (totalWidthCm / totalHeightCm)));
  const pixelHeight =
    totalHeightCm > totalWidthCm
      ? longPx
      : Math.max(900, Math.round(longPx * (totalHeightCm / totalWidthCm)));

  const scaleLabel =
    pdfScaleDenominator === 1
      ? 'مقياس 1:1 حقيقي'
      : `مقياس 1:${pdfScaleDenominator} للمطبعة`;

  return {
    widthCm: rawW,
    heightCm: rawH,
    bleedCm,
    totalWidthCm,
    totalHeightCm,
    pdfScaleDenominator,
    pdfPageWidthMm,
    pdfPageHeightMm,
    pixelWidth,
    pixelHeight,
    isRollUp: settings.signagePreset === 'rollup_85x200',
    hasEyelets: preset.hasEyelets && settings.showEyelets,
    materialNote: preset.materialNote,
    scaleLabel,
    label: `${rawW} × ${rawH} سم · ${scaleLabel}`,
  };
}

export interface CardFinishMeta {
  id: CardFinishId;
  label: string;
  spec: string;
}

export const CARD_FINISHES: CardFinishMeta[] = [
  { id: 'matte', label: 'مطفي فاخر', spec: 'كوشيه 350 جم · سلوفان مطفي' },
  { id: 'spot_uv', label: 'سبوت UV', spec: 'مطفي + لمعة موضعية على الشعار' },
  { id: 'gold_foil', label: 'بصمة ذهبية', spec: 'مطفي + لمعان ذهبي معدني' },
];

export interface PreflightCheckItem {
  id: string;
  label: string;
  detail: string;
  ok: boolean;
}

export function computePreflightChecks(
  data: DesignData,
  settings: PrintSettings,
  showQr: boolean,
  mode: StudioMode
): PreflightCheckItem[] {
  const digits = data.phone.replace(/\D/g, '');
  const hasInfo =
    data.businessName.trim().length > 0 &&
    digits.length >= 8 &&
    data.address.trim().length > 0;

  if (mode === 'poster') {
    return [
      {
        id: 'poster-dpi',
        label: 'دقة الطباعة 300 DPI',
        detail:
          settings.posterDpi >= 300
            ? `ممتازة للمطابع (${settings.posterDpi} DPI)`
            : 'مناسبة للسوشيال فقط',
        ok: settings.posterDpi >= 300,
      },
      {
        id: 'poster-qr',
        label: 'باركود واتساب قابل للمسح',
        detail: showQr && digits.length >= 8 ? 'مفعّل ورابط صحيح' : 'فعّل QR وتحقق من الرقم',
        ok: showQr && digits.length >= 8,
      },
      {
        id: 'poster-info',
        label: 'اكتمال بيانات النشاط',
        detail: hasInfo ? 'الاسم والرقم والعنوان جاهزة' : 'أكمل البيانات الناقصة',
        ok: hasInfo,
      },
    ];
  }

  return [
    {
      id: 'card-dpi',
      label: `دقة التصدير (${settings.cardDpi} DPI)`,
      detail:
        settings.cardDpi >= 600
          ? 'جودة أوفست فائقة الحدة'
          : 'جودة قياسية 300 DPI',
      ok: settings.cardDpi >= 300,
    },
    {
      id: 'card-bleed',
      label: 'هامش القص 3 مم (Bleed)',
      detail: settings.includeBleed3mm
        ? 'محمي ضد انحراف المقص'
        : 'مُعطّل — يُفضّل تفعيله للمطبعة',
      ok: settings.includeBleed3mm,
    },
    {
      id: 'card-crop',
      label: 'علامات القص وفحص الألوان CMYK',
      detail:
        settings.showCropMarks && settings.showColorBar
          ? 'علامات القص وشريط الألوان مفعّلة'
          : 'فعّل علامات القص وشريط CMYK',
      ok: settings.showCropMarks && settings.showColorBar,
    },
    {
      id: 'card-gutter',
      label: 'فواصل القص الآمنة (ورقة A4)',
      detail: settings.useBleedGutter
        ? 'كل كرت محاط بـ Bleed منفصل'
        : 'ملاصقة بخط قص مشترك',
      ok: settings.useBleedGutter,
    },
    {
      id: 'card-info',
      label: 'البيانات وباركود واتساب QR',
      detail: hasInfo && showQr ? 'جاهز للفحص والمسح' : 'تحقق من البيانات والـ QR',
      ok: hasInfo && showQr,
    },
  ];
}

export type LogoMarkId =
  | 'droplet_spark'
  | 'wave_shield'
  | 'diamond_q'
  | 'crest_circle'
  | 'hex_modern'
  | 'coffee_bean'
  | 'medical_cross'
  | 'mobile_signal'
  | 'building_arch'
  | 'leaf_organic'
  | 'crown_star'
  | 'bolt_speed'
  | 'none';

export type LogoPlacementId = 'auto' | 'top_right' | 'top_left' | 'top_center';
export type LogoScale = 'sm' | 'md' | 'lg';
export type TextureId =
  | 'none'
  | 'cotton_paper'
  | 'linen_weave'
  | 'water_caustics'
  | 'marble_mist'
  | 'brushed_metal'
  | 'carbon_fiber'
  | 'geometric_grid';

export interface LogoMarkMeta {
  id: LogoMarkId;
  name: string;
  hint: string;
}

export const LOGO_MARKS: LogoMarkMeta[] = [
  { id: 'droplet_spark', name: 'قطرة نقاء', hint: 'مغاسل ومياه' },
  { id: 'wave_shield', name: 'درع الأمواج', hint: 'ثقة وجودة' },
  { id: 'crest_circle', name: 'ختم ملكي', hint: 'فخم ودائري' },
  { id: 'diamond_q', name: 'معيّن هندسي', hint: 'براند عصري' },
  { id: 'hex_modern', name: 'سداسي تقني', hint: 'سيارات وخدمات' },
  { id: 'coffee_bean', name: 'حبة قهوة', hint: 'كافيه ومحامص' },
  { id: 'medical_cross', name: 'شعار طبي', hint: 'عيادات وصحة' },
  { id: 'mobile_signal', name: 'إشارة موبايل', hint: 'تقنية وهواتف' },
  { id: 'building_arch', name: 'صرح معماري', hint: 'عقارات ومقاولات' },
  { id: 'leaf_organic', name: 'ورقة طبيعية', hint: 'عطور ومخبوزات' },
  { id: 'crown_star', name: 'تاج فخامة', hint: 'ملكي واستشارات' },
  { id: 'bolt_speed', name: 'سرعة وطاقة', hint: 'جيم وسيارات' },
  { id: 'none', name: 'بدون شعار', hint: 'خط فقط' },
];

export const LOGO_PLACEMENTS: Array<{ id: LogoPlacementId; label: string }> = [
  { id: 'auto', label: 'تلقائي ذكي' },
  { id: 'top_right', label: 'أعلى اليمين' },
  { id: 'top_center', label: 'أعلى الوسط' },
  { id: 'top_left', label: 'أعلى اليسار' },
];

export interface TextureMeta {
  id: TextureId;
  name: string;
}

export const PRINT_TEXTURES: TextureMeta[] = [
  { id: 'none', name: 'صافي' },
  { id: 'cotton_paper', name: 'ورق قطني' },
  { id: 'linen_weave', name: 'كتان ناعم' },
  { id: 'water_caustics', name: 'تموج مائي' },
  { id: 'marble_mist', name: 'رخام هادئ' },
  { id: 'brushed_metal', name: 'معدن مصقول' },
  { id: 'carbon_fiber', name: 'كاربون فايبر' },
  { id: 'geometric_grid', name: 'شبكة هندسية' },
];

export interface DesignData {
  businessName: string;
  servicesLine1: string;
  servicesLine2: string;
  managerLabel: string;
  deliveryLabel: string;
  phone: string;
  address: string;
  tagline: string;
  posterBadgeText: string;
  typographySystem: TypographySystemId;
  brandFont: CalligraphyFontId;
  titleScale: TitleScale;
  logoMark: LogoMarkId;
  logoPlacement: LogoPlacementId;
  logoScale: LogoScale;
  logoInitial: string;
  texture: TextureId;
  customLogoUrl?: string;
  customBgUrl?: string;
  primaryOverride?: string;
  accentOverride?: string;
}

export function resolveLogoInitial(data: Pick<DesignData, 'businessName' | 'logoInitial'>): string {
  return data.logoInitial || data.businessName.trim().charAt(0);
}

export interface TypographySystemMeta {
  id: TypographySystemId;
  name: string;
  sourceNote: string;
  description: string;
  defaultFont: CalligraphyFontId;
}

/**
 * Arabic typography systems adapted from Karim Attia's typography prompt library
 * (stacked bold chunky, geometric grid, liquid wave flow, and connected optical flow).
 */
export const TYPOGRAPHY_SYSTEMS: TypographySystemMeta[] = [
  {
    id: 'stacked_water',
    name: 'مكدس بقطرات ماء',
    sourceNote: 'Bold Chunky Stacked',
    description: 'حروف سميكة متراصة رأسياً مع قطرات ماء خفيفة',
    defaultFont: 'lalezar',
  },
  {
    id: 'geometric_grid',
    name: 'هندسي كوفي حاد',
    sourceNote: 'Geometric Arabic Grid',
    description: 'خطوط مستقيمة وزوايا حادة ونقاط معيّنة متناسقة',
    defaultFont: 'reem_kufi',
  },
  {
    id: 'wave_flow',
    name: 'انسياب موجي سائل',
    sourceNote: 'Wave Flow System',
    description: 'حروف منسابة على موجة ناعمة بروح مائية ولمعة خفيفة',
    defaultFont: 'aref_ruqaa',
  },
  {
    id: 'alex_flow',
    name: 'تدفق متصل ناعم',
    sourceNote: 'Kerning & Flow System',
    description: 'توزيع متوازن متصل مع حركة أفقية ناعمة ومقروءة',
    defaultFont: 'marhey',
  },
];

export interface PosterLayoutMeta {
  id: PosterLayoutId;
  name: string;
  subtitle: string;
}

export const POSTER_LAYOUTS: PosterLayoutMeta[] = [
  {
    id: 'splash_icons',
    name: 'بوستر المرجع النهائي A5',
    subtitle: 'التصميم المعتمد: 5 أيقونات مضيئة + جردل وفوط + QR + خط Cairo نقي',
  },
  {
    id: 'studio_collage',
    name: 'بوستر الكولاج الفاخر',
    subtitle: 'تجميع احترافي من 11 قطعة مفرغة (سيارة، فني، رذاذ، 5 خدمات)',
  },
  {
    id: 'campaign',
    name: 'بوستر الحملة الكاملة',
    subtitle: 'خلفية رذاذ وفوم احترافية + شرائط فرشاة صفراء وحمراء',
  },
  {
    id: 'cinematic',
    name: 'بوستر سينمائي',
    subtitle: 'واجهة فوم درامية + شبكة 4 خدمات مصوّرة',
  },
  {
    id: 'editorial',
    name: 'بوستر معماري مزدوج',
    subtitle: 'عنوان فني ضخم + شرائح خدمات أفقية متناسقة',
  },
  {
    id: 'promo',
    name: 'بوستر توصيل السجاد',
    subtitle: 'صور فان التوصيل والاستلام + رقم ضخم وواتساب',
  },
];

export interface FontMeta {
  id: CalligraphyFontId;
  label: string;
  styleTag: string;
  cssFamily: string;
  canvasFamily: string;
  canvasWeight: string;
}

export const CALLIGRAPHY_FONTS: FontMeta[] = [
  {
    id: 'lalezar',
    label: 'فني عريض',
    styleTag: 'Lalezar',
    cssFamily: '"Lalezar", "Cairo", sans-serif',
    canvasFamily: '"Lalezar", "Cairo", sans-serif',
    canvasWeight: '400',
  },
  {
    id: 'aref_ruqaa',
    label: 'رقعة كلاسيكي',
    styleTag: 'Aref Ruqaa',
    cssFamily: '"Aref Ruqaa", "Cairo", serif',
    canvasFamily: '"Aref Ruqaa", "Cairo", serif',
    canvasWeight: '700',
  },
  {
    id: 'marhey',
    label: 'فرشاة حيوي',
    styleTag: 'Marhey',
    cssFamily: '"Marhey", "Cairo", sans-serif',
    canvasFamily: '"Marhey", "Cairo", sans-serif',
    canvasWeight: '700',
  },
  {
    id: 'reem_kufi',
    label: 'كوفي عصري',
    styleTag: 'Reem Kufi',
    cssFamily: '"Reem Kufi", "Cairo", sans-serif',
    canvasFamily: '"Reem Kufi", "Cairo", sans-serif',
    canvasWeight: '700',
  },
  {
    id: 'cairo',
    label: 'هندسي ثقيل',
    styleTag: 'Cairo',
    cssFamily: '"Cairo", "Tajawal", sans-serif',
    canvasFamily: '"Cairo", "Tajawal", sans-serif',
    canvasWeight: '900',
  },
];

export function getFontMeta(fontId: CalligraphyFontId): FontMeta {
  return CALLIGRAPHY_FONTS.find((f) => f.id === fontId) ?? CALLIGRAPHY_FONTS[0];
}

export function getScaleFactor(scale: TitleScale): number {
  if (scale === 'huge') return 1.18;
  if (scale === 'large') return 1.07;
  return 0.94;
}

export function splitBrandTitle(fullName: string): { kicker: string; main: string } {
  const trimmed = fullName.trim();
  const match = trimmed.match(/^(مغسلة|مغسل|محل|شركة|مركز)\s+(.+)$/);
  if (match) {
    return { kicker: match[1], main: match[2] };
  }
  return { kicker: '', main: trimmed || 'اسم النشاط' };
}

export function splitMainWords(main: string): [string, string] {
  const parts = main.trim().split(/\s+/);
  if (parts.length >= 2) {
    return [parts[0], parts.slice(1).join(' ')];
  }
  return [main, ''];
}

export const CARD_SIZE_PRESETS: Record<
  CardSizePresetId,
  { label: string; widthMm: number; heightMm: number }
> = {
  eg_90x50: { label: '90 × 50 مم (المصري القياسي)', widthMm: 90, heightMm: 50 },
  eg_90x60: { label: '90 × 60 مم (9×6 سم — حديث)', widthMm: 90, heightMm: 60 },
  iso_85x55: { label: '85 × 55 مم (أوروبي ISO)', widthMm: 85, heightMm: 55 },
};

export interface PrintDimensionSpec {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  dpi: number;
  pixelWidth: number;
  pixelHeight: number;
  trimPixelWidth: number;
  trimPixelHeight: number;
  bleedPx: number;
  safeInsetPx: number;
  label: string;
}

export function computeCardPrintSpec(settings: PrintSettings): PrintDimensionSpec {
  const preset = CARD_SIZE_PRESETS[settings.cardPreset];
  const bleedMm = settings.includeBleed3mm ? 3 : 0;
  const totalWidthMm = preset.widthMm + bleedMm * 2;
  const totalHeightMm = preset.heightMm + bleedMm * 2;
  const dpi = settings.cardDpi;
  const mmToPx = (mm: number) => Math.round((mm / 25.4) * dpi);

  const trimPixelWidth = mmToPx(preset.widthMm);
  const trimPixelHeight = mmToPx(preset.heightMm);
  const bleedPx = mmToPx(bleedMm);
  const safeInsetPx = mmToPx(4); // 4mm safe text margin inside trim

  return {
    trimWidthMm: preset.widthMm,
    trimHeightMm: preset.heightMm,
    bleedMm,
    totalWidthMm,
    totalHeightMm,
    dpi,
    pixelWidth: trimPixelWidth + bleedPx * 2,
    pixelHeight: trimPixelHeight + bleedPx * 2,
    trimPixelWidth,
    trimPixelHeight,
    bleedPx,
    safeInsetPx,
    label: `${totalWidthMm} × ${totalHeightMm} مم · ${dpi} DPI`,
  };
}

export function computePosterPrintSpec(
  format: PosterFormat,
  dpi: 150 | 300 | 600
): { widthMm: number; heightMm: number; pixelWidth: number; pixelHeight: number; dpi: number; label: string } {
  const mmToPx = (mm: number) => Math.round((mm / 25.4) * dpi);
  if (format === 'a5') {
    const widthMm = 148;
    const heightMm = 210;
    return {
      widthMm,
      heightMm,
      pixelWidth: mmToPx(widthMm),
      pixelHeight: mmToPx(heightMm),
      dpi,
      label: `A5 (${widthMm}×${heightMm} مم) · ${dpi} DPI`,
    };
  }
  if (format === 'a4') {
    const widthMm = 210;
    const heightMm = 297;
    // Cap A4 at 300 DPI equivalent width if 600 DPI selected to prevent browser canvas OOM (> 34MP)
    const effectiveDpi = Math.min(dpi, 300);
    const a4MmToPx = (mm: number) => Math.round((mm / 25.4) * effectiveDpi);
    return {
      widthMm,
      heightMm,
      pixelWidth: a4MmToPx(widthMm),
      pixelHeight: a4MmToPx(heightMm),
      dpi: effectiveDpi,
      label: `A4 (${widthMm}×${heightMm} مم) · ${effectiveDpi} DPI`,
    };
  }
  if (format === 'square') {
    const px = dpi === 600 ? 3200 : dpi === 300 ? 2400 : 1400;
    return {
      widthMm: 203,
      heightMm: 203,
      pixelWidth: px,
      pixelHeight: px,
      dpi,
      label: `مربع 1:1 · ${px}×${px} px`,
    };
  }
  const pw = dpi === 600 ? 3000 : dpi === 300 ? 2400 : 1440;
  const ph = dpi === 600 ? 3750 : dpi === 300 ? 3000 : 1800;
  return {
    widthMm: 203,
    heightMm: 254,
    pixelWidth: pw,
    pixelHeight: ph,
    dpi,
    label: `طولي 4:5 · ${pw}×${ph} px`,
  };
}

export interface TemplateMeta {
  id: CardTemplateId;
  name: string;
  description: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
}

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`;

export const STUDIO_IMAGES = {
  heroWash: assetUrl('src/assets/images/poster_hero_wash_1797809684737.jpg'),
  carpet: assetUrl('src/assets/images/service_carpet_photo_1797809682814.jpg'),
  carpetVan: assetUrl('src/assets/images/service_car_photo_1797809685591.jpg'),
  carpetDeliver: assetUrl('src/assets/images/service_car_photo_1797809685591.jpg'),
  blanket: assetUrl('src/assets/images/service_blanket_photo_1797809684510.jpg'),
  car: assetUrl('src/assets/images/service_car_photo_1797809685591.jpg'),
  scooter: assetUrl('src/assets/images/service_scooter_photo_1797809686170.jpg'),
  posterSplashHero: assetUrl('src/assets/images/poster_hero_wash_1797809684737.jpg'),
};

/** Generic local reference images; none contains a stored identity or contact details. */
export const CUTOUT_IMAGES = {
  technician: assetUrl('src/assets/images/poster_hero_wash_1797809684737.jpg'),
  seats: assetUrl('src/assets/images/service_car_photo_1797809685591.jpg'),
  blankets: assetUrl('src/assets/images/service_blanket_photo_1797809684510.jpg'),
  carpet: assetUrl('src/assets/images/service_carpet_photo_1797809682814.jpg'),
  machine: assetUrl('src/assets/images/service_carpet_photo_1797809682814.jpg'),
  waveSplash: assetUrl('src/assets/images/water_droplets_tex_1797858773741.jpg'),
  sprayGun: assetUrl('src/assets/images/poster_hero_wash_1797809684737.jpg'),
  bmwFoam: assetUrl('src/assets/images/service_car_photo_1797809685591.jpg'),
  crownSplash: assetUrl('src/assets/images/poster_hero_wash_1797809684737.jpg'),
  motorcycle: assetUrl('src/assets/images/service_scooter_photo_1797809686170.jpg'),
  emblemDrop: assetUrl('src/assets/images/water_droplets_tex_1797858773741.jpg'),
};

export const TEMPLATES: TemplateMeta[] = [
  {
    id: 'photo_dark',
    name: 'الملكي السينمائي',
    description: 'خلفية غسيل فوم احترافية بتباين فاخر',
    swatchPrimary: '#06182c',
    swatchSecondary: '#0ea5e9',
    swatchAccent: '#ef4444',
  },
  {
    id: 'classic',
    name: 'الأزرق المائي (مطور)',
    description: 'تطوير احترافي للكارت القديم مع صور حقيقية',
    swatchPrimary: '#0b3a78',
    swatchSecondary: '#7dd3fc',
    swatchAccent: '#c81e1e',
  },
  {
    id: 'navy',
    name: 'الكحلي والذهبي',
    description: 'هوية فاخرة بخطوط ذهبية أنيقة للطباعة',
    swatchPrimary: '#071b36',
    swatchSecondary: '#d4af37',
    swatchAccent: '#38bdf8',
  },
  {
    id: 'clean',
    name: 'المودرن الأبيض',
    description: 'أبيض نقي مع صورة جانبية مائلة وعصرية',
    swatchPrimary: '#ffffff',
    swatchSecondary: '#0b3a78',
    swatchAccent: '#c81e1e',
  },
  {
    id: 'espresso_cream',
    name: 'إسبريسو وكريمي',
    description: 'قالب مينيمال دافئ بروح الكافيهات والمحامص (CMYK)',
    swatchPrimary: '#2c1a12',
    swatchSecondary: '#fdf6e9',
    swatchAccent: '#e85d26',
  },
  {
    id: 'teal_clinic',
    name: 'تركواز ورملي',
    description: 'هوية طبية واستشارية هادئة ومنظمة (CMYK)',
    swatchPrimary: '#164a58',
    swatchSecondary: '#fcfbf7',
    swatchAccent: '#c9a24b',
  },
  {
    id: 'charcoal_aqua',
    name: 'فحمي وأكوا',
    description: 'ستايل تقني عصري عالي التباين (CMYK)',
    swatchPrimary: '#1b2023',
    swatchSecondary: '#3ec5e5',
    swatchAccent: '#d9dfe2',
  },
  {
    id: 'obsidian_gold',
    name: 'أسود ملكي وذهبي',
    description: 'عقارات، محاماة، واستشارات فاخرة',
    swatchPrimary: '#111214',
    swatchSecondary: '#d4af37',
    swatchAccent: '#f7f4ed',
  },
  {
    id: 'emerald_ivory',
    name: 'زمردي وعاجي',
    description: 'عطور، تجميل، وبراندات راقية',
    swatchPrimary: '#0d3b2e',
    swatchSecondary: '#fbf9f3',
    swatchAccent: '#c6a15b',
  },
  {
    id: 'terracotta_sand',
    name: 'تيراكوتا ورملي',
    description: 'مطاعم، مخابز، وحلويات وديكور',
    swatchPrimary: '#b84a2d',
    swatchSecondary: '#f7efe5',
    swatchAccent: '#2b1e19',
  },
  {
    id: 'crimson_graphite',
    name: 'قرمزي وجرافيت',
    description: 'سيارات، صيانة، وجيم وخدمات سريعة',
    swatchPrimary: '#1c1e22',
    swatchSecondary: '#c81e2b',
    swatchAccent: '#ffffff',
  },
];

export const DEFAULT_DESIGN_DATA: DesignData = {
  businessName: '',
  servicesLine1: '',
  servicesLine2: '',
  managerLabel: '',
  deliveryLabel: '',
  phone: '',
  address: '',
  tagline: '',
  posterBadgeText: '',
  typographySystem: 'geometric_grid',
  brandFont: 'cairo',
  titleScale: 'large',
  logoMark: 'none',
  logoPlacement: 'auto',
  logoScale: 'md',
  logoInitial: '',
  texture: 'none',
};

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  cardPreset: 'eg_90x50',
  cardDpi: 600,
  includeBleed3mm: true,
  showCropMarks: true,
  showSafeZoneGuide: false,
  posterDpi: 300,
  finishPreset: 'matte',
  roundedCorners: false,
  showColorBar: true,
  useBleedGutter: true,
  signagePreset: 'sign_300x100',
  signageCustomWidthCm: 300,
  signageCustomHeightCm: 100,
  showEyelets: true,
  showRulers: false,
  canvasZoom: 100,
  colorContrast: 104,
  colorSaturation: 106,
  colorBrightness: 100,
  proofMode: 'rgb',
  printSharpen: true,
};


export function splitPhone(phone: string): { prefix: string; rest: string; digits: string } {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 4) {
    return {
      prefix: digits.slice(0, 3),
      rest: digits.slice(3),
      digits,
    };
  }
  return { prefix: phone, rest: '', digits };
}

export function buildWhatsAppLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.startsWith('0') ? `2${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

const DATA_STORAGE_KEY = 'q_branding_workspace_design_v1';
const PRINT_STORAGE_KEY = 'q_branding_workspace_print_v1';

export function loadDesignData(): DesignData {
  try {
    const raw = window.localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return DEFAULT_DESIGN_DATA;
    return { ...DEFAULT_DESIGN_DATA, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_DESIGN_DATA;
  }
}

export function saveDesignData(data: DesignData): void {
  try {
    window.localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function loadPrintSettings(): PrintSettings {
  try {
    const raw = window.localStorage.getItem(PRINT_STORAGE_KEY);
    if (!raw) return DEFAULT_PRINT_SETTINGS;
    return { ...DEFAULT_PRINT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PRINT_SETTINGS;
  }
}

export function savePrintSettings(settings: PrintSettings): void {
  try {
    window.localStorage.setItem(PRINT_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export interface BrandIdentity {
  id: string;
  name: string;
  category: string;
  data: DesignData;
  template: CardTemplateId;
  posterLayout: PosterLayoutId;
  showQr: boolean;
  updatedAt: number;
  isBuiltIn?: boolean;
}

export const BRAND_CATEGORIES = [
  'مغسلة وخدمات',
  'مطاعم وكافيهات',
  'عقارات ومقاولات',
  'عيادات وصحة',
  'متاجر وتجزئة',
  'هوية مخصصة',
] as const;

export const DEFAULT_BRAND_IDENTITIES: BrandIdentity[] = [];

const IDENTITIES_STORAGE_KEY = 'q_branding_identities_v1';
const LEGACY_MIGRATION_FLAG = 'q_branding_legacy_workspace_migrated_v1';

export function loadBrandIdentities(): BrandIdentity[] {
  try {
    const raw = window.localStorage.getItem(IDENTITIES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    let identities: BrandIdentity[] = Array.isArray(parsed)
      ? parsed
          .filter((item: unknown): item is BrandIdentity => Boolean(item && typeof item === 'object'))
          .map((item) => ({
            ...item,
            data: { ...DEFAULT_DESIGN_DATA, ...item.data },
          }))
      : [];

    // Preserve the previous local workspace as a private library item instead of reopening it by default.
    if (!window.localStorage.getItem(LEGACY_MIGRATION_FLAG)) {
      const legacyKey = Object.keys(window.localStorage).find((key) => key.endsWith('_studio_v4'));
      const legacyRaw = legacyKey ? window.localStorage.getItem(legacyKey) : null;
      if (legacyRaw) {
        try {
          const legacy = JSON.parse(legacyRaw);
          if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
            const legacyData = { ...DEFAULT_DESIGN_DATA, ...legacy };
            const alreadySaved = identities.some(
              (identity) => JSON.stringify(identity.data) === JSON.stringify(legacyData),
            );
            if (!alreadySaved) {
              identities = [
                ...identities,
                {
                  id: 'legacy-workspace-v1',
                  name: 'مساحة محفوظة من الإصدار السابق',
                  category: 'هوية مخصصة',
                  data: legacyData,
                  template: 'photo_dark',
                  posterLayout: 'editorial',
                  showQr: Boolean(legacyData.phone),
                  updatedAt: Date.now(),
                },
              ];
            }
          }
        } catch {
          // Leave an unreadable legacy value untouched; it can still be recovered from browser storage.
        }
      }
      window.localStorage.setItem(LEGACY_MIGRATION_FLAG, '1');
    }
    return identities;
  } catch {
    return [];
  }
}

export function saveBrandIdentities(identities: BrandIdentity[]): void {
  try {
    window.localStorage.setItem(IDENTITIES_STORAGE_KEY, JSON.stringify(identities));
  } catch {
    // Ignore storage errors
  }
}
