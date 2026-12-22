import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Download,
  FileCode2,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import { STUDIO_IMAGES } from '../types/card';
import {
  DEFAULT_PRINT_LAB_SETTINGS,
  PRINT_LAB_COLOR_PRESETS,
  PRINT_LAB_PRESETS,
  computePrintLabSpec,
  exportPrintLabJpeg,
  exportPrintLabPdf,
  exportPrintLabPng,
  exportPrintLabSvg,
  renderPrintLabCanvas,
  type PrintLabBleedMm,
  type PrintLabDpi,
  type PrintLabFitMode,
  type PrintLabSettings,
} from '../utils/printLabEngine';

interface PrintLabWorkspaceProps {
  /** Optional external image URL/dataUrl sent from the Poster Designer tab. */
  incomingPosterUrl: string | null;
  incomingPosterLabel?: string;
  /** Callback to ask App.tsx to render the current live studio poster and send it here. */
  onRequestCurrentPoster: () => Promise<void>;
  /** Business name used in PDF /Info metadata. */
  businessName: string;
  onNotify: (msg: string) => void;
}

export function PrintLabWorkspace({
  incomingPosterUrl,
  incomingPosterLabel,
  onRequestCurrentPoster,
  businessName,
  onNotify,
}: PrintLabWorkspaceProps) {
  const [settings, setSettings] = useState<PrintLabSettings>(DEFAULT_PRINT_LAB_SETTINGS);
  const [sourceUrl, setSourceUrl] = useState<string>(incomingPosterUrl || STUDIO_IMAGES.posterSplashHero);
  const [sourceName, setSourceName] = useState<string>(
    incomingPosterLabel || 'بوستر المرجع (جاهز للتحسين والطباعة)'
  );
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [loadingSource, setLoadingSource] = useState(false);
  const [importingStudio, setImportingStudio] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [splitCompare, setSplitCompare] = useState(true);
  const [splitPos, setSplitPos] = useState(50);
  const [afterDataUrl, setAfterDataUrl] = useState<string | null>(null);
  const [beforeDataUrl, setBeforeDataUrl] = useState<string | null>(null);
  const [lastExportInfo, setLastExportInfo] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync incoming poster sent from the Poster Designer tab
  useEffect(() => {
    if (incomingPosterUrl) {
      setSourceUrl(incomingPosterUrl);
      setSourceName(incomingPosterLabel || 'البوستر المُرسل من الاستوديو');
    }
  }, [incomingPosterUrl, incomingPosterLabel]);

  // Decode HTMLImageElement whenever sourceUrl changes
  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    setLoadingSource(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setSourceImg(img);
        setLoadingSource(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setSourceImg(null);
        setLoadingSource(false);
        onNotify('تعذر قراءة الصورة — جرب رفع PNG أو JPG آخر.');
      }
    };
    img.src = sourceUrl;
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, onNotify]);

  const spec = useMemo(
    () =>
      computePrintLabSpec(
        settings,
        sourceImg?.naturalWidth || 0,
        sourceImg?.naturalHeight || 0
      ),
    [settings, sourceImg]
  );

  // Debounced snappy live preview render (max 960px long edge for smooth slider dragging)
  useEffect(() => {
    if (!sourceImg) return;
    const timer = window.setTimeout(() => {
      const afterRes = renderPrintLabCanvas(sourceImg, settings, {
        previewMaxEdge: 960,
        includeGuides: false,
        bypassEnhancements: false,
      });
      setAfterDataUrl(afterRes.canvas.toDataURL('image/jpeg', 0.92));

      if (splitCompare) {
        const beforeRes = renderPrintLabCanvas(sourceImg, settings, {
          previewMaxEdge: 960,
          includeGuides: false,
          bypassEnhancements: true,
        });
        setBeforeDataUrl(beforeRes.canvas.toDataURL('image/jpeg', 0.92));
      }
    }, 65);
    return () => window.clearTimeout(timer);
  }, [sourceImg, settings, splitCompare]);

  const update = <K extends keyof PrintLabSettings>(key: K, val: PrintLabSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const applyFaithfulPosterPreset = () => {
    setSettings((prev) => ({
      ...prev,
      sizePresetId: 'a5',
      orientation: 'portrait',
      targetDpi: 300,
      bleedMm: 3,
      fitMode: 'contain_blur',
      showCropMarks: true,
      showSafeZone: true,
      showColorBar: true,
      denoise: false,
      sharpenAmount: 22,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      warmth: 0,
      gamma: 1,
      grayscale: false,
      inkWarning: false,
    }));
    setLastExportInfo(null);
    onNotify('تم تفعيل حفظ التكوين: لا قص ولا إعادة ترتيب؛ خلفية ممتدة، A5، 300 DPI، وبليد 3 مم.');
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('يرجى رفع صورة بصيغة PNG أو JPG أو WebP.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setSourceName(file.name);
        setLastExportInfo(null);
        onNotify(`تم تحميل «${file.name}» داخل معمل الدقة والطباعة`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportCurrent = async () => {
    setImportingStudio(true);
    try {
      await onRequestCurrentPoster();
      onNotify('تم استيراد البوستر الحالي بدقة كاملة إلى المعمل!');
    } finally {
      setImportingStudio(false);
    }
  };

  const handleExport = async (kind: 'pdf' | 'png' | 'jpeg' | 'svg') => {
    if (!sourceImg) {
      onNotify('ارفع صورة بوستر أولاً أو استورد البوستر الحالي.');
      return;
    }
    setExporting(kind);
    try {
      const res =
        kind === 'pdf'
          ? await exportPrintLabPdf(sourceImg, settings, businessName || 'Q-Branding-Poster')
          : kind === 'png'
          ? await exportPrintLabPng(sourceImg, settings)
          : kind === 'jpeg'
          ? await exportPrintLabJpeg(sourceImg, settings)
          : await exportPrintLabSvg(sourceImg, settings);

      const label = `${kind.toUpperCase()} — ${spec.trimWidthMm}×${spec.trimHeightMm} مم · ${res.width}×${res.height} px · ${res.dpi} DPI · ${
        res.sizeKB >= 1024 ? `${(res.sizeKB / 1024).toFixed(1)} MB` : `${res.sizeKB} KB`
      }`;
      setLastExportInfo(label);
      onNotify(`تم تجهيز وتنزيل ملف الطباعة (${label})`);
    } catch (error) {
      if (error instanceof Error && error.message.includes('CMYK compression')) {
        onNotify('متصفحك لا يدعم تجهيز CMYK هنا؛ لم يُنزّل PDF. استخدم متصفحاً حديثاً أو اطلب ملف المطبعة اللوني.');
      } else {
        onNotify('حدث خطأ أثناء تجهيز الملف — جرب خفض DPI إلى 300.');
      }
    } finally {
      setExporting(null);
    }
  };

  const qualityBadgeClass =
    spec.qualityTone === 'emerald'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : spec.qualityTone === 'sky'
      ? 'bg-sky-100 text-sky-800 border-sky-300'
      : spec.qualityTone === 'amber'
      ? 'bg-amber-100 text-amber-800 border-amber-300'
      : 'bg-rose-100 text-rose-800 border-rose-300';

  const bleedPctX = spec.totalWidthMm > 0 ? (spec.bleedMm / spec.totalWidthMm) * 100 : 0;
  const bleedPctY = spec.totalHeightMm > 0 ? (spec.bleedMm / spec.totalHeightMm) * 100 : 0;

  return (
    <div className="mt-6 grid items-start gap-8 lg:grid-cols-12" dir="rtl">
      {/* LEFT 8 COLS: Upload + Live Before/After Mastering Stage + High-Spec Export Deck */}
      <section className="space-y-4 lg:col-span-8">
        {/* Source Bar: Upload any poster OR Pull current poster from Studio */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border-2 border-dashed p-4 transition-colors ${
            isDraggingFile
              ? 'border-wash-deep bg-sky-50'
              : 'border-wash-line bg-white hover:border-wash-sky'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-black text-wash-navy flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-wash-sky shrink-0" />
                <span>معمل رفع الدقة وتجهيز ملفات المطبعة</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-600 truncate">
                الملف النشط: <strong className="text-wash-deep">{sourceName}</strong>
                {sourceImg
                  ? ` (${sourceImg.naturalWidth} × ${sourceImg.naturalHeight} px)`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-wash-deep px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-wash-sky cursor-pointer whitespace-nowrap"
              >
                <Upload className="h-4 w-4" />
                <span>رفع بوستر / صورة</span>
              </button>
              <button
                type="button"
                disabled={importingStudio}
                onClick={() => void handleImportCurrent()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {importingStudio ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImageIcon className="h-4 w-4" />
                )}
                <span>استيراد البوستر الحالي من الاستوديو</span>
              </button>
            </div>
          </div>
        </div>

        {/* One-tap, source-preserving poster setup */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-wash-deep/20 bg-sky-50 px-4 py-3">
          <div className="min-w-[230px] flex-1">
            <p className="text-sm font-extrabold text-wash-navy">حفظ تصميم البوستر الأصلي</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              يحافظ على النسبة وكل العناصر، من غير قص أو إعادة ترتيب. يوسّع الخلفية فقط حول التصميم.
            </p>
          </div>
          <button
            type="button"
            disabled={!sourceImg || loadingSource || !!exporting}
            onClick={applyFaithfulPosterPreset}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-wash-deep px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-wash-sky disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>حفظ التكوين · A5 · 300 DPI · بليد 3 مم</span>
          </button>
          <p className="w-full text-[11px] leading-5 text-slate-600">
            عند رفع صورة مسطّحة، يظل النص والرمز نقطيّين؛ التكبير لا يستعيد تفاصيل غير موجودة ولا يحوّلها إلى مسارات.
          </p>
        </div>

        {/* Live Prepress Spec Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-wash-line bg-white px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700">
            <span>
              المقاس الصافي:{' '}
              <strong className="text-wash-navy tabular-nums">
                {spec.trimWidthMm} × {spec.trimHeightMm} مم
              </strong>
            </span>
            <span>
              بالزوائد (Bleed):{' '}
              <strong className="text-wash-navy tabular-nums">
                {spec.totalWidthMm} × {spec.totalHeightMm} مم
              </strong>
            </span>
            <span>
              دقة الإخراج:{' '}
              <strong className="text-wash-navy tabular-nums">
                {spec.targetPixelWidth} × {spec.targetPixelHeight} px ({spec.effectiveDpi} DPI)
              </strong>
            </span>
            {spec.upscaleRatio > 1.05 && (
              <span className="font-bold text-indigo-700 tabular-nums">
                تكبير: {spec.upscaleRatio.toFixed(2)}×
              </span>
            )}
            {sourceImg && (
              <span className="font-bold text-amber-800 tabular-nums">
                دقة تفاصيل الأصل عند المقاس: {spec.sourceEffectiveDpi} DPI
              </span>
            )}
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${qualityBadgeClass}`}
          >
            {spec.qualityLabel}
          </span>
        </div>

        {/* Preview Stage with Interactive Before/After Split Slider & Bleed/Trim Guides */}
        <div className="rounded-2xl border border-wash-line bg-slate-900/95 p-4 sm:p-6 shadow-inner">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSplitCompare((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                  splitCompare
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-slate-600 bg-slate-800 text-slate-300 hover:border-slate-400'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>مقارنة قبل / بعد</span>
              </button>
              <button
                type="button"
                onClick={() => update('inkWarning', !settings.inkWarning)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                  settings.inkWarning
                    ? 'border-pink-400 bg-pink-500/25 text-pink-200'
                    : 'border-slate-600 bg-slate-800 text-slate-300 hover:border-slate-400'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>كشف زيادة الحبر (TAC &gt; 300%)</span>
              </button>
            </div>

            {splitCompare && (
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="text-slate-400">قبل</span>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="شريط مقارنة قبل وبعد التحسين"
                  className="w-28 accent-sky-400 cursor-pointer"
                />
                <span className="text-sky-300">بعد</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center">
            {loadingSource ? (
              <div className="flex h-[420px] w-full items-center justify-center text-sky-200">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : afterDataUrl ? (
              <div
                className="relative overflow-hidden rounded-lg bg-slate-950 shadow-2xl select-none"
                style={{
                  aspectRatio: `${spec.totalWidthMm} / ${spec.totalHeightMm}`,
                  maxHeight: '580px',
                  width: '100%',
                  maxWidth:
                    spec.totalWidthMm >= spec.totalHeightMm ? '640px' : '440px',
                }}
              >
                {/* AFTER (Mastered Print Output) */}
                <img
                  src={afterDataUrl}
                  alt="معاينة البوستر بعد التحسين للطباعة"
                  className="h-full w-full object-fill block"
                />

                {/* BEFORE Split Overlay */}
                {splitCompare && beforeDataUrl && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                    >
                      <img
                        src={beforeDataUrl}
                        alt="الصورة الأصلية قبل التحسين"
                        className="h-full w-full object-fill block"
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 w-[2px] bg-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.9)]"
                      style={{ left: `${splitPos}%` }}
                    >
                      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-500 px-2 py-0.5 text-[10px] font-black text-white shadow-lg">
                        ↔
                      </span>
                    </div>
                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                      قبل
                    </span>
                    <span className="pointer-events-none absolute right-2 top-2 rounded bg-sky-600/85 px-2 py-0.5 text-[10px] font-bold text-white">
                      بعد التحسين
                    </span>
                  </>
                )}

                {/* Trim & Bleed Guide Overlay */}
                {settings.bleedMm > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border border-dashed border-cyan-300/85"
                    style={{
                      left: `${bleedPctX}%`,
                      right: `${bleedPctX}%`,
                      top: `${bleedPctY}%`,
                      bottom: `${bleedPctY}%`,
                    }}
                  />
                )}
                {/* Safe Zone Guide Overlay (+4mm inside trim) */}
                {settings.showSafeZone && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute border border-dotted border-amber-300/80"
                    style={{
                      left: `${bleedPctX + (4 / spec.totalWidthMm) * 100}%`,
                      right: `${bleedPctX + (4 / spec.totalWidthMm) * 100}%`,
                      top: `${bleedPctY + (4 / spec.totalHeightMm) * 100}%`,
                      bottom: `${bleedPctY + (4 / spec.totalHeightMm) * 100}%`,
                    }}
                  />
                )}
              </div>
            ) : (
              <div className="flex h-[320px] flex-col items-center justify-center gap-2 text-slate-400">
                <Upload className="h-10 w-10" />
                <p className="text-sm font-bold">ارفع صورة بوستر للبدء</p>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-400">
            {settings.bleedMm > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t border-dashed border-cyan-300" />
                حد القص ({spec.bleedMm} مم زوائد Bleed)
              </span>
            )}
            {settings.showSafeZone && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t border-dotted border-amber-300" />
                منطقة الأمان للنصوص (4 مم)
              </span>
            )}
            {spec.wasCapped && (
              <span className="text-amber-300">
                تم ضبط أبعاد البيكسل تلقائياً لأعلى حد آمن للمتصفح ({spec.effectiveDpi} DPI)
              </span>
            )}
          </div>
        </div>

        {/* High-Spec Print Export Deck */}
        <div className="rounded-2xl border border-wash-line bg-white p-4 shadow-sm">
          <p className="mb-3 font-display text-sm font-extrabold text-wash-navy">
            تصدير ملفات الطباعة بأعلى المواصفات
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!sourceImg || !!exporting}
              onClick={() => void handleExport('pdf')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-wash-deep px-5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-wash-sky disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>PDF CMYK عام ({spec.trimWidthMm}×{spec.trimHeightMm} مم)</span>
            </button>

            <button
              type="button"
              disabled={!sourceImg || !!exporting}
              onClick={() => void handleExport('png')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === 'png' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
              <span>PNG فائق الدقة + DPI</span>
            </button>

            <button
              type="button"
              disabled={!sourceImg || !!exporting}
              onClick={() => void handleExport('jpeg')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === 'jpeg' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>JPEG جودة 98%</span>
            </button>

            <button
              type="button"
              disabled={!sourceImg || !!exporting}
              onClick={() => void handleExport('svg')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-900 transition-colors hover:bg-indigo-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === 'svg' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileCode2 className="h-4 w-4" />
              )}
              <span>SVG بإطار مقاس حقيقي · الرسم المرفوع يظل نقطياً</span>
            </button>
          </div>

            <p className="mt-3 text-[11px] leading-5 text-amber-800">
              تحويل PDF إلى DeviceCMYK عام، من غير ملف ICC خاص بالمطبعة. اسأل المطبعة عن ملفها اللوني قبل الإنتاج.
              النص والأشكال في الصورة المرفوعة تظل نقطية؛ لا توجد طبقات أصلية يمكن تحويلها لمسارات.
            </p>

            {lastExportInfo && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
              <Check className="h-4 w-4 shrink-0" />
              <span>آخر تصدير: {lastExportInfo}</span>
            </p>
          )}
        </div>
      </section>

      {/* RIGHT 4 COLS: Size, Resolution, Fit Mode, Color Presets & Calibration */}
      <aside className="space-y-5 rounded-2xl border border-wash-line bg-white p-5 lg:col-span-4">
        {/* 1. Print Size & Orientation */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-extrabold text-wash-navy">
              1. مقاس الطباعة والاتجاه
            </h2>
            <button
              type="button"
              onClick={() =>
                update(
                  'orientation',
                  settings.orientation === 'portrait' ? 'landscape' : 'portrait'
                )
              }
              className="inline-flex items-center gap-1 rounded-md border border-wash-line bg-wash-mist px-2.5 py-1 text-[11px] font-bold text-wash-deep hover:border-wash-sky cursor-pointer"
            >
              <span>{settings.orientation === 'portrait' ? 'عمودي ↕' : 'أفقي ↔'}</span>
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            {PRINT_LAB_PRESETS.map((p) => {
              const active = settings.sizePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      sizePresetId: p.id,
                      targetDpi: p.recommendedDpi,
                    }))
                  }
                  className={`rounded-lg border px-2.5 py-2 text-right transition-colors cursor-pointer ${
                    active
                      ? 'border-wash-deep bg-sky-50 text-wash-navy'
                      : 'border-wash-line bg-white text-slate-700 hover:border-wash-sky'
                  }`}
                >
                  <p className="text-[11px] font-extrabold leading-tight">{p.shortLabel}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{p.note}</p>
                </button>
              );
            })}
          </div>

          {settings.sizePresetId === 'custom' && (
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-wash-line bg-wash-mist p-2.5">
              <label className="block text-[11px] font-bold text-slate-700">
                العرض (مم)
                <input
                  type="number"
                  min={40}
                  max={2000}
                  value={settings.customWidthMm}
                  onChange={(e) => update('customWidthMm', Number(e.target.value) || 200)}
                  className="mt-1 w-full rounded border border-wash-line bg-white px-2 py-1 text-xs font-bold text-wash-navy"
                />
              </label>
              <label className="block text-[11px] font-bold text-slate-700">
                الارتفاع (مم)
                <input
                  type="number"
                  min={40}
                  max={2500}
                  value={settings.customHeightMm}
                  onChange={(e) => update('customHeightMm', Number(e.target.value) || 300)}
                  className="mt-1 w-full rounded border border-wash-line bg-white px-2 py-1 text-xs font-bold text-wash-navy"
                />
              </label>
            </div>
          )}
        </div>

        {/* 2. DPI, Bleed & Fit Mode */}
        <div className="space-y-3 border-t border-wash-line pt-4">
          <h2 className="font-display text-sm font-extrabold text-wash-navy">
            2. الدقة، الزوائد، وطريقة الملاءمة
          </h2>

          <div>
            <p className="mb-1 text-[11px] font-bold text-slate-600">دقة الطباعة المستهدفة (DPI)</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([150, 300, 600] as PrintLabDpi[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => update('targetDpi', d)}
                  className={`rounded-lg border py-1.5 text-xs font-extrabold tabular-nums transition-colors cursor-pointer ${
                    settings.targetDpi === d
                      ? 'border-wash-deep bg-wash-deep text-white'
                      : 'border-wash-line bg-white text-slate-700 hover:border-wash-sky'
                  }`}
                >
                  {d} DPI
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-[11px] font-bold text-slate-600">زوائد القص للمطبعة (Bleed)</p>
            <div className="grid grid-cols-3 gap-1.5">
              {([0, 3, 5] as PrintLabBleedMm[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => update('bleedMm', b)}
                  className={`rounded-lg border py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    settings.bleedMm === b
                      ? 'border-wash-deep bg-sky-50 text-wash-deep'
                      : 'border-wash-line bg-white text-slate-700 hover:border-wash-sky'
                  }`}
                >
                  {b === 0 ? 'بدون' : `${b} مم`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-[11px] font-bold text-slate-600">ملاءمة الصورة داخل المقاس الجديد</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'cover', label: 'ملء كامل (قص خفيف)' },
                  { id: 'contain_blur', label: 'احتواء + خلفية مموّهة' },
                  { id: 'contain_navy', label: 'احتواء + إطار كحلي' },
                  { id: 'contain_white', label: 'احتواء + إطار أبيض' },
                ] as Array<{ id: PrintLabFitMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => update('fitMode', m.id)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    settings.fitMode === m.id
                      ? 'border-wash-deep bg-sky-50 text-wash-deep'
                      : 'border-wash-line bg-white text-slate-700 hover:border-wash-sky'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. One-Click Prepress Color Presets */}
        <div className="border-t border-wash-line pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold text-wash-navy">
              3. إعدادات المطبعة الجاهزة
            </h2>
            <button
              type="button"
              onClick={() => setSettings(DEFAULT_PRINT_LAB_SETTINGS)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-wash-deep cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>إعادة ضبط</span>
            </button>
          </div>
          <div className="space-y-1.5">
            {PRINT_LAB_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, ...preset.values }))}
                className="flex w-full items-center justify-between rounded-lg border border-wash-line bg-wash-mist/60 px-3 py-2 text-right transition-colors hover:border-wash-sky hover:bg-sky-50 cursor-pointer"
              >
                <div>
                  <p className="text-xs font-extrabold text-wash-navy">{preset.label}</p>
                  <p className="text-[10px] text-slate-600">{preset.note}</p>
                </div>
                <Sparkles className="h-3.5 w-3.5 text-wash-sky shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* 4. Manual Precision Enhancement & Color Grading Sliders */}
        <div className="space-y-3 border-t border-wash-line pt-4">
          <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-wash-navy">
            <Sliders className="h-4 w-4 text-wash-sky" />
            <span>4. ضبط الدقة والألوان يدوياً</span>
          </h2>

          <SliderRow
            label="حدة التفاصيل (Unsharp Mask)"
            value={settings.sharpenAmount}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => update('sharpenAmount', v)}
          />
          <SliderRow
            label="السطوع"
            value={settings.brightness}
            min={65}
            max={135}
            unit="%"
            onChange={(v) => update('brightness', v)}
          />
          <SliderRow
            label="التباين"
            value={settings.contrast}
            min={70}
            max={145}
            unit="%"
            onChange={(v) => update('contrast', v)}
          />
          <SliderRow
            label="التشبع اللوني"
            value={settings.saturation}
            min={0}
            max={160}
            unit="%"
            onChange={(v) => update('saturation', v)}
          />
          <SliderRow
            label="تعويض غمقان الحبر (Gamma)"
            value={Math.round(settings.gamma * 100)}
            min={75}
            max={135}
            unit="%"
            onChange={(v) => update('gamma', v / 100)}
          />
          <SliderRow
            label="حرارة اللون (دافئ / بارد)"
            value={settings.warmth}
            min={-25}
            max={25}
            unit=""
            onChange={(v) => update('warmth', v)}
          />

          <div className="flex flex-wrap gap-2 pt-1">
            <ToggleChip
              active={settings.denoise}
              onClick={() => update('denoise', !settings.denoise)}
              label="تنعيم تشويش JPEG"
            />
            <ToggleChip
              active={settings.grayscale}
              onClick={() => update('grayscale', !settings.grayscale)}
              label="أبيض وأسود"
            />
          </div>
        </div>

        {/* 5. Print Marks */}
        <div className="space-y-2 border-t border-wash-line pt-4">
          <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-wash-navy">
            <Scissors className="h-4 w-4 text-wash-sky" />
            <span>5. علامات المطبعة</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <ToggleChip
              active={settings.showCropMarks}
              onClick={() => update('showCropMarks', !settings.showCropMarks)}
              label="علامات القص"
            />
            <ToggleChip
              active={settings.showSafeZone}
              onClick={() => update('showSafeZone', !settings.showSafeZone)}
              label="منطقة الأمان"
            />
            <ToggleChip
              active={settings.showColorBar}
              onClick={() => update('showColorBar', !settings.showColorBar)}
              label="شريط ألوان CMYK"
            />
          </div>
        </div>
      </aside>
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block text-[11px] font-bold text-slate-700">
      <span className="flex items-center justify-between">
        <span>{label}</span>
        <span className="tabular-nums text-wash-deep">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-1.5 w-full accent-wash-deep cursor-pointer"
      />
    </label>
  );
}

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
        active
          ? 'border-wash-deep bg-wash-deep text-white'
          : 'border-wash-line bg-white text-slate-700 hover:border-wash-sky'
      }`}
    >
      {label}
    </button>
  );
}
