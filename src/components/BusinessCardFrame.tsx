import { useEffect, useState } from 'react';
import { Maximize2, Phone, X } from 'lucide-react';
import { BUSINESS } from '../data/business';

interface BusinessCardFrameProps {
  onOpenModal?: () => void;
  className?: string;
}

export function BusinessCardFrame({ onOpenModal, className = '' }: BusinessCardFrameProps) {
  const [imgSrc, setImgSrc] = useState(BUSINESS.cardImage);
  const [failed, setFailed] = useState(false);

  const handleError = () => {
    if (imgSrc !== BUSINESS.cardImageFallback) {
      setImgSrc(BUSINESS.cardImageFallback);
    } else {
      setFailed(true);
    }
  };

  if (failed) {
    return (
      <div
        className={`flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border border-wash-line bg-gradient-to-br from-sky-100 via-white to-sky-50 p-6 text-center ${className}`}
      >
        <p className="font-display text-2xl font-extrabold text-wash-deep">{BUSINESS.name}</p>
        <p className="mt-2 text-sm text-slate-600">{BUSINESS.manager}</p>
        <p className="mt-3 text-lg font-bold text-wash-navy tabular-nums" dir="ltr">
          <span className="text-wash-red">{BUSINESS.phonePrefix}</span>
          {BUSINESS.phoneRest}
        </p>
        <p className="mt-2 text-xs text-slate-500">{BUSINESS.addressShort}</p>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenModal}
      aria-label="تكبير صورة الكارت الرسمي لمغسلة أولاد كتانه"
      className={`group relative block w-full overflow-hidden rounded-2xl border border-wash-line bg-white text-right transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wash-sky cursor-pointer ${className}`}
    >
      <img
        src={imgSrc}
        alt={BUSINESS.cardImageAlt}
        referrerPolicy="no-referrer"
        onError={handleError}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent px-4 py-3 text-xs font-medium text-white opacity-95 transition-opacity duration-200 group-hover:opacity-100">
        <span>اضغط لعرض الكارت بالحجم الكامل</span>
        <Maximize2 className="h-4 w-4 shrink-0" />
      </span>
    </button>
  );
}

interface BusinessCardModalProps {
  open: boolean;
  onClose: () => void;
}

export function BusinessCardModal({ open, onClose }: BusinessCardModalProps) {
  const [imgSrc, setImgSrc] = useState(BUSINESS.cardImage);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="صورة الكارت الرسمي لمغسلة أولاد كتانه"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-wash-line px-5 py-3">
          <div className="text-sm font-bold text-wash-navy">{BUSINESS.name} — الكارت الرسمي</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-wash-foam hover:text-wash-navy cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-slate-900/5 p-3 sm:p-4">
          <img
            src={imgSrc}
            alt={BUSINESS.cardImageAlt}
            referrerPolicy="no-referrer"
            onError={() => {
              if (imgSrc !== BUSINESS.cardImageFallback) {
                setImgSrc(BUSINESS.cardImageFallback);
              }
            }}
            className="mx-auto max-h-[68vh] w-full rounded-xl object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-wash-line px-5 py-3.5 text-sm">
          <span className="text-slate-600">{BUSINESS.addressShort}</span>
          <a
            href={`tel:${BUSINESS.phoneRaw}`}
            className="inline-flex items-center gap-2 rounded-lg bg-wash-deep px-4 py-2 font-bold text-white transition-colors hover:bg-wash-sky whitespace-nowrap shrink-0"
          >
            <Phone className="h-4 w-4" />
            <span className="tabular-nums" dir="ltr">
              {BUSINESS.phoneRaw}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
