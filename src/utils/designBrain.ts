import {
  computeCardPrintSpec,
  computePosterPrintSpec,
  computeSignagePrintSpec,
  DEFAULT_DESIGN_DATA,
  type CardTemplateId,
  type DesignData,
  type PosterLayoutId,
  type PrintSettings,
  type SignageLayoutId,
  type StudioMode,
  type TextureId,
  type TypographySystemId,
} from '../types/card';

export interface DesignConcept {
  id: string;
  name: string;
  rationale: string;
  template: CardTemplateId;
  typographySystem: TypographySystemId;
  texture: TextureId;
  palette: string[];
  data: DesignData;
}

export interface ExportRoute {
  mode: StudioMode;
  label: string;
  format: string;
  dimensions: string;
  dimensionsPx: string;
  reason: string;
  layout: PosterLayoutId | SignageLayoutId | null;
}

/** Explicit art-direction rules: deterministic suggestions, not a generative model. */
export const DESIGN_RULES = [
  { id: 'hierarchy', rule: 'Use title, service, and contact as the default hierarchy; treat grid and spacing as editable heuristics, not universal measurements.', why: 'A template is a starting point; the user can still change the hierarchy and content.', source: 'Q Branding templates: src/types/card.ts' },
  { id: 'contrast', rule: 'For web-content text, WCAG 2.2 AA contrast is 4.5:1 for normal text and 3:1 for large text. These are not print-proof guarantees.', why: 'Do not imply screen contrast thresholds replace a physical print proof.', source: 'W3C WCAG 2.2, SC 1.4.3', url: 'https://www.w3.org/TR/WCAG22/#contrast-minimum' },
  { id: 'bleed', rule: 'The business-card route uses the app setting for 3 mm bleed on each edge; confirm the printer’s own spec before production.', why: 'Bleed depends on the job and supplier; 3 mm is this app’s configured default, not a universal standard.', source: 'Q Branding: computeCardPrintSpec in src/types/card.ts' },
  { id: 'resolution', rule: 'Pixel dimensions come from millimetres ÷ 25.4 × the selected DPI. DPI remains a user/output choice, not an automatic quality guarantee.', why: 'The route planner exposes the actual renderer dimensions without inventing a benchmark.', source: 'Q Branding: computeCardPrintSpec / computePosterPrintSpec in src/types/card.ts' },
  { id: 'color-management', rule: 'A print CMYK conversion requires the intended output color profile. This app’s card PNG/PDF workflow is RGB; its CMYK soft-proof/color-bar UI is not a CMYK file conversion.', why: 'A CMYK label or swatch is not proof that exported pixels use a CMYK profile.', source: 'Adobe color-profile guidance; current Q Branding exporters', url: 'https://helpx.adobe.com/photoshop/using/working-with-color-profiles.html' },
  { id: 'arabic-rtl', rule: 'The existing canvas renderer sets RTL text direction and loads Arabic fonts; visually review shaping, line breaks, and font fallback on the final output.', why: 'Direction alone does not guarantee every font or text passage will fit the print layout.', source: 'Q Branding: src/utils/exportCanvas.ts and src/utils/canvasGraphics.ts' },
  { id: 'vector-editing', rule: 'Current print SVG export embeds a rendered PNG plus vector trim guides. General Boolean path editing and a full editable vector scene are not implemented.', why: 'Describe current output honestly; do not present the SVG wrapper as Illustrator-equivalent source geometry.', source: 'Q Branding: downloadPrintArtboardSvg in src/utils/vectorExport.ts' },
  { id: 'generation', rule: 'The brief engine creates three deterministic, editable template treatments locally; it does not call or claim an AI/image model.', why: 'No paid API, key, network connection, or model entitlement is required for this workflow.', source: 'Q Branding: src/utils/designBrain.ts' },
];

const profiles: Array<Pick<DesignConcept, 'id' | 'name' | 'rationale' | 'template' | 'typographySystem' | 'texture' | 'palette'>> = [
  { id: 'premium', name: 'فخامة هادئة', rationale: 'تباين داكن مع لمسة ذهبية، مناسب للعلامات الراقية والخدمات عالية القيمة.', template: 'obsidian_gold', typographySystem: 'geometric_grid', texture: 'brushed_metal', palette: ['#111214', '#d4af37', '#f7f4ed'] },
  { id: 'bright', name: 'وضوح وحركة', rationale: 'خلفية فاتحة ولمسة أكوا، لإبراز اسم النشاط والخدمة بسرعة.', template: 'teal_clinic', typographySystem: 'stacked_water', texture: 'none', palette: ['#164a58', '#fcfbf7', '#c9a24b'] },
  { id: 'bold', name: 'جرأة معاصرة', rationale: 'فحمي وقرمزي بعناوين قوية، مناسب للعروض والخدمات السريعة.', template: 'crimson_graphite', typographySystem: 'wave_flow', texture: 'geometric_grid', palette: ['#1c1e22', '#c81e2b', '#ffffff'] },
];

function domainProfile(text: string) {
  const t = text.toLowerCase();
  if (/clinic|medical|doctor|عيادة|طبيب|طب|اسنان|أسنان|علاج/.test(t)) return profiles[1];
  if (/lux|premium|jewel|gold|عطر|مجوهر|ذهب|فاخر|محام|عقار/.test(t)) return profiles[0];
  if (/car|wash|auto|gym|offer|مغسل|سيار|غسيل|جيم|صيانة|عرض/.test(t)) return profiles[2];
  return profiles[0];
}

function labeledValue(brief: string, labels: string): string | undefined {
  const match = brief.match(new RegExp(`(?:${labels})\\s*[:：-]\\s*([^\\n،,]+)`, 'i'))?.[1]?.trim();
  return match ? match.slice(0, 80) : undefined;
}

function businessNameFromBrief(brief: string): string {
  return labeledValue(brief, 'اسم(?:\\s+النشاط|\\s+البراند)?|brand|business')
    ?? DEFAULT_DESIGN_DATA.businessName;
}

export function generateDesignConcepts(brief: string): DesignConcept[] {
  const base = DEFAULT_DESIGN_DATA;
  const name = businessNameFromBrief(brief);
  const services = labeledValue(brief, 'خدمات(?:\\s+النشاط)?|services');
  const tagline = labeledValue(brief, 'الشعار(?:\\s+النصي)?|tagline');
  const preferred = domainProfile(brief);
  const ordered = [preferred, ...profiles.filter((item) => item.id !== preferred.id)];
  return ordered.map((profile) => ({
    ...profile,
    data: {
      ...base,
      businessName: name,
      ...(services ? { servicesLine1: services } : {}),
      ...(tagline ? { tagline } : {}),
      typographySystem: profile.typographySystem,
      texture: profile.texture,
      logoInitial: '',
    },
  }));
}

export function buildExportRoutes(settings: PrintSettings): ExportRoute[] {
  const card = computeCardPrintSpec(settings);
  const poster = computePosterPrintSpec('a4', settings.posterDpi);
  const signage = computeSignagePrintSpec(settings);
  return [
    {
      mode: 'card', label: 'كارت مطبوع', format: 'PNG عالي الدقة',
      dimensions: `${card.totalWidthMm} × ${card.totalHeightMm} مم مع نزف ${card.bleedMm} مم`,
      dimensionsPx: `${card.pixelWidth} × ${card.pixelHeight} px عند ${card.dpi} DPI`,
      reason: 'أفضل مسار لملف جاهز للمطبعة؛ يشمل إعداد النزف المقاس في الاستوديو.', layout: null,
    },
    {
      mode: 'poster', label: 'بوستر A4', format: 'PDF أو PNG',
      dimensions: `${poster.widthMm} × ${poster.heightMm} مم`,
      dimensionsPx: `${poster.pixelWidth} × ${poster.pixelHeight} px عند ${poster.dpi} DPI`,
      reason: 'A4 عند أقصى دقة مدعومة بدون تجاوز حد مساحة اللوحة في المتصفح.', layout: 'editorial',
    },
    {
      mode: 'signage', label: 'يافطة / بانر', format: 'PDF أو PNG',
      dimensions: `${signage.totalWidthCm} × ${signage.totalHeightCm} سم · ${signage.scaleLabel}`,
      dimensionsPx: `${signage.pixelWidth} × ${signage.pixelHeight} px`,
      reason: 'يحافظ على مقاس اليافطة ويعرض مقياس PDF الفعلي قبل التصدير.', layout: 'storefront_bold',
    },
  ];
}
