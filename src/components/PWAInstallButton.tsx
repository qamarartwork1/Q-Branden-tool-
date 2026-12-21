import { useState } from 'react';
import { Download, Share2, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-wash-deep/25 bg-sky-50 px-3 py-2 text-xs font-extrabold text-wash-deep transition-colors hover:bg-sky-100 whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
        title="تثبيت Q Branding tool كتطبيق على الهاتف"
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0" />
        )}
        <span className="hidden sm:inline">تثبيت التطبيق</span>
        <span className="sm:hidden">تثبيت</span>
      </button>

      {showGuide && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-wash-line bg-white p-6 text-right shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => setShowGuide(false)}
              className="absolute top-4 left-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <img
                src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
                alt="Q Branding tool"
                className="h-12 w-12 rounded-xl shadow-md"
              />
              <div>
                <h3 className="font-display text-lg font-black text-wash-navy">
                  تثبيت Q Branding tool
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  تطبيق سريع يعمل مباشرة من الشاشة الرئيسية
                </p>
              </div>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm font-semibold text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    1
                  </span>
                  <span>
                    اضغط على زر <strong className="inline-flex items-center gap-1 text-wash-deep"><Share2 className="h-3.5 w-3.5" /> المشاركة</strong> أسفل متصفح Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    2
                  </span>
                  <span>
                    اختر <strong className="text-wash-deep">إضافة إلى الشاشة الرئيسية</strong> (Add to Home Screen).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    3
                  </span>
                  <span>
                    اضغط <strong className="text-wash-deep">إضافة</strong> وسيظهر التطبيق على شاشة هاتفك فوراً.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm font-semibold text-slate-700">
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    1
                  </span>
                  <span>
                    افتح رابط التطبيق في متصفح Chrome على هاتفك.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    2
                  </span>
                  <span>
                    اضغط على قائمة المتصفح <strong className="text-wash-deep">⋮</strong> ثم اختر <strong className="text-wash-deep">تثبيت التطبيق</strong> أو <strong className="text-wash-deep">إضافة إلى الشاشة الرئيسية</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-wash-deep text-xs font-black text-white">
                    3
                  </span>
                  <span>
                    يعمل التطبيق بملء الشاشة ويحفظ هوياتك وتصميماتك حتى بدون إنترنت.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-xl bg-wash-deep py-2.5 text-sm font-bold text-white transition-colors hover:bg-wash-sky cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
