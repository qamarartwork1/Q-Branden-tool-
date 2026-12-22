import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Upload } from 'lucide-react';
import { STUDIO_IMAGES } from '../types/card';
import { DEFAULT_PRINT_LAB_SETTINGS, PRINT_LAB_PRESETS, computePrintLabSpec, exportPrintLabPdf, renderPrintLabCanvas, type PrintLabSettings } from '../utils/printLabEngine';

interface PrintLabWorkspaceProps {
  incomingPosterUrl: string | null;
  incomingPosterLabel?: string;
  onRequestCurrentPoster: () => Promise<void>;
  businessName: string;
  onNotify: (msg: string) => void;
}
export function PrintLabWorkspace({ incomingPosterUrl, incomingPosterLabel, onRequestCurrentPoster, businessName, onNotify }: PrintLabWorkspaceProps) {
  const [settings, setSettings] = useState<PrintLabSettings>(DEFAULT_PRINT_LAB_SETTINGS);
  const [sourceUrl, setSourceUrl] = useState(incomingPosterUrl || STUDIO_IMAGES.posterSplashHero);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceName, setSourceName] = useState(incomingPosterLabel || 'بوستر المرجع');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => { if (incomingPosterUrl) { setSourceUrl(incomingPosterUrl); setSourceName(incomingPosterLabel || 'البوستر المرسل من الاستوديو'); } }, [incomingPosterUrl, incomingPosterLabel]);
  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false; setLoading(true);
    const image = new Image(); image.crossOrigin = 'anonymous';
    image.onload = () => { if (!cancelled) { setSourceImg(image); setLoading(false); } };
    image.onerror = () => { if (!cancelled) { setSourceImg(null); setLoading(false); onNotify('مش قادر أقرأ الصورة. جرّب ترفع ملف PNG أو JPG.'); } };
    image.src = sourceUrl; return () => { cancelled = true; };
  }, [sourceUrl, onNotify]);
  const spec = useMemo(() => computePrintLabSpec(settings, sourceImg?.naturalWidth || 0, sourceImg?.naturalHeight || 0), [settings, sourceImg]);
  useEffect(() => {
    if (!sourceImg) { setPreview(null); return; }
    const timer = window.setTimeout(() => setPreview(renderPrintLabCanvas(sourceImg, settings, { previewMaxEdge: 1000 }).canvas.toDataURL('image/jpeg', 0.92)), 60);
    return () => window.clearTimeout(timer);
  }, [sourceImg, settings]);
  const chooseImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { onNotify('يرجى اختيار ملف صورة.'); return; }
    const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') { setSourceUrl(reader.result); setSourceName(file.name); } }; reader.readAsDataURL(file);
  };
  const noUpscaleMaxSize = sourceImg ? {
    widthMm: Math.floor(sourceImg.naturalWidth * 25.4 / 300),
    heightMm: Math.floor(sourceImg.naturalHeight * 25.4 / 300),
  } : null;
  const enlargeWarning = !!sourceImg && spec.upscaleRatio > 1.5;
  const exportPdf = async () => {
    if (!sourceImg) return;
    setBusy(true);
    try { const result = await exportPrintLabPdf(sourceImg, settings, businessName || 'Q-Branding'); onNotify(`PDF جاهز · ${result.width}×${result.height} px · ${result.dpi} DPI · FOGRA39`); }
    catch (error) { console.error(error); onNotify('حصلت مشكلة في تجهيز PDF. ما نزّلتش ملف ناقص.'); }
    finally { setBusy(false); }
  };
  return <div className="mt-6 grid items-start gap-6 lg:grid-cols-12" dir="rtl">
    <section className="space-y-4 lg:col-span-8">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-wash-line bg-white p-4">
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-wash-deep px-4 text-sm font-bold text-white hover:bg-wash-sky"><Upload className="h-4 w-4" />اختار صورة<input type="file" accept="image/*" className="sr-only" onChange={(e) => chooseImage(e.target.files?.[0])} /></label>
        <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { await onRequestCurrentPoster(); } finally { setBusy(false); } }} className="min-h-11 rounded-lg border border-wash-line px-4 text-sm font-bold text-wash-navy disabled:opacity-50">استخدم التصميم الحالي</button>
        <span className="text-xs text-slate-600">{sourceName}</span>
      </div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-wash-line bg-white p-3 text-xs text-slate-700">
        <span>المقاس النهائي: <strong><bdi dir="ltr">{spec.trimWidthMm} × {spec.trimHeightMm} مم</bdi></strong></span><span>الاتجاه: <strong>{spec.orientation === 'landscape' ? 'أفقي تلقائي' : 'عمودي تلقائي'}</strong></span><span>الناتج: <strong><bdi dir="ltr">{spec.effectiveDpi} DPI</bdi></strong></span><span>دقة المصدر عند المقاس: <strong><bdi dir="ltr">{spec.sourceEffectiveDpi} DPI</bdi></strong></span><span>{spec.upscaleRatio > 1 ? 'التكبير' : spec.upscaleRatio < 1 ? 'التصغير' : 'المقاس'}: <strong><bdi dir="ltr">×{spec.upscaleRatio.toFixed(2)}</bdi></strong></span>
      </div>
      {enlargeWarning && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-950">هذا المقاس يحتاج تكبير <bdi dir="ltr">×{spec.upscaleRatio.toFixed(2)}</bdi>. دقة الأصل عليه <bdi dir="ltr">{spec.sourceEffectiveDpi} DPI</bdi>. {noUpscaleMaxSize && <>أقصى مقاس يديك <bdi dir="ltr">300 DPI</bdi> من غير تكبير هو <bdi dir="ltr">{noUpscaleMaxSize.widthMm}×{noUpscaleMaxSize.heightMm} مم</bdi>.</>}</div>}
      <div className="flex min-h-80 items-center justify-center rounded-2xl bg-slate-900 p-4">
        {loading ? <Loader2 className="h-8 w-8 animate-spin text-white" /> : preview ? <img src={preview} alt="معاينة الطباعة مع الحفاظ على التناسب والحواف الكحلية" className="max-h-[600px] max-w-full rounded shadow-xl" /> : <p className="text-sm text-slate-300">اختار صورة لمعاينة الملف</p>}
      </div>
      <div className="rounded-xl border border-wash-line bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-wash-navy">PDF جاهز للطباعة</h3><p className="mt-1 text-xs text-slate-600">300 DPI · نزف 3 مم · FOGRA39 CMYK · ضغط Flate بلا فقدان</p></div><button type="button" disabled={!sourceImg || busy || loading} onClick={() => void exportPdf()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-wash-deep px-5 text-sm font-bold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}تنزيل PDF</button></div>
      </div>
    </section>
    <aside className="rounded-2xl border border-wash-line bg-white p-5 lg:col-span-4"><h2 className="mb-3 text-sm font-extrabold text-wash-navy">اختار مقاس الطباعة</h2><div className="grid grid-cols-1 gap-2">{PRINT_LAB_PRESETS.map((size) => <button key={size.id} type="button" aria-pressed={settings.sizePresetId === size.id} onClick={() => setSettings({ sizePresetId: size.id })} className={`min-h-12 rounded-lg border px-3 text-right text-sm font-bold ${settings.sizePresetId === size.id ? 'border-wash-deep bg-sky-50 text-wash-navy' : 'border-wash-line text-slate-700 hover:border-wash-sky'}`}>{size.label} · <bdi dir="ltr">{size.widthMm} × {size.heightMm} مم</bdi></button>)}</div><p className="mt-4 text-xs leading-5 text-slate-600">الاتجاه بيتحدد تلقائيًا حسب الصورة. التصميم بيظهر كامل من غير قص أو تمديد، والمساحة الفاضية بتتملي بالكحلي.</p></aside>
  </div>;
}
