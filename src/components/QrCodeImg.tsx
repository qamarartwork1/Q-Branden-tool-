import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImgProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  className?: string;
  alt?: string;
}

export function QrCodeImg({
  value,
  size = 240,
  darkColor = '#0a2540',
  lightColor = '#ffffff',
  className = '',
  alt = 'باركود واتساب مغسلة أولاد كتانه',
}: QrCodeImgProps) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkColor,
        light: lightColor,
      },
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc('');
      });
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (!src) {
    return <div className={`bg-white/80 ${className}`} aria-hidden="true" />;
  }

  return <img src={src} alt={alt} className={className} />;
}
