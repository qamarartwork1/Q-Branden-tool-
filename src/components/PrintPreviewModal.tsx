import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Loader2,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import {
  buildA4PdfBlob,
  pngDataUrlToJpegPage,
  triggerBlobDownload,
} from '../utils/pdfExport';

export interface ReadyPrintPage {
  label: string;
  dataUrl: string;
  pngFilename: string;
}

interface PrintPreviewModalProps {
  open: boolean;
  title: string;
  loading: boolean;
  error: string;
  pages: ReadyPrintPage[];
  pdfFilename: string;
  onClose: () => void;
  onPrintNow: () => void;
}

export function PrintPreviewModal({
  open,
  title,
  loading,
  error,
  pages,
  pdfFilename,
  onClose,
  onPrintNow,
}: PrintPreviewModalProps) {
  const [busyPdf, setBusyPdf] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [canShareFiles, setCanShareFiles] = useState(false);

  const isEmbedded =
    typeof window !== 'undefined' && (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  useEffect(() => {
    if (!open) {
      setStatusMsg('');
      return;
    }
    try {
      const testFile = new File([new Uint8Array([37, 80, 68, 70])], 'test.pdf', {
        type: 'application/pdf',
      });
      setCanShareFiles(
        typeof navigator !== 'undefined' &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [testFile] })
      );
    } catch {
      setCanShareFiles(false);
    }
  }, [open]);

  if (!open) return null;

  const generatePdf = async (): Promise<Blob> => {
    const jpegPages = await Promise.all(
      pages.map((p) => pngDataUrlToJpegPage(p.dataUrl, 0.98))
    );
    return buildA4PdfBlob(jpegPages);
  };

  const handleDownloadPdf = async () => {
    if (pages.length === 0) return;
    setBusyPdf(true);
    setStatusMsg('');
    try {
      const blob = await generatePdf();
      triggerBlobDownload(blob, pdfFilename);
      setStatusMsg('تم تحميل ملف PDF الجاهز للطباعة بمقاس A4 حقيقي.');
    } catch {
      setStatusMsg('حدث خطأ أثناء إنشاء ملف PDF. جرّب تحميل صورة PNG.');
    } finally {
      setBusyPdf(false);
    }
  };

  const handleSharePdf = async () => {
    if (pages.length === 0) return;
    setBusyPdf(true);
    setStatusMsg('');
    try {
      const blob = await generatePdf();
      const file = new File([blob], pdfFilename, { type: 'application/pdf' });
      await navigator.share({
        title,
        files: [file],
      });
      setStatusMsg('تم فتح قائمة المشاركة لإرسال الملف للطابعة.');
    } catch {
      // User cancelled share or browser blocked it
    } finally {
      setBusyPdf(false);
    }
  };

  const handleDownloadPngs = () => {
    pages.forEach((p, idx) => {
      window.setTimeout(() => {
        const a = document.createElement('a');
        a.href = p.dataUrl;
        a.download = p.pngFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 250);
    });
    setStatusMsg(
      pages.length > 1
        ? 'تم تحميل صفحتي الورقة A4 بصيغة PNG.'
        : 'تم تحميل صورة الورقة A4 بصيغة PNG.'
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-wash-navy/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-wash-line bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-wash-line bg-wash-foam px-5 py-3.5">
          <div>
            <h2
              id="print-modal-title"
              className="font-display text-base font-black text-wash-navy sm:text-lg"
            >
              {title}
            </h2>
            <p className="text-xs text-slate-600">
              معاينة ورقة الطباعة الفعلية A4 (210×297 مم · 300 DPI)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الطباعة"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-slate-600 transition-colors hover:border-wash-sky hover:text-wash-navy cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="border-b border-wash-line bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading || pages.length === 0 || busyPdf}
              onClick={onPrintNow}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>طباعة على الطابعة الآن</span>
            </button>

            <button
              type="button"
              disabled={loading || pages.length === 0 || busyPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-wash-deep px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {busyPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              <span>تحميل PDF جاهز للطباعة (A4)</span>
            </button>

            {canShareFiles && (
              <button
                type="button"
                disabled={loading || pages.length === 0 || busyPdf}
                onClick={() => void handleSharePdf()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>إرسال للطابعة (مشاركة)</span>
              </button>
            )}

            <button
              type="button"
              disabled={loading || pages.length === 0 || busyPdf}
              onClick={handleDownloadPngs}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-wash-line bg-white px-3.5 py-2 text-xs font-bold text-wash-navy transition-colors hover:border-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>تحميل PNG</span>
            </button>
          </div>

          {isEmbedded && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-900">
              لو لم تفتح نافذة الطابعة تلقائياً داخل المعاينة المدمجة، اضغط{' '}
              <span className="underline">تحميل PDF جاهز للطباعة (A4)</span> وافتحه للطباعة
              مباشرة بالمقاس الحقيقي 100%.
            </p>
          )}

          {statusMsg && (
            <p className="mt-2 text-xs font-bold text-emerald-700">{statusMsg}</p>
          )}
        </div>

        {/* Scrollable Sheet Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-wash-navy">
              <Loader2 className="h-9 w-9 animate-spin text-wash-deep" />
              <p className="font-display text-sm font-bold">
                جارٍ تجهيز ورقة الطباعة بدقة 300 DPI...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm font-bold text-rose-800">
              {error}
            </div>
          ) : (
            <div className="space-y-6">
              {pages.map((page, i) => (
                <div key={`${page.pngFilename}-${i}`} className="mx-auto max-w-[540px]">
                  <p className="mb-2 text-center text-xs font-bold text-slate-600">
                    صفحة {i + 1} من {pages.length} — {page.label}
                  </p>
                  <div className="overflow-hidden rounded-lg border border-slate-300 bg-white shadow-lg">
                    <img
                      src={page.dataUrl}
                      alt={page.label}
                      className="block w-full h-auto"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
