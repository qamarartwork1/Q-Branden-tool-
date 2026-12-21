import QRCode from 'qrcode';
import {
  CARD_SIZE_PRESETS,
  CUTOUT_IMAGES,
  STUDIO_IMAGES,
  buildWhatsAppLink,
  computeCardPrintSpec,
  computePosterPrintSpec,
  getFontMeta,
  getScaleFactor,
  resolveLogoInitial,
  splitBrandTitle,
  splitMainWords,
  splitPhone,
  type CardTemplateId,
  type DesignData,
  type PosterFormat,
  type PosterLayoutId,
  type PrintSettings,
} from '../types/card';
import { downloadCanvasAsPrintPng } from './pngDpi';
import { drawLogoMarkOnCanvas, drawTextureOnCanvas } from './canvasGraphics';
import { preloadTextureImage } from './textureAssets';
import { applyPrintColorPipeline } from './printPipeline';
import {
  buildExactPrintPdfBlob,
  pngDataUrlToJpegPage,
  triggerBlobDownload,
} from './pdfExport';

export interface ExportResult {
  width: number;
  height: number;
  dpi: number;
  sizeKB: number;
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

function loadImgCached(src: string): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch {
        // Proceed with loaded image
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });

  imageCache.set(src, promise);
  return promise;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alignX = 0.5
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) * alignX;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawCropMarksOnTrim(
  ctx: CanvasRenderingContext2D,
  trimX: number,
  trimY: number,
  trimW: number,
  trimH: number,
  scaleRatio: number
) {
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.5, 2.5 * scaleRatio);
  const len = 36 * scaleRatio;
  const gap = 8 * scaleRatio;

  const corners = [
    [trimX, trimY, -1, -1],
    [trimX + trimW, trimY, 1, -1],
    [trimX, trimY + trimH, -1, 1],
    [trimX + trimW, trimY + trimH, 1, 1],
  ];

  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * gap, cy);
    ctx.lineTo(cx + dx * (gap + len), cy);
    ctx.moveTo(cx, cy + dy * gap);
    ctx.lineTo(cx, cy + dy * (gap + len));
    ctx.stroke();
  }
  ctx.restore();
}

async function ensureStudioFontsLoaded(data: DesignData): Promise<void> {
  const fontMeta = getFontMeta(data.brandFont);
  try {
    await Promise.all([
      document.fonts.load(`${fontMeta.canvasWeight} 140px ${fontMeta.canvasFamily}`),
      document.fonts.load('800 60px "Cairo"'),
      document.fonts.load('700 40px "Tajawal"'),
    ]);
  } catch {
    // Fallback gracefully
  }
  await document.fonts.ready;
}

async function generateQrCanvas(
  url: string,
  size: number,
  darkColor = '#0b3a78',
  lightColor = '#ffffff'
): Promise<HTMLCanvasElement> {
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: size,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });
  return qrCanvas;
}

/**
 * Draws the active Arabic typography system from Karim Attia's PDF onto Canvas 2D.
 */
function drawTypographyLockup(
  ctx: CanvasRenderingContext2D,
  data: DesignData,
  anchorX: number,
  topY: number,
  baseSize: number,
  align: 'center' | 'right',
  tone: 'light' | 'gold' | 'dark'
) {
  const fontMeta = getFontMeta(data.brandFont);
  const scale = getScaleFactor(data.titleScale);
  const { kicker, main } = splitBrandTitle(data.businessName);
  const [word1, word2] = splitMainWords(main);

  const accentColor =
    tone === 'gold' ? '#edd174' : tone === 'light' ? '#7dd3fc' : '#0284c7';
  const kickerColor =
    tone === 'gold' ? '#edd174' : tone === 'light' ? '#7dd3fc' : '#0284c7';

  const makeFill = (y1: number, y2: number) => {
    if (tone === 'gold') {
      const g = ctx.createLinearGradient(0, y1, 0, y2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#f4e2a1');
      return g;
    }
    return tone === 'dark' ? '#0b3a78' : '#ffffff';
  };

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = align;
  ctx.textBaseline = 'top';

  let cursorY = topY;
  if (kicker) {
    ctx.fillStyle = kickerColor;
    ctx.font = `800 ${Math.round(baseSize * 0.28)}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(kicker, anchorX, cursorY);
    cursorY += baseSize * 0.34;
  }

  const mainFontSize = Math.round(baseSize * scale);
  ctx.font = `${fontMeta.canvasWeight} ${mainFontSize}px ${fontMeta.canvasFamily}`;

  if (data.typographySystem === 'stacked_water') {
    const line1Size = Math.round(mainFontSize * 0.84);
    const line2Size = Math.round(mainFontSize * 0.94);

    ctx.save();
    if (tone !== 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = mainFontSize * 0.1;
      ctx.shadowOffsetY = mainFontSize * 0.03;
    }
    ctx.fillStyle = makeFill(cursorY, cursorY + line1Size * 2);
    ctx.font = `${fontMeta.canvasWeight} ${line1Size}px ${fontMeta.canvasFamily}`;
    ctx.fillText(word1, anchorX, cursorY);

    // Subtle water droplet accent beside word1
    const w1Width = ctx.measureText(word1).width;
    const dropX =
      align === 'center' ? anchorX - w1Width / 2 - line1Size * 0.22 : anchorX - w1Width - line1Size * 0.22;
    const dropY = cursorY + line1Size * 0.18;
    const ds = line1Size * 0.26;
    ctx.save();
    ctx.shadowBlur = 0;
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.moveTo(dropX, dropY);
    ctx.bezierCurveTo(dropX + ds * 0.9, dropY + ds * 0.95, dropX + ds * 0.8, dropY + ds * 1.9, dropX, dropY + ds * 1.9);
    ctx.bezierCurveTo(dropX - ds * 0.8, dropY + ds * 1.9, dropX - ds * 0.9, dropY + ds * 0.95, dropX, dropY);
    ctx.fill();
    ctx.restore();

    if (word2) {
      ctx.font = `${fontMeta.canvasWeight} ${line2Size}px ${fontMeta.canvasFamily}`;
      ctx.fillText(word2, anchorX, cursorY + line1Size * 0.82);
    }
    ctx.restore();
  } else if (data.typographySystem === 'geometric_grid') {
    ctx.save();
    if (tone !== 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = mainFontSize * 0.09;
      ctx.shadowOffsetY = mainFontSize * 0.03;
    }
    ctx.fillStyle = makeFill(cursorY, cursorY + mainFontSize);
    ctx.fillText(main, anchorX, cursorY);
    ctx.restore();

    // Skewed diagonal cut bar + red accent diamond
    const barY = cursorY + mainFontSize * 1.06;
    const barW = baseSize * 1.15;
    const barH = Math.max(4, baseSize * 0.045);
    const barStart = align === 'center' ? anchorX - barW / 2 : anchorX - barW;
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.transform(1, 0, -0.45, 1, 0, 0);
    ctx.fillRect(barStart + barY * 0.45, barY, barW * 0.78, barH);
    ctx.fillStyle = tone === 'gold' ? '#ffffff' : '#ef4444';
    ctx.fillRect(barStart + barY * 0.45 + barW * 0.84, barY, barW * 0.16, barH);
    ctx.restore();
  } else if (data.typographySystem === 'wave_flow') {
    ctx.save();
    if (tone !== 'dark') {
      ctx.shadowColor = 'rgba(56,189,248,0.48)';
      ctx.shadowBlur = mainFontSize * 0.16;
    }
    ctx.fillStyle = makeFill(cursorY, cursorY + mainFontSize);
    ctx.transform(1, 0, -0.07, 1, cursorY * 0.07, 0);
    ctx.fillText(main, anchorX, cursorY);
    ctx.restore();

    // Liquid wave ribbon beneath
    const wy = cursorY + mainFontSize * 1.04;
    const ww = baseSize * 1.6;
    const wx = align === 'center' ? anchorX - ww / 2 : anchorX - ww;
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(4, baseSize * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx, wy + 8);
    ctx.bezierCurveTo(wx + ww * 0.25, wy - 12, wx + ww * 0.5, wy + 22, wx + ww * 0.75, wy - 8);
    ctx.quadraticCurveTo(wx + ww * 0.9, wy + 12, wx + ww, wy + 2);
    ctx.stroke();
    ctx.restore();
  } else {
    // alex_flow connected smooth curve
    ctx.save();
    if (tone !== 'dark') {
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = mainFontSize * 0.08;
      ctx.shadowOffsetY = mainFontSize * 0.03;
    }
    ctx.fillStyle = makeFill(cursorY, cursorY + mainFontSize);
    ctx.fillText(main, anchorX, cursorY);
    ctx.restore();

    const uy = cursorY + mainFontSize * 1.05;
    const uw = baseSize * 1.3;
    const ux = align === 'center' ? anchorX - uw / 2 : anchorX - uw;
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = Math.max(4, baseSize * 0.04);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ux, uy + 4);
    ctx.quadraticCurveTo(ux + uw * 0.5, uy - 10, ux + uw, uy + 6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawSplitPhoneRight(
  ctx: CanvasRenderingContext2D,
  phone: string,
  rightX: number,
  y: number,
  fontSize: number,
  prefixColor: string,
  restColor: string,
  label = '',
  labelColor = ''
) {
  const { prefix, rest } = splitPhone(phone);
  ctx.save();
  ctx.textBaseline = 'middle';

  let phoneRight = rightX;
  if (label) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = `700 ${Math.round(fontSize * 0.56)}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillStyle = labelColor;
    const labelStr = `${label} :  `;
    ctx.fillText(labelStr, rightX, y);
    phoneRight -= ctx.measureText(labelStr).width;
  }

  ctx.font = `900 ${fontSize}px "Cairo", "Tajawal", sans-serif`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  const restW = ctx.measureText(rest).width;
  ctx.fillStyle = restColor;
  ctx.fillText(rest, phoneRight, y);
  ctx.fillStyle = prefixColor;
  ctx.fillText(prefix, phoneRight - restW, y);
  ctx.restore();
}

function drawSplitPhoneCentered(
  ctx: CanvasRenderingContext2D,
  label: string,
  phone: string,
  centerX: number,
  y: number,
  fontSize: number,
  prefixColor: string,
  restColor: string,
  labelColor: string
) {
  const { prefix, rest } = splitPhone(phone);
  ctx.save();
  ctx.textBaseline = 'middle';

  const labelStr = label ? `${label} :  ` : '';
  ctx.font = `700 ${Math.round(fontSize * 0.6)}px "Cairo", "Tajawal", sans-serif`;
  ctx.direction = 'rtl';
  const labelW = labelStr ? ctx.measureText(labelStr).width : 0;

  ctx.font = `900 ${fontSize}px "Cairo", "Tajawal", sans-serif`;
  ctx.direction = 'ltr';
  const prefixW = ctx.measureText(prefix).width;
  const restW = ctx.measureText(rest).width;
  const totalW = labelW + prefixW + restW;

  if (labelStr) {
    ctx.font = `700 ${Math.round(fontSize * 0.6)}px "Cairo", "Tajawal", sans-serif`;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = labelColor;
    ctx.fillText(labelStr, centerX + totalW / 2, y);
  }

  const phoneLeftX = centerX - totalW / 2;
  ctx.font = `900 ${fontSize}px "Cairo", "Tajawal", sans-serif`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = prefixColor;
  ctx.fillText(prefix, phoneLeftX, y);
  ctx.fillStyle = restColor;
  ctx.fillText(rest, phoneLeftX + prefixW, y);
  ctx.restore();
}

/**
 * Renders exact print-dimension Business Card Front onto an offscreen Canvas.
 */
export async function renderCardFrontCanvas(
  data: DesignData,
  template: CardTemplateId,
  printSettings: PrintSettings
): Promise<{ canvas: HTMLCanvasElement; dpi: number }> {
  await ensureStudioFontsLoaded(data);
  const [heroImg, carImg, carpetImg] = await Promise.all([
    loadImgCached(STUDIO_IMAGES.heroWash),
    loadImgCached(STUDIO_IMAGES.car),
    loadImgCached(STUDIO_IMAGES.carpet),
    preloadTextureImage(data.texture),
  ]);

  const spec = computeCardPrintSpec(printSettings);
  // Virtual coordinate space normalized to 3000px trim width for pixel-identical scaling across 300/600/900 DPI
  const vTrimW = 3000;
  const vTrimH = Math.round(vTrimW * (spec.trimHeightMm / spec.trimWidthMm));
  const scaleOut = spec.trimPixelWidth / vTrimW;
  const outerCropMarginPx = printSettings.showCropMarks ? Math.round((4 / 25.4) * spec.dpi) : 0;

  const canvas = document.createElement('canvas');
  canvas.width = spec.pixelWidth + outerCropMarginPx * 2;
  canvas.height = spec.pixelHeight + outerCropMarginPx * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (printSettings.showCropMarks) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Draw artwork spanning full bleed area
  const artX = outerCropMarginPx;
  const artY = outerCropMarginPx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(artX, artY, spec.pixelWidth, spec.pixelHeight);
  ctx.clip();

  // Fill background across bleed first
  if (template === 'photo_dark') ctx.fillStyle = '#05162b';
  else if (template === 'navy') ctx.fillStyle = '#061529';
  else if (template === 'classic') ctx.fillStyle = '#86cef0';
  else if (template === 'espresso_cream') ctx.fillStyle = '#fdf6e9';
  else if (template === 'teal_clinic') ctx.fillStyle = '#fcfbf7';
  else if (template === 'charcoal_aqua') ctx.fillStyle = '#1b2023';
  else if (template === 'obsidian_gold') ctx.fillStyle = '#111214';
  else if (template === 'emerald_ivory') ctx.fillStyle = '#fbf9f3';
  else if (template === 'terracotta_sand') ctx.fillStyle = '#f7efe5';
  else if (template === 'crimson_graphite') ctx.fillStyle = '#1c1e22';
  else ctx.fillStyle = '#ffffff';
  ctx.fillRect(artX, artY, spec.pixelWidth, spec.pixelHeight);

  // Translate to trim origin and scale into virtual space
  const trimX = artX + spec.bleedPx;
  const trimY = artY + spec.bleedPx;
  ctx.translate(trimX, trimY);
  ctx.scale(scaleOut, scaleOut);

  const bleedV = spec.bleedPx / scaleOut;
  const barH = Math.round(vTrimH * 0.16);
  const bodyH = vTrimH - barH;

  if (template === 'photo_dark') {
    if (heroImg) {
      drawImageCover(
        ctx,
        heroImg,
        -bleedV,
        -bleedV,
        vTrimW + bleedV * 2,
        bodyH + bleedV,
        0.08
      );
    }
    const scrim = ctx.createLinearGradient(vTrimW, 0, 0, vTrimH * 0.2);
    scrim.addColorStop(0, 'rgba(3,15,32,0.98)');
    scrim.addColorStop(0.5, 'rgba(6,28,58,0.94)');
    scrim.addColorStop(0.78, 'rgba(11,58,120,0.45)');
    scrim.addColorStop(1, 'rgba(4,18,38,0.2)');
    ctx.fillStyle = scrim;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, 16 + bleedV);
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV, true, 1.35);

    const logoFactor = data.logoScale === 'lg' ? 1.18 : data.logoScale === 'sm' ? 0.82 : 1;
    const logoSz = 260 * logoFactor;
    const initial = resolveLogoInitial(data);
    const rx = vTrimW - 190;
    if (data.logoMark !== 'none') {
      if (data.logoPlacement === 'top_left') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(240, 225, logoSz * 0.56, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(5,22,43,0.6)';
        ctx.fill();
        ctx.restore();
        drawLogoMarkOnCanvas(ctx, data.logoMark, initial, 240, 225, logoSz, 'light');
        drawTypographyLockup(ctx, data, rx, 105, 225, 'right', 'light');
      } else if (data.logoPlacement === 'top_center') {
        const cx = vTrimW * 0.58;
        drawLogoMarkOnCanvas(ctx, data.logoMark, initial, cx, 195, logoSz * 0.82, 'light');
        drawTypographyLockup(ctx, data, cx, 315, 190, 'center', 'light');
      } else {
        drawLogoMarkOnCanvas(ctx, data.logoMark, initial, rx - logoSz * 0.5, 240, logoSz, 'light');
        drawTypographyLockup(ctx, data, rx - logoSz - 55, 105, 225, 'right', 'light');
      }
    } else {
      drawTypographyLockup(ctx, data, rx, 105, 225, 'right', 'light');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f0f9ff';
    ctx.font = '700 80px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, bodyH * 0.56);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 80px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine2, rx, bodyH * 0.65);

    ctx.fillStyle = '#fb7185';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, bodyH * 0.79);

    drawSplitPhoneRight(
      ctx,
      data.phone,
      rx,
      bodyH * 0.9,
      126,
      '#fb7185',
      '#ffffff',
      data.deliveryLabel,
      '#bae6fd'
    );

    ctx.fillStyle = '#0b3a78';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, barH + bleedV);
    ctx.fillStyle = 'rgba(56,189,248,0.5)';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, 5);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, vTrimW / 2, bodyH + barH / 2 + 4);
  } else if (template === 'classic') {
    const grad = ctx.createLinearGradient(0, 0, vTrimW, vTrimH);
    grad.addColorStop(0, '#86cef0');
    grad.addColorStop(0.52, '#ccecfb');
    grad.addColorStop(1, '#6abfe8');
    ctx.fillStyle = grad;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV, false, 1.35);

    const photoX = 125;
    const photoW = 840;
    const photoH = Math.round(bodyH * 0.39);
    const drawPhoto = (img: HTMLImageElement | null, py: number) => {
      ctx.save();
      roundRect(ctx, photoX, py, photoW, photoH, 44);
      ctx.clip();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(photoX, py, photoW, photoH);
      if (img) drawImageCover(ctx, img, photoX, py, photoW, photoH);
      ctx.restore();
      ctx.save();
      roundRect(ctx, photoX, py, photoW, photoH, 44);
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    };
    drawPhoto(carImg, bodyH * 0.08);
    drawPhoto(carpetImg, bodyH * 0.52);

    const centerX = 1975;
    roundRect(ctx, 1090, 88, 1770, bodyH * 0.4, 46);
    ctx.fillStyle = '#0b3a78';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.stroke();

    if (data.logoMark !== 'none') {
      const lsz = 200 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      const lx = data.logoPlacement === 'top_left' ? 1245 : 2700;
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), lx, 340, lsz, 'light');
    }
    drawTypographyLockup(ctx, data, centerX, 125, 195, 'center', 'light');

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0a2540';
    ctx.font = '800 72px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, centerX, bodyH * 0.58);
    ctx.fillStyle = '#0b3a78';
    ctx.font = '800 72px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine2, centerX, bodyH * 0.67);

    ctx.fillStyle = '#c81e1e';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, centerX, bodyH * 0.8);

    drawSplitPhoneCentered(
      ctx,
      data.deliveryLabel,
      data.phone,
      centerX,
      bodyH * 0.91,
      114,
      '#c81e1e',
      '#0a2540',
      '#0b3a78'
    );

    ctx.fillStyle = '#0b3a78';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, barH + bleedV);
    ctx.fillStyle = '#ffffff';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, vTrimW / 2, bodyH + barH / 2 + 4);
  } else if (template === 'navy') {
    const grad = ctx.createLinearGradient(0, 0, vTrimW, vTrimH);
    grad.addColorStop(0, '#061529');
    grad.addColorStop(0.5, '#0a2540');
    grad.addColorStop(1, '#040f1f');
    ctx.fillStyle = grad;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);

    roundRect(ctx, 60, 56, vTrimW - 120, bodyH - 112, 32);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(212,175,55,0.55)';
    ctx.stroke();
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV, true, 1.35);

    if (data.logoMark !== 'none') {
      const lsz = 230 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      const lx =
        data.logoPlacement === 'top_left'
          ? 275
          : data.logoPlacement === 'top_right'
          ? vTrimW - 275
          : vTrimW / 2;
      const ly = data.logoPlacement === 'top_left' || data.logoPlacement === 'top_right' ? 235 : 185;
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), lx, ly, lsz, 'gold');
    }
    drawTypographyLockup(
      ctx,
      data,
      vTrimW / 2,
      data.logoMark !== 'none' &&
        data.logoPlacement !== 'top_left' &&
        data.logoPlacement !== 'top_right'
        ? 300
        : 110,
      215,
      'center',
      'gold'
    );

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 84px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, vTrimW / 2, bodyH * 0.56);
    ctx.fillStyle = '#edd174';
    ctx.font = '700 84px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine2, vTrimW / 2, bodyH * 0.66);

    ctx.fillStyle = '#edd174';
    ctx.font = '700 78px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, vTrimW / 2, bodyH * 0.79);

    drawSplitPhoneCentered(
      ctx,
      data.deliveryLabel,
      data.phone,
      vTrimW / 2,
      bodyH * 0.9,
      126,
      '#edd174',
      '#ffffff',
      '#bae6fd'
    );

    ctx.fillStyle = '#040e1d';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, barH + bleedV);
    ctx.fillStyle = 'rgba(212,175,55,0.5)';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, 6);
    ctx.fillStyle = '#f4e2a1';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, vTrimW / 2, bodyH + barH / 2 + 4);
  } else if (template === 'espresso_cream') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);

    // Oversized espresso circle anchored off left edge
    ctx.fillStyle = '#2c1a12';
    ctx.beginPath();
    ctx.arc(vTrimW * 0.05, vTrimH * 0.5, vTrimH * 0.56, 0, Math.PI * 2);
    ctx.fill();

    if (data.logoMark !== 'none') {
      const lsz = 410 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), vTrimW * 0.145, vTrimH * 0.5, lsz, 'gold');
    }

    const rx = vTrimW - 210;
    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7a5d4b';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.25);
      ctx.restore();
    }

    drawTypographyLockup(ctx, data, rx, vTrimH * 0.31, 210, 'right', 'dark');

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2c1a12';
    ctx.font = '800 84px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.64);

    // Burnt orange accent rule
    ctx.fillStyle = '#e85d26';
    roundRect(ctx, rx - 220, vTrimH * 0.72, 220, 18, 9);
    ctx.fill();

    ctx.fillStyle = '#6e5241';
    ctx.font = '700 66px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.81);
  } else if (template === 'teal_clinic') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);

    const panelW = vTrimW * 0.28;
    ctx.fillStyle = '#164a58';
    ctx.fillRect(-bleedV, -bleedV, panelW + bleedV, vTrimH + bleedV * 2);

    if (data.logoMark !== 'none') {
      const lsz = 360 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), panelW / 2, vTrimH * 0.43, lsz, 'light');
    }
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.posterBadgeText, panelW / 2, vTrimH * 0.66);

    const rx = vTrimW - 210;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.2, 195, 'right', 'dark');

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#164a58';
    ctx.font = '700 72px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.5);

    ctx.fillStyle = '#c9a24b';
    roundRect(ctx, rx - 280, vTrimH * 0.58, 280, 16, 8);
    ctx.fill();

    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#b8923f';
      ctx.font = '700 46px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.67);
      ctx.restore();
    }

    ctx.fillStyle = '#4a626b';
    ctx.font = '700 58px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.78);
  } else if (template === 'charcoal_aqua') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    ctx.fillStyle = '#3ec5e5';
    ctx.fillRect(-bleedV, -bleedV, vTrimW * 0.065 + bleedV, vTrimH + bleedV * 2);

    if (data.logoMark !== 'none') {
      const lsz = 520 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), vTrimW * 0.21, vTrimH * 0.5, lsz, 'light');
    }

    const rx = vTrimW - 210;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.21, 225, 'right', 'light');

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3ec5e5';
    ctx.font = '700 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.56);

    ctx.fillStyle = '#3ec5e5';
    roundRect(ctx, rx - 240, vTrimH * 0.64, 240, 20, 10);
    ctx.fill();

    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.74);
      ctx.restore();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.83);
  } else if (template === 'obsidian_gold') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    ctx.strokeStyle = 'rgba(212,175,55,0.45)';
    ctx.lineWidth = 6;
    roundRect(ctx, 88, 88, vTrimW - 176, vTrimH - 176, 12);
    ctx.stroke();

    ctx.fillStyle = '#d4af37';
    ctx.fillRect(vTrimW - 36, -bleedV, 36 + bleedV, vTrimH + bleedV * 2);

    const cx = vTrimW / 2;
    if (data.logoMark !== 'none') {
      const lsz = 260 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), cx, vTrimH * 0.25, lsz, 'gold');
    }

    drawTypographyLockup(
      ctx,
      data,
      cx,
      data.logoMark !== 'none' ? vTrimH * 0.37 : vTrimH * 0.24,
      205,
      'center',
      'gold'
    );

    ctx.fillStyle = 'rgba(212,175,55,0.8)';
    ctx.fillRect(cx - 210, vTrimH * 0.62, 420, 6);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f7f4ed';
    ctx.font = '700 72px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, cx, vTrimH * 0.71);

    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillStyle = '#d4af37';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), cx, vTrimH * 0.8);
      ctx.restore();
    }
  } else if (template === 'emerald_ivory') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);

    const panelW = vTrimW * 0.31;
    const panelX = vTrimW - panelW;
    ctx.fillStyle = '#0d3b2e';
    ctx.fillRect(panelX, -bleedV, panelW + bleedV, vTrimH + bleedV * 2);

    ctx.strokeStyle = 'rgba(198,161,91,0.42)';
    ctx.lineWidth = 5;
    ctx.strokeRect(panelX + 52, 52, panelW - 104, vTrimH - 104);

    if (data.logoMark !== 'none') {
      const lsz = 330 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), panelX + panelW / 2, vTrimH * 0.44, lsz, 'gold');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e5cfa0';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.posterBadgeText, panelX + panelW / 2, vTrimH * 0.67);

    const rx = panelX - 180;
    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#a07f3f';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.25);
      ctx.restore();
    }

    drawTypographyLockup(ctx, data, rx, vTrimH * 0.31, 200, 'right', 'dark');

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0d3b2e';
    ctx.font = '700 72px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.62);

    ctx.fillStyle = '#c6a15b';
    roundRect(ctx, rx - 230, vTrimH * 0.7, 230, 16, 8);
    ctx.fill();

    ctx.fillStyle = '#3f5951';
    ctx.font = '600 60px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.79);
  } else if (template === 'terracotta_sand') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);

    ctx.fillStyle = '#b84a2d';
    ctx.beginPath();
    ctx.moveTo(-bleedV, -bleedV);
    ctx.lineTo(vTrimW * 0.34, -bleedV);
    ctx.lineTo(vTrimW * 0.34 * 0.74, vTrimH + bleedV);
    ctx.lineTo(-bleedV, vTrimH + bleedV);
    ctx.closePath();
    ctx.fill();

    if (data.logoMark !== 'none') {
      const lsz = 340 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.8 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), vTrimW * 0.145, vTrimH * 0.5, lsz, 'gold');
    }

    const rx = vTrimW - 210;
    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#b84a2d';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.25);
      ctx.restore();
    }

    drawTypographyLockup(ctx, data, rx, vTrimH * 0.31, 205, 'right', 'dark');

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2b1e19';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.62);

    ctx.fillStyle = '#b84a2d';
    roundRect(ctx, rx - 230, vTrimH * 0.7, 230, 18, 9);
    ctx.fill();

    ctx.fillStyle = '#6d4f43';
    ctx.font = '700 60px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.79);
  } else if (template === 'crimson_graphite') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    ctx.fillStyle = '#c81e2b';
    ctx.beginPath();
    ctx.moveTo(-bleedV, -bleedV);
    ctx.lineTo(vTrimW * 0.16, -bleedV);
    ctx.lineTo(vTrimW * 0.16 * 0.62, vTrimH + bleedV);
    ctx.lineTo(-bleedV, vTrimH + bleedV);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(vTrimW * 0.17, -bleedV);
    ctx.lineTo(vTrimW * 0.17 + 26, -bleedV);
    ctx.lineTo(vTrimW * 0.115 + 26, vTrimH + bleedV);
    ctx.lineTo(vTrimW * 0.115, vTrimH + bleedV);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const rx = vTrimW - 210;
    if (data.logoMark !== 'none') {
      const lsz = 210 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), rx - lsz * 0.5, vTrimH * 0.24, lsz, 'light');
      drawTypographyLockup(ctx, data, rx - lsz - 50, vTrimH * 0.14, 195, 'right', 'light');
    } else {
      drawTypographyLockup(ctx, data, rx, vTrimH * 0.14, 195, 'right', 'light');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, vTrimH * 0.51);

    ctx.fillStyle = '#c81e2b';
    roundRect(ctx, rx - 260, vTrimH * 0.59, 260, 18, 9);
    ctx.fill();

    if (data.servicesLine2) {
      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fda4af';
      ctx.font = '700 44px "Cairo", "Tajawal", sans-serif';
      ctx.fillText(data.servicesLine2.toUpperCase(), rx, vTrimH * 0.68);
      ctx.restore();
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 58px "Cairo", "Tajawal", sans-serif';
    const labelW = ctx.measureText(`${data.deliveryLabel} : `).width;
    ctx.fillText(`${data.deliveryLabel} :`, rx, vTrimH * 0.82);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 100px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx - labelW - 22, vTrimH * 0.82);
    ctx.restore();
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-bleedV, -bleedV);
    ctx.lineTo(vTrimW * 0.31, -bleedV);
    ctx.lineTo(vTrimW * 0.38, bodyH);
    ctx.lineTo(-bleedV, bodyH);
    ctx.closePath();
    ctx.clip();
    if (heroImg) {
      drawImageCover(ctx, heroImg, -bleedV, -bleedV, vTrimW * 0.44 + bleedV, bodyH + bleedV, 0.45);
    }
    ctx.restore();

    ctx.fillStyle = '#0b3a78';
    ctx.fillRect(vTrimW - 48, -bleedV, 48 + bleedV, bodyH + bleedV);
    drawTextureOnCanvas(ctx, data.texture, vTrimW * 0.34, -bleedV, vTrimW * 0.66 + bleedV, bodyH + bleedV, false, 1.35);

    const rx = vTrimW - 185;
    if (data.logoMark !== 'none') {
      const lsz = 235 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      if (data.logoPlacement === 'top_left') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(240, 225, lsz * 0.56, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fill();
        ctx.restore();
        drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 240, 225, lsz, 'dark');
        drawTypographyLockup(ctx, data, rx, 105, 220, 'right', 'dark');
      } else if (data.logoPlacement === 'top_center') {
        const cx = vTrimW * 0.68;
        drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), cx, 185, lsz * 0.8, 'dark');
        drawTypographyLockup(ctx, data, cx, 305, 188, 'center', 'dark');
      } else {
        drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), rx - lsz * 0.5, 240, lsz, 'dark');
        drawTypographyLockup(ctx, data, rx - lsz - 50, 105, 220, 'right', 'dark');
      }
    } else {
      drawTypographyLockup(ctx, data, rx, 105, 220, 'right', 'dark');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0a2540';
    ctx.font = '800 74px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine1, rx, bodyH * 0.56);
    ctx.fillStyle = '#0284c7';
    ctx.font = '800 74px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.servicesLine2, rx, bodyH * 0.65);

    ctx.fillStyle = '#c81e1e';
    ctx.font = '800 74px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, bodyH * 0.79);

    drawSplitPhoneRight(ctx, data.phone, rx, bodyH * 0.9, 122, '#c81e1e', '#0a2540');

    ctx.fillStyle = '#0b3a78';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, barH + bleedV);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, vTrimW / 2, bodyH + barH / 2 + 4);
  }

  ctx.restore();

  if (printSettings.showCropMarks) {
    drawCropMarksOnTrim(
      ctx,
      artX + spec.bleedPx,
      artY + spec.bleedPx,
      spec.trimPixelWidth,
      spec.trimPixelHeight,
      spec.dpi / 300
    );
  }

  const processed = applyPrintColorPipeline(canvas, printSettings);
  return { canvas: processed, dpi: spec.dpi };
}

/**
 * Exact print-dimension Business Card Front export with 3mm bleed, crop marks,
 * PDF-inspired Arabic typography, and embedded PNG pHYs DPI metadata!
 */
export async function downloadBusinessCardFront(
  data: DesignData,
  template: CardTemplateId,
  printSettings: PrintSettings
): Promise<ExportResult> {
  const { canvas, dpi } = await renderCardFrontCanvas(data, template, printSettings);
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-card-front-${template}-${dpi}dpi.png`
  );
}

/**
 * Renders exact print-dimension Business Card Back onto an offscreen Canvas.
 */
export async function renderCardBackCanvas(
  data: DesignData,
  template: CardTemplateId,
  showQr: boolean,
  printSettings: PrintSettings
): Promise<{ canvas: HTMLCanvasElement; dpi: number }> {
  await ensureStudioFontsLoaded(data);
  const [imgs] = await Promise.all([
    Promise.all([
      loadImgCached(STUDIO_IMAGES.carpet),
      loadImgCached(STUDIO_IMAGES.blanket),
      loadImgCached(STUDIO_IMAGES.car),
      loadImgCached(STUDIO_IMAGES.scooter),
    ]),
    preloadTextureImage(data.texture),
  ]);

  const spec = computeCardPrintSpec(printSettings);
  const vTrimW = 3000;
  const vTrimH = Math.round(vTrimW * (spec.trimHeightMm / spec.trimWidthMm));
  const scaleOut = spec.trimPixelWidth / vTrimW;
  const outerCropMarginPx = printSettings.showCropMarks ? Math.round((4 / 25.4) * spec.dpi) : 0;

  const canvas = document.createElement('canvas');
  canvas.width = spec.pixelWidth + outerCropMarginPx * 2;
  canvas.height = spec.pixelHeight + outerCropMarginPx * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (printSettings.showCropMarks) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const artX = outerCropMarginPx;
  const artY = outerCropMarginPx;
  ctx.save();
  ctx.beginPath();
  ctx.rect(artX, artY, spec.pixelWidth, spec.pixelHeight);
  ctx.clip();

  if (template === 'photo_dark') ctx.fillStyle = '#06182c';
  else if (template === 'navy') ctx.fillStyle = '#061529';
  else if (template === 'classic') ctx.fillStyle = '#8ed3f4';
  else if (template === 'espresso_cream') ctx.fillStyle = '#2c1a12';
  else if (template === 'teal_clinic') ctx.fillStyle = '#fcfbf7';
  else if (template === 'charcoal_aqua') ctx.fillStyle = '#1b2023';
  else if (template === 'obsidian_gold') ctx.fillStyle = '#111214';
  else if (template === 'emerald_ivory') ctx.fillStyle = '#fbf9f3';
  else if (template === 'terracotta_sand') ctx.fillStyle = '#b84a2d';
  else if (template === 'crimson_graphite') ctx.fillStyle = '#1c1e22';
  else ctx.fillStyle = '#ffffff';
  ctx.fillRect(artX, artY, spec.pixelWidth, spec.pixelHeight);

  ctx.translate(artX + spec.bleedPx, artY + spec.bleedPx);
  ctx.scale(scaleOut, scaleOut);

  const bleedV = spec.bleedPx / scaleOut;
  const barH = Math.round(vTrimH * 0.16);
  const bodyH = vTrimH - barH;
  const isDark =
    template === 'navy' ||
    template === 'photo_dark' ||
    template === 'espresso_cream' ||
    template === 'charcoal_aqua' ||
    template === 'obsidian_gold' ||
    template === 'crimson_graphite';
  const isGold = template === 'navy' || template === 'obsidian_gold';

  if (template === 'espresso_cream') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);
    const rx = vTrimW - 210;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.16, 175, 'right', 'light');
    ctx.fillStyle = '#e85d26';
    roundRect(ctx, rx - 220, vTrimH * 0.37, 220, 18, 9);
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fdf6e9';
    ctx.font = '900 100px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.49);

    ctx.direction = 'rtl';
    ctx.fillStyle = '#e9dccc';
    ctx.font = '600 66px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.63);

    ctx.direction = 'ltr';
    ctx.fillStyle = '#bca391';
    ctx.font = '600 50px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, rx, vTrimH * 0.77);

    if (showQr) {
      const qrBox = Math.round(vTrimH * 0.42);
      const qrX = 240;
      const qrY = Math.round((vTrimH - qrBox) * 0.44);
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 36);
      ctx.fillStyle = '#fdf6e9';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 56);
      ctx.drawImage(qrCanvas, qrX + 28, qrY + 28, qrBox - 56, qrBox - 56);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 500, vTrimH * 0.45, 420, 'gold');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d6beaa';
    ctx.font = '700 48px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, 500, vTrimH * 0.78);
  } else if (template === 'teal_clinic') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);
    ctx.fillStyle = '#164a58';
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, 52 + bleedV);
    const botH = Math.round(vTrimH * 0.19);
    ctx.fillRect(-bleedV, vTrimH - botH, vTrimW + bleedV * 2, botH + bleedV);

    const rx = vTrimW - 210;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c9a24b';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText('الهاتف', rx, vTrimH * 0.21);
    ctx.direction = 'ltr';
    ctx.fillStyle = '#1a2e38';
    ctx.font = '900 98px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.31);

    ctx.direction = 'rtl';
    ctx.fillStyle = '#c9a24b';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText('العنوان', rx, vTrimH * 0.52);
    ctx.fillStyle = '#1a2e38';
    ctx.font = '700 64px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.63);

    const lx = 240;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c9a24b';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText('المواعيد', lx, vTrimH * 0.21);
    ctx.fillStyle = '#1a2e38';
    ctx.font = '700 58px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, lx, vTrimH * 0.31);

    if (showQr) {
      const qrBox = Math.round(vTrimH * 0.28);
      roundRect(ctx, lx, vTrimH * 0.44, qrBox, qrBox, 26);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 36);
      ctx.drawImage(qrCanvas, lx + 18, vTrimH * 0.44 + 18, qrBox - 36, qrBox - 36);
    }

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, lx, vTrimH - botH / 2);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#edd174';
    ctx.font = '800 58px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.businessName, rx, vTrimH - botH / 2);
  } else if (template === 'charcoal_aqua') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);
    const botH = Math.round(vTrimH * 0.18);
    ctx.fillStyle = '#3ec5e5';
    ctx.fillRect(-bleedV, vTrimH - botH, vTrimW + bleedV * 2, botH + bleedV);

    const rx = vTrimW - 210;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.16, 175, 'right', 'light');
    ctx.fillStyle = '#3ec5e5';
    roundRect(ctx, rx - 220, vTrimH * 0.37, 220, 18, 9);
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 100px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.49);

    ctx.direction = 'rtl';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.63);

    if (showQr) {
      const qrBox = Math.round(vTrimH * 0.38);
      const qrX = 240;
      const qrY = Math.round((vTrimH - botH - qrBox) * 0.45);
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 44);
      ctx.drawImage(qrCanvas, qrX + 22, qrY + 22, qrBox - 44, qrBox - 44);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 500, vTrimH * 0.38, 390, 'light');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3ec5e5';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, 500, vTrimH * 0.7);

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 56px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline.toUpperCase(), vTrimW / 2, vTrimH - botH / 2);
  } else if (template === 'obsidian_gold') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    ctx.strokeStyle = 'rgba(212,175,55,0.45)';
    ctx.lineWidth = 6;
    roundRect(ctx, 88, 88, vTrimW - 176, vTrimH - 176, 12);
    ctx.stroke();

    const rx = vTrimW - 260;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d4af37';
    ctx.font = '700 56px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.3);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 106px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.42);
    ctx.restore();

    ctx.fillStyle = 'rgba(212,175,55,0.75)';
    ctx.fillRect(rx - 260, vTrimH * 0.51, 260, 5);

    ctx.fillStyle = '#e5e0d4';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.61);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#b8a261';
    ctx.font = '600 48px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, rx, vTrimH * 0.72);
    ctx.restore();

    if (showQr) {
      const qrBox = Math.round(vTrimH * 0.4);
      const qrX = 280;
      const qrY = Math.round((vTrimH - qrBox) * 0.43);
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 28);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(212,175,55,0.6)';
      ctx.stroke();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 48, '#111214', '#ffffff');
      ctx.drawImage(qrCanvas, qrX + 24, qrY + 24, qrBox - 48, qrBox - 48);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 580, vTrimH * 0.44, 410, 'gold');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d4af37';
    ctx.font = '700 50px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, 280 + Math.round(vTrimH * 0.4) / 2, vTrimH * 0.73);
  } else if (template === 'emerald_ivory') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, false, 1.35);

    ctx.fillStyle = '#0d3b2e';
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, 48 + bleedV);
    const botH = Math.round(vTrimH * 0.19);
    ctx.fillRect(-bleedV, vTrimH - botH, vTrimW + bleedV * 2, botH + bleedV);

    const rx = vTrimW - 240;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.16, 170, 'right', 'dark');

    ctx.fillStyle = '#c6a15b';
    ctx.fillRect(rx - 220, vTrimH * 0.38, 220, 10);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0d3b2e';
    ctx.font = '900 100px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.5);
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3f5951';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.63);

    const qrBox = Math.round(vTrimH * 0.36);
    const qrX = 260;
    const qrY = Math.round((vTrimH - botH - qrBox) * 0.48);
    if (showQr) {
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 26);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(198,161,91,0.6)';
      ctx.stroke();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 44, '#0d3b2e', '#ffffff');
      ctx.drawImage(qrCanvas, qrX + 22, qrY + 22, qrBox - 44, qrBox - 44);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), qrX + qrBox / 2, qrY + qrBox / 2, 360, 'dark');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a07f3f';
    ctx.font = '700 48px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, qrX + qrBox / 2, vTrimH * 0.7);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e5cfa0';
    ctx.font = '600 52px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, 240, vTrimH - botH / 2);
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH - botH / 2);
  } else if (template === 'terracotta_sand') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    const rx = vTrimW - 240;
    drawTypographyLockup(ctx, data, rx, vTrimH * 0.16, 175, 'right', 'light');

    ctx.fillStyle = '#f7efe5';
    roundRect(ctx, rx - 220, vTrimH * 0.37, 220, 16, 8);
    ctx.fill();

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 100px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.49);
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f7efe5';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.63);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#f5d0c5';
    ctx.font = '600 50px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, rx, vTrimH * 0.77);
    ctx.restore();

    const qrBox = Math.round(vTrimH * 0.42);
    const qrX = 280;
    const qrY = Math.round((vTrimH - qrBox) * 0.44);
    if (showQr) {
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 36);
      ctx.fillStyle = '#f7efe5';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 56, '#8c331c', '#f7efe5');
      ctx.drawImage(qrCanvas, qrX + 28, qrY + 28, qrBox - 56, qrBox - 56);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), qrX + qrBox / 2, qrY + qrBox / 2, 420, 'gold');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f7efe5';
    ctx.font = '700 52px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, qrX + qrBox / 2, vTrimH * 0.77);
  } else if (template === 'crimson_graphite') {
    drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, vTrimH + bleedV * 2, true, 1.35);

    const botH = Math.round(vTrimH * 0.18);
    ctx.fillStyle = '#c81e2b';
    ctx.fillRect(-bleedV, vTrimH - botH, vTrimW + bleedV * 2, botH + bleedV);

    const rx = vTrimW - 240;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 56px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.managerLabel, rx, vTrimH * 0.25);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 104px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.phone, rx, vTrimH * 0.37);
    ctx.restore();

    ctx.fillStyle = '#c81e2b';
    roundRect(ctx, rx - 220, vTrimH * 0.46, 220, 16, 8);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 62px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.address, rx, vTrimH * 0.59);

    const qrBox = Math.round(vTrimH * 0.38);
    const qrX = 280;
    const qrY = Math.round((vTrimH - botH - qrBox) * 0.45);
    if (showQr) {
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 30);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 44, '#1c1e22', '#ffffff');
      ctx.drawImage(qrCanvas, qrX + 22, qrY + 22, qrBox - 44, qrBox - 44);
    } else if (data.logoMark !== 'none') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), qrX + qrBox / 2, qrY + qrBox / 2, 390, 'light');
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 52px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.deliveryLabel, qrX + qrBox / 2, vTrimH * 0.7);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 52px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.tagline, 240, vTrimH - botH / 2);
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 56px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(data.businessName, rx, vTrimH - botH / 2);
  } else {

  if (template === 'photo_dark') {
    const grad = ctx.createLinearGradient(0, 0, vTrimW, vTrimH);
    grad.addColorStop(0, '#06182c');
    grad.addColorStop(0.55, '#0b3a78');
    grad.addColorStop(1, '#051529');
    ctx.fillStyle = grad;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);
  } else if (template === 'navy') {
    const grad = ctx.createLinearGradient(0, 0, vTrimW, vTrimH);
    grad.addColorStop(0, '#061529');
    grad.addColorStop(0.5, '#0a2540');
    grad.addColorStop(1, '#040f1f');
    ctx.fillStyle = grad;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);
    roundRect(ctx, 60, 56, vTrimW - 120, bodyH - 112, 32);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(212,175,55,0.48)';
    ctx.stroke();
  } else if (template === 'classic') {
    const grad = ctx.createLinearGradient(0, 0, vTrimW, vTrimH);
    grad.addColorStop(0, '#8ed3f4');
    grad.addColorStop(0.55, '#cdebfb');
    grad.addColorStop(1, '#75c3ea');
    ctx.fillStyle = grad;
    ctx.fillRect(-bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV);
  }

  drawTextureOnCanvas(ctx, data.texture, -bleedV, -bleedV, vTrimW + bleedV * 2, bodyH + bleedV, isDark, 1.35);

  const rx = vTrimW - 175;
  if (data.logoMark !== 'none') {
    const lsz = 200 * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
    drawLogoMarkOnCanvas(
      ctx,
      data.logoMark,
      resolveLogoInitial(data),
      rx - lsz * 0.5,
      215,
      lsz,
      isGold ? 'gold' : isDark ? 'light' : 'dark'
    );
    drawTypographyLockup(
      ctx,
      data,
      rx - lsz - 46,
      92,
      185,
      'right',
      isGold ? 'gold' : isDark ? 'light' : 'dark'
    );
  } else {
    drawTypographyLockup(
      ctx,
      data,
      rx,
      92,
      185,
      'right',
      isGold ? 'gold' : isDark ? 'light' : 'dark'
    );
  }

  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isGold ? '#e0f2fe' : isDark ? '#bae6fd' : '#475569';
  ctx.font = '700 58px "Tajawal", "Cairo", sans-serif';
  ctx.fillText(data.tagline, rx, bodyH * 0.42);

  drawSplitPhoneRight(
    ctx,
    data.phone,
    rx,
    bodyH * 0.51,
    108,
    isGold ? '#edd174' : isDark ? '#fb7185' : '#c81e1e',
    isDark ? '#ffffff' : '#0a2540'
  );

  if (showQr) {
    const qrBox = Math.round(bodyH * 0.35);
    const qrX = 185;
    const qrY = 105;
    roundRect(ctx, qrX, qrY, qrBox, qrBox, 32);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#d4e4f1';
    ctx.stroke();

    const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 52);
    ctx.drawImage(qrCanvas, qrX + 26, qrY + 26, qrBox - 52, qrBox - 52);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#e0f2fe' : '#0a2540';
    ctx.font = '800 46px "Cairo", "Tajawal", sans-serif';
    ctx.fillText('امسح للتواصل واتساب', qrX + qrBox / 2, qrY + qrBox + 52);
  }

  const labels = ['سجاد', 'بطاطين', 'سيارات', 'اسكوتر'];
  const thumbPad = 175;
  const thumbGap = 52;
  const thumbW = (vTrimW - thumbPad * 2 - thumbGap * 3) / 4;
  const thumbH = Math.round(bodyH * 0.27);
  const thumbY = bodyH * 0.6;

  labels.forEach((lbl, i) => {
    const tx = vTrimW - thumbPad - thumbW - i * (thumbW + thumbGap);
    ctx.save();
    roundRect(ctx, tx, thumbY, thumbW, thumbH, 28);
    ctx.clip();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(tx, thumbY, thumbW, thumbH);
    const im = imgs[i];
    if (im) drawImageCover(ctx, im, tx, thumbY, thumbW, thumbH);
    ctx.restore();
    ctx.save();
    roundRect(ctx, tx, thumbY, thumbW, thumbH, 28);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isDark ? '#f0f9ff' : '#0a2540';
    ctx.font = '800 54px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(lbl, tx + thumbW / 2, thumbY + thumbH + 58);
  });

  ctx.fillStyle = isGold ? '#040e1d' : '#0b3a78';
  ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, barH + bleedV);
  if (isGold) {
    ctx.fillStyle = 'rgba(212,175,55,0.5)';
    ctx.fillRect(-bleedV, bodyH, vTrimW + bleedV * 2, 6);
  }
  ctx.fillStyle = isGold ? '#f4e2a1' : '#ffffff';
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.font = '800 76px "Cairo", "Tajawal", sans-serif';
  ctx.fillText(data.address, vTrimW / 2, bodyH + barH / 2 + 4);
  }

  ctx.restore();

  if (printSettings.showCropMarks) {
    drawCropMarksOnTrim(
      ctx,
      artX + spec.bleedPx,
      artY + spec.bleedPx,
      spec.trimPixelWidth,
      spec.trimPixelHeight,
      spec.dpi / 300
    );
  }

  const processed = applyPrintColorPipeline(canvas, printSettings);
  return { canvas: processed, dpi: spec.dpi };
}

export async function downloadBusinessCardBack(
  data: DesignData,
  template: CardTemplateId,
  showQr: boolean,
  printSettings: PrintSettings
): Promise<ExportResult> {
  const { canvas, dpi } = await renderCardBackCanvas(data, template, showQr, printSettings);
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-card-back-${template}-${dpi}dpi.png`
  );
}

/**
 * Renders exact print-dimension Poster onto an offscreen Canvas.
 */
export async function renderPosterCanvas(
  data: DesignData,
  template: CardTemplateId,
  format: PosterFormat,
  layout: PosterLayoutId,
  showQr: boolean,
  posterDpi: 150 | 300 | 600,
  printCalibration?: Pick<
    PrintSettings,
    'colorBrightness' | 'colorContrast' | 'colorSaturation' | 'printSharpen'
  >
): Promise<{ canvas: HTMLCanvasElement; dpi: number }> {
  await ensureStudioFontsLoaded(data);
  const [
    heroImg,
    carpetImg,
    blanketImg,
    carImg,
    scooterImg,
    splashImg,
    carpetVanImg,
    carpetDeliverImg,
    cutoutTech,
    cutoutSeats,
    cutoutBlankets,
    cutoutCarpet,
    cutoutMachine,
    cutoutWaveSplash,
    cutoutSprayGun,
    cutoutBmwFoam,
    cutoutCrownSplash,
    cutoutMotorcycle,
    cutoutEmblemDrop,
  ] = await Promise.all([
    loadImgCached(STUDIO_IMAGES.heroWash),
    loadImgCached(STUDIO_IMAGES.carpet),
    loadImgCached(STUDIO_IMAGES.blanket),
    loadImgCached(STUDIO_IMAGES.car),
    loadImgCached(STUDIO_IMAGES.scooter),
    loadImgCached(STUDIO_IMAGES.posterSplashHero),
    loadImgCached(STUDIO_IMAGES.carpetVan),
    loadImgCached(STUDIO_IMAGES.carpetDeliver),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.technician) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.seats) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.blankets) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.carpet) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.machine) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.waveSplash) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.sprayGun) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.bmwFoam) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.crownSplash) : Promise.resolve(null),
    layout === 'studio_collage' ? loadImgCached(CUTOUT_IMAGES.motorcycle) : Promise.resolve(null),
    layout === 'studio_collage' || layout === 'splash_icons'
      ? loadImgCached(CUTOUT_IMAGES.emblemDrop)
      : Promise.resolve(null),
    preloadTextureImage(data.texture),
  ]);

  const spec = computePosterPrintSpec(format, posterDpi);
  const w = spec.pixelWidth;
  const h = spec.pixelHeight;
  const isSquare = format === 'square';
  const isDark = template === 'photo_dark' || template === 'navy';
  const isGold = template === 'navy';
  const unit = w / 1600;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Canvas background
  if (template === 'photo_dark') ctx.fillStyle = '#06182c';
  else if (template === 'navy') ctx.fillStyle = '#061529';
  else if (template === 'classic') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0b3a78');
    grad.addColorStop(0.45, '#d7f0fc');
    grad.addColorStop(1, '#b5e4fa');
    ctx.fillStyle = grad;
  } else ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  const services = [
    { label: 'غسيل السجاد', sub: 'ماكينات دوّارة وتعقيم عميق', img: carpetImg },
    { label: 'غسيل البطاطين', sub: 'نظافة وتعطير وتغليف فاخر', img: blanketImg },
    { label: 'غسيل السيارات', sub: 'فوم خارجي وتنظيف داخلي', img: carImg },
    { label: 'الاسكوتر والموتوسيكلات', sub: 'غسيل آمن ولمعان فوري', img: scooterImg },
  ];

  const drawVectorPhone = (cx: number, cy: number, size: number, color: string) => {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = color;
    ctx.fill(
      new Path2D(
        'M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.25 1.02l-2.2 2.2Z'
      )
    );
    ctx.restore();
  };

  const drawFittedRtl = (
    text: string,
    x: number,
    y: number,
    maxW: number,
    basePx: number,
    weight = '800'
  ) => {
    let size = basePx;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${weight} ${Math.round(size)}px "Cairo", "Tajawal", sans-serif`;
    while (ctx.measureText(text).width > maxW && size > basePx * 0.58) {
      size -= 2 * unit;
      ctx.font = `${weight} ${Math.round(size)}px "Cairo", "Tajawal", sans-serif`;
    }
    ctx.fillText(text, x, y);
  };

  const drawSplashVectorIcon = (index: number, cx: number, cy: number, size: number) => {
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (index === 0) {
      ctx.fill(
        new Path2D(
          'M5 11l1.5-4.5h11L19 11M6.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18.92 6.01A1.49 1.49 0 0 0 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8l-2.08-5.99Z'
        )
      );
    } else if (index === 1) {
      ctx.beginPath();
      ctx.arc(5.5, 17, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(18.5, 17, 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.stroke(new Path2D('M5.5 17h4l3.5-6h3.5l2 6M10 11h4l1.5-3H18M9 11l2 6'));
    } else if (index === 2) {
      ctx.beginPath();
      ctx.arc(6.5, 17.5, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(17.5, 17.5, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.stroke(new Path2D('M9 17.5h6M16 15l-1.5-8H12M11 10h2.5M6.5 15c.6-2.5 2-4 4-4h2'));
    } else if (index === 3) {
      ctx.stroke(new Path2D('M7 5a2 2 0 0 1 4 0v7h6a2 2 0 0 1 2 2v3H8a3 3 0 0 1-3-3V5h2ZM8 17v3M17 17v3'));
    } else {
      ctx.stroke(
        new Path2D('M9 3h5l1 3H9V3ZM10 6v3M8 9h6l2 4v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7l2-4ZM16 8l2-1M17 10l2 .5M15 5l3-1.5')
      );
    }
    ctx.restore();
  };

  const drawContain = (
    img: HTMLImageElement,
    x: number,
    y: number,
    boxW: number,
    boxH: number,
    anchorX = 0.5,
    anchorY = 0.5
  ) => {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const scale = Math.min(boxW / iw, boxH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (boxW - dw) * anchorX;
    const dy = y + (boxH - dh) * anchorY;
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  /* LAYOUT 00: Master Layered Studio Collage Poster (11 Real Transparent RGBA Cutouts) */
  if (layout === 'studio_collage') {
    // 1. Deep royal sapphire radial backdrop
    const bgGrad = ctx.createRadialGradient(
      w * 0.52,
      h * 0.41,
      w * 0.04,
      w * 0.52,
      h * 0.41,
      Math.max(w, h) * 0.78
    );
    bgGrad.addColorStop(0, '#0d62c9');
    bgGrad.addColorStop(0.34, '#07397d');
    bgGrad.addColorStop(0.68, '#031938');
    bgGrad.addColorStop(1, '#020c1e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle volumetric studio light beams from top center
    ctx.save();
    const beam1 = ctx.createLinearGradient(w * 0.52, h * 0.14, w * 0.12, h * 0.64);
    beam1.addColorStop(0, 'rgba(56,189,248,0.18)');
    beam1.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = beam1;
    ctx.beginPath();
    ctx.moveTo(w * 0.52, h * 0.14);
    ctx.lineTo(w * 0.05, h * 0.62);
    ctx.lineTo(w * 0.34, h * 0.64);
    ctx.closePath();
    ctx.fill();

    const beam2 = ctx.createLinearGradient(w * 0.52, h * 0.14, w * 0.88, h * 0.62);
    beam2.addColorStop(0, 'rgba(125,211,252,0.12)');
    beam2.addColorStop(1, 'rgba(125,211,252,0)');
    ctx.fillStyle = beam2;
    ctx.beginPath();
    ctx.moveTo(w * 0.52, h * 0.14);
    ctx.lineTo(w * 0.64, h * 0.62);
    ctx.lineTo(w * 0.96, h * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Glowing wet floor reflection ellipse under car
    ctx.save();
    ctx.translate(w * 0.54, h * 0.55);
    ctx.scale(1, 0.24);
    const floorGlow = ctx.createRadialGradient(0, 0, 20 * unit, 0, 0, w * 0.44);
    floorGlow.addColorStop(0, 'rgba(56,189,248,0.52)');
    floorGlow.addColorStop(0.55, 'rgba(2,132,199,0.18)');
    floorGlow.addColorStop(1, 'rgba(2,132,199,0)');
    ctx.fillStyle = floorGlow;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, h, true, unit);

    // 2. Top water crown splash behind hero car
    if (cutoutCrownSplash) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.shadowColor = 'rgba(56,189,248,0.48)';
      ctx.shadowBlur = 32 * unit;
      const cw = w * (isSquare ? 0.94 : 1.08);
      const ch = cw * (cutoutCrownSplash.naturalHeight / cutoutCrownSplash.naturalWidth);
      ctx.drawImage(cutoutCrownSplash, (w - cw) / 2, h * (isSquare ? 0.14 : 0.185), cw, ch);
      ctx.restore();
    }

    // 3. Action spray gun mist accent flanking right edge
    if (cutoutSprayGun) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 22 * unit;
      const sw = w * 0.42;
      const sh = sw * (cutoutSprayGun.naturalHeight / cutoutSprayGun.naturalWidth);
      ctx.translate(w * 0.88, h * 0.27);
      ctx.rotate(-0.1);
      ctx.drawImage(cutoutSprayGun, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    }

    // 4. Top header: Water-drop emblem cutout + Typography lockup + rule + yellow brush ribbon
    const emblemSz = (isSquare ? 156 : 186) * unit;
    const emblemX = w - 180 * unit;
    const emblemY = (isSquare ? 116 : 138) * unit;
    if (cutoutEmblemDrop) {
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.72)';
      ctx.shadowBlur = 26 * unit;
      drawContain(
        cutoutEmblemDrop,
        emblemX - emblemSz / 2,
        emblemY - emblemSz / 2,
        emblemSz,
        emblemSz,
        0.5,
        0.5
      );
      ctx.restore();
    }

    drawTypographyLockup(
      ctx,
      data,
      w / 2 - 64 * unit,
      (isSquare ? 34 : 52) * unit,
      (isSquare ? 120 : 146) * unit,
      'center',
      isGold ? 'gold' : 'light'
    );

    const ruleW = w * 0.58;
    const ruleY = h * (isSquare ? 0.195 : 0.165);
    const ruleGrad = ctx.createLinearGradient(w / 2 + ruleW / 2, 0, w / 2 - ruleW / 2, 0);
    ruleGrad.addColorStop(0, '#d91e2b');
    ruleGrad.addColorStop(0.5, '#38bdf8');
    ruleGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = ruleGrad;
    roundRect(ctx, w / 2 - ruleW / 2, ruleY, ruleW, 7 * unit, 4 * unit);
    ctx.fill();

    if (data.tagline) {
      ctx.save();
      ctx.translate(w / 2, ruleY + 58 * unit);
      ctx.rotate(-0.02);
      const tagPx = (isSquare ? 42 : 48) * unit;
      ctx.font = `900 ${tagPx}px "Cairo", "Tajawal", sans-serif`;
      const tw = Math.min(w * 0.86, ctx.measureText(data.tagline).width + 104 * unit);
      const th = 74 * unit;
      ctx.fillStyle = '#ffd028';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 18 * unit;
      ctx.shadowOffsetY = 6 * unit;
      ctx.beginPath();
      ctx.moveTo(-tw / 2 + 12 * unit, -th / 2 + 4 * unit);
      ctx.lineTo(tw / 2 - 6 * unit, -th / 2);
      ctx.lineTo(tw / 2, th / 2 - 6 * unit);
      ctx.lineTo(-tw / 2, th / 2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#06182c';
      drawFittedRtl(data.tagline, 0, 2 * unit, tw - 42 * unit, tagPx, '900');
      ctx.restore();
    }

    // 5. Hero stage: Contact shadow + foaming BMW + technician on left flank
    const stageTop = h * (isSquare ? 0.275 : 0.235);
    const stageH = h * (isSquare ? 0.34 : 0.355);
    const stageBot = stageTop + stageH;

    // Contact shadow ellipse beneath car
    ctx.save();
    ctx.translate(w * 0.58, stageBot - stageH * 0.09);
    ctx.scale(1, 0.14);
    const shGrad = ctx.createRadialGradient(0, 0, 10 * unit, 0, 0, w * 0.39);
    shGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
    shGrad.addColorStop(0.65, 'rgba(0,0,0,0.45)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.39, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (cutoutBmwFoam) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.72)';
      ctx.shadowBlur = 32 * unit;
      ctx.shadowOffsetY = 16 * unit;
      drawContain(
        cutoutBmwFoam,
        w * 0.21,
        stageTop + stageH * 0.08,
        w * 0.78,
        stageH * 0.9,
        1,
        1
      );
      ctx.restore();
    }

    if (cutoutTech) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 28 * unit;
      ctx.shadowOffsetY = 12 * unit;
      drawContain(
        cutoutTech,
        w * 0.01,
        stageTop + stageH * 0.02,
        w * 0.44,
        stageH * 0.97,
        0,
        1
      );
      ctx.restore();
    }

    // 6. Dynamic full-width blue water wave divider
    const waveH = h * (isSquare ? 0.1 : 0.11);
    const waveY = stageBot - h * 0.068;
    if (cutoutWaveSplash) {
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.shadowColor = 'rgba(0,0,0,0.52)';
      ctx.shadowBlur = 22 * unit;
      ctx.drawImage(cutoutWaveSplash, -w * 0.05, waveY, w * 1.1, waveH);
      ctx.restore();
    }

    // 7. 5 RTL Floating Glass Service Showcase Pedestals with Real Transparent Cutouts
    const collageCards: Array<{ label: string; img: HTMLImageElement | null; zoom: number }> = [
      { label: 'غسيل الكراسي', img: cutoutSeats, zoom: 1.08 },
      { label: 'الموتوسيكلات', img: cutoutMotorcycle, zoom: 1.12 },
      { label: 'البطاطين', img: cutoutBlankets, zoom: 1.05 },
      { label: 'غسيل السجاد', img: cutoutCarpet, zoom: 1.08 },
      { label: 'تعقيم بالماكينة', img: cutoutMachine, zoom: 1.08 },
    ];

    const gridPadX = 46 * unit;
    const gridGap = 20 * unit;
    const cardW = (w - gridPadX * 2 - gridGap * 4) / 5;
    const cardH = Math.round(cardW * (isSquare ? 0.88 : 1.04));
    const cardsY = waveY + waveH * 0.62;

    collageCards.forEach((svc, i) => {
      // RTL order: index 0 on the right, index 4 on the left
      const cx = w - gridPadX - cardW * (i + 1) - gridGap * i;
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.28)';
      ctx.shadowBlur = 22 * unit;
      roundRect(ctx, cx, cardsY, cardW, cardH, 26 * unit);
      const cg = ctx.createLinearGradient(cx, cardsY, cx, cardsY + cardH);
      cg.addColorStop(0, 'rgba(7,46,99,0.92)');
      cg.addColorStop(1, 'rgba(3,21,48,0.97)');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.lineWidth = 3.5 * unit;
      ctx.strokeStyle = 'rgba(56,189,248,0.72)';
      ctx.stroke();
      ctx.restore();

      if (svc.img) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.68)';
        ctx.shadowBlur = 16 * unit;
        ctx.shadowOffsetY = 8 * unit;
        const imgPadX = cardW * (1 - 0.88 * svc.zoom) / 2;
        const imgBoxW = cardW * 0.88 * svc.zoom;
        const imgBoxH = cardH * 0.64 * svc.zoom;
        const imgY = cardsY + cardH * 0.08 - (imgBoxH - cardH * 0.64) / 2;
        drawContain(svc.img, cx + imgPadX, imgY, imgBoxW, imgBoxH, 0.5, 0.55);
        ctx.restore();
      }

      ctx.fillStyle = '#ffffff';
      drawFittedRtl(
        svc.label,
        cx + cardW / 2,
        cardsY + cardH - 32 * unit,
        cardW - 18 * unit,
        (isSquare ? 28 : 31) * unit,
        '900'
      );
    });

    // 8. Lower CTA Zone: Red brush manager bar + glowing cyan phone pill (mathematically ABOVE QR card!)
    const footerH = Math.round(h * (isSquare ? 0.082 : 0.064));
    const qrSzShared = (isSquare ? 142 : 168) * unit;
    const qrBoxPadShared = 16 * unit;
    const qrCardHShared = qrSzShared + qrBoxPadShared * 2;
    const qrCardYShared = h - footerH - qrCardHShared - 22 * unit;
    const pillW = Math.min(w - 130 * unit, 1020 * unit);
    const pillH = (isSquare ? 102 : 114) * unit;
    const pillX = (w - pillW) / 2;
    const pillY = showQr
      ? qrCardYShared - 26 * unit - pillH
      : h - footerH - 132 * unit;

    if (data.managerLabel) {
      ctx.save();
      ctx.translate(w / 2, pillY - 52 * unit);
      ctx.rotate(-0.018);
      const mPx = (isSquare ? 36 : 40) * unit;
      ctx.font = `900 ${mPx}px "Cairo", "Tajawal", sans-serif`;
      const mw = Math.min(w * 0.72, ctx.measureText(data.managerLabel).width + 96 * unit);
      const mh = 58 * unit;
      ctx.fillStyle = '#d91e2b';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 16 * unit;
      ctx.beginPath();
      ctx.moveTo(-mw / 2 + 8 * unit, -mh / 2 + 4 * unit);
      ctx.lineTo(mw / 2 - 4 * unit, -mh / 2);
      ctx.lineTo(mw / 2, mh / 2 - 4 * unit);
      ctx.lineTo(-mw / 2, mh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ffffff';
      drawFittedRtl(data.managerLabel, 0, 2 * unit, mw - 28 * unit, mPx, '900');
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.6)';
    ctx.shadowBlur = 34 * unit;
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(4,29,66,0.95)';
    ctx.fill();
    ctx.lineWidth = 6 * unit;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.restore();

    const icR = pillH * 0.34;
    const icX = pillX + pillH * 0.56;
    const icY = pillY + pillH / 2;
    const icGrad = ctx.createLinearGradient(icX - icR, icY - icR, icX + icR, icY + icR);
    icGrad.addColorStop(0, '#38bdf8');
    icGrad.addColorStop(1, '#1e3a8a');
    ctx.beginPath();
    ctx.arc(icX, icY, icR, 0, Math.PI * 2);
    ctx.fillStyle = icGrad;
    ctx.fill();
    ctx.lineWidth = 3 * unit;
    ctx.strokeStyle = 'rgba(125,211,252,0.8)';
    ctx.stroke();
    drawVectorPhone(icX, icY, icR * 1.05, '#ffffff');

    drawSplitPhoneCentered(
      ctx,
      '',
      data.phone,
      w / 2 + 28 * unit,
      pillY + pillH / 2 + 4 * unit,
      (isSquare ? 78 : 84) * unit,
      '#ffd028',
      '#ffffff',
      ''
    );

    // 9. Bottom-left WhatsApp QR card + curved yellow arrow & Bottom-right mini emblem badge
    if (showQr) {
      const qrSz = qrSzShared;
      const boxPad = qrBoxPadShared;
      const cardW = qrSz + 330 * unit;
      const cardH = qrCardHShared;
      const cardX = 52 * unit;
      const cardY = qrCardYShared;
      roundRect(ctx, cardX, cardY, cardW, cardH, 24 * unit);
      ctx.fillStyle = 'rgba(3,22,48,0.92)';
      ctx.fill();
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = 'rgba(56,189,248,0.52)';
      ctx.stroke();

      roundRect(ctx, cardX + boxPad, cardY + boxPad, qrSz, qrSz, 16 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrSz - 18 * unit, '#06182c', '#ffffff');
      ctx.drawImage(qrCanvas, cardX + boxPad + 9 * unit, cardY + boxPad + 9 * unit, qrSz - 18 * unit, qrSz - 18 * unit);

      const textCenterX = cardX + boxPad + qrSz + (cardW - boxPad - qrSz) / 2;
      const textMaxW = cardW - boxPad - qrSz - 36 * unit;

      // Curved yellow arrow pointing left to QR
      ctx.save();
      ctx.strokeStyle = '#ffd028';
      ctx.lineWidth = 6 * unit;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const ax = cardX + boxPad + qrSz + 18 * unit;
      const ay = cardY + cardH * 0.28;
      ctx.beginPath();
      ctx.moveTo(ax + 72 * unit, ay + 10 * unit);
      ctx.quadraticCurveTo(ax + 36 * unit, ay - 20 * unit, ax + 4 * unit, ay + 8 * unit);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax + 4 * unit, ay - 8 * unit);
      ctx.lineTo(ax + 4 * unit, ay + 8 * unit);
      ctx.lineTo(ax + 20 * unit, ay + 8 * unit);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffd028';
      drawFittedRtl('امسح للتواصل', textCenterX, cardY + cardH * 0.56, textMaxW, 34 * unit, '900');
      ctx.fillStyle = '#e0f2fe';
      drawFittedRtl('والاستفسار واتساب', textCenterX, cardY + cardH * 0.78, textMaxW, 27 * unit, '700');

      // Bottom-right mini emblem badge + delivery text
      const badgeCy = cardY + cardH / 2;
      const miniSz = 136 * unit;
      if (cutoutEmblemDrop) {
        ctx.save();
        ctx.shadowColor = 'rgba(56,189,248,0.6)';
        ctx.shadowBlur = 20 * unit;
        drawContain(
          cutoutEmblemDrop,
          w - 58 * unit - miniSz,
          badgeCy - miniSz / 2,
          miniSz,
          miniSz,
          0.5,
          0.5
        );
        ctx.restore();
      }
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd028';
      ctx.font = `900 ${38 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(data.deliveryLabel || 'استلام وتوصيل', w - 58 * unit - miniSz - 18 * unit, badgeCy - 20 * unit);
      ctx.fillStyle = 'rgba(224,242,254,0.92)';
      ctx.font = `700 ${30 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText('أعلى جودة ولمعان', w - 58 * unit - miniSz - 18 * unit, badgeCy + 24 * unit);
    }

    // 10. Rounded deep navy address pill with gold border & vector map pin
    const addrH = Math.round(footerH * 0.68);
    const addrX = 48 * unit;
    const addrY = h - footerH + (footerH - addrH) / 2 - 6 * unit;
    const addrW = w - addrX * 2;
    roundRect(ctx, addrX, addrY, addrW, addrH, addrH / 2);
    ctx.fillStyle = 'rgba(3,21,46,0.97)';
    ctx.fill();
    ctx.lineWidth = 4 * unit;
    ctx.strokeStyle = 'rgba(255,208,40,0.84)';
    ctx.stroke();

    // Vector map pin icon on right inside address pill
    const pinSz = 38 * unit;
    const pinX = addrX + addrW - 56 * unit;
    const pinY = addrY + addrH / 2;
    ctx.save();
    ctx.translate(pinX - pinSz / 2, pinY - pinSz / 2);
    ctx.scale(pinSz / 24, pinSz / 24);
    ctx.fillStyle = '#ffd028';
    ctx.fill(
      new Path2D(
        'M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5Z'
      )
    );
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    drawFittedRtl(
      data.address,
      w / 2 - 20 * unit,
      addrY + addrH / 2 + 2 * unit,
      addrW - 148 * unit,
      (isSquare ? 34 : 38) * unit,
      '800'
    );
  }

  /* LAYOUT 0A: Final Approved Reference A5 Poster (Zero Overlap, Crisp Cairo 900, Visible Props!) */
  else if (layout === 'splash_icons') {
    if (splashImg) drawImageCover(ctx, splashImg, 0, 0, w, h, 0.28);

    // 1. Top sapphire sky gradient keeping left/right water splashes crisp
    const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.29);
    topScrim.addColorStop(0, 'rgba(2,13,34,0.95)');
    topScrim.addColorStop(0.56, 'rgba(4,21,50,0.74)');
    topScrim.addColorStop(1, 'rgba(4,21,50,0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, h * 0.29);

    // 2. Targeted mid-band sapphire scrim strictly over the 4 baked photo tiles (leaves BMW & bucket clear!)
    const midScrim = ctx.createLinearGradient(0, h * 0.55, 0, h * 0.84);
    midScrim.addColorStop(0, 'rgba(3,18,48,0)');
    midScrim.addColorStop(0.24, 'rgba(3,19,52,0.92)');
    midScrim.addColorStop(0.68, 'rgba(2,16,44,0.95)');
    midScrim.addColorStop(1, 'rgba(2,16,44,0.52)');
    ctx.fillStyle = midScrim;
    ctx.fillRect(0, h * 0.55, w, h * 0.29);

    // 3. Soft left-to-right scrim ONLY behind the bottom-left QR card (keeps bucket/spray/sponge vivid on right!)
    const leftBotScrim = ctx.createLinearGradient(0, 0, w, 0);
    leftBotScrim.addColorStop(0, 'rgba(2,14,34,0.94)');
    leftBotScrim.addColorStop(0.46, 'rgba(2,14,34,0.72)');
    leftBotScrim.addColorStop(0.74, 'rgba(2,14,34,0.08)');
    leftBotScrim.addColorStop(1, 'rgba(2,14,34,0)');
    ctx.fillStyle = leftBotScrim;
    ctx.fillRect(0, h * 0.8, w, h * 0.2);

    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, h, true, unit);

    // 4. TOP HEADER — Pure Cairo 900 stacked lockup (NO stray lines, NO broken decorative ligatures!)
    const { kicker, main } = splitBrandTitle(data.businessName);
    const hasLogo = data.logoMark !== 'none';
    const emblemSz = (isSquare ? 148 : 178) * unit;
    if (data.logoPlacement === 'top_left' && hasLogo) {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 110 * unit, 108 * unit, emblemSz * 0.78, isGold ? 'gold' : 'light');
    } else if (data.logoPlacement === 'top_right' && hasLogo) {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), w - 110 * unit, 108 * unit, emblemSz * 0.78, isGold ? 'gold' : 'light');
    } else if (cutoutEmblemDrop) {
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.8)';
      ctx.shadowBlur = 24 * unit;
      drawContain(
        cutoutEmblemDrop,
        w - emblemSz - 36 * unit,
        24 * unit,
        emblemSz,
        emblemSz,
        0.5,
        0.5
      );
      ctx.restore();
    }

    const headerCenterX = w / 2;
    const titleMaxW = data.logoPlacement === 'auto' ? w - emblemSz * 2 - 80 * unit : w - 140 * unit;
    let cursorY = (isSquare ? 34 : 46) * unit;

    if (kicker) {
      const kPx = (isSquare ? 70 : 84) * unit;
      ctx.save();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `900 ${kPx}px "Cairo", "Tajawal", sans-serif`;
      ctx.lineWidth = 10 * unit;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(3,21,46,0.92)';
      ctx.shadowColor = 'rgba(0,0,0,0.68)';
      ctx.shadowBlur = 16 * unit;
      ctx.shadowOffsetY = 6 * unit;
      ctx.strokeText(kicker, headerCenterX, cursorY);
      ctx.fillStyle = isGold ? '#edd174' : '#38bdf8';
      ctx.fillText(kicker, headerCenterX, cursorY);
      ctx.restore();
      cursorY += kPx * 0.94;
    }

    // Main title ("أولاد كتانة") auto-sized cleanly in pure Cairo 900 with crisp 3D shadow
    let mainPx = (isSquare ? 148 : 178) * unit * getScaleFactor(data.titleScale);
    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `900 ${Math.round(mainPx)}px "Cairo", "Tajawal", sans-serif`;
    while (ctx.measureText(main).width > titleMaxW && mainPx > 88 * unit) {
      mainPx -= 4 * unit;
      ctx.font = `900 ${Math.round(mainPx)}px "Cairo", "Tajawal", sans-serif`;
    }
    ctx.lineWidth = 14 * unit;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(3,21,46,0.92)';
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 24 * unit;
    ctx.shadowOffsetY = 9 * unit;
    ctx.strokeText(main, headerCenterX, cursorY);
    ctx.fillStyle = isGold ? '#f6e7ae' : '#ffffff';
    ctx.fillText(main, headerCenterX, cursorY);
    ctx.restore();

    // Single razor cyan-to-red underline tightly hugging the brand title (NEVER over the BMW/technician!)
    const ruleY = cursorY + mainPx * 1.12;
    const ruleW = Math.min(w * 0.56, 860 * unit);
    const ruleGrad = ctx.createLinearGradient(w / 2 + ruleW / 2, 0, w / 2 - ruleW / 2, 0);
    ruleGrad.addColorStop(0, '#d91e2b');
    ruleGrad.addColorStop(0.5, '#38bdf8');
    ruleGrad.addColorStop(1, '#0284c7');
    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.65)';
    ctx.shadowBlur = 14 * unit;
    ctx.fillStyle = ruleGrad;
    roundRect(ctx, w / 2 - ruleW / 2, ruleY, ruleW, 8 * unit, 4 * unit);
    ctx.fill();
    ctx.restore();

    // Slightly tilted yellow brush tagline ribbon — EXPLICIT dark navy text color so it's NEVER invisible!
    if (data.tagline) {
      ctx.save();
      ctx.translate(w / 2, ruleY + 52 * unit);
      ctx.rotate(-0.018);
      const tagPx = (isSquare ? 40 : 46) * unit;
      ctx.font = `900 ${tagPx}px "Cairo", "Tajawal", sans-serif`;
      const tw = Math.min(w * 0.84, ctx.measureText(data.tagline).width + 108 * unit);
      const th = 72 * unit;
      ctx.fillStyle = '#ffd028';
      ctx.shadowColor = 'rgba(0,0,0,0.52)';
      ctx.shadowBlur = 18 * unit;
      ctx.shadowOffsetY = 6 * unit;
      ctx.beginPath();
      ctx.moveTo(-tw / 2 + 12 * unit, -th / 2 + 4 * unit);
      ctx.lineTo(tw / 2 - 6 * unit, -th / 2);
      ctx.lineTo(tw / 2, th / 2 - 6 * unit);
      ctx.lineTo(-tw / 2, th / 2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#06182c';
      drawFittedRtl(data.tagline, 0, 2 * unit, tw - 44 * unit, tagPx, '900');
      ctx.restore();
    }

    // 5. BOTTOM-FIRST ANCHORED GEOMETRY — GUARANTEED ZERO OVERLAP across A5, A4, 4:5, and 1:1!
    const footerH = Math.round(h * (isSquare ? 0.088 : 0.068));
    const qrSz = (isSquare ? 132 : 168) * unit;
    const boxPad = 14 * unit;
    const cardW = qrSz + 335 * unit;
    const cardH = qrSz + boxPad * 2;
    const cardX = 52 * unit;
    const cardY = h - footerH - cardH - 20 * unit;

    const pillW = Math.min(w - 130 * unit, 1020 * unit);
    const pillH = (isSquare ? 98 : 112) * unit;
    const pillX = (w - pillW) / 2;
    const pillY = showQr
      ? cardY - 26 * unit - pillH
      : h - footerH - 136 * unit;

    // 6. 5 Glowing Circular Service Icon Badges (RTL right-to-left, spelling corrected!)
    const iconLabels = ['لغسيل السيارات', 'الموتوسيكلات', 'الاسكوتر', 'غسيل الكراسي', 'غسيل داخلي'];
    const padX = 54 * unit;
    const colW = (w - padX * 2) / 5;
    const circleR = Math.min(colW * 0.34, (isSquare ? 68 : 78) * unit);
    const iconRowY = Math.min(
      h * (isSquare ? 0.56 : 0.628),
      pillY - (data.managerLabel ? 265 : 190) * unit
    );

    iconLabels.forEach((lbl, i) => {
      const cx = w - padX - colW * i - colW / 2;
      if (i > 0) {
        const divX = w - padX - colW * i;
        ctx.strokeStyle = 'rgba(56,189,248,0.4)';
        ctx.lineWidth = 3 * unit;
        ctx.beginPath();
        ctx.moveTo(divX, iconRowY - circleR * 0.8);
        ctx.lineTo(divX, iconRowY + circleR * 1.48);
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = 'rgba(56,189,248,0.72)';
      ctx.shadowBlur = 24 * unit;
      const g = ctx.createLinearGradient(cx, iconRowY - circleR, cx, iconRowY + circleR);
      g.addColorStop(0, '#073a78');
      g.addColorStop(1, '#031838');
      ctx.beginPath();
      ctx.arc(cx, iconRowY, circleR, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 6 * unit;
      ctx.strokeStyle = '#38bdf8';
      ctx.stroke();
      ctx.restore();

      drawSplashVectorIcon(i, cx, iconRowY, circleR * 1.15);

      ctx.fillStyle = '#ffffff';
      drawFittedRtl(lbl, cx, iconRowY + circleR + 36 * unit, colW - 14 * unit, (isSquare ? 28 : 31) * unit, '900');
    });

    // 7. Red Brush Manager Ribbon + Glowing Electric Cyan Phone Pill
    if (data.managerLabel) {
      ctx.save();
      ctx.translate(w / 2, pillY - 48 * unit);
      ctx.rotate(-0.018);
      const mPx = (isSquare ? 35 : 39) * unit;
      ctx.font = `900 ${mPx}px "Cairo", "Tajawal", sans-serif`;
      const mw = Math.min(w * 0.72, ctx.measureText(data.managerLabel).width + 96 * unit);
      const mh = 58 * unit;
      ctx.fillStyle = '#d91e2b';
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 16 * unit;
      ctx.beginPath();
      ctx.moveTo(-mw / 2 + 8 * unit, -mh / 2 + 4 * unit);
      ctx.lineTo(mw / 2 - 4 * unit, -mh / 2);
      ctx.lineTo(mw / 2, mh / 2 - 4 * unit);
      ctx.lineTo(-mw / 2, mh / 2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#ffffff';
      drawFittedRtl(data.managerLabel, 0, 2 * unit, mw - 28 * unit, mPx, '900');
      ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.65)';
    ctx.shadowBlur = 32 * unit;
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(4,29,66,0.95)';
    ctx.fill();
    ctx.lineWidth = 6 * unit;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.restore();

    const icR = pillH * 0.35;
    const icX = pillX + pillH * 0.56;
    const icY = pillY + pillH / 2;
    const icGrad = ctx.createLinearGradient(icX - icR, icY - icR, icX + icR, icY + icR);
    icGrad.addColorStop(0, '#38bdf8');
    icGrad.addColorStop(1, '#1e3a8a');
    ctx.beginPath();
    ctx.arc(icX, icY, icR, 0, Math.PI * 2);
    ctx.fillStyle = icGrad;
    ctx.fill();
    ctx.lineWidth = 3 * unit;
    ctx.strokeStyle = 'rgba(125,211,252,0.82)';
    ctx.stroke();
    drawVectorPhone(icX, icY, icR * 1.05, '#ffffff');

    drawSplitPhoneCentered(
      ctx,
      '',
      data.phone,
      w / 2 + 28 * unit,
      pillY + pillH / 2 + 4 * unit,
      (isSquare ? 74 : 82) * unit,
      '#ffd028',
      '#ffffff',
      ''
    );

    // 8. Bottom-left WhatsApp QR card (right side completely OPEN for bucket/towels/spray!)
    if (showQr) {
      roundRect(ctx, cardX, cardY, cardW, cardH, 24 * unit);
      ctx.fillStyle = 'rgba(3,22,48,0.84)';
      ctx.fill();
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = 'rgba(56,189,248,0.52)';
      ctx.stroke();

      roundRect(ctx, cardX + boxPad, cardY + boxPad, qrSz, qrSz, 16 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrSz - 16 * unit, '#06182c', '#ffffff');
      ctx.drawImage(qrCanvas, cardX + boxPad + 8 * unit, cardY + boxPad + 8 * unit, qrSz - 16 * unit, qrSz - 16 * unit);

      const textCenterX = cardX + boxPad + qrSz + (cardW - boxPad - qrSz) / 2;
      const textMaxW = cardW - boxPad - qrSz - 36 * unit;

      // Curved yellow arrow pointing cleanly left toward QR box
      ctx.save();
      ctx.strokeStyle = '#ffd028';
      ctx.lineWidth = 6 * unit;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const ax = cardX + boxPad + qrSz + 18 * unit;
      const ay = cardY + cardH * 0.28;
      ctx.beginPath();
      ctx.moveTo(ax + 72 * unit, ay + 10 * unit);
      ctx.quadraticCurveTo(ax + 36 * unit, ay - 20 * unit, ax + 4 * unit, ay + 8 * unit);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ax + 4 * unit, ay - 8 * unit);
      ctx.lineTo(ax + 4 * unit, ay + 8 * unit);
      ctx.lineTo(ax + 20 * unit, ay + 8 * unit);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffd028';
      drawFittedRtl('امسح للتواصل', textCenterX, cardY + cardH * 0.56, textMaxW, 34 * unit, '900');
      ctx.fillStyle = '#e0f2fe';
      drawFittedRtl('والاستفسار واتساب', textCenterX, cardY + cardH * 0.78, textMaxW, 27 * unit, '700');
    }

    // 9. Full-width glowing cyan-rimmed navy bottom wave bar with address
    const barY = h - footerH;
    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.6)';
    ctx.shadowBlur = 22 * unit;
    ctx.fillStyle = '#03152e';
    ctx.fillRect(0, barY, w, footerH);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6 * unit;
    ctx.beginPath();
    ctx.moveTo(0, barY);
    ctx.lineTo(w, barY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    drawFittedRtl(
      data.address,
      w / 2,
      barY + footerH / 2 + 2 * unit,
      w - 96 * unit,
      (isSquare ? 34 : 38) * unit,
      '800'
    );
  }

  /* LAYOUT 0: Flagship Full Campaign Poster */
  else if (layout === 'campaign') {
    if (splashImg) drawImageCover(ctx, splashImg, 0, 0, w, h, 0.5);

    const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.34);
    topScrim.addColorStop(0, 'rgba(2,12,28,0.88)');
    topScrim.addColorStop(0.58, 'rgba(4,18,40,0.58)');
    topScrim.addColorStop(1, 'rgba(4,18,40,0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, w, h * 0.34);

    const botScrim = ctx.createLinearGradient(0, h, 0, h * 0.66);
    botScrim.addColorStop(0, 'rgba(2,14,34,0.96)');
    botScrim.addColorStop(0.55, 'rgba(5,26,58,0.72)');
    botScrim.addColorStop(1, 'rgba(5,26,58,0)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);

    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, h, true, unit);

    // Logo + Typography lockup at top safe zone
    const lsz = (isSquare ? 105 : 130) * unit * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
    const hasLogo = data.logoMark !== 'none';
    if (hasLogo && data.logoPlacement === 'top_left') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), 110 * unit, 105 * unit, lsz, isGold ? 'gold' : 'light');
    } else if (hasLogo && data.logoPlacement === 'top_right') {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), w - 110 * unit, 105 * unit, lsz, isGold ? 'gold' : 'light');
    } else if (hasLogo) {
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), w / 2 + 270 * unit, (isSquare ? 115 : 120) * unit, lsz * 0.92, isGold ? 'gold' : 'light');
    }

    drawTypographyLockup(
      ctx,
      data,
      hasLogo && data.logoPlacement === 'auto' ? w / 2 - 45 * unit : w / 2,
      (isSquare ? 36 : 52) * unit,
      (isSquare ? 118 : 138) * unit,
      'center',
      isGold ? 'gold' : 'light'
    );

    // Golden yellow angled brush tagline ribbon
    if (data.tagline) {
      ctx.save();
      ctx.translate(w / 2, h * (isSquare ? 0.25 : 0.205));
      ctx.rotate(-0.022);
      ctx.font = `900 ${(isSquare ? 42 : 46) * unit}px "Cairo", "Tajawal", sans-serif`;
      const tw = ctx.measureText(data.tagline).width + 96 * unit;
      const th = 76 * unit;
      ctx.fillStyle = '#ffd028';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 18 * unit;
      ctx.shadowOffsetY = 6 * unit;
      ctx.beginPath();
      ctx.moveTo(-tw / 2 + 12 * unit, -th / 2 + 4 * unit);
      ctx.lineTo(tw / 2 - 6 * unit, -th / 2);
      ctx.lineTo(tw / 2, th / 2 - 6 * unit);
      ctx.lineTo(-tw / 2, th / 2);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#06182c';
      ctx.fillText(data.tagline, 0, 2 * unit);
      ctx.restore();
    }

    // 4 LTR caption badges matched to the exact photo order in the clean backdrop
    const footerH = Math.round(h * (isSquare ? 0.085 : 0.068));
    if (!isSquare) {
      const capLabels = ['غسيل داخلي', 'موتوسيكلات', 'بطاطين', 'سجاد'];
      const capPad = 48 * unit;
      const capGap = 20 * unit;
      const capW = (w - capPad * 2 - capGap * 3) / 4;
      const capH = 54 * unit;
      const capY = h * 0.725;
      capLabels.forEach((lbl, i) => {
        const cx = capPad + i * (capW + capGap);
        roundRect(ctx, cx, capY, capW, capH, 12 * unit);
        ctx.fillStyle = 'rgba(5,26,56,0.92)';
        ctx.fill();
        ctx.lineWidth = 2.5 * unit;
        ctx.strokeStyle = 'rgba(255,208,40,0.72)';
        ctx.stroke();
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${32 * unit}px "Cairo", "Tajawal", sans-serif`;
        ctx.fillText(lbl, cx + capW / 2, capY + capH / 2 + 2 * unit);
      });
    }

    // Red brush manager label
    const ctaCenterY = h - footerH - (showQr ? 268 : 138) * unit;
    if (data.managerLabel) {
      ctx.save();
      ctx.translate(w / 2, ctaCenterY - 82 * unit);
      ctx.rotate(-0.02);
      ctx.font = `900 ${38 * unit}px "Cairo", "Tajawal", sans-serif`;
      const mw = ctx.measureText(data.managerLabel).width + 82 * unit;
      const mh = 58 * unit;
      ctx.fillStyle = '#d91e2b';
      roundRect(ctx, -mw / 2, -mh / 2, mw, mh, 10 * unit);
      ctx.fill();
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(data.managerLabel, 0, 2 * unit);
      ctx.restore();
    }

    // Glowing electric-blue phone pill
    const pillW = Math.min(w - 140 * unit, 960 * unit);
    const pillH = 114 * unit;
    const pillX = (w - pillW) / 2;
    const pillY = ctaCenterY - pillH / 2 + 6 * unit;
    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.55)';
    ctx.shadowBlur = 32 * unit;
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(4,29,66,0.92)';
    ctx.fill();
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    ctx.restore();

    // Phone icon circle on left edge of pill (crisp vector Path2D!)
    const icR = 38 * unit;
    const icX = pillX + 68 * unit;
    const icY = pillY + pillH / 2;
    ctx.beginPath();
    ctx.arc(icX, icY, icR, 0, Math.PI * 2);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    drawVectorPhone(icX, icY, 40 * unit, '#ffffff');

    drawSplitPhoneCentered(
      ctx,
      '',
      data.phone,
      w / 2 + 28 * unit,
      pillY + pillH / 2 + 4 * unit,
      82 * unit,
      '#ffd028',
      '#ffffff',
      ''
    );

    // Bottom-left WhatsApp QR card (leaves bucket/sponge/towel clear on bottom-right)
    if (showQr) {
      const qrSz = (isSquare ? 148 : 168) * unit;
      const boxPad = 16 * unit;
      const cardW = qrSz + 225 * unit;
      const cardH = qrSz + boxPad * 2;
      const cardX = 56 * unit;
      const cardY = h - footerH - cardH - 28 * unit;
      roundRect(ctx, cardX, cardY, cardW, cardH, 24 * unit);
      ctx.fillStyle = 'rgba(4,26,56,0.88)';
      ctx.fill();
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = 'rgba(56,189,248,0.55)';
      ctx.stroke();

      roundRect(ctx, cardX + boxPad, cardY + boxPad, qrSz, qrSz, 14 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrSz - 16 * unit, '#0b3a78', '#ffffff');
      ctx.drawImage(qrCanvas, cardX + boxPad + 8 * unit, cardY + boxPad + 8 * unit, qrSz - 16 * unit, qrSz - 16 * unit);

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd028';
      ctx.font = `900 ${32 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText('امسح للتواصل', cardX + cardW - 22 * unit, cardY + cardH * 0.39);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = `700 ${28 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText('واتساب مباشر', cardX + cardW - 22 * unit, cardY + cardH * 0.65);
    }

    // Bottom deep-navy address footer with gold rule
    ctx.fillStyle = 'rgba(3,21,46,0.97)';
    ctx.fillRect(0, h - footerH, w, footerH);
    ctx.fillStyle = 'rgba(255,208,40,0.8)';
    ctx.fillRect(0, h - footerH, w, 5 * unit);

    ctx.fillStyle = '#ffffff';
    drawFittedRtl(data.address, w / 2, h - footerH / 2 + 2 * unit, w - 120 * unit, (isSquare ? 36 : 40) * unit, '800');
  } else if (layout === 'editorial') {
  /* LAYOUT 2: Editorial Dual-Row */
    const headerH = Math.round(h * 0.22);
    if (!isDark) {
      ctx.fillStyle = '#0b3a78';
      ctx.fillRect(0, 0, w, headerH);
    }
    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, h, isDark, unit);
    const lsz = 128 * unit * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
    const hasLogo = data.logoMark !== 'none';
    if (hasLogo && data.logoPlacement === 'top_left') {
      drawLogoMarkOnCanvas(
        ctx,
        data.logoMark,
        resolveLogoInitial(data),
        90 * unit + lsz * 0.5,
        headerH * 0.46,
        lsz,
        isGold ? 'gold' : 'light'
      );
      drawTypographyLockup(
        ctx,
        data,
        w - 90 * unit,
        headerH * 0.14,
        115 * unit,
        'right',
        isGold ? 'gold' : 'light'
      );
    } else if (hasLogo && data.logoPlacement === 'top_center') {
      drawLogoMarkOnCanvas(
        ctx,
        data.logoMark,
        resolveLogoInitial(data),
        w * 0.62,
        headerH * 0.22,
        lsz * 0.82,
        isGold ? 'gold' : 'light'
      );
      drawTypographyLockup(
        ctx,
        data,
        w * 0.62,
        headerH * 0.44,
        102 * unit,
        'center',
        isGold ? 'gold' : 'light'
      );
    } else if (hasLogo) {
      drawLogoMarkOnCanvas(
        ctx,
        data.logoMark,
        resolveLogoInitial(data),
        w - 90 * unit - lsz * 0.5,
        headerH * 0.44,
        lsz,
        isGold ? 'gold' : 'light'
      );
      drawTypographyLockup(
        ctx,
        data,
        w - 90 * unit - lsz - 30 * unit,
        headerH * 0.14,
        115 * unit,
        'right',
        isGold ? 'gold' : 'light'
      );
    } else {
      drawTypographyLockup(
        ctx,
        data,
        w - 90 * unit,
        headerH * 0.14,
        115 * unit,
        'right',
        isGold ? 'gold' : 'light'
      );
    }
    const leftTextEdge = hasLogo && data.logoPlacement === 'top_left' ? 90 * unit + lsz + 28 * unit : 90 * unit;
    ctx.direction = 'rtl';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isGold ? '#edd174' : '#7dd3fc';
    ctx.font = `700 ${34 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.posterBadgeText, leftTextEdge, headerH * 0.34);

    drawSplitPhoneRight(
      ctx,
      data.phone,
      leftTextEdge + 300 * unit,
      headerH * 0.62,
      62 * unit,
      isGold ? '#edd174' : '#fb7185',
      '#ffffff'
    );

    const barH = Math.round(h * 0.095);
    const padX = 76 * unit;
    const gap = 28 * unit;
    const listTop = headerH + 38 * unit;
    const availH = h - barH - listTop - 38 * unit;
    const rowH = (availH - gap * 3) / 4;

    services.forEach((srv, i) => {
      const y = listTop + i * (rowH + gap);
      const cw = w - padX * 2;
      ctx.save();
      roundRect(ctx, padX, y, cw, rowH, 28 * unit);
      ctx.clip();
      ctx.fillStyle = isDark ? (isGold ? '#0b203b' : '#0b284c') : '#ffffff';
      ctx.fillRect(padX, y, cw, rowH);

      const imgW = cw * 0.42;
      const imgX = i % 2 === 0 ? padX + cw - imgW : padX;
      if (srv.img) drawImageCover(ctx, srv.img, imgX, y, imgW, rowH);
      ctx.restore();

      ctx.save();
      roundRect(ctx, padX, y, cw, rowH, 28 * unit);
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = isDark ? 'rgba(125,211,252,0.28)' : '#d4e4f1';
      ctx.stroke();
      ctx.restore();

      const textAnchor = i % 2 === 0 ? padX + cw - imgW - 44 * unit : padX + cw - 44 * unit;
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = isGold ? '#edd174' : '#0284c7';
      ctx.font = `800 ${36 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(`0${i + 1}`, textAnchor, y + rowH * 0.25);

      ctx.fillStyle = isDark ? '#ffffff' : '#0a2540';
      ctx.font = `900 ${54 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(srv.label, textAnchor, y + rowH * 0.52);

      if (!isSquare) {
        ctx.fillStyle = isDark ? '#bae6fd' : '#475569';
        ctx.font = `600 ${34 * unit}px "Tajawal", "Cairo", sans-serif`;
        ctx.fillText(srv.sub, textAnchor, y + rowH * 0.78);
      }
    });

    ctx.fillStyle = isGold ? '#040e1d' : '#0b3a78';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#edd174';
    ctx.font = `800 ${36 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.managerLabel, w - 76 * unit, h - barH * 0.65);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${38 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.address, w - 76 * unit, h - barH * 0.3);

    if (showQr) {
      const qbs = barH - 34 * unit;
      const qr = await generateQrCanvas(buildWhatsAppLink(data.phone), qbs - 16 * unit);
      roundRect(ctx, 76 * unit, h - barH + 17 * unit, qbs, qbs, 16 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.drawImage(qr, 84 * unit, h - barH + 25 * unit, qbs - 16 * unit, qbs - 16 * unit);
    }
  } else if (layout === 'promo') {
    /* LAYOUT 3: Bold Promo Delivery Flyer */
    const barH = Math.round(h * 0.085);
    const bodyH = h - barH;
    if (heroImg) drawImageCover(ctx, heroImg, 0, 0, w, bodyH, 0.5);
    const scrim = ctx.createLinearGradient(0, 0, 0, bodyH);
    scrim.addColorStop(0, isGold ? 'rgba(4,14,28,0.9)' : 'rgba(5,20,40,0.9)');
    scrim.addColorStop(0.46, isGold ? 'rgba(6,24,48,0.7)' : 'rgba(11,58,120,0.68)');
    scrim.addColorStop(1, isGold ? 'rgba(4,14,28,0.97)' : 'rgba(4,16,32,0.97)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, bodyH);

    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, bodyH, true, unit);
    if (data.logoMark !== 'none') {
      const lsz = 136 * unit * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      const lx =
        data.logoPlacement === 'top_left'
          ? 120 * unit
          : data.logoPlacement === 'top_right'
          ? w - 120 * unit
          : w / 2;
      const ly =
        data.logoPlacement === 'top_left' || data.logoPlacement === 'top_right'
          ? 110 * unit
          : h * 0.055 + lsz * 0.3;
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), lx, ly, lsz, isGold ? 'gold' : 'light');
    }
    drawTypographyLockup(
      ctx,
      data,
      w / 2,
      data.logoMark !== 'none' &&
        data.logoPlacement !== 'top_left' &&
        data.logoPlacement !== 'top_right'
        ? h * 0.12
        : h * 0.06,
      140 * unit,
      'center',
      isGold ? 'gold' : 'light'
    );

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#bae6fd';
    ctx.font = `700 ${42 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.servicesLine1, w / 2, h * 0.34);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${42 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.servicesLine2, w / 2, h * 0.39);

    // Real Carpet Pickup & Delivery Van Showcase (2 side-by-side hero cards)
    const delPad = 76 * unit;
    const delGap = 32 * unit;
    const delCardW = (w - delPad * 2 - delGap) / 2;
    const delImgH = (isSquare ? 215 : 295) * unit;
    const delLabelH = 54 * unit;
    const delTop = h * 0.42;

    const deliveryCards = [
      { img: carpetVanImg, label: 'استلام من أمام بيتك', border: '#ffd028', color: '#ffd028' },
      { img: carpetDeliverImg, label: 'تسليم نظيف ومغلف', border: '#7dd3fc', color: '#bae6fd' },
    ];
    deliveryCards.forEach((dc, idx) => {
      const dx = delPad + idx * (delCardW + delGap);
      ctx.save();
      roundRect(ctx, dx, delTop, delCardW, delImgH + delLabelH, 22 * unit);
      ctx.clip();
      ctx.fillStyle = '#051a38';
      ctx.fillRect(dx, delTop, delCardW, delImgH + delLabelH);
      if (dc.img) drawImageCover(ctx, dc.img, dx, delTop, delCardW, delImgH, 0.25);
      ctx.restore();
      ctx.save();
      roundRect(ctx, dx, delTop, delCardW, delImgH + delLabelH, 22 * unit);
      ctx.lineWidth = 4 * unit;
      ctx.strokeStyle = dc.border;
      ctx.stroke();
      ctx.restore();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = dc.color;
      ctx.font = `900 ${32 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(dc.label, dx + delCardW / 2, delTop + delImgH + delLabelH / 2 + 2 * unit);
    });

    // Compact 4 service tiles row underneath delivery photos
    const miniGap = 20 * unit;
    const miniW = (w - delPad * 2 - miniGap * 3) / 4;
    const miniH = (isSquare ? 110 : 148) * unit;
    const miniY = delTop + delImgH + delLabelH + 28 * unit;
    const shortLabels = ['سجاد', 'بطاطين', 'سيارات', 'اسكوتر'];

    services.forEach((srv, i) => {
      const mx = w - delPad - miniW - i * (miniW + miniGap);
      ctx.save();
      roundRect(ctx, mx, miniY, miniW, miniH, 16 * unit);
      ctx.clip();
      if (srv.img) drawImageCover(ctx, srv.img, mx, miniY, miniW, miniH);
      ctx.restore();
      ctx.save();
      roundRect(ctx, mx, miniY, miniW, miniH, 16 * unit);
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = isGold ? '#d4af37' : '#7dd3fc';
      ctx.stroke();
      ctx.restore();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${30 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(shortLabels[i], mx + miniW / 2, miniY + miniH + 30 * unit);
    });

    // Giant spotlight phone box
    const boxW = w - 160 * unit;
    const boxH = isSquare ? 280 * unit : 340 * unit;
    const boxY = bodyH - boxH - 64 * unit;
    roundRect(ctx, 80 * unit, boxY, boxW, boxH, 36 * unit);
    ctx.fillStyle = isGold ? 'rgba(6,21,41,0.95)' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6 * unit;
    ctx.strokeStyle = isGold ? '#d4af37' : '#38bdf8';
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isGold ? '#edd174' : '#c81e1e';
    ctx.font = `800 ${46 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(`${data.deliveryLabel} · ${data.managerLabel}`, w / 2, boxY + boxH * 0.24);

    drawSplitPhoneCentered(
      ctx,
      '',
      data.phone,
      w / 2,
      boxY + boxH * 0.56,
      128 * unit,
      isGold ? '#edd174' : '#c81e1e',
      isGold ? '#ffffff' : '#0a2540',
      ''
    );

    ctx.fillStyle = isGold ? '#bae6fd' : '#0b3a78';
    ctx.font = `700 ${34 * unit}px "Tajawal", "Cairo", sans-serif`;
    ctx.fillText('اتصل أو ابعتلنا على واتساب — نوصلك لحد باب البيت', w / 2, boxY + boxH * 0.84);

    ctx.fillStyle = isGold ? '#040e1d' : '#0b3a78';
    ctx.fillRect(0, bodyH, w, barH);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = isGold ? '#f4e2a1' : '#ffffff';
    ctx.font = `800 ${42 * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.address, w / 2 + (showQr ? 50 * unit : 0), bodyH + barH / 2 + 4);

    if (showQr) {
      const qbs = barH - 26 * unit;
      const qr = await generateQrCanvas(buildWhatsAppLink(data.phone), qbs - 14 * unit);
      roundRect(ctx, 48 * unit, bodyH + 13 * unit, qbs, qbs, 14 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.drawImage(qr, 55 * unit, bodyH + 20 * unit, qbs - 14 * unit, qbs - 14 * unit);
    }
  } else {
    /* LAYOUT 1: Cinematic Hero + 2x2 Grid */
    const heroH = Math.round(h * (isSquare ? 0.37 : 0.38));
    if (heroImg) drawImageCover(ctx, heroImg, 0, 0, w, heroH, 0.5);
    const heroScrim = ctx.createLinearGradient(0, 0, 0, heroH);
    heroScrim.addColorStop(0, isGold ? 'rgba(4,16,34,0.72)' : 'rgba(5,20,40,0.72)');
    heroScrim.addColorStop(0.46, isGold ? 'rgba(5,18,36,0.5)' : 'rgba(11,58,120,0.44)');
    heroScrim.addColorStop(1, isGold ? 'rgba(6,21,41,0.97)' : 'rgba(6,24,44,0.95)');
    ctx.fillStyle = heroScrim;
    ctx.fillRect(0, 0, w, heroH);

    ctx.fillStyle = isGold ? '#d4af37' : '#38bdf8';
    ctx.fillRect(0, heroH - 10 * unit, w, 10 * unit);

    drawTextureOnCanvas(ctx, data.texture, 0, heroH, w, h - heroH, isDark, unit);
    if (data.logoMark !== 'none') {
      const lsz = 132 * unit * (data.logoScale === 'lg' ? 1.15 : data.logoScale === 'sm' ? 0.85 : 1);
      const lx =
        data.logoPlacement === 'top_left'
          ? 118 * unit
          : data.logoPlacement === 'top_right'
          ? w - 118 * unit
          : w / 2;
      const ly =
        data.logoPlacement === 'top_left' || data.logoPlacement === 'top_right'
          ? 105 * unit
          : heroH * 0.14;
      drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), lx, ly, lsz, isGold ? 'gold' : 'light');
    }
    drawTypographyLockup(
      ctx,
      data,
      w / 2,
      data.logoMark !== 'none' &&
        data.logoPlacement !== 'top_left' &&
        data.logoPlacement !== 'top_right'
        ? heroH * 0.22
        : heroH * 0.14,
      142 * unit,
      'center',
      isGold ? 'gold' : 'light'
    );

    if (data.posterBadgeText) {
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = isGold ? '#f4e2a1' : '#bae6fd';
      ctx.font = `800 ${42 * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(data.posterBadgeText, w / 2, heroH * 0.85);
    }

    const padX = 88 * unit;
    const gap = (isSquare ? 36 : 42) * unit;
    const gridTop = heroH + (isSquare ? 42 : 56) * unit;
    const barH = (isSquare ? 140 : 162) * unit;
    const contactH = (isSquare ? 220 : 262) * unit;
    const contactY = h - barH - contactH - (isSquare ? 36 : 48) * unit;
    const availH = contactY - gridTop - (isSquare ? 36 : 48) * unit;
    const cardW = (w - padX * 2 - gap) / 2;
    const cardH = (availH - gap) / 2;

    const ordered = [services[1], services[0], services[3], services[2]];
    ordered.forEach((srv, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = padX + col * (cardW + gap);
      const y = gridTop + row * (cardH + gap);

      ctx.save();
      roundRect(ctx, x, y, cardW, cardH, 28 * unit);
      ctx.clip();
      ctx.fillStyle = isDark ? (isGold ? '#0c2340' : '#0c284a') : '#ffffff';
      ctx.fillRect(x, y, cardW, cardH);

      const imgH = isSquare ? cardH * 0.72 : cardH * 0.68;
      if (srv.img) drawImageCover(ctx, srv.img, x, y, cardW, imgH);
      ctx.restore();

      ctx.save();
      roundRect(ctx, x, y, cardW, cardH, 28 * unit);
      ctx.lineWidth = 3 * unit;
      ctx.strokeStyle = isDark ? 'rgba(125,211,252,0.28)' : '#d4e4f1';
      ctx.stroke();
      ctx.restore();

      const textAreaTop = y + (isSquare ? cardH * 0.72 : cardH * 0.68);
      const textAreaH = cardH - (textAreaTop - y);
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDark ? '#ffffff' : '#0a2540';
      ctx.font = `900 ${(isSquare ? 40 : 44) * unit}px "Cairo", "Tajawal", sans-serif`;
      ctx.fillText(
        srv.label,
        x + cardW / 2,
        isSquare ? textAreaTop + textAreaH / 2 + 2 * unit : textAreaTop + textAreaH * 0.36
      );

      if (!isSquare) {
        ctx.fillStyle = isGold ? '#edd174' : isDark ? '#bae6fd' : '#475569';
        ctx.font = `600 ${30 * unit}px "Tajawal", "Cairo", sans-serif`;
        ctx.fillText(srv.sub, x + cardW / 2, textAreaTop + textAreaH * 0.72);
      }
    });

    roundRect(ctx, padX, contactY, w - padX * 2, contactH, 32 * unit);
    ctx.fillStyle = isDark ? (isGold ? '#081b33' : '#0b2a52') : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3 * unit;
    ctx.strokeStyle = isDark ? 'rgba(125,211,252,0.35)' : '#d4e4f1';
    ctx.stroke();

    const textRightX = w - padX - 56 * unit;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = isGold ? '#edd174' : isDark ? '#fb7185' : '#c81e1e';
    ctx.font = `800 ${(isSquare ? 42 : 46) * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.managerLabel, textRightX, contactY + contactH * 0.24);

    ctx.fillStyle = isDark ? '#bae6fd' : '#0b3a78';
    ctx.font = `700 ${(isSquare ? 34 : 38) * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(`${data.deliveryLabel} · اتصال وواتساب`, textRightX, contactY + contactH * 0.47);

    drawSplitPhoneRight(
      ctx,
      data.phone,
      textRightX,
      contactY + contactH * 0.75,
      (isSquare ? 80 : 94) * unit,
      isGold ? '#edd174' : isDark ? '#fb7185' : '#c81e1e',
      isDark ? '#ffffff' : '#0a2540'
    );

    if (showQr) {
      const qrBox = (isSquare ? 168 : 204) * unit;
      const qrX = padX + 42 * unit;
      const qrY = contactY + (contactH - qrBox) / 2;
      roundRect(ctx, qrX, qrY, qrBox, qrBox, 22 * unit);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      const qrCanvas = await generateQrCanvas(buildWhatsAppLink(data.phone), qrBox - 24 * unit);
      ctx.drawImage(qrCanvas, qrX + 12 * unit, qrY + 12 * unit, qrBox - 24 * unit, qrBox - 24 * unit);
    }

    ctx.fillStyle = isGold ? '#040e1d' : '#0b3a78';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = isGold ? '#f4e2a1' : '#ffffff';
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.font = `800 ${(isSquare ? 42 : 46) * unit}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(data.address, w / 2, h - barH / 2 + 4 * unit);
  }

  const processed = printCalibration
    ? applyPrintColorPipeline(canvas, printCalibration)
    : canvas;
  return { canvas: processed, dpi: spec.dpi };
}

export async function downloadPoster(
  data: DesignData,
  template: CardTemplateId,
  format: PosterFormat,
  layout: PosterLayoutId,
  showQr: boolean,
  posterDpi: 150 | 300 | 600,
  printCalibration?: Pick<
    PrintSettings,
    'colorBrightness' | 'colorContrast' | 'colorSaturation' | 'printSharpen'
  >
): Promise<ExportResult> {
  const { canvas, dpi } = await renderPosterCanvas(
    data,
    template,
    format,
    layout,
    showQr,
    posterDpi,
    printCalibration
  );
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-poster-${layout}-${format}-${dpi}dpi.png`
  );
}

/**
 * Exports an exact physical-millimeter Poster PDF (A5 148x210 mm, A4 210x297 mm,
 * 4:5, or 1:1) at 0.99 maximum print quality with /MediaBox, /ArtBox, and /Info metadata.
 */
export async function downloadPosterPdf(
  data: DesignData,
  template: CardTemplateId,
  format: PosterFormat,
  layout: PosterLayoutId,
  showQr: boolean,
  posterDpi: 150 | 300 | 600,
  printCalibration?: Pick<
    PrintSettings,
    'colorBrightness' | 'colorContrast' | 'colorSaturation' | 'printSharpen'
  >
): Promise<{ widthMm: number; heightMm: number; dpi: number }> {
  const spec = computePosterPrintSpec(format, posterDpi);
  const { canvas, dpi } = await renderPosterCanvas(
    data,
    template,
    format,
    layout,
    showQr,
    posterDpi,
    printCalibration
  );
  const page = await pngDataUrlToJpegPage(canvas.toDataURL('image/png'), 0.99, {
    pageWidthMm: spec.widthMm,
    pageHeightMm: spec.heightMm,
  });
  const pdf = buildExactPrintPdfBlob([page], {
    title: `${data.businessName} - Poster ${format.toUpperCase()} (${spec.widthMm}x${spec.heightMm}mm)`,
  });
  triggerBlobDownload(pdf, `Q-Branding-poster-${layout}-${format}-${dpi}dpi.pdf`);
  return { widthMm: spec.widthMm, heightMm: spec.heightMm, dpi };
}

const A4_DPI = 300;
const A4_MM_W = 210;
const A4_MM_H = 297;
const A4_PX_W = Math.round((A4_MM_W / 25.4) * A4_DPI); // 2480
const A4_PX_H = Math.round((A4_MM_H / 25.4) * A4_DPI); // 3508

function mmToA4Px(mm: number): number {
  return Math.round((mm / 25.4) * A4_DPI);
}

function drawRegistrationTarget(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number
) {
  ctx.save();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.45, cy);
  ctx.lineTo(cx + r * 1.45, cy);
  ctx.moveTo(cx, cy - r * 1.45);
  ctx.lineTo(cx, cy + r * 1.45);
  ctx.stroke();
  ctx.restore();
}

function drawCmykColorControlBar(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  boxW: number,
  boxH: number
) {
  const patches = [
    { color: '#00aeef', label: 'C' },
    { color: '#ec008c', label: 'M' },
    { color: '#fff200', label: 'Y' },
    { color: '#111827', label: 'K' },
    { color: '#7dd8f7', label: 'C50' },
    { color: '#f486c6', label: 'M50' },
    { color: '#fff999', label: 'Y50' },
    { color: '#6b7280', label: 'K50' },
    { color: '#cbd5e1', label: 'K25' },
  ];
  const gap = 5;
  const totalW = patches.length * boxW + (patches.length - 1) * gap;
  const startX = Math.round(centerX - totalW / 2);

  ctx.save();
  patches.forEach((p, idx) => {
    const x = startX + idx * (boxW + gap);
    ctx.fillStyle = p.color;
    ctx.fillRect(x, topY, boxW, boxH);
    ctx.strokeStyle = 'rgba(15,23,42,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, topY + 0.5, boxW - 1, boxH - 1);
  });
  ctx.restore();
}

/**
 * Builds an exact-scale A4 (210×297 mm @ 300 DPI) commercial print-house imposition sheet
 * with 10 business cards (2×5), optional real bleed gutters, dual guillotine crop marks,
 * offset registration targets, CMYK ink calibration strip, and prepress job ticket.
 */
export async function renderCardA4SheetCanvas(
  data: DesignData,
  template: CardTemplateId,
  side: 'front' | 'back',
  showQr: boolean,
  printSettings: PrintSettings
): Promise<{ canvas: HTMLCanvasElement; dpi: number }> {
  await ensureStudioFontsLoaded(data);

  const preset = CARD_SIZE_PRESETS[printSettings.cardPreset];
  const is90x60 = printSettings.cardPreset === 'eg_90x60';
  const canUseGutter =
    printSettings.useBleedGutter &&
    (printSettings.cardPreset === 'eg_90x50' || is90x60);
  const tileBleedMm = canUseGutter ? 3 : 0;
  const drawBleedMm = canUseGutter ? 1.5 : 0;
  const gutterXmm = canUseGutter ? 4 : 0;
  const gutterYmm = canUseGutter ? 3 : 0;

  const tileSettings: PrintSettings = {
    ...printSettings,
    includeBleed3mm: canUseGutter,
    showCropMarks: false,
    cardDpi: 300,
  };

  const { canvas: tileCanvas } =
    side === 'front'
      ? await renderCardFrontCanvas(data, template, tileSettings)
      : await renderCardBackCanvas(data, template, showQr, tileSettings);

  const sheet = document.createElement('canvas');
  sheet.width = A4_PX_W;
  sheet.height = A4_PX_H;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4_PX_W, A4_PX_H);

  const cols = 2;
  const rows = is90x60 ? 4 : 5;
  const cardCount = cols * rows;
  const cardW = mmToA4Px(preset.widthMm);
  const cardH = mmToA4Px(preset.heightMm);
  const gX = mmToA4Px(gutterXmm);
  const gY = mmToA4Px(gutterYmm);
  const totalW = cardW * cols + gX * (cols - 1);
  const totalH = cardH * rows + gY * (rows - 1);
  const startX = Math.round((A4_PX_W - totalW) / 2);
  const startY = Math.round((A4_PX_H - totalH) / 2);

  // Source & destination bleed coordinates
  const fullTileBleedPx = mmToA4Px(tileBleedMm);
  const drawBleedPx = mmToA4Px(drawBleedMm);
  const srcOffset = Math.max(0, fullTileBleedPx - drawBleedPx);
  const srcW = tileCanvas.width - srcOffset * 2;
  const srcH = tileCanvas.height - srcOffset * 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const trimX = startX + c * (cardW + gX);
      const trimY = startY + r * (cardH + gY);
      ctx.drawImage(
        tileCanvas,
        srcOffset,
        srcOffset,
        srcW,
        srcH,
        trimX - drawBleedPx,
        trimY - drawBleedPx,
        cardW + drawBleedPx * 2,
        cardH + drawBleedPx * 2
      );
    }
  }

  // Crisp guillotine crop marks extending into the white A4 margins (and hairline trim guide)
  ctx.save();
  const outerTickGap = mmToA4Px(canUseGutter ? 2.1 : 1.5);
  const outerTickLen = mmToA4Px(5.5);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;

  // Vertical trim lines (left & right edge of every column)
  for (let c = 0; c < cols; c++) {
    const lx = startX + c * (cardW + gX);
    const rx = lx + cardW;
    for (const x of [lx, rx]) {
      // Top outer crop mark
      ctx.beginPath();
      ctx.moveTo(x, Math.max(0, startY - outerTickGap - outerTickLen));
      ctx.lineTo(x, startY - outerTickGap);
      // Bottom outer crop mark
      ctx.moveTo(x, startY + totalH + outerTickGap);
      ctx.lineTo(x, Math.min(A4_PX_H, startY + totalH + outerTickGap + outerTickLen));
      ctx.stroke();

      // Ultra-subtle dashed trim reference across artwork edge
      ctx.save();
      ctx.strokeStyle = 'rgba(15,23,42,0.22)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, startY);
      ctx.lineTo(x + 0.5, startY + totalH);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Horizontal trim lines (top & bottom edge of every row)
  for (let r = 0; r < rows; r++) {
    const ty = startY + r * (cardH + gY);
    const by = ty + cardH;
    for (const y of [ty, by]) {
      ctx.beginPath();
      ctx.moveTo(Math.max(0, startX - outerTickGap - outerTickLen), y);
      ctx.lineTo(startX - outerTickGap, y);
      ctx.moveTo(startX + totalW + outerTickGap, y);
      ctx.lineTo(Math.min(A4_PX_W, startX + totalW + outerTickGap + outerTickLen), y);
      ctx.stroke();

      ctx.save();
      ctx.strokeStyle = 'rgba(15,23,42,0.22)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(startX, y + 0.5);
      ctx.lineTo(startX + totalW, y + 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // Offset print-house Registration Targets + CMYK Ink Calibration Bar
  if (printSettings.showColorBar) {
    const regR = mmToA4Px(2.3);
    if (startX > mmToA4Px(10)) {
      drawRegistrationTarget(ctx, Math.round(startX * 0.42), Math.round(A4_PX_H / 2), regR);
      drawRegistrationTarget(
        ctx,
        Math.round(A4_PX_W - startX * 0.42),
        Math.round(A4_PX_H / 2),
        regR
      );
    }
    const bottomSpace = A4_PX_H - (startY + totalH);
    if (bottomSpace > mmToA4Px(11)) {
      const barH = mmToA4Px(3.6);
      const barW = mmToA4Px(7.5);
      const barY = startY + totalH + Math.round(bottomSpace * 0.58);
      drawCmykColorControlBar(ctx, A4_PX_W / 2, barY, barW, barH);
    }
  }

  // Clean Prepress Job Ticket in top margin (outside bleed/cut area)
  const sideLabel = side === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي';
  const finishLabel =
    printSettings.finishPreset === 'gold_foil'
      ? 'بصمة ذهبية'
      : printSettings.finishPreset === 'spot_uv'
      ? 'سبوت UV'
      : 'مطفي 350 جم';
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1e293b';
  ctx.font = '800 22px "Cairo", "Tajawal", sans-serif';
  if (startY > 65) {
    ctx.fillText(
      `Q Branding tool · أمر طباعة مطبعة · ${data.businessName} · ${sideLabel} · ${preset.widthMm}×${preset.heightMm} مم (${finishLabel}) · ${cardCount} كروت · 300 DPI`,
      A4_PX_W / 2,
      Math.max(22, Math.round(startY * 0.38))
    );
  }
  const bottomSpace = A4_PX_H - (startY + totalH);
  if (bottomSpace > 65) {
    ctx.font = '600 18px "Tajawal", "Cairo", sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(
      canUseGutter
        ? 'مزوّد بفاصل قص + Bleed آمن + شريط CMYK · اضبط الطباعة على الحجم الفعلي 100% بدون احتواء الصفحة'
        : 'اضبط الطباعة على الحجم الفعلي 100% (Actual Size) بدون احتواء الصفحة لضمان تطابق المقاس بالمليمتر',
      A4_PX_W / 2,
      startY + totalH + Math.round(bottomSpace * (printSettings.showColorBar ? 0.34 : 0.56))
    );
  }
  ctx.restore();

  return { canvas: sheet, dpi: A4_DPI };
}

/**
 * Downloads the ready-to-print A4 sheet containing 10 business cards (PNG with 300 DPI metadata).
 */
export async function downloadCardA4Sheet(
  data: DesignData,
  template: CardTemplateId,
  side: 'front' | 'back',
  showQr: boolean,
  printSettings: PrintSettings
): Promise<ExportResult> {
  const { canvas, dpi } = await renderCardA4SheetCanvas(
    data,
    template,
    side,
    showQr,
    printSettings
  );
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-A4-10cards-${side}-${template}-prepress-300dpi.png`
  );
}

/**
 * Builds a PNG data URL of the A4 10-card sheet for instant direct printing.
 */
export async function buildCardA4SheetDataUrl(
  data: DesignData,
  template: CardTemplateId,
  side: 'front' | 'back',
  showQr: boolean,
  printSettings: PrintSettings
): Promise<string> {
  const { canvas } = await renderCardA4SheetCanvas(
    data,
    template,
    side,
    showQr,
    printSettings
  );
  return canvas.toDataURL('image/png');
}

/**
 * Builds an exact-scale A4 sheet containing a single business card centered
 * with crisp cut marks for accurate single-card test printing.
 */
export async function buildSingleCardPrintDataUrl(
  data: DesignData,
  template: CardTemplateId,
  side: 'front' | 'back',
  showQr: boolean,
  printSettings: PrintSettings
): Promise<string> {
  await ensureStudioFontsLoaded(data);
  const preset = CARD_SIZE_PRESETS[printSettings.cardPreset];
  const tileSettings: PrintSettings = {
    ...printSettings,
    includeBleed3mm: false,
    showCropMarks: false,
    cardDpi: 300,
  };
  const { canvas: tileCanvas } =
    side === 'front'
      ? await renderCardFrontCanvas(data, template, tileSettings)
      : await renderCardBackCanvas(data, template, showQr, tileSettings);

  const sheet = document.createElement('canvas');
  sheet.width = A4_PX_W;
  sheet.height = A4_PX_H;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4_PX_W, A4_PX_H);

  const cardW = mmToA4Px(preset.widthMm);
  const cardH = mmToA4Px(preset.heightMm);
  const x = Math.round((A4_PX_W - cardW) / 2);
  const y = mmToA4Px(32);

  ctx.drawImage(tileCanvas, x, y, cardW, cardH);
  drawCropMarksOnTrim(ctx, x, y, cardW, cardH, 1.2);

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '700 26px "Cairo", "Tajawal", sans-serif';
  ctx.fillText(
    `عينة كرت واحد · ${data.businessName} · مقاس فعلي ${preset.widthMm}×${preset.heightMm} مم`,
    A4_PX_W / 2,
    y - mmToA4Px(12)
  );
  ctx.font = '600 22px "Tajawal", "Cairo", sans-serif';
  ctx.fillStyle = '#64748b';
  ctx.fillText(
    'اضبط حجم الطباعة على 100% (الحجم الفعلي) لضمان تطابق المقاس بالمليمتر',
    A4_PX_W / 2,
    y + cardH + mmToA4Px(14)
  );
  ctx.restore();

  return sheet.toDataURL('image/png');
}

/**
 * Builds an exact-scale A4 (300 DPI) poster PNG data URL for instant direct printing.
 */
export async function buildPosterPrintDataUrl(
  data: DesignData,
  template: CardTemplateId,
  format: PosterFormat,
  layout: PosterLayoutId,
  showQr: boolean,
  printCalibration?: Pick<
    PrintSettings,
    'colorBrightness' | 'colorContrast' | 'colorSaturation' | 'printSharpen'
  >
): Promise<string> {
  const renderDpi: 150 | 300 | 600 = format === 'a5' ? 600 : 300;
  const { canvas } = await renderPosterCanvas(
    data,
    template,
    format,
    layout,
    showQr,
    renderDpi,
    printCalibration
  );
  if (format === 'a4' || format === 'a5') {
    return canvas.toDataURL('image/png');
  }

  // Center square / 4:5 poster nicely inside a white A4 sheet for clean direct printing
  const sheet = document.createElement('canvas');
  sheet.width = A4_PX_W;
  sheet.height = A4_PX_H;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4_PX_W, A4_PX_H);

  const pad = mmToA4Px(10);
  const maxW = A4_PX_W - pad * 2;
  const maxH = A4_PX_H - pad * 2;
  const ratio = Math.min(maxW / canvas.width, maxH / canvas.height);
  const drawW = Math.round(canvas.width * ratio);
  const drawH = Math.round(canvas.height * ratio);
  const dx = Math.round((A4_PX_W - drawW) / 2);
  const dy = Math.round((A4_PX_H - drawH) / 2);
  ctx.drawImage(canvas, dx, dy, drawW, drawH);

  return sheet.toDataURL('image/png');
}

/**
 * Renders both the front and back business cards side-by-side on a single
 * high-resolution warm studio presentation proof PNG (matching Qamar Art Work showcase style).
 */
export async function renderCardBothPreviewCanvas(
  data: DesignData,
  template: CardTemplateId,
  showQr: boolean,
  printSettings: PrintSettings
): Promise<{ canvas: HTMLCanvasElement; dpi: number }> {
  await ensureStudioFontsLoaded(data);

  const preset = CARD_SIZE_PRESETS[printSettings.cardPreset];
  const previewSettings: PrintSettings = {
    ...printSettings,
    includeBleed3mm: false,
    showCropMarks: false,
    cardDpi: 600,
  };

  const [{ canvas: frontCanvas }, { canvas: backCanvas }] = await Promise.all([
    renderCardFrontCanvas(data, template, previewSettings),
    renderCardBackCanvas(data, template, showQr, previewSettings),
  ]);

  const cardW = 1520;
  const cardH = Math.round(cardW * (preset.heightMm / preset.widthMm));
  const cornerR = printSettings.roundedCorners
    ? Math.round(cardW * (3 / preset.widthMm))
    : 8;

  const padX = 110;
  const gap = 90;
  const headerH = 148;
  const labelH = 74;
  const bottomPad = 76;

  const sheetW = padX * 2 + cardW * 2 + gap;
  const sheetH = headerH + cardH + labelH + bottomPad;

  const sheet = document.createElement('canvas');
  sheet.width = sheetW;
  sheet.height = sheetH;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Clean warm neutral studio backdrop
  ctx.fillStyle = '#ecebe6';
  ctx.fillRect(0, 0, sheetW, sheetH);

  const finishLabel =
    printSettings.finishPreset === 'gold_foil'
      ? 'بصمة ذهبية'
      : printSettings.finishPreset === 'spot_uv'
      ? 'سبوت UV'
      : 'مطفي فاخر';

  // Minimal clean header
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1f2937';
  ctx.font = '900 44px "Cairo", "Tajawal", sans-serif';
  ctx.fillText(
    `${data.businessName} — معاينة الكرتين (${preset.widthMm}×${preset.heightMm} مم · ${finishLabel})`,
    sheetW - padX,
    76
  );

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#57534e';
  ctx.font = '800 30px "Cairo", "Tajawal", sans-serif';
  ctx.fillText('Q Branding tool', padX, 76);
  ctx.restore();

  const drawSide = (
    srcCanvas: HTMLCanvasElement,
    x: number,
    label: string
  ) => {
    const y = headerH;

    // Grounded soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, x, y, cardW, cardH, cornerR);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, x, y, cardW, cardH, cornerR);
    ctx.clip();
    ctx.drawImage(srcCanvas, x, y, cardW, cardH);
    ctx.restore();

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#6b6a66';
    ctx.font = '700 30px "Cairo", "Tajawal", sans-serif';
    ctx.fillText(label, x + cardW, y + cardH + 48);
    ctx.restore();
  };

  drawSide(frontCanvas, padX, 'الوجه الأمامي');
  drawSide(backCanvas, padX + cardW + gap, 'الوجه الخلفي');

  return { canvas: sheet, dpi: 300 };
}

export async function downloadCardBothPreview(
  data: DesignData,
  template: CardTemplateId,
  showQr: boolean,
  printSettings: PrintSettings
): Promise<ExportResult> {
  const { canvas, dpi } = await renderCardBothPreviewCanvas(
    data,
    template,
    showQr,
    printSettings
  );
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-cards-preview-both-${template}.png`
  );
}
