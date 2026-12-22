import { buildExactPrintPdfBlob, triggerBlobDownload } from './pdfExport';
// @ts-ignore The vendored ESM bundle ships alongside its WASM asset.
import instantiate from '../vendor/lcms.min.js';
// @ts-ignore LittleCMS pixel-format and rendering-intent constants.
import { TYPE_RGB_8, TYPE_CMYK_8, INTENT_SATURATION } from '../vendor/lcms.min.js';
// @ts-ignore Vite turns the WASM asset into a deployable URL.
import lcmsWasmUrl from '../vendor/lcms.wasm?url';
import fogra39ProfileUrl from '../assets/FOGRA39L_coated.icc?url';

export type PrintLabPresetId = 'a3' | 'a4' | 'a5' | 'card';
export interface PrintLabSizePreset { id: PrintLabPresetId; label: string; shortLabel: string; widthMm: number; heightMm: number; }
export const PRINT_LAB_PRESETS: PrintLabSizePreset[] = [
  { id: 'a3', label: 'A3', shortLabel: 'A3 · 297 × 420 مم', widthMm: 297, heightMm: 420 },
  { id: 'a4', label: 'A4', shortLabel: 'A4 · 210 × 297 مم', widthMm: 210, heightMm: 297 },
  { id: 'a5', label: 'A5', shortLabel: 'A5 · 148 × 210 مم', widthMm: 148, heightMm: 210 },
  { id: 'card', label: 'كارت شخصي', shortLabel: 'كارت · 85 × 54 مم', widthMm: 85, heightMm: 54 },
];
export interface PrintLabSettings { sizePresetId: PrintLabPresetId; }
export const DEFAULT_PRINT_LAB_SETTINGS: PrintLabSettings = { sizePresetId: 'a5' };
export interface PrintLabComputedSpec {
  trimWidthMm: number; trimHeightMm: number; bleedMm: number; totalWidthMm: number; totalHeightMm: number;
  targetPixelWidth: number; targetPixelHeight: number; effectiveDpi: number; sourceEffectiveDpi: number;
  upscaleRatio: number; orientation: 'portrait' | 'landscape';
}
const TARGET_DPI = 300;
const BLEED_MM = 3;
const MAX_CANVAS_EDGE = 5200;
const MAX_CANVAS_PIXELS = 20_000_000;

function orientedTrim(size: PrintLabSizePreset, srcWidth: number, srcHeight: number) {
  const landscape = srcWidth > srcHeight;
  const width = landscape ? Math.max(size.widthMm, size.heightMm) : Math.min(size.widthMm, size.heightMm);
  const height = landscape ? Math.min(size.widthMm, size.heightMm) : Math.max(size.widthMm, size.heightMm);
  return { width, height, orientation: landscape ? 'landscape' as const : 'portrait' as const };
}
export function computePrintLabSpec(settings: PrintLabSettings, srcWidth = 0, srcHeight = 0): PrintLabComputedSpec {
  const size = PRINT_LAB_PRESETS.find((p) => p.id === settings.sizePresetId) ?? PRINT_LAB_PRESETS[2];
  const { width, height, orientation } = orientedTrim(size, srcWidth, srcHeight);
  const totalWidthMm = width + 2 * BLEED_MM;
  const totalHeightMm = height + 2 * BLEED_MM;
  const pxW = totalWidthMm / 25.4 * TARGET_DPI;
  const pxH = totalHeightMm / 25.4 * TARGET_DPI;
  const scale = Math.min(1, MAX_CANVAS_EDGE / Math.max(pxW, pxH), Math.sqrt(MAX_CANVAS_PIXELS / (pxW * pxH)));
  const targetPixelWidth = Math.round(pxW * scale);
  const targetPixelHeight = Math.round(pxH * scale);
  const effectiveDpi = Math.round(targetPixelWidth / (totalWidthMm / 25.4) * 10) / 10;
  const placedScale = srcWidth > 0 && srcHeight > 0
    ? Math.min((width / 25.4 * TARGET_DPI) / srcWidth, (height / 25.4 * TARGET_DPI) / srcHeight)
    : 1;
  const upscaleRatio = Math.round(placedScale * 100) / 100;
  const sourceEffectiveDpi = Math.round((TARGET_DPI / Math.max(0.0001, placedScale)) * 10) / 10;
  return { trimWidthMm: width, trimHeightMm: height, bleedMm: BLEED_MM, totalWidthMm, totalHeightMm, targetPixelWidth, targetPixelHeight, effectiveDpi, sourceEffectiveDpi, upscaleRatio, orientation };
}

export function renderPrintLabCanvas(sourceImg: HTMLImageElement, settings: PrintLabSettings, options: { previewMaxEdge?: number } = {}) {
  const srcW = sourceImg.naturalWidth || sourceImg.width;
  const srcH = sourceImg.naturalHeight || sourceImg.height;
  const spec = computePrintLabSpec(settings, srcW, srcH);
  let width = spec.targetPixelWidth;
  let height = spec.targetPixelHeight;
  if (options.previewMaxEdge && Math.max(width, height) > options.previewMaxEdge) {
    const factor = options.previewMaxEdge / Math.max(width, height);
    width = Math.round(width * factor); height = Math.round(height * factor);
  }
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = '#04142b'; ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const bleedX = spec.bleedMm / spec.totalWidthMm * width;
  const bleedY = spec.bleedMm / spec.totalHeightMm * height;
  const areaW = width - 2 * bleedX; const areaH = height - 2 * bleedY;
  const scale = Math.min(areaW / srcW, areaH / srcH);
  const drawW = srcW * scale; const drawH = srcH * scale;
  ctx.drawImage(sourceImg, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  return { canvas, spec };
}

let lcmsPromise: Promise<any> | null = null;
async function getLcms() {
  if (!lcmsPromise) lcmsPromise = instantiate({ locateFile: () => lcmsWasmUrl });
  return lcmsPromise;
}
async function compressCmykWithFogra(canvas: HTMLCanvasElement): Promise<{ pixels: Uint8Array; profile: Uint8Array }> {
  const lcms = await getLcms();
  const profileBuffer = await fetch(fogra39ProfileUrl).then((r) => { if (!r.ok) throw new Error('FOGRA39 ICC profile could not be loaded'); return r.arrayBuffer(); });
  const profile = new Uint8Array(profileBuffer);
  const inputProfile = lcms.cmsCreate_sRGBProfile();
  const outputProfile = lcms.cmsOpenProfileFromMem(profile, profile.byteLength);
  if (!inputProfile || !outputProfile) throw new Error('Could not open the color profiles');
  const transform = lcms.cmsCreateTransform(inputProfile, TYPE_RGB_8, outputProfile, TYPE_CMYK_8, INTENT_SATURATION, 0);
  if (!transform) throw new Error('Could not create the FOGRA39 color conversion');
  try {
    const compressor = new CompressionStream('deflate');
    const reader = compressor.readable.getReader();
    const writer = compressor.writable.getWriter();
    const compressedChunks: Uint8Array[] = [];
    const reading = (async () => { while (true) { const { value, done } = await reader.read(); if (done) break; compressedChunks.push(value); } })();
    const rowsPerBatch = 96;
    for (let y = 0; y < canvas.height; y += rowsPerBatch) {
      const rows = Math.min(rowsPerBatch, canvas.height - y);
      const rgba = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, y, canvas.width, rows).data;
      const rgb = new Uint8Array(canvas.width * rows * 3);
      for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) { rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2]; }
      const cmyk = lcms.cmsDoTransform(transform, rgb, canvas.width * rows) as Uint8Array;
      await writer.write(cmyk as Uint8Array<ArrayBuffer>);
    }
    await writer.close(); await reading;
    const compressedPixels = new Uint8Array(compressedChunks.reduce((n, c) => n + c.length, 0));
    let offset = 0; for (const chunk of compressedChunks) { compressedPixels.set(chunk, offset); offset += chunk.length; }
    const profileStream = new Blob([profile]).stream().pipeThrough(new CompressionStream('deflate'));
    const compressedProfile = new Uint8Array(await new Response(profileStream).arrayBuffer());
    return { pixels: compressedPixels, profile: compressedProfile };
  } finally {
    lcms.cmsDeleteTransform(transform); lcms.cmsCloseProfile(inputProfile); lcms.cmsCloseProfile(outputProfile);
  }
}
export async function exportPrintLabPdf(sourceImg: HTMLImageElement, settings: PrintLabSettings, baseName: string): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const { canvas, spec } = renderPrintLabCanvas(sourceImg, settings);
  const cmyk = await compressCmykWithFogra(canvas);
  const blob = buildExactPrintPdfBlob([{
    jpegDataUrl: '', cmykCompressedData: cmyk.pixels, cmykIccProfileCompressedData: cmyk.profile,
    widthPx: canvas.width, heightPx: canvas.height, pageWidthMm: spec.totalWidthMm,
    pageHeightMm: spec.totalHeightMm, bleedMm: spec.bleedMm,
  }], { title: `${baseName} ${spec.trimWidthMm}x${spec.trimHeightMm}mm 300DPI FOGRA39L` });
  triggerBlobDownload(blob, `Q-Branding-${settings.sizePresetId}-${spec.trimWidthMm}x${spec.trimHeightMm}mm-300dpi-FOGRA39.pdf`);
  return { width: canvas.width, height: canvas.height, dpi: Math.round(spec.effectiveDpi), sizeKB: Math.round(blob.size / 1024) };
}
