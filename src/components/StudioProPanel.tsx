import { useState, type ChangeEvent } from 'react';
import {
  Eye,
  EyeOff,
  FileCode2,
  FolderOpen,
  Grid,
  Layers,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  BRAND_COLOR_PALETTES,
  type CanvasZoom,
  type DesignData,
  type PrintSettings,
  type ProofMode,
  type StudioLayers,
} from '../types/card';
import { hexToCmyk } from '../utils/printPipeline';
import { downloadStandaloneLogoSvg } from '../utils/vectorExport';

interface StudioProPanelProps {
  data: DesignData;
  printSettings: PrintSettings;
  layers: StudioLayers;
  onUpdateField: <K extends keyof DesignData>(key: K, value: DesignData[K]) => void;
  onUpdatePrint: <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => void;
  onToggleLayer: (layer: keyof StudioLayers) => void;
  onSaveProject: () => void;
  onLoadProjectFile: (file: File) => void;
  onNotify: (msg: string) => void;
}

type ProTab = 'layers' | 'color' | 'assets';

function readImageAsCompressedDataUrl(file: File, maxDim: number, transparent: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذّر قراءة الملف'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('صيغة الصورة غير مدعومة'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(transparent ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

const LAYER_LABELS: Array<{ key: keyof StudioLayers; label: string }> = [
  { key: 'bgPhoto', label: 'صورة الخلفية' },
  { key: 'texture', label: 'خامة الورق' },
  { key: 'logo', label: 'الشعار' },
  { key: 'services', label: 'الخدمات والتفاصيل' },
  { key: 'qr', label: 'باركود واتساب QR' },
];

const PROOF_MODES: Array<{ id: ProofMode; label: string }> = [
  { id: 'rgb', label: 'RGB تصميم' },
  { id: 'cmyk_soft', label: 'CMYK مطبعة' },
  { id: 'grayscale', label: 'أبيض وأسود' },
  { id: 'ink_warning', label: 'فحص الحبر' },
];

const ZOOMS: CanvasZoom[] = [50, 75, 100, 125];

export function StudioProPanel({
  data,
  printSettings,
  layers,
  onUpdateField,
  onUpdatePrint,
  onToggleLayer,
  onSaveProject,
  onLoadProjectFile,
  onNotify,
}: StudioProPanelProps) {
  const [tab, setTab] = useState<ProTab>('layers');

  const primaryHex = data.primaryOverride || '#0b3a78';
  const accentHex = data.accentOverride || '#38bdf8';
  const primaryCmyk = hexToCmyk(primaryHex);
  const accentCmyk = hexToCmyk(accentHex);

  const handleUploadLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readImageAsCompressedDataUrl(file, 640, true);
      onUpdateField('customLogoUrl', url);
      onNotify('تم رفع شعار العميل وتطبيقه بنجاح.');
    } catch {
      onNotify('تعذّر قراءة ملف الشعار، جرب PNG أو SVG.');
    }
    e.target.value = '';
  };

  const handleUploadBg = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readImageAsCompressedDataUrl(file, 1600, false);
      onUpdateField('customBgUrl', url);
      onNotify('تم رفع صورة الخلفية المخصصة بنجاح.');
    } catch {
      onNotify('تعذّر قراءة صورة الخلفية.');
    }
    e.target.value = '';
  };

  const handleOpenProject = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLoadProjectFile(file);
    }
    e.target.value = '';
  };

  const handleExportLogoSvg = () => {
    const ok = downloadStandaloneLogoSvg(data, 'gold');
    if (ok) {
      onNotify('تم تنزيل الشعار بصيغة SVG. تقدر تفتحه في Illustrator وتعدّله.');
    } else {
      onNotify('اختار شعار أو ارفعه الأول قبل تنزيله بصيغة SVG.');
    }
  };

  return (
    <div className="rounded-2xl border border-wash-line bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-sm font-black text-wash-navy">
          استوديو التحرير المتقدم (AI / PS)
        </h2>
        <span className="font-mono text-[10px] font-bold text-slate-400">CMYK PRO</span>
      </div>

      {/* Sub-tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-wash-mist p-1">
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            tab === 'layers' ? 'bg-white text-wash-deep shadow-sm' : 'text-slate-600'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>الطبقات</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('color')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            tab === 'color' ? 'bg-white text-wash-deep shadow-sm' : 'text-slate-600'
          }`}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>الألوان</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('assets')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            tab === 'assets' ? 'bg-white text-wash-deep shadow-sm' : 'text-slate-600'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>الأصول</span>
        </button>
      </div>

      {tab === 'layers' && (
        <div className="mt-3 space-y-2">
          {LAYER_LABELS.map(({ key, label }) => {
            const visible = layers[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggleLayer(key)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  visible
                    ? 'border-wash-sky/40 bg-sky-50/70 text-wash-navy'
                    : 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                }`}
              >
                <span>{label}</span>
                {visible ? (
                  <Eye className="h-4 w-4 text-wash-deep" />
                ) : (
                  <EyeOff className="h-4 w-4 text-slate-400" />
                )}
              </button>
            );
          })}

          <div className="pt-2 space-y-1.5">
            <button
              type="button"
              onClick={() => onUpdatePrint('showRulers', !printSettings.showRulers)}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                printSettings.showRulers
                  ? 'border-emerald-500/60 bg-emerald-50 text-emerald-800'
                  : 'border-wash-line bg-white text-slate-600'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Grid className="h-3.5 w-3.5" />
                مساطر وشبكة التوازن (R)
              </span>
              <span>{printSettings.showRulers ? 'مفعّلة' : 'إظهار'}</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdatePrint('printSharpen', !printSettings.printSharpen)}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                printSettings.printSharpen
                  ? 'border-sky-500/60 bg-sky-50 text-wash-deep'
                  : 'border-wash-line bg-white text-slate-600'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                حدة خطوط الطباعة (Unsharp)
              </span>
              <span>{printSettings.printSharpen ? 'مفعّلة' : 'متوقفة'}</span>
            </button>
          </div>

          <div className="pt-1">
            <p className="mb-1.5 text-[11px] font-bold text-slate-500">مقياس العرض (Zoom)</p>
            <div className="grid grid-cols-4 gap-1">
              {ZOOMS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onUpdatePrint('canvasZoom', z)}
                  className={`rounded-lg border py-1 text-[11px] font-bold tabular-nums cursor-pointer ${
                    printSettings.canvasZoom === z
                      ? 'border-wash-deep bg-wash-deep text-white'
                      : 'border-wash-line bg-white text-slate-600'
                  }`}
                >
                  {z}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'color' && (
        <div className="mt-3 space-y-3">
          {/* Photoshop Soft-Proofing Modes */}
          <div>
            <p className="mb-1.5 text-[11px] font-bold text-slate-600">
              بروفة المطبعة الحية (Soft Proof)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {PROOF_MODES.map((m) => {
                const active = printSettings.proofMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onUpdatePrint('proofMode', m.id)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-wash-deep bg-wash-deep text-white'
                        : 'border-wash-line bg-white text-slate-600 hover:border-wash-sky'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {BRAND_COLOR_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                title={p.name}
                onClick={() => {
                  onUpdateField('primaryOverride', p.primary);
                  onUpdateField('accentOverride', p.accent);
                  onNotify(`تم تطبيق لوحة ألوان "${p.name}"`);
                }}
                className="flex flex-col items-center gap-1 rounded-lg border border-wash-line p-1.5 hover:border-wash-sky cursor-pointer"
              >
                <span className="flex h-5 w-full overflow-hidden rounded">
                  <span className="w-2/3" style={{ backgroundColor: p.primary }} />
                  <span className="w-1/3" style={{ backgroundColor: p.accent }} />
                </span>
                <span className="text-[9px] font-bold text-slate-600 truncate w-full text-center">
                  {p.name}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between rounded-lg border border-wash-line px-2.5 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
              <span>لون أساسي</span>
              <input
                type="color"
                value={primaryHex}
                onChange={(e) => onUpdateField('primaryOverride', e.target.value)}
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-wash-line px-2.5 py-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
              <span>لون مميز</span>
              <input
                type="color"
                value={accentHex}
                onChange={(e) => onUpdateField('accentOverride', e.target.value)}
                className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
          </div>

          {/* Live CMYK + Ink Coverage Prepress Readout */}
          <div
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[10px] text-slate-700"
            dir="ltr"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">PRI CMYK</span>
              <span className="tabular-nums">
                C{primaryCmyk.c} M{primaryCmyk.m} Y{primaryCmyk.y} K{primaryCmyk.k}
                <strong
                  className={`ml-1.5 ${
                    primaryCmyk.tac > 300 ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  ({primaryCmyk.tac}%)
                </strong>
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="font-bold">ACC CMYK</span>
              <span className="tabular-nums">
                C{accentCmyk.c} M{accentCmyk.m} Y{accentCmyk.y} K{accentCmyk.k}
                <strong
                  className={`ml-1.5 ${
                    accentCmyk.tac > 300 ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  ({accentCmyk.tac}%)
                </strong>
              </span>
            </div>
          </div>

          <div className="space-y-2 border-t border-wash-line pt-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
              <span>معايرة ضد بهتان الطباعة</span>
              <button
                type="button"
                onClick={() => {
                  onUpdatePrint('colorBrightness', 100);
                  onUpdatePrint('colorContrast', 104);
                  onUpdatePrint('colorSaturation', 106);
                }}
                className="inline-flex items-center gap-1 text-wash-deep hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                ضبط تلقائي
              </button>
            </div>
            <label className="block text-[11px] font-semibold text-slate-600">
              <span className="flex justify-between">
                <span>السطوع (Brightness)</span>
                <span className="tabular-nums">{printSettings.colorBrightness}%</span>
              </span>
              <input
                type="range"
                min={85}
                max={120}
                value={printSettings.colorBrightness}
                onChange={(e) => onUpdatePrint('colorBrightness', Number(e.target.value))}
                className="mt-0.5 w-full accent-wash-deep"
              />
            </label>
            <label className="block text-[11px] font-semibold text-slate-600">
              <span className="flex justify-between">
                <span>التباين (Contrast)</span>
                <span className="tabular-nums">{printSettings.colorContrast}%</span>
              </span>
              <input
                type="range"
                min={85}
                max={130}
                value={printSettings.colorContrast}
                onChange={(e) => onUpdatePrint('colorContrast', Number(e.target.value))}
                className="mt-0.5 w-full accent-wash-deep"
              />
            </label>
            <label className="block text-[11px] font-semibold text-slate-600">
              <span className="flex justify-between">
                <span>التشبع اللوني (Vibrance)</span>
                <span className="tabular-nums">{printSettings.colorSaturation}%</span>
              </span>
              <input
                type="range"
                min={70}
                max={140}
                value={printSettings.colorSaturation}
                onChange={(e) => onUpdatePrint('colorSaturation', Number(e.target.value))}
                className="mt-0.5 w-full accent-wash-deep"
              />
            </label>
          </div>
        </div>
      )}

      {tab === 'assets' && (
        <div className="mt-3 space-y-2.5">
          <div className="rounded-xl border border-dashed border-wash-sky/60 bg-sky-50/40 p-3 text-center">
            <label className="block cursor-pointer text-xs font-extrabold text-wash-deep">
              <span>رفع شعار خارجي (PNG / SVG / JPG)</span>
              <input
                type="file"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                onChange={handleUploadLogo}
                className="hidden"
              />
            </label>
            {data.customLogoUrl && (
              <div className="mt-2 flex items-center justify-center gap-2">
                <img
                  src={data.customLogoUrl}
                  alt=""
                  className="h-10 w-10 rounded-lg border bg-white object-contain p-1"
                />
                <button
                  type="button"
                  onClick={() => onUpdateField('customLogoUrl', '')}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                >
                  <X className="h-3 w-3" /> إزالة
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 text-center">
            <label className="block cursor-pointer text-xs font-extrabold text-slate-700">
              <span>رفع صورة خلفية أو إعلان مخصص</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadBg}
                className="hidden"
              />
            </label>
            {data.customBgUrl && (
              <div className="mt-2 flex items-center justify-center gap-2">
                <img
                  src={data.customBgUrl}
                  alt=""
                  className="h-10 w-16 rounded-lg border object-cover"
                />
                <button
                  type="button"
                  onClick={() => onUpdateField('customBgUrl', '')}
                  className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 cursor-pointer"
                >
                  <X className="h-3 w-3" /> إزالة
                </button>
              </div>
            )}
          </div>

          {/* Vector Logo SVG + Source Project Save/Open (.qbrand.json) */}
          <div className="space-y-1.5 border-t border-wash-line pt-2.5">
            <button
              type="button"
              onClick={handleExportLogoSvg}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-wash-deep bg-sky-50/70 px-3 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-sky-100 cursor-pointer"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>تنزيل الشعار بصيغة SVG (Illustrator)</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onSaveProject}
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-wash-line bg-white px-2 py-2 text-[11px] font-bold text-wash-navy hover:border-wash-sky cursor-pointer"
              >
                <Save className="h-3.5 w-3.5 text-emerald-600" />
                <span>حفظ المشروع</span>
              </button>
              <label className="inline-flex items-center justify-center gap-1 rounded-lg border border-wash-line bg-white px-2 py-2 text-[11px] font-bold text-wash-navy hover:border-wash-sky cursor-pointer">
                <FolderOpen className="h-3.5 w-3.5 text-wash-deep" />
                <span>فتح مشروع</span>
                <input
                  type="file"
                  accept="application/json,.json,.qbrand"
                  onChange={handleOpenProject}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <p className="text-[10px] font-semibold leading-relaxed text-slate-500">
            ملف المشروع (<code>.qbrand.json</code>) يحفظ كل الطبقات والألوان والمقاسات والشعار المخصص للفتح والتعديل لاحقاً في أي وقت مثل ملفات AI وPSD.
          </p>
        </div>
      )}
    </div>
  );
}
