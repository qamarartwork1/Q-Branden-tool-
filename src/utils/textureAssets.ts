import cottonPaperTex from '../assets/images/cotton_paper_tex_1797858771241.jpg';
import linenFabricTex from '../assets/images/linen_fabric_tex_1797858772502.jpg';
import marbleLuxuryTex from '../assets/images/marble_luxury_tex_1797858773476.jpg';
import brushedGoldTex from '../assets/images/brushed_gold_tex_1797858772582.jpg';
import waterDropletsTex from '../assets/images/water_droplets_tex_1797858773741.jpg';
import carbonFiberTex from '../assets/images/carbon_fiber_tex_1797858774574.jpg';
import type { TextureId } from '../types/card';

export interface TextureRenderMeta {
  url: string;
  tileable: boolean;
  tileSizePx: number;
  darkOpacity: number;
  lightOpacity: number;
  darkBlend: GlobalCompositeOperation;
  lightBlend: GlobalCompositeOperation;
  cssDarkBlend: 'overlay' | 'soft-light' | 'screen' | 'multiply';
  cssLightBlend: 'overlay' | 'soft-light' | 'screen' | 'multiply';
}

export const TEXTURE_ASSETS: Partial<Record<TextureId, TextureRenderMeta>> = {
  cotton_paper: {
    url: cottonPaperTex,
    tileable: true,
    tileSizePx: 260,
    darkOpacity: 0.24,
    lightOpacity: 0.42,
    darkBlend: 'soft-light',
    lightBlend: 'multiply',
    cssDarkBlend: 'soft-light',
    cssLightBlend: 'multiply',
  },
  linen_weave: {
    url: linenFabricTex,
    tileable: true,
    tileSizePx: 190,
    darkOpacity: 0.22,
    lightOpacity: 0.34,
    darkBlend: 'soft-light',
    lightBlend: 'multiply',
    cssDarkBlend: 'soft-light',
    cssLightBlend: 'multiply',
  },
  marble_mist: {
    url: marbleLuxuryTex,
    tileable: false,
    tileSizePx: 0,
    darkOpacity: 0.16,
    lightOpacity: 0.36,
    darkBlend: 'screen',
    lightBlend: 'multiply',
    cssDarkBlend: 'screen',
    cssLightBlend: 'multiply',
  },
  brushed_metal: {
    url: brushedGoldTex,
    tileable: false,
    tileSizePx: 0,
    darkOpacity: 0.24,
    lightOpacity: 0.28,
    darkBlend: 'soft-light',
    lightBlend: 'multiply',
    cssDarkBlend: 'soft-light',
    cssLightBlend: 'multiply',
  },
  water_caustics: {
    url: waterDropletsTex,
    tileable: false,
    tileSizePx: 0,
    darkOpacity: 0.22,
    lightOpacity: 0.16,
    darkBlend: 'screen',
    lightBlend: 'soft-light',
    cssDarkBlend: 'screen',
    cssLightBlend: 'soft-light',
  },
  carbon_fiber: {
    url: carbonFiberTex,
    tileable: true,
    tileSizePx: 140,
    darkOpacity: 0.30,
    lightOpacity: 0.14,
    darkBlend: 'overlay',
    lightBlend: 'multiply',
    cssDarkBlend: 'overlay',
    cssLightBlend: 'multiply',
  },
};

export const TEXTURE_IMAGE_MAP: Partial<Record<TextureId, string>> = {
  cotton_paper: cottonPaperTex,
  linen_weave: linenFabricTex,
  marble_mist: marbleLuxuryTex,
  brushed_metal: brushedGoldTex,
  water_caustics: waterDropletsTex,
  carbon_fiber: carbonFiberTex,
};

const decodedCache = new Map<TextureId, HTMLImageElement | null>();
const inflightCache = new Map<TextureId, Promise<HTMLImageElement | null>>();

export function getCachedTextureImage(texture: TextureId): HTMLImageElement | null {
  return decodedCache.get(texture) ?? null;
}

export function preloadTextureImage(texture: TextureId): Promise<HTMLImageElement | null> {
  const meta = TEXTURE_ASSETS[texture];
  if (!meta) return Promise.resolve(null);
  if (decodedCache.has(texture)) {
    return Promise.resolve(decodedCache.get(texture) ?? null);
  }
  const existing = inflightCache.get(texture);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      decodedCache.set(texture, img);
      inflightCache.delete(texture);
      resolve(img);
    };
    img.onerror = () => {
      decodedCache.set(texture, null);
      inflightCache.delete(texture);
      resolve(null);
    };
    img.src = meta.url;
  });

  inflightCache.set(texture, promise);
  return promise;
}
