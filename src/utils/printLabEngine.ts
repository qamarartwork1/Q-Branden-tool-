import { buildExactPrintPdfBlob, canvasToGenericCmykCompressed, triggerBlobDownload } from './pdfExport';
import { downloadCanvasAsPrintPng } from './pngDpi';

export type PrintLabPresetId =
  | 'a5'
  | 'a4'
  | 'a3'
  | 'a2'
  | 'poster_50x70'
  | 'social_4x5'
  | 'square_1x1'
  | 'custom';

export type PrintLabFitMode = 'cover' | 'contain_blur' | 'contain_white' | 'contain_navy';
export type PrintLabOrientation = 'portrait' | 'landscape';
export type PrintLabDpi = 150 | 300 | 600;
export type PrintLabBleedMm = 0 | 3 | 5;

export interface PrintLabSizePreset {
  id: PrintLabPresetId;
  label: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number;
  note: string;
  recommendedDpi: PrintLabDpi;
}

export const PRINT_LAB_PRESETS: PrintLabSizePreset[] = [
  {
    id: 'a5',
    label: 'A5 — فلاير / بوستر متوسط',
    shortLabel: 'A5 (148×210 مم)',
    widthMm: 148,
    heightMm: 210,
    note: 'الأكثر طلباً للمغاسل والمحلات',
    recommendedDpi: 600,
  },
  {
    id: 'a4',
    label: 'A4 — بوستر قياسي / مكتبي',
    shortLabel: 'A4 (210×297 مم)',
    widthMm: 210,
    heightMm: 297,
    note: 'طباعة رقمية وأوفست قياسية',
    recommendedDpi: 300,
  },
  {
    id: 'a3',
    label: 'A3 — بوستر حائط كبير',
    shortLabel: 'A3 (297×420 مم)',
    widthMm: 297,
    heightMm: 420,
    note: 'لوحات عرض واضحة داخل المحل',
    recommendedDpi: 300,
  },
  {
    id: 'a2',
    label: 'A2 — بوستر دعائي ضخم',
    shortLabel: 'A2 (420×594 مم)',
    widthMm: 420,
    heightMm: 594,
    note: 'واجهات المحلات والمعارض',
    recommendedDpi: 150,
  },
  {
    id: 'poster_50x70',
    label: 'بوستر 50 × 70 سم',
    shortLabel: '50×70 سم',
    widthMm: 500,
    heightMm: 700,
    note: 'مقاس الفريمات التجارية الشهير',
    recommendedDpi: 150,
  },
  {
    id: 'social_4x5',
    label: 'بوست سوشيال 4:5 (عالي الدقة)',
    shortLabel: '4:5 (216×270 مم)',
    widthMm: 216,
    heightMm: 270,
    note: 'إنستجرام / فيسبوك / مطبوعات مرنة',
    recommendedDpi: 300,
  },
  {
    id: 'square_1x1',
    label: 'مربع 1:1',
    shortLabel: '1:1 (210×210 مم)',
    widthMm: 210,
    heightMm: 210,
    note: 'منشورات مربعة وستيكر كبير',
    recommendedDpi: 300,
  },
  {
    id: 'custom',
    label: 'مقاس حر مخصص (مم)',
    shortLabel: 'مقاس مخصص',
    widthMm: 200,
    heightMm: 300,
    note: 'اكتب أي عرض وارتفاع بالمليمتر',
    recommendedDpi: 300,
  },
];

export interface PrintLabSettings {
  sizePresetId: PrintLabPresetId;
  customWidthMm: number;
  customHeightMm: number;
  orientation: PrintLabOrientation;
  targetDpi: PrintLabDpi;
  bleedMm: PrintLabBleedMm;
  fitMode: PrintLabFitMode;
  showCropMarks: boolean;
  showSafeZone: boolean;
  showColorBar: boolean;
  denoise: boolean;
  sharpenAmount: number; // 0..100
  brightness: number; // 60..140
  contrast: number; // 60..150
  saturation: number; // 0..160
  warmth: number; // -30..30
  gamma: number; // 0.7..1.4 (>1 lifts midtones to compensate for ink dot gain)
  grayscale: boolean;
  inkWarning: boolean;
}

export const DEFAULT_PRINT_LAB_SETTINGS: PrintLabSettings = {
  sizePresetId: 'a5',
  customWidthMm: 200,
  customHeightMm: 300,
  orientation: 'portrait',
  targetDpi: 600,
  bleedMm: 3,
  fitMode: 'cover',
  showCropMarks: true,
  showSafeZone: true,
  showColorBar: true,
  denoise: false,
  sharpenAmount: 32,
  brightness: 103,
  contrast: 106,
  saturation: 105,
  warmth: 0,
  gamma: 1.04,
  grayscale: false,
  inkWarning: false,
};

export interface PrintLabColorPreset {
  id: string;
  label: string;
  note: string;
  values: Partial<PrintLabSettings>;
}

export const PRINT_LAB_COLOR_PRESETS: PrintLabColorPreset[] = [
  {
    id: 'original',
    label: 'أصلي بدون تعديل',
    note: 'يحافظ على ألوان الصورة كما هي',
    values: {
      denoise: false,
      sharpenAmount: 0,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      gamma: 1,
      grayscale: false,
    },
  },
  {
    id: 'offset_comp',
    label: 'تعويض حبر المطبعة',
    note: 'يمنع بهتان أو غمقان الألوان على الورق',
    values: {
      denoise: false,
      sharpenAmount: 32,
      brightness: 104,
      contrast: 107,
      saturation: 106,
      warmth: 2,
      gamma: 1.07,
      grayscale: false,
    },
  },
  {
    id: 'glossy',
    label: 'جلوسي لامع فاخر',
    note: 'تباين قوي وزرقان وذهبي زاهي',
    values: {
      denoise: false,
      sharpenAmount: 42,
      brightness: 102,
      contrast: 112,
      saturation: 116,
      warmth: 0,
      gamma: 1.02,
      grayscale: false,
    },
  },
  {
    id: 'matte',
    label: 'مات متوازن',
    note: 'ظلال مفتوحة وحدّة متوسطة ناعمة',
    values: {
      denoise: false,
      sharpenAmount: 26,
      brightness: 106,
      contrast: 103,
      saturation: 104,
      warmth: 3,
      gamma: 1.1,
      grayscale: false,
    },
  },
  {
    id: 'rescue',
    label: 'إنقاذ وتكبير صورة ضعيفة',
    note: 'تنعيم تشويش JPEG + حدة تفاصيل قوية',
    values: {
      denoise: true,
      sharpenAmount: 68,
      brightness: 104,
      contrast: 110,
      saturation: 108,
      warmth: 0,
      gamma: 1.05,
      grayscale: false,
    },
  },
];

export interface PrintLabComputedSpec {
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  targetPixelWidth: number;
  targetPixelHeight: number;
  effectiveDpi: number;
  requestedDpi: PrintLabDpi;
  wasCapped: boolean;
  upscaleRatio: number;
  sourceEffectiveDpi: number;
  qualityLabel: string;
  qualityTone: 'emerald' | 'sky' | 'amber' | 'rose';
}

// Browser-safe high-resolution Canvas limits (~18M px, max edge 4961 px for true A5 @ 600 DPI!)
const MAX_CANVAS_EDGE = 5000;
const MAX_CANVAS_PIXELS = 18_000_000;

export function computePrintLabSpec(
  settings: PrintLabSettings,
  srcWidth = 0,
  srcHeight = 0
): PrintLabComputedSpec {
  const preset =
    PRINT_LAB_PRESETS.find((p) => p.id === settings.sizePresetId) ?? PRINT_LAB_PRESETS[0];

  let wMm =
    settings.sizePresetId === 'custom'
      ? Math.max(40, Math.min(2000, Number(settings.customWidthMm) || 200))
      : preset.widthMm;
  let hMm =
    settings.sizePresetId === 'custom'
      ? Math.max(40, Math.min(2500, Number(settings.customHeightMm) || 300))
      : preset.heightMm;

  if (settings.orientation === 'landscape' && hMm > wMm) {
    [wMm, hMm] = [hMm, wMm];
  } else if (settings.orientation === 'portrait' && wMm > hMm) {
    [wMm, hMm] = [hMm, wMm];
  }

  const bleedMm = settings.bleedMm;
  const totalWidthMm = wMm + bleedMm * 2;
  const totalHeightMm = hMm + bleedMm * 2;

  const rawW = (totalWidthMm / 25.4) * settings.targetDpi;
  const rawH = (totalHeightMm / 25.4) * settings.targetDpi;

  let scaleDown = 1;
  if (Math.max(rawW, rawH) > MAX_CANVAS_EDGE) {
    scaleDown = Math.min(scaleDown, MAX_CANVAS_EDGE / Math.max(rawW, rawH));
  }
  if (rawW * rawH * scaleDown * scaleDown > MAX_CANVAS_PIXELS) {
    scaleDown = Math.min(scaleDown, Math.sqrt(MAX_CANVAS_PIXELS / (rawW * rawH)));
  }

  const targetPixelWidth = Math.max(400, Math.round(rawW * scaleDown));
  const targetPixelHeight = Math.max(400, Math.round(rawH * scaleDown));
  const effectiveDpi = Math.round((targetPixelWidth / (totalWidthMm / 25.4)) * 10) / 10;
  const wasCapped = scaleDown < 0.99;
  const bleedPixelWidth =
    bleedMm > 0 && totalWidthMm > 0
      ? (targetPixelWidth * bleedMm) / totalWidthMm
      : 0;
  const bleedPixelHeight =
    bleedMm > 0 && totalHeightMm > 0
      ? (targetPixelHeight * bleedMm) / totalHeightMm
      : 0;
  const containWidth = targetPixelWidth - bleedPixelWidth * 2;
  const containHeight = targetPixelHeight - bleedPixelHeight * 2;
  const fitScale =
    srcWidth > 0 && srcHeight > 0
      ? settings.fitMode === 'cover'
        ? Math.max(targetPixelWidth / srcWidth, targetPixelHeight / srcHeight)
        : Math.min(containWidth / srcWidth, containHeight / srcHeight)
      : 1;
  const upscaleRatio = fitScale;
  // Report source detail at the image's actual placed print size, not the canvas DPI.
  const sourceEffectiveDpi =
    srcWidth > 0 && srcHeight > 0
      ? Math.round((effectiveDpi / Math.max(0.0001, fitScale)) * 10) / 10
      : effectiveDpi;

  let qualityLabel = 'ممتاز للطباعة الفاخرة';
  let qualityTone: PrintLabComputedSpec['qualityTone'] = 'emerald';
  if (effectiveDpi >= 280 && sourceEffectiveDpi >= 180) {
    qualityLabel = 'ممتاز للطباعة الاحترافية';
    qualityTone = 'emerald';
  } else if (effectiveDpi >= 180 && sourceEffectiveDpi >= 110) {
    qualityLabel = 'جيد جداً — جاهز للمطبعة';
    qualityTone = 'sky';
  } else if (effectiveDpi >= 110 && sourceEffectiveDpi >= 65) {
    qualityLabel = 'مقبول للمسافات (يفضّل تفعيل الحدة)';
    qualityTone = 'amber';
  } else {
    qualityLabel = 'المصدر صغير — فعّل «إنقاذ صورة ضعيفة»';
    qualityTone = 'rose';
  }

  return {
    trimWidthMm: wMm,
    trimHeightMm: hMm,
    bleedMm,
    totalWidthMm,
    totalHeightMm,
    targetPixelWidth,
    targetPixelHeight,
    effectiveDpi,
    requestedDpi: settings.targetDpi,
    wasCapped,
    upscaleRatio: Math.round(upscaleRatio * 100) / 100,
    sourceEffectiveDpi,
    qualityLabel,
    qualityTone,
  };
}

/**
 * Progressive stepwise bicubic-like upscaler.
 * Stepping up in <= 1.65x increments avoids soft/mushy single-pass resamples.
 */
function drawProgressiveScaled(
  source: HTMLImageElement | HTMLCanvasElement,
  targetW: number,
  targetH: number
): HTMLCanvasElement {
  const sw = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;

  let current: HTMLImageElement | HTMLCanvasElement = source;
  let cw = Math.max(1, sw);
  let ch = Math.max(1, sh);

  // Upscale gradually in crisp 1.6x steps
  while (cw * 1.65 < targetW && ch * 1.65 < targetH) {
    const nextW = Math.round(cw * 1.6);
    const nextH = Math.round(ch * 1.6);
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sctx = step.getContext('2d');
    if (!sctx) break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(current, 0, 0, nextW, nextH);
    current = step;
    cw = nextW;
    ch = nextH;
  }

  // Downscale gently if shrinking heavily (> 2x)
  while (cw * 0.48 > targetW && ch * 0.48 > targetH) {
    const nextW = Math.round(cw * 0.5);
    const nextH = Math.round(ch * 0.5);
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sctx = step.getContext('2d');
    if (!sctx) break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(current, 0, 0, nextW, nextH);
    current = step;
    cw = nextW;
    ch = nextH;
  }

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.drawImage(current, 0, 0, targetW, targetH);
  }
  return out;
}

/**
 * Lightweight 3x3 edge-preserving denoise to soften JPEG ringing blocks before sharpening.
 */
function applyGentleDenoise(data: Uint8ClampedArray, w: number, h: number) {
  const src = new Uint8ClampedArray(data);
  const threshold = 24;
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = (row + x) * 4;
      const cr = src[idx];
      const cg = src[idx + 1];
      const cb = src[idx + 2];

      let sr = cr * 2;
      let sg = cg * 2;
      let sb = cb * 2;
      let sw = 2;

      const neighbors = [idx - 4, idx + 4, idx - w * 4, idx + w * 4];
      for (const n of neighbors) {
        const dr = Math.abs(src[n] - cr);
        const dg = Math.abs(src[n + 1] - cg);
        const db = Math.abs(src[n + 2] - cb);
        if (dr + dg + db < threshold * 3) {
          sr += src[n];
          sg += src[n + 1];
          sb += src[n + 2];
          sw += 1;
        }
      }
      data[idx] = sr / sw;
      data[idx + 1] = sg / sw;
      data[idx + 2] = sb / sw;
    }
  }
}

/**
 * Real 3x3 Unsharp Mask pass tuned for Arabic print typography and fine foam textures.
 */
function applyUnsharpMask(data: Uint8ClampedArray, w: number, h: number, strength01: number) {
  if (strength01 <= 0.01) return;
  const src = new Uint8ClampedArray(data);
  const amount = strength01 * 0.72;
  const center = 1 + 4 * amount;
  const edge = -amount;

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = (row + x) * 4;
      const up = i - w * 4;
      const dn = i + w * 4;
      const lt = i - 4;
      const rt = i + 4;

      data[i] = src[i] * center + (src[up] + src[dn] + src[lt] + src[rt]) * edge;
      data[i + 1] = src[i + 1] * center + (src[up + 1] + src[dn + 1] + src[lt + 1] + src[rt + 1]) * edge;
      data[i + 2] = src[i + 2] * center + (src[up + 2] + src[dn + 2] + src[lt + 2] + src[rt + 2]) * edge;
    }
  }
}

/**
 * Draws commercial crop marks and CMYK color control bar inside the bleed margin.
 */
function drawPrepressGuides(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spec: PrintLabComputedSpec,
  settings: PrintLabSettings
) {
  const pxPerMm = w / spec.totalWidthMm;
  const bleedPx = spec.bleedMm * pxPerMm;
  const trimX = bleedPx;
  const trimY = bleedPx;
  const trimW = w - bleedPx * 2;
  const trimH = h - bleedPx * 2;

  if (settings.showCropMarks && bleedPx >= 4) {
    const markLen = Math.max(8, bleedPx * 0.85);
    const gap = Math.max(2, bleedPx * 0.16);
    const lw = Math.max(1.2, pxPerMm * 0.25);

    ctx.save();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = lw;
    ctx.beginPath();

    // Top-left
    ctx.moveTo(trimX - gap - markLen, trimY);
    ctx.lineTo(trimX - gap, trimY);
    ctx.moveTo(trimX, trimY - gap - markLen);
    ctx.lineTo(trimX, trimY - gap);
    // Top-right
    ctx.moveTo(trimX + trimW + gap, trimY);
    ctx.lineTo(trimX + trimW + gap + markLen, trimY);
    ctx.moveTo(trimX + trimW, trimY - gap - markLen);
    ctx.lineTo(trimX + trimW, trimY - gap);
    // Bottom-left
    ctx.moveTo(trimX - gap - markLen, trimY + trimH);
    ctx.lineTo(trimX - gap, trimY + trimH);
    ctx.moveTo(trimX, trimY + trimH + gap);
    ctx.lineTo(trimX, trimY + trimH + gap + markLen);
    // Bottom-right
    ctx.moveTo(trimX + trimW + gap, trimY + trimH);
    ctx.lineTo(trimX + trimW + gap + markLen, trimY + trimH);
    ctx.moveTo(trimX + trimW, trimY + trimH + gap);
    ctx.lineTo(trimX + trimW, trimY + trimH + gap + markLen);
    ctx.stroke();

    // White halo underlay on dark prints so marks always stay visible
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  if (settings.showColorBar && bleedPx >= 10) {
    const patches = ['#00adee', '#ec008c', '#fff200', '#231f20', '#00a651', '#2e3192', '#ed1c24', '#808285'];
    const pH = Math.max(4, bleedPx * 0.52);
    const pW = pH * 1.9;
    const totalBarW = patches.length * pW;
    const startX = (w - totalBarW) / 2;
    const y = Math.max(1, (bleedPx - pH) / 2);

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(startX - 2, y - 1, totalBarW + 4, pH + 2);
    patches.forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.fillRect(startX + idx * pW, y, pW, pH);
    });
    ctx.restore();
  }
}

export interface RenderPrintLabOptions {
  /** Max long edge for snappy live preview rendering (0 = full print resolution). */
  previewMaxEdge?: number;
  /** Draw actual crop marks & CMYK strip into output pixels (true on PDF/PNG export). */
  includeGuides?: boolean;
  /** Skip color/sharpen pipeline (used to render the "Before" comparison side). */
  bypassEnhancements?: boolean;
}

/**
 * Core mastering renderer used identically by both live preview and final print exports.
 */
export function renderPrintLabCanvas(
  sourceImg: HTMLImageElement,
  settings: PrintLabSettings,
  options: RenderPrintLabOptions = {}
): { canvas: HTMLCanvasElement; spec: PrintLabComputedSpec } {
  const srcW = sourceImg.naturalWidth || sourceImg.width;
  const srcH = sourceImg.naturalHeight || sourceImg.height;
  const spec = computePrintLabSpec(settings, srcW, srcH);

  let outW = spec.targetPixelWidth;
  let outH = spec.targetPixelHeight;
  if (options.previewMaxEdge && options.previewMaxEdge > 0) {
    const maxEdge = Math.max(outW, outH);
    if (maxEdge > options.previewMaxEdge) {
      const s = options.previewMaxEdge / maxEdge;
      outW = Math.max(240, Math.round(outW * s));
      outH = Math.max(240, Math.round(outH * s));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { canvas, spec };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Backdrop fill for Contain modes
  if (settings.fitMode === 'contain_white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
  } else if (settings.fitMode === 'contain_navy') {
    ctx.fillStyle = '#04142b';
    ctx.fillRect(0, 0, outW, outH);
  } else if (settings.fitMode === 'contain_blur') {
    const covScale = Math.max(outW / srcW, outH / srcH);
    const bw = srcW * covScale;
    const bh = srcH * covScale;
    ctx.save();
    ctx.filter = `blur(${Math.round(Math.max(outW, outH) * 0.025)}px) brightness(0.72)`;
    ctx.drawImage(sourceImg, (outW - bw) / 2, (outH - bh) / 2, bw, bh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#04142b';
    ctx.fillRect(0, 0, outW, outH);
  }

  // Compute placement rect
  const bleedPxX =
    spec.bleedMm > 0 ? (outW * spec.bleedMm) / spec.totalWidthMm : 0;
  const bleedPxY =
    spec.bleedMm > 0 ? (outH * spec.bleedMm) / spec.totalHeightMm : 0;
  const fitAreaW = settings.fitMode === 'cover' ? outW : outW - bleedPxX * 2;
  const fitAreaH = settings.fitMode === 'cover' ? outH : outH - bleedPxY * 2;
  const fitOriginX = settings.fitMode === 'cover' ? 0 : bleedPxX;
  const fitOriginY = settings.fitMode === 'cover' ? 0 : bleedPxY;
  const fitScale =
    settings.fitMode === 'cover'
      ? Math.max(outW / srcW, outH / srcH)
      : Math.min(fitAreaW / srcW, fitAreaH / srcH);
  const drawW = Math.round(srcW * fitScale);
  const drawH = Math.round(srcH * fitScale);
  const drawX = Math.round(fitOriginX + (fitAreaW - drawW) / 2);
  const drawY = Math.round(fitOriginY + (fitAreaH - drawH) / 2);

  // Progressive high-quality upscaling pass
  const scaled = drawProgressiveScaled(sourceImg, drawW, drawH);

  // Optional enhancements skipped on "Before" split comparison
  if (!options.bypassEnhancements) {
    // 1. CSS hardware color pre-pass (fast & lossless on Chrome/Safari/Firefox)
    const bright = settings.brightness;
    const contr = settings.contrast;
    const sat = settings.grayscale ? 0 : settings.saturation;
    const filt = `brightness(${bright}%) contrast(${contr}%) saturate(${sat}%)`;

    const graded = document.createElement('canvas');
    graded.width = outW;
    graded.height = outH;
    const gctx = graded.getContext('2d');
    if (gctx) {
      gctx.imageSmoothingEnabled = true;
      gctx.imageSmoothingQuality = 'high';
      if (settings.fitMode !== 'cover') {
        gctx.drawImage(canvas, 0, 0);
      }
      gctx.filter = filt;
      gctx.drawImage(scaled, drawX, drawY, drawW, drawH);
      gctx.filter = 'none';
      ctx.drawImage(graded, 0, 0);
    }

    // 2. Pixel-level prepress mastering: Gamma (ink-gain), Warmth, Denoise, Unsharp Mask, Ink Limit Warning
    const needsPixelPass =
      settings.denoise ||
      settings.sharpenAmount > 0 ||
      Math.abs(settings.gamma - 1) > 0.01 ||
      settings.warmth !== 0 ||
      settings.inkWarning;

    if (needsPixelPass && outW * outH <= MAX_CANVAS_PIXELS) {
      try {
        const imgData = ctx.getImageData(0, 0, outW, outH);
        const d = imgData.data;

        if (settings.denoise && outW * outH <= 14_000_000) {
          applyGentleDenoise(d, outW, outH);
        }

        if (Math.abs(settings.gamma - 1) > 0.01 || settings.warmth !== 0) {
          const invGamma = 1 / settings.gamma;
          const lut = new Uint8Array(256);
          for (let i = 0; i < 256; i++) {
            lut[i] = Math.min(255, Math.max(0, Math.round(Math.pow(i / 255, invGamma) * 255)));
          }
          const warmShift = settings.warmth * 0.9;
          for (let i = 0; i < d.length; i += 4) {
            let r = lut[d[i]];
            let g = lut[d[i + 1]];
            let b = lut[d[i + 2]];
            if (warmShift !== 0) {
              r = Math.min(255, Math.max(0, r + warmShift));
              b = Math.min(255, Math.max(0, b - warmShift));
            }
            d[i] = r;
            d[i + 1] = g;
            d[i + 2] = b;
          }
        }

        if (settings.sharpenAmount > 0 && outW * outH <= 18_500_000) {
          applyUnsharpMask(d, outW, outH, settings.sharpenAmount / 100);
        }

        if (settings.inkWarning) {
          // Highlight approximate CMYK ink overload (TAC > 300%) in crisp warning magenta
          for (let i = 0; i < d.length; i += 4) {
            const rn = d[i] / 255;
            const gn = d[i + 1] / 255;
            const bn = d[i + 2] / 255;
            const k = 1 - Math.max(rn, gn, bn);
            if (k < 0.999) {
              const c = (1 - rn - k) / (1 - k);
              const m = (1 - gn - k) / (1 - k);
              const y = (1 - bn - k) / (1 - k);
              const tac = (c + m + y + k) * 100;
              if (tac > 300) {
                d[i] = 255;
                d[i + 1] = 20;
                d[i + 2] = 160;
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      } catch {
        // Ignore tainted canvas gracefully
      }
    }
  } else {
    ctx.drawImage(scaled, drawX, drawY, drawW, drawH);
  }

  if (options.includeGuides && !options.bypassEnhancements) {
    drawPrepressGuides(ctx, outW, outH, spec, settings);
  }

  return { canvas, spec };
}

export async function exportPrintLabPdf(
  sourceImg: HTMLImageElement,
  settings: PrintLabSettings,
  baseName: string
): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const { canvas, spec } = renderPrintLabCanvas(sourceImg, settings, {
    includeGuides: true,
    bypassEnhancements: false,
  });

  // CMYK raster XObject, exact physical page size, and PDF Trim/Bleed boxes.
  // This uses generic DeviceCMYK separation, not a printer-specific ICC profile.
  const cmykCompressedData = await canvasToGenericCmykCompressed(canvas);
  const blob = buildExactPrintPdfBlob(
    [
      {
        jpegDataUrl: '',
        cmykCompressedData,
        widthPx: canvas.width,
        heightPx: canvas.height,
        pageWidthMm: spec.totalWidthMm,
        pageHeightMm: spec.totalHeightMm,
        bleedMm: spec.bleedMm,
      },
    ],
    { title: `${baseName} — ${spec.trimWidthMm}x${spec.trimHeightMm}mm ${spec.effectiveDpi}DPI — Generic DeviceCMYK` }
  );

  triggerBlobDownload(
    blob,
    `Q-Branding-PrintLab-${spec.trimWidthMm}x${spec.trimHeightMm}mm-${Math.round(spec.effectiveDpi)}dpi.pdf`
  );
  return {
    width: canvas.width,
    height: canvas.height,
    dpi: Math.round(spec.effectiveDpi),
    sizeKB: Math.round(blob.size / 1024),
  };
}

export async function exportPrintLabPng(
  sourceImg: HTMLImageElement,
  settings: PrintLabSettings
): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const { canvas, spec } = renderPrintLabCanvas(sourceImg, settings, {
    includeGuides: true,
    bypassEnhancements: false,
  });
  return downloadCanvasAsPrintPng(
    canvas,
    Math.round(spec.effectiveDpi),
    `Q-Branding-PrintLab-${spec.trimWidthMm}x${spec.trimHeightMm}mm-${Math.round(spec.effectiveDpi)}dpi.png`
  );
}

export async function exportPrintLabJpeg(
  sourceImg: HTMLImageElement,
  settings: PrintLabSettings
): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const { canvas, spec } = renderPrintLabCanvas(sourceImg, settings, {
    includeGuides: true,
    bypassEnhancements: false,
  });
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('تعذر إنشاء ملف JPEG'))),
      'image/jpeg',
      0.98
    );
  });
  triggerBlobDownload(
    blob,
    `Q-Branding-PrintLab-${spec.trimWidthMm}x${spec.trimHeightMm}mm-${Math.round(spec.effectiveDpi)}dpi.jpg`
  );
  return {
    width: canvas.width,
    height: canvas.height,
    dpi: Math.round(spec.effectiveDpi),
    sizeKB: Math.round(blob.size / 1024),
  };
}

export async function exportPrintLabSvg(
  sourceImg: HTMLImageElement,
  settings: PrintLabSettings
): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const { canvas, spec } = renderPrintLabCanvas(sourceImg, settings, {
    includeGuides: false,
    bypassEnhancements: false,
  });
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const tw = spec.totalWidthMm;
  const th = spec.totalHeightMm;
  const b = spec.bleedMm;
  const trimW = spec.trimWidthMm;
  const trimH = spec.trimHeightMm;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${tw}mm" height="${th}mm" viewBox="0 0 ${tw} ${th}">
  <g id="layer-artwork">
    <image href="${dataUrl}" x="0" y="0" width="${tw}" height="${th}" preserveAspectRatio="none" />
  </g>
  ${
    b > 0
      ? `<g id="layer-trim-guides" fill="none" stroke="#00aeef" stroke-width="0.25" stroke-dasharray="2 1.5">
    <rect x="${b}" y="${b}" width="${trimW}" height="${trimH}" />
  </g>`
      : ''
  }
</svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(
    blob,
    `Q-Branding-PrintLab-${trimW}x${trimH}mm-${Math.round(spec.effectiveDpi)}dpi.svg`
  );
  return {
    width: canvas.width,
    height: canvas.height,
    dpi: Math.round(spec.effectiveDpi),
    sizeKB: Math.round(blob.size / 1024),
  };
}
