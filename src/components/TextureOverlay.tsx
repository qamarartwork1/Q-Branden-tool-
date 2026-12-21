import type { TextureId } from '../types/card';
import { TEXTURE_ASSETS } from '../utils/textureAssets';

interface TextureOverlayProps {
  texture: TextureId;
  isDark: boolean;
}

/**
 * High-resolution print material/texture overlay using real generated studio
 * textures (cotton paper, linen cloth, Carrara marble, brushed metal, water
 * caustics, and carbon fiber) blended cleanly across cards, posters, and signs.
 */
export function TextureOverlay({ texture, isDark }: TextureOverlayProps) {
  if (texture === 'none') return null;

  const asset = TEXTURE_ASSETS[texture];
  if (asset) {
    const opacity = isDark ? asset.darkOpacity : asset.lightOpacity;
    const blend = isDark ? asset.cssDarkBlend : asset.cssLightBlend;

    if (asset.tileable) {
      return (
        <div
          className="pointer-events-none absolute inset-0 z-[5]"
          aria-hidden="true"
          style={{
            backgroundImage: `url(${asset.url})`,
            backgroundRepeat: 'repeat',
            backgroundSize: `${asset.tileSizePx}px ${asset.tileSizePx}px`,
            opacity,
            mixBlendMode: blend,
          }}
        />
      );
    }

    return (
      <img
        src={asset.url}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 z-[5] h-full w-full object-cover"
        style={{
          opacity,
          mixBlendMode: blend,
        }}
      />
    );
  }

  /* geometric_grid — crisp resolution-independent dot matrix */
  const stroke = isDark ? 'rgba(255,255,255,0.095)' : 'rgba(11,58,120,0.075)';
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[5]"
      aria-hidden="true"
      style={{
        backgroundImage: `radial-gradient(${stroke} 1.2px, transparent 1.2px)`,
        backgroundSize: '18px 18px',
      }}
    />
  );
}
