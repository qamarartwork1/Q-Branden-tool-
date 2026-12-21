import type { PrintSettings, ProofMode } from '../types/card';

export interface CmykValues {
  c: number;
  m: number;
  y: number;
  k: number;
  tac: number;
}

/**
 * Converts a CSS hex color (#rrggbb) to approximate FOGRA39 CMYK ink values
 * and Total Area Coverage (TAC%) for commercial press preflight checks.
 */
export function hexToCmyk(hex: string): CmykValues {
  const clean = (hex || '#000000').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const k = 1 - Math.max(r, g, b);
  if (k >= 0.999) {
    return { c: 0, m: 0, y: 0, k: 100, tac: 100 };
  }
  const c = Math.round(((1 - r - k) / (1 - k)) * 100);
  const m = Math.round(((1 - g - k) / (1 - k)) * 100);
  const y = Math.round(((1 - b - k) / (1 - k)) * 100);
  const kPct = Math.round(k * 100);
  return {
    c,
    m,
    y,
    k: kPct,
    tac: c + m + y + kPct,
  };
}

/**
 * Returns the exact CSS filter string matching the selected Photoshop-style
 * soft-proof mode and user color calibration sliders.
 */
export function buildArtboardFilter(
  brightness: number,
  contrast: number,
  saturation: number,
  proofMode: ProofMode
): string {
  if (proofMode === 'cmyk_soft') {
    // Simulates FOGRA39 matte offset/vinyl ink gamut compression
    const b = Math.round(brightness * 0.97);
    const c = Math.round(contrast * 0.92);
    const s = Math.round(saturation * 0.80);
    return `brightness(${b}%) contrast(${c}%) saturate(${s}%) sepia(5%)`;
  }
  if (proofMode === 'grayscale') {
    return `brightness(${brightness}%) contrast(${Math.round(contrast * 1.08)}%) grayscale(100%)`;
  }
  if (proofMode === 'ink_warning') {
    // Highlights dark ink density areas & weak light highlights
    return `brightness(${brightness}%) contrast(${Math.round(contrast * 1.35)}%) saturate(${Math.round(saturation * 1.25)}%)`;
  }
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
}

/**
 * Fast 3x3 unsharp-mask print sharpening pass to compensate for commercial
 * offset/vinyl dot gain and keep Arabic glyphs & QR edges crisp.
 * Automatically skips overly huge buffers (> 16M px) to stay snappy on mobile.
 */
function applyDotGainSharpen(canvas: HTMLCanvasElement, amount = 0.24): void {
  const w = canvas.width;
  const h = canvas.height;
  if (w * h > 16_000_000 || w < 4 || h < 4) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let src: ImageData;
  try {
    src = ctx.getImageData(0, 0, w, h);
  } catch {
    return;
  }
  const d = src.data;
  const out = new Uint8ClampedArray(d);
  const center = 1 + 4 * amount;
  const edge = -amount;

  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const i = (row + x) * 4;
      const up = ((y - 1) * w + x) * 4;
      const dn = ((y + 1) * w + x) * 4;
      const lt = i - 4;
      const rt = i + 4;

      out[i] = d[i] * center + (d[up] + d[dn] + d[lt] + d[rt]) * edge;
      out[i + 1] = d[i + 1] * center + (d[up + 1] + d[dn + 1] + d[lt + 1] + d[rt + 1]) * edge;
      out[i + 2] = d[i + 2] * center + (d[up + 2] + d[dn + 2] + d[lt + 2] + d[rt + 2]) * edge;
    }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

/**
 * Unified Photoshop-class print color pipeline applied identically across
 * Cards, A4 Imposition Sheets, Posters, Banners, and Shop Signs before export.
 */
export function applyPrintColorPipeline(
  sourceCanvas: HTMLCanvasElement,
  printSettings: Pick<
    PrintSettings,
    'colorBrightness' | 'colorContrast' | 'colorSaturation' | 'printSharpen'
  >
): HTMLCanvasElement {
  const needsFilter =
    printSettings.colorBrightness !== 100 ||
    printSettings.colorContrast !== 100 ||
    printSettings.colorSaturation !== 100;

  if (!needsFilter && !printSettings.printSharpen) {
    return sourceCanvas;
  }

  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (needsFilter) {
    ctx.filter = `brightness(${printSettings.colorBrightness}%) contrast(${printSettings.colorContrast}%) saturate(${printSettings.colorSaturation}%)`;
  }
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.filter = 'none';

  if (printSettings.printSharpen) {
    applyDotGainSharpen(out, 0.22);
  }
  return out;
}
