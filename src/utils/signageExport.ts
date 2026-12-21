import QRCode from 'qrcode';
import {
  STUDIO_IMAGES,
  buildWhatsAppLink,
  computeSignagePrintSpec,
  getFontMeta,
  getScaleFactor,
  resolveLogoInitial,
  splitBrandTitle,
  splitPhone,
  type CardTemplateId,
  type DesignData,
  type PrintSettings,
  type SignageLayoutId,
  type StudioLayers,
} from '../types/card';
import { drawLogoMarkOnCanvas, drawTextureOnCanvas } from './canvasGraphics';
import { preloadTextureImage } from './textureAssets';
import { applyPrintColorPipeline } from './printPipeline';
import { buildExactPrintPdfBlob, pngDataUrlToJpegPage, triggerBlobDownload } from './pdfExport';
import { downloadCanvasAsPrintPng } from './pngDpi';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ir = img.width / img.height;
  const br = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (ir > br) {
    sw = img.height * br;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / br;
    sy = (img.height - sh) * 0.4;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawRounded(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function resolveColors(data: DesignData, template: CardTemplateId) {
  const map: Record<CardTemplateId, { primary: string; accent: string }> = {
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
  const d = map[template] ?? map.photo_dark;
  return {
    primary: data.primaryOverride || d.primary,
    accent: data.accentOverride || d.accent,
  };
}

function drawEyelets(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  widthCm: number,
  heightCm: number
) {
  const cols = Math.max(2, Math.min(7, Math.round(widthCm / 65) + 1));
  const rows = Math.max(2, Math.min(5, Math.round(heightCm / 75) + 1));
  const r = Math.max(12, Math.round(Math.min(w, h) * 0.014));
  ctx.save();
  const drawOne = (cx: number, cy: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,23,42,0.7)';
    ctx.fill();
    ctx.lineWidth = r * 0.35;
    ctx.strokeStyle = '#fcd34d';
    ctx.stroke();
  };
  for (let i = 0; i < cols; i++) {
    const x = w * (0.04 + (i / (cols - 1)) * 0.92);
    drawOne(x, h * 0.045);
    drawOne(x, h * 0.955);
  }
  for (let j = 1; j < rows - 1; j++) {
    const y = h * (0.045 + (j / (rows - 1)) * 0.91);
    drawOne(w * 0.026, y);
    drawOne(w * 0.974, y);
  }
  ctx.restore();
}

export async function renderSignageCanvas(
  data: DesignData,
  template: CardTemplateId,
  layout: SignageLayoutId,
  printSettings: PrintSettings,
  layers: StudioLayers,
  showQr: boolean
): Promise<{ canvas: HTMLCanvasElement; dpi: number; widthMm: number; heightMm: number; bleedMm: number; scaleLabel: string }> {
  await document.fonts.ready;
  const spec = computeSignagePrintSpec(printSettings);
  const w = spec.pixelWidth;
  const h = spec.pixelHeight;
  const { primary, accent } = resolveColors(data, template);
  const isVertical = spec.heightCm > spec.widthCm * 1.15 || layout === 'rollup_vertical';
  const fontMeta = getFontMeta(data.brandFont);
  const scaleFactor = getScaleFactor(data.titleScale);
  const { kicker, main } = splitBrandTitle(data.businessName);
  const { prefix, rest } = splitPhone(data.phone);
  const effectiveQr = showQr && layers.qr;

  const [bgImg, customLogoImg, carpetImg, vanImg] = await Promise.all([
    layers.bgPhoto ? loadImage(data.customBgUrl || STUDIO_IMAGES.heroWash) : Promise.resolve(null),
    data.customLogoUrl && layers.logo ? loadImage(data.customLogoUrl) : Promise.resolve(null),
    isVertical && layers.services ? loadImage(STUDIO_IMAGES.carpet) : Promise.resolve(null),
    isVertical && layers.services ? loadImage(STUDIO_IMAGES.carpetVan) : Promise.resolve(null),
    layers.texture ? preloadTextureImage(data.texture) : Promise.resolve(null),
  ]);

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const ctx = rawCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Full-bleed base fill
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, w, h);

  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    drawCover(ctx, bgImg, 0, 0, w, h);
    ctx.restore();
  }

  // Rich print scrim overlay
  const grad = isVertical
    ? ctx.createLinearGradient(0, 0, 0, h)
    : ctx.createLinearGradient(w, 0, 0, 0);
  grad.addColorStop(0, `${primary}f0`);
  grad.addColorStop(0.55, `${primary}d4`);
  grad.addColorStop(1, `${primary}f5`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (layers.texture) {
    drawTextureOnCanvas(ctx, data.texture, 0, 0, w, h, true, Math.max(1.2, w / 2200));
  }

  // Top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, Math.max(16, Math.round(h * 0.018)));

  let qrCanvas: HTMLCanvasElement | null = null;
  if (effectiveQr) {
    qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, buildWhatsAppLink(data.phone), {
      width: 520,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: primary, light: '#ffffff' },
    });
  }

  if (isVertical) {
    const cx = w / 2;
    const logoSz = Math.round(w * 0.24);
    if (layers.logo) {
      if (customLogoImg) {
        ctx.drawImage(customLogoImg, cx - logoSz / 2, h * 0.06, logoSz, logoSz);
      } else if (data.logoMark !== 'none') {
        drawLogoMarkOnCanvas(ctx, data.logoMark, resolveLogoInitial(data), cx, h * 0.06 + logoSz / 2, logoSz, 'gold');
      }
    }

    let ty = layers.logo ? h * 0.2 : h * 0.1;
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (kicker) {
      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.round(w * 0.065)}px "Cairo", sans-serif`;
      ctx.fillText(kicker, cx, ty);
      ty += w * 0.085;
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `${fontMeta.canvasWeight} ${Math.round(w * 0.135 * scaleFactor)}px ${fontMeta.canvasFamily}`;
    ctx.fillText(main, cx, ty);
    ty += w * 0.18 * scaleFactor;

    if (data.tagline) {
      ctx.font = `900 ${Math.round(w * 0.048)}px "Cairo", sans-serif`;
      const tw = Math.min(w * 0.86, ctx.measureText(data.tagline).width + 80);
      const th = w * 0.085;
      drawRounded(ctx, cx - tw / 2, ty, tw, th, 16);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.textBaseline = 'middle';
      ctx.fillText(data.tagline, cx, ty + th / 2 + 2);
    }

    if (layers.services) {
      const boxY = h * 0.44;
      const boxW = w * 0.84;
      const boxH = h * 0.11;
      drawRounded(ctx, cx - boxW / 2, boxY, boxW, boxH, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(w * 0.045)}px "Cairo", sans-serif`;
      ctx.fillText(data.servicesLine1, cx, boxY + boxH * 0.35);
      ctx.fillStyle = accent;
      ctx.font = `700 ${Math.round(w * 0.038)}px "Cairo", sans-serif`;
      ctx.fillText(data.servicesLine2, cx, boxY + boxH * 0.72);

      if (carpetImg || vanImg) {
        const imgY = boxY + boxH + h * 0.025;
        const imgGap = w * 0.03;
        const imgW = (boxW - imgGap) / 2;
        const imgH = imgW * 0.72;
        if (carpetImg) {
          ctx.save();
          drawRounded(ctx, cx - boxW / 2, imgY, imgW, imgH, 20);
          ctx.clip();
          drawCover(ctx, carpetImg, cx - boxW / 2, imgY, imgW, imgH);
          ctx.restore();
        }
        if (vanImg) {
          ctx.save();
          drawRounded(ctx, cx - boxW / 2 + imgW + imgGap, imgY, imgW, imgH, 20);
          ctx.clip();
          drawCover(ctx, vanImg, cx - boxW / 2 + imgW + imgGap, imgY, imgW, imgH);
          ctx.restore();
        }
      }
    }

    const botSafe = spec.isRollUp ? h * 0.06 : h * 0.02;
    const contactY = h - botSafe - h * 0.22;
    if (qrCanvas) {
      const qSz = Math.round(w * 0.25);
      drawRounded(ctx, cx - qSz / 2, contactY - qSz - 28, qSz, qSz, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.drawImage(qrCanvas, cx - qSz / 2 + 16, contactY - qSz - 12, qSz - 32, qSz - 32);
    }

    const pillW = w * 0.86;
    const pillH = h * 0.065;
    drawRounded(ctx, cx - pillW / 2, contactY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(w * 0.095)}px "Cairo", sans-serif`;
    const pW = ctx.measureText(prefix).width;
    const rW = ctx.measureText(rest).width;
    const startX = cx - (pW + rW) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.fillText(prefix, startX, contactY + pillH / 2 + 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rest, startX + pW, contactY + pillH / 2 + 3);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(w * 0.036)}px "Cairo", sans-serif`;
    ctx.fillText(data.managerLabel, cx, contactY + pillH + h * 0.03);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 ${Math.round(w * 0.03)}px "Cairo", sans-serif`;
    ctx.fillText(data.address, cx, contactY + pillH + h * 0.068);
  } else {
    // Horizontal storefront shop sign & vinyl banner
    const footerH = Math.round(h * 0.145);
    const bodyH = h - footerH;
    const padX = Math.round(w * 0.045);
    const logoSz = Math.round(Math.min(bodyH * 0.56, w * 0.16));

    let textRightX = w - padX;
    if (layers.logo) {
      if (customLogoImg) {
        ctx.drawImage(customLogoImg, w - padX - logoSz, (bodyH - logoSz) / 2, logoSz, logoSz);
        textRightX = w - padX - logoSz - Math.round(w * 0.025);
      } else if (data.logoMark !== 'none') {
        drawLogoMarkOnCanvas(
          ctx,
          data.logoMark,
          resolveLogoInitial(data),
          w - padX - logoSz / 2,
          bodyH / 2,
          logoSz,
          'gold'
        );
        textRightX = w - padX - logoSz - Math.round(w * 0.025);
      }
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const titleSize = Math.round(Math.min(bodyH * 0.28, w * 0.068) * scaleFactor);
    if (kicker) {
      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.round(titleSize * 0.42)}px "Cairo", sans-serif`;
      ctx.fillText(kicker, textRightX, bodyH * 0.23);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `${fontMeta.canvasWeight} ${titleSize}px ${fontMeta.canvasFamily}`;
    ctx.fillText(main, textRightX, kicker ? bodyH * 0.47 : bodyH * 0.38);

    if (layers.services) {
      ctx.fillStyle = accent;
      ctx.font = `800 ${Math.round(bodyH * 0.1)}px "Cairo", sans-serif`;
      ctx.fillText(data.servicesLine1, textRightX, bodyH * 0.72);
    }

    if (layout === 'banner_promo' && data.tagline) {
      ctx.font = `900 ${Math.round(bodyH * 0.08)}px "Cairo", sans-serif`;
      const tw = ctx.measureText(data.tagline).width + 64;
      const th = bodyH * 0.125;
      drawRounded(ctx, textRightX - tw, bodyH * 0.80, tw, th, 10);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillText(data.tagline, textRightX - 32, bodyH * 0.80 + th / 2 + 2);
    }

    // Left phone pill & QR
    let phoneLeftX = padX;
    if (qrCanvas) {
      const qSz = Math.round(bodyH * 0.52);
      drawRounded(ctx, padX, (bodyH - qSz) / 2, qSz, qSz, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.drawImage(qrCanvas, padX + 14, (bodyH - qSz) / 2 + 14, qSz - 28, qSz - 28);
      phoneLeftX = padX + qSz + Math.round(w * 0.03);
    }

    const pillH = Math.round(bodyH * 0.26);
    const pillW = Math.round(Math.min(w * 0.31, Math.max(540, bodyH * 1.15)));
    const pillY = bodyH * 0.44;
    ctx.direction = 'rtl';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(bodyH * 0.085)}px "Cairo", sans-serif`;
    ctx.fillText(`${data.deliveryLabel} · ${data.managerLabel}`, phoneLeftX, pillY - bodyH * 0.09);

    drawRounded(ctx, phoneLeftX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = accent;
    ctx.stroke();

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(pillH * 0.55)}px "Cairo", sans-serif`;
    const pW = ctx.measureText(prefix).width;
    const rW = ctx.measureText(rest).width;
    const pStart = phoneLeftX + pillW / 2 - (pW + rW) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.fillText(prefix, pStart, pillY + pillH / 2 + 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rest, pStart + pW, pillY + pillH / 2 + 4);
    ctx.restore();

    // Footer bar
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.fillRect(0, bodyH, w, footerH);
    ctx.fillStyle = accent;
    ctx.fillRect(0, bodyH, w, 5);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(footerH * 0.44)}px "Cairo", sans-serif`;
    ctx.fillText(data.address, w - padX, bodyH + footerH / 2 + 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.font = `800 ${Math.round(footerH * 0.42)}px "Cairo", sans-serif`;
    ctx.fillText(data.servicesLine2, padX, bodyH + footerH / 2 + 2);
  }

  if (spec.hasEyelets) {
    drawEyelets(ctx, w, h, spec.widthCm, spec.heightCm);
  }

  // Apply unified Photoshop-class print color calibration & dot-gain sharpening
  const finalCanvas = applyPrintColorPipeline(rawCanvas, printSettings);

  return {
    canvas: finalCanvas,
    dpi: spec.pdfScaleDenominator === 1 ? 150 : 300,
    widthMm: spec.pdfPageWidthMm,
    heightMm: spec.pdfPageHeightMm,
    bleedMm: (spec.bleedCm * 10) / spec.pdfScaleDenominator,
    scaleLabel: spec.scaleLabel,
  };
}

export async function downloadSignagePng(
  data: DesignData,
  template: CardTemplateId,
  layout: SignageLayoutId,
  printSettings: PrintSettings,
  layers: StudioLayers,
  showQr: boolean
) {
  const spec = computeSignagePrintSpec(printSettings);
  const { canvas, dpi } = await renderSignageCanvas(
    data,
    template,
    layout,
    printSettings,
    layers,
    showQr
  );
  return downloadCanvasAsPrintPng(
    canvas,
    dpi,
    `Q-Branding-signage-${spec.widthCm}x${spec.heightCm}cm.png`
  );
}

export async function downloadSignagePdf(
  data: DesignData,
  template: CardTemplateId,
  layout: SignageLayoutId,
  printSettings: PrintSettings,
  layers: StudioLayers,
  showQr: boolean
) {
  const spec = computeSignagePrintSpec(printSettings);
  const { canvas, widthMm, heightMm, bleedMm } = await renderSignageCanvas(
    data,
    template,
    layout,
    printSettings,
    layers,
    showQr
  );
  const page = await pngDataUrlToJpegPage(canvas.toDataURL('image/png'), 0.99, {
    pageWidthMm: widthMm,
    pageHeightMm: heightMm,
    bleedMm,
  });
  const pdf = buildExactPrintPdfBlob([page]);
  triggerBlobDownload(pdf, `Q-Branding-signage-${spec.widthCm}x${spec.heightCm}cm.pdf`);
  return { spec };
}

export async function buildSignagePrintDataUrl(
  data: DesignData,
  template: CardTemplateId,
  layout: SignageLayoutId,
  printSettings: PrintSettings,
  layers: StudioLayers,
  showQr: boolean
): Promise<string> {
  const { canvas } = await renderSignageCanvas(
    data,
    template,
    layout,
    printSettings,
    layers,
    showQr
  );
  return canvas.toDataURL('image/png');
}
