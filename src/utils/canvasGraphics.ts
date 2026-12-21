import type { LogoMarkId, TextureId } from '../types/card';
import type { BrandTone } from '../components/BrandLogoMark';
import { TEXTURE_ASSETS, getCachedTextureImage } from './textureAssets';

/**
 * Draws the exact same print textures (real generated studio textures when
 * preloaded, or crisp procedural fallback) onto any Canvas context at full
 * 300/600/900 DPI resolution.
 */
export function drawTextureOnCanvas(
  ctx: CanvasRenderingContext2D,
  texture: TextureId,
  x: number,
  y: number,
  w: number,
  h: number,
  isDark: boolean,
  unitScale = 1
): void {
  if (texture === 'none') return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const meta = TEXTURE_ASSETS[texture];
  const img = getCachedTextureImage(texture);
  if (meta && img) {
    ctx.globalAlpha = isDark ? meta.darkOpacity : meta.lightOpacity;
    ctx.globalCompositeOperation = isDark ? meta.darkBlend : meta.lightBlend;
    if (meta.tileable) {
      const tileScale = Math.max(0.45, Math.min(2.2, unitScale * 0.95));
      const drawTile = Math.max(96, Math.round(meta.tileSizePx * tileScale));
      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = drawTile;
      tileCanvas.height = drawTile;
      const tctx = tileCanvas.getContext('2d');
      if (tctx) {
        tctx.drawImage(img, 0, 0, drawTile, drawTile);
        const pat = ctx.createPattern(tileCanvas, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(x, y, w, h);
        }
      }
    } else {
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
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    }
    ctx.restore();
    return;
  }

  const stroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,58,120,0.065)';
  const strokeSoft = isDark ? 'rgba(125,211,252,0.07)' : 'rgba(11,58,120,0.045)';

  if (texture === 'cotton_paper') {
    const step = Math.max(20, Math.round(34 * unitScale));
    const r = Math.max(1.4, 2.3 * unitScale);
    ctx.fillStyle = stroke;
    for (let py = y; py < y + h; py += step) {
      for (let px = x; px < x + w; px += step) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = strokeSoft;
    for (let py = y + step / 2; py < y + h; py += step) {
      for (let px = x + step / 2; px < x + w; px += step) {
        ctx.beginPath();
        ctx.arc(px, py, r * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (texture === 'linen_weave') {
    const step = Math.max(14, Math.round(22 * unitScale));
    ctx.strokeStyle = strokeSoft;
    ctx.lineWidth = Math.max(1.5, 2.2 * unitScale);
    ctx.beginPath();
    for (let px = x; px <= x + w; px += step) {
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
    }
    for (let py = y; py <= y + h; py += step) {
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
    }
    ctx.stroke();
  } else if (texture === 'geometric_grid') {
    const step = Math.max(36, Math.round(68 * unitScale));
    const r = Math.max(2.2, 4.2 * unitScale);
    ctx.fillStyle = stroke;
    for (let py = y + step / 2; py < y + h; py += step) {
      for (let px = x + step / 2; px < x + w; px += step) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (texture === 'marble_mist') {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(4, 9 * unitScale);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.04, y + h * 0.24);
    ctx.bezierCurveTo(x + w * 0.2, y + h * 0.08, x + w * 0.34, y + h * 0.42, x + w * 0.58, y + h * 0.3);
    ctx.bezierCurveTo(x + w * 0.78, y + h * 0.2, x + w * 0.88, y + h * 0.44, x + w * 1.04, y + h * 0.28);
    ctx.stroke();

    ctx.strokeStyle = strokeSoft;
    ctx.lineWidth = Math.max(6, 12 * unitScale);
    ctx.beginPath();
    ctx.moveTo(x - w * 0.04, y + h * 0.62);
    ctx.bezierCurveTo(x + w * 0.16, y + h * 0.46, x + w * 0.36, y + h * 0.76, x + w * 0.6, y + h * 0.56);
    ctx.bezierCurveTo(x + w * 0.78, y + h * 0.4, x + w * 0.9, y + h * 0.7, x + w * 1.04, y + h * 0.58);
    ctx.stroke();

    ctx.strokeStyle = strokeSoft;
    ctx.lineWidth = Math.max(3, 6 * unitScale);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.15, y - h * 0.03);
    ctx.bezierCurveTo(x + w * 0.25, y + h * 0.28, x + w * 0.42, y + h * 0.32, x + w * 0.5, y + h * 0.65);
    ctx.bezierCurveTo(x + w * 0.57, y + h * 0.9, x + w * 0.7, y + h * 0.87, x + w * 0.8, y + h * 1.04);
    ctx.stroke();
  } else {
    /* water_caustics */
    ctx.strokeStyle = strokeSoft;
    ctx.lineWidth = Math.max(3, 7 * unitScale);
    const rBase = Math.min(w, h) * 0.28;
    ctx.beginPath();
    ctx.arc(x + w * 0.16, y + h * 0.22, rBase, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + w * 0.16, y + h * 0.22, rBase * 1.52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = stroke;
    ctx.beginPath();
    ctx.arc(x + w * 0.87, y + h * 0.82, rBase * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = strokeSoft;
    ctx.beginPath();
    ctx.arc(x + w * 0.87, y + h * 0.82, rBase * 1.75, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(3, 6 * unitScale);
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.78);
    ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.64, x + w * 0.5, y + h * 0.78);
    ctx.quadraticCurveTo(x + w * 0.75, y + h * 0.92, x + w, y + h * 0.78);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws any of the 5 vector logo marks onto a Canvas context at arbitrary DPI
 * so exported PNG/PDF files match the live SVG preview with razor precision.
 */
export function drawLogoMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  mark: LogoMarkId,
  initial: string,
  cx: number,
  cy: number,
  size: number,
  tone: BrandTone
): void {
  if (mark === 'none') return;

  const s = size / 64;
  const glyph = (initial || 'ك').slice(0, 2);

  const p =
    tone === 'gold'
      ? {
          primary: '#edd174',
          accent: '#fff3c4',
          bg: 'rgba(212,175,55,0.16)',
          ring: 'rgba(212,175,55,0.68)',
          ink: '#061529',
        }
      : tone === 'dark'
      ? {
          primary: '#0b3a78',
          accent: '#38bdf8',
          bg: 'rgba(11,58,120,0.08)',
          ring: 'rgba(11,58,120,0.34)',
          ink: '#ffffff',
        }
      : {
          primary: '#38bdf8',
          accent: '#ffffff',
          bg: 'rgba(56,189,248,0.18)',
          ring: 'rgba(125,211,252,0.58)',
          ink: '#05162b',
        };

  ctx.save();
  ctx.translate(cx - 32 * s, cy - 32 * s);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (mark === 'droplet_spark') {
    ctx.beginPath();
    ctx.arc(32, 32, 29, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = p.ring;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(32, 11);
    ctx.bezierCurveTo(32, 11, 16, 28.5, 16, 39.2);
    ctx.bezierCurveTo(16, 47.9, 23.16, 54.5, 32, 54.5);
    ctx.bezierCurveTo(40.84, 54.5, 48, 47.9, 48, 39.2);
    ctx.bezierCurveTo(48, 28.5, 32, 11, 32, 11);
    ctx.closePath();
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(24.2, 40.5);
    ctx.quadraticCurveTo(24.6, 47.6, 31.8, 48.2);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Sparkle star
    ctx.beginPath();
    ctx.moveTo(46, 13);
    ctx.lineTo(47.7, 17.3);
    ctx.lineTo(52, 19);
    ctx.lineTo(47.7, 20.7);
    ctx.lineTo(46, 25);
    ctx.lineTo(44.3, 20.7);
    ctx.lineTo(40, 19);
    ctx.lineTo(44.3, 17.3);
    ctx.closePath();
    ctx.fillStyle = p.accent;
    ctx.fill();
  } else if (mark === 'wave_shield') {
    ctx.beginPath();
    ctx.moveTo(32, 6);
    ctx.lineTo(54, 14);
    ctx.lineTo(54, 31);
    ctx.quadraticCurveTo(54, 48, 32, 58);
    ctx.quadraticCurveTo(10, 48, 10, 31);
    ctx.lineTo(10, 14);
    ctx.closePath();
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(17, 31);
    ctx.bezierCurveTo(22, 25.5, 27, 25.5, 32, 31);
    ctx.bezierCurveTo(37, 36.5, 42, 36.5, 47, 31);
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 3.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(19, 39.5);
    ctx.bezierCurveTo(23.5, 35, 27.5, 35, 32, 39.5);
    ctx.bezierCurveTo(36.5, 44, 40.5, 44, 45, 39.5);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(32, 21.5, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.fill();
  } else if (mark === 'crest_circle') {
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([3.2, 2.4]);
    ctx.beginPath();
    ctx.arc(32, 32, 22.5, 0, Math.PI * 2);
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(32, 32, 18, 0, Math.PI * 2);
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = `800 ${glyph.length > 1 ? 17 : 24}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(glyph, 32, 33.5);

    // Crown chevron accent matching BrandLogoMark SVG
    ctx.beginPath();
    ctx.moveTo(27, 7.5);
    ctx.lineTo(32, 3.5);
    ctx.lineTo(37, 7.5);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (mark === 'diamond_q') {
    const drawRoundedBox = (bx: number, by: number, bw: number, bh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(Math.PI / 4);
    drawRoundedBox(-18.4, -18.4, 36.8, 36.8, 6);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    drawRoundedBox(-12.7, -12.7, 25.4, 25.4, 3.5);
    ctx.fillStyle = p.primary;
    ctx.fill();
    ctx.restore();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = `800 ${glyph.length > 1 ? 15 : 22}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(glyph, 32, 33.5);
  } else if (mark === 'hex_modern') {
    const drawHex = (r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i - Math.PI / 2;
        const hx = 32 + Math.cos(ang) * r;
        const hy = 32 + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
    };
    drawHex(27);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 3;
    ctx.stroke();

    drawHex(19.5);
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.font = `800 ${glyph.length > 1 ? 16 : 22}px "Cairo", "Tajawal", sans-serif`;
    ctx.fillText(glyph, 32, 33.5);
  } else if (mark === 'coffee_bean') {
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate((-30 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 13.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.primary;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16.5, 0);
    ctx.bezierCurveTo(-10.5, -4.5, -5.5, 4.5, 0, 0);
    ctx.bezierCurveTo(5.5, -4.5, 10.5, 4.5, 16.5, 0);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  } else if (mark === 'medical_cross') {
    const drawPill = (bx: number, by: number, bw: number, bh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
    };
    ctx.fillStyle = p.primary;
    drawPill(24, 10, 16, 44, 8);
    ctx.fill();
    drawPill(10, 24, 44, 16, 8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 32, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = p.accent;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (mark === 'mobile_signal') {
    const drawBox = (bx: number, by: number, bw: number, bh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
    };
    drawBox(18, 6, 28, 52, 6);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = p.primary;
    drawBox(24, 39, 3.8, 7, 1);
    ctx.fill();
    drawBox(30.1, 33, 3.8, 13, 1);
    ctx.fill();
    drawBox(36.2, 26, 3.8, 20, 1);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(32, 51.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (mark === 'building_arch') {
    const drawBox = (bx: number, by: number, bw: number, bh: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(bx + r, by);
      ctx.arcTo(bx + bw, by, bx + bw, by + bh, r);
      ctx.arcTo(bx + bw, by + bh, bx, by + bh, r);
      ctx.arcTo(bx, by + bh, bx, by, r);
      ctx.arcTo(bx, by, bx + bw, by, r);
      ctx.closePath();
    };
    drawBox(10, 10, 44, 44, 6);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(20, 46);
    ctx.lineTo(20, 26);
    ctx.lineTo(32, 16);
    ctx.lineTo(44, 26);
    ctx.lineTo(44, 46);
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(27, 46);
    ctx.lineTo(27, 35);
    ctx.arc(32, 35, 5, Math.PI, 0, false);
    ctx.lineTo(37, 46);
    ctx.closePath();
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(16, 46);
    ctx.lineTo(48, 46);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  } else if (mark === 'leaf_organic') {
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.ring;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(19, 46);
    ctx.quadraticCurveTo(19, 16, 47, 16);
    ctx.quadraticCurveTo(47, 46, 19, 46);
    ctx.closePath();
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(19, 46);
    ctx.lineTo(39, 24);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(28, 36);
    ctx.lineTo(28, 29);
    ctx.moveTo(33, 31);
    ctx.lineTo(40, 31);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (mark === 'crown_star') {
    ctx.beginPath();
    ctx.arc(32, 32, 28, 0, Math.PI * 2);
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(15, 41);
    ctx.lineTo(18, 23);
    ctx.lineTo(26.5, 31);
    ctx.lineTo(32, 18);
    ctx.lineTo(37.5, 31);
    ctx.lineTo(46, 23);
    ctx.lineTo(49, 41);
    ctx.closePath();
    ctx.fillStyle = p.primary;
    ctx.fill();

    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.rect(16, 44, 32, 4.5);
    ctx.fill();
  } else if (mark === 'bolt_speed') {
    ctx.beginPath();
    ctx.moveTo(32, 4);
    ctx.lineTo(56, 18);
    ctx.lineTo(56, 46);
    ctx.lineTo(32, 60);
    ctx.lineTo(8, 46);
    ctx.lineTo(8, 18);
    ctx.closePath();
    ctx.fillStyle = p.bg;
    ctx.fill();
    ctx.strokeStyle = p.primary;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(36, 12);
    ctx.lineTo(18, 35);
    ctx.lineTo(30, 35);
    ctx.lineTo(27, 52);
    ctx.lineTo(46, 28);
    ctx.lineTo(34, 28);
    ctx.closePath();
    ctx.fillStyle = p.primary;
    ctx.fill();
  }

  ctx.restore();
}
