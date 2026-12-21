import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BRAND_CATEGORIES,
  DEFAULT_DESIGN_DATA,
  POSTER_LAYOUTS,
  PRINT_TEXTURES,
  TEMPLATES,
  TYPOGRAPHY_SYSTEMS,
  getFontMeta,
  resolveLogoInitial,
  type BrandIdentity,
  type CardTemplateId,
  type DesignData,
  type PosterLayoutId,
} from '../types/card';
import { BrandLogoMark } from './BrandLogoMark';
import { TextureOverlay } from './TextureOverlay';

interface BrandLibraryModalProps {
  open: boolean;
  identities: BrandIdentity[];
  activeIdentityId: string | null;
  currentData: DesignData;
  currentTemplate: CardTemplateId;
  currentPosterLayout: PosterLayoutId;
  currentShowQr: boolean;
  onClose: () => void;
  onApply: (identity: BrandIdentity) => void;
  onSaveNew: (name: string, category: string) => void;
  onUpdateActive: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (imported: BrandIdentity[]) => void;
}

export function BrandLibraryModal({
  open,
  identities,
  activeIdentityId,
  currentData,
  currentTemplate,
  currentPosterLayout,
  currentShowQr,
  onClose,
  onApply,
  onSaveNew,
  onUpdateActive,
  onDuplicate,
  onDelete,
  onImport,
}: BrandLibraryModalProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<string>(BRAND_CATEGORIES[0]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const categories = ['الكل', ...BRAND_CATEGORIES];

  const filtered = identities.filter((item) => {
    const matchCategory =
      selectedCategory === 'الكل' || item.category === selectedCategory;
    const q = search.trim().toLowerCase();
    if (!q) return matchCategory;
    return (
      matchCategory &&
      (item.name.toLowerCase().includes(q) ||
        item.data.businessName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q))
    );
  });

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 3200);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newName.trim() || `${currentData.businessName} — هوية جديدة`;
    onSaveNew(label, newCategory);
    setNewName('');
    flash(`تم حفظ "${label}" في مكتبة الهويات.`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(identities, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'q-branding-identities-library.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    flash('تم تصدير مكتبة الهويات كملف JSON احتياطي.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('invalid');
      const normalized: BrandIdentity[] = parsed
        .filter((x) => x && typeof x.name === 'string' && x.data)
        .map((x, idx) => ({
          id: typeof x.id === 'string' ? x.id : `imported-${Date.now()}-${idx}`,
          name: x.name,
          category: typeof x.category === 'string' ? x.category : 'هوية مخصصة',
          data: { ...DEFAULT_DESIGN_DATA, ...x.data },
          template: x.template ?? currentTemplate,
          posterLayout: x.posterLayout ?? currentPosterLayout,
          showQr: typeof x.showQr === 'boolean' ? x.showQr : currentShowQr,
          updatedAt: Date.now(),
          isBuiltIn: false,
        }));
      if (normalized.length === 0) throw new Error('empty');
      onImport(normalized);
      flash(`تم استيراد ${normalized.length} هوية إلى المكتبة بنجاح.`);
    } catch {
      flash('ملف الاستيراد غير صالح. اختر ملف JSON مُصدّر من Q Branding tool.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-wash-navy/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-wash-line bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-wash-line bg-wash-foam px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-wash-deep text-white">
              <FolderOpen className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="library-modal-title"
                className="font-display text-lg font-black text-wash-navy"
              >
                مكتبة الهويات — <span dir="ltr">Q Branding tool</span>
              </h2>
              <p className="text-xs text-slate-600">
                احفظ هويات عملائك (الألوان، الخطوط، التايبوجرافي، البيانات، وتخطيط البوستر) وطبّق أي هوية بضغطة واحدة.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-wash-line bg-white px-3 py-1.5 text-xs font-bold text-wash-navy transition-colors hover:border-wash-sky cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>تصدير</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-wash-line bg-white px-3 py-1.5 text-xs font-bold text-wash-navy transition-colors hover:border-wash-sky cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>استيراد</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleImportFile(e)}
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق مكتبة الهويات"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-slate-600 transition-colors hover:border-wash-sky hover:text-wash-navy cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Save Current Identity Form */}
        <form
          onSubmit={handleCreate}
          className="border-b border-wash-line bg-sky-50/60 px-5 py-3.5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={`اسم الهوية الجديدة (مثال: ${currentData.businessName} — عرض رمضان)`}
              className="min-h-[40px] min-w-[220px] flex-1 rounded-lg border border-wash-line bg-white px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:outline-none"
            />
            <select
              aria-label="تصنيف الهوية"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="min-h-[40px] rounded-lg border border-wash-line bg-white px-3 text-xs font-bold text-wash-navy focus:border-wash-sky focus:outline-none"
            >
              {BRAND_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-wash-deep px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-wash-sky whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>حفظ الهوية الحالية</span>
            </button>
            {activeIdentityId && (
              <button
                type="button"
                onClick={() => {
                  onUpdateActive();
                  flash('تم تحديث بيانات الهوية النشطة بالتعديلات الحالية.');
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>تحديث الهوية النشطة</span>
              </button>
            )}
          </div>
          {feedback && (
            <p className="mt-2 text-xs font-bold text-emerald-700">{feedback}</p>
          )}
        </form>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-wash-line bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-wash-deep text-white'
                      : 'bg-wash-mist/70 text-slate-600 hover:bg-wash-mist hover:text-wash-navy'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث عن هوية..."
              className="min-h-[36px] w-full rounded-lg border border-wash-line bg-wash-foam/60 pr-9 pl-3 text-xs font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Grid of Saved Brand Identities */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-wash-line bg-white p-10 text-center text-sm font-bold text-slate-500">
              لا توجد هويات مطابقة للبحث. احفظ التصميم الحالي لبناء هوية جديدة.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-2">
              {filtered.map((item) => {
                const tpl = TEMPLATES.find((t) => t.id === item.template) ?? TEMPLATES[0];
                const sys =
                  TYPOGRAPHY_SYSTEMS.find((s) => s.id === item.data.typographySystem) ??
                  TYPOGRAPHY_SYSTEMS[0];
                const font = getFontMeta(item.data.brandFont);
                const layout =
                  POSTER_LAYOUTS.find((l) => l.id === item.posterLayout) ??
                  POSTER_LAYOUTS[0];
                const tex =
                  PRINT_TEXTURES.find((t) => t.id === item.data.texture) ??
                  PRINT_TEXTURES[0];
                const isActive = item.id === activeIdentityId;

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-shadow hover:shadow-md ${
                      isActive ? 'border-wash-deep ring-2 ring-wash-sky/30' : 'border-wash-line'
                    }`}
                  >
                    {/* Visual identity swatch banner */}
                    <div
                      className="relative flex items-center justify-between gap-3 overflow-hidden px-4 py-4"
                      style={{
                        background:
                          tpl.id === 'clean'
                            ? 'linear-gradient(135deg, #f8fafc 0%, #e0f2fe 100%)'
                            : tpl.id === 'espresso_cream'
                            ? 'linear-gradient(135deg, #2c1a12 0%, #4b2d1f 75%, #e85d26 150%)'
                            : tpl.id === 'teal_clinic'
                            ? 'linear-gradient(135deg, #164a58 0%, #1e6071 78%, #c9a24b 160%)'
                            : tpl.id === 'charcoal_aqua'
                            ? 'linear-gradient(135deg, #1b2023 0%, #263238 75%, #3ec5e5 155%)'
                            : tpl.id === 'obsidian_gold'
                            ? 'linear-gradient(135deg, #111214 0%, #222328 72%, #d4af37 155%)'
                            : tpl.id === 'emerald_ivory'
                            ? 'linear-gradient(135deg, #0d3b2e 0%, #145945 78%, #c6a15b 165%)'
                            : tpl.id === 'terracotta_sand'
                            ? 'linear-gradient(135deg, #8c331c 0%, #b84a2d 70%, #f7efe5 160%)'
                            : tpl.id === 'crimson_graphite'
                            ? 'linear-gradient(135deg, #1c1e22 0%, #2c2f36 68%, #c81e2b 150%)'
                            : `linear-gradient(135deg, ${tpl.swatchPrimary} 0%, ${tpl.swatchSecondary} 100%)`,
                      }}
                    >
                      <TextureOverlay texture={item.data.texture} isDark={tpl.id !== 'clean'} />
                      <div className="relative z-10 flex min-w-0 items-center gap-3">
                        {item.data.logoMark !== 'none' && (
                          <BrandLogoMark
                            mark={item.data.logoMark}
                            initial={resolveLogoInitial(item.data)}
                            tone={
                              tpl.id === 'navy' ||
                              tpl.id === 'espresso_cream' ||
                              tpl.id === 'obsidian_gold' ||
                              tpl.id === 'emerald_ivory' ||
                              tpl.id === 'terracotta_sand'
                                ? 'gold'
                                : tpl.id === 'clean'
                                ? 'dark'
                                : 'light'
                            }
                            sizeClass="h-10 w-10"
                          />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`truncate text-2xl font-bold leading-tight ${
                              tpl.id === 'clean' ? 'text-wash-navy' : 'text-white'
                            }`}
                            style={{ fontFamily: font.cssFamily }}
                          >
                            {item.data.businessName}
                          </p>
                          <p
                            className={`mt-1 text-[11px] font-bold ${
                              tpl.id === 'clean' ? 'text-slate-600' : 'text-white/85'
                            }`}
                          >
                            {sys.name} · {tpl.name}
                          </p>
                        </div>
                      </div>
                      <div className="relative z-10 flex shrink-0 items-center gap-1" aria-hidden="true">
                        <span
                          className="h-5 w-5 rounded-full border border-white/70 shadow-sm"
                          style={{ backgroundColor: tpl.swatchPrimary }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-white/70 shadow-sm"
                          style={{ backgroundColor: tpl.swatchSecondary }}
                        />
                        <span
                          className="h-5 w-5 rounded-full border border-white/70 shadow-sm"
                          style={{ backgroundColor: tpl.swatchAccent }}
                        />
                      </div>
                    </div>

                    {/* Details + actions */}
                    <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-black text-wash-navy">
                            {item.name}
                          </h3>
                          <span className="shrink-0 rounded-md bg-wash-mist px-2 py-0.5 text-[10px] font-bold text-wash-deep">
                            {item.category}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600">
                          البوستر: {layout.name} · الخط: {font.label} · الخامة: {tex.name}
                          {item.data.phone ? ` · ` : ''}
                          {item.data.phone && (
                            <span dir="ltr" className="font-bold tabular-nums">
                              {item.data.phone}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-wash-line pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            onApply(item);
                            flash(`تم تطبيق هوية "${item.name}".`);
                          }}
                          className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-wash-deep text-white hover:bg-wash-sky'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{isActive ? 'الهوية النشطة' : 'تطبيق الهوية'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onDuplicate(item.id);
                            flash('تم نسخ الهوية لإضافة نسخة قابلة للتعديل.');
                          }}
                          aria-label="نسخ الهوية"
                          title="نسخ الهوية"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-slate-600 transition-colors hover:border-wash-sky hover:text-wash-deep cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>

                        {identities.length > 1 && (
                          confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDelete(item.id);
                                setConfirmDeleteId(null);
                                flash('تم حذف الهوية من المكتبة.');
                              }}
                              className="inline-flex h-9 items-center rounded-lg bg-rose-600 px-2.5 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              تأكيد
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label="حذف الهوية"
                              title="حذف الهوية"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-wash-line bg-white text-slate-500 transition-colors hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
