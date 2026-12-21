/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Download,
  FileCode2,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Printer,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  CALLIGRAPHY_FONTS,
  CARD_FINISHES,
  CARD_SIZE_PRESETS,
  DEFAULT_DESIGN_DATA,
  DEFAULT_PRINT_SETTINGS,
  DEFAULT_STUDIO_LAYERS,
  LOGO_MARKS,
  LOGO_PLACEMENTS,
  POSTER_LAYOUTS,
  PRINT_TEXTURES,
  SIGNAGE_LAYOUTS,
  SIGNAGE_PRESETS,
  TEMPLATES,
  TYPOGRAPHY_SYSTEMS,
  computeCardPrintSpec,
  computePosterPrintSpec,
  computePreflightChecks,
  computeSignagePrintSpec,
  loadBrandIdentities,
  loadDesignData,
  loadPrintSettings,
  resolveLogoInitial,
  saveBrandIdentities,
  saveDesignData,
  savePrintSettings,
  type BrandIdentity,
  type CardFinishId,
  type CalligraphyFontId,
  type CardSideView,
  type CardSizePresetId,
  type CardTemplateId,
  type DesignData,
  type LogoMarkId,
  type LogoPlacementId,
  type LogoScale,
  type PosterFormat,
  type PosterLayoutId,
  type PrintDpi,
  type PrintSettings,
  type SignageLayoutId,
  type SignagePresetId,
  type StudioLayers,
  type StudioMode,
  type TextureId,
  type TitleScale,
  type TypographySystemId,
} from './types/card';
import {
  BusinessCardBack,
  BusinessCardFront,
} from './components/BusinessCardPreview';
import { PosterPreview } from './components/PosterPreview';
import { BrandLogoMark } from './components/BrandLogoMark';
import { TextureOverlay } from './components/TextureOverlay';
import { TEXTURE_IMAGE_MAP } from './utils/textureAssets';
import { BusinessCardModal } from './components/BusinessCardFrame';
import { BrandLibraryModal } from './components/BrandLibraryModal';
import {
  PrintPreviewModal,
  type ReadyPrintPage,
} from './components/PrintPreviewModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SignagePreview } from './components/SignagePreview';
import { StudioArtboardFrame } from './components/StudioArtboardFrame';
import { StudioProPanel } from './components/StudioProPanel';
import { DesignBrainPanel } from './components/DesignBrainPanel';
import { type DesignConcept, type ExportRoute } from './utils/designBrain';
import { PrintLabWorkspace } from './components/PrintLabWorkspace';
import {
  buildCardA4SheetDataUrl,
  buildPosterPrintDataUrl,
  buildSingleCardPrintDataUrl,
  downloadBusinessCardBack,
  downloadBusinessCardFront,
  downloadCardA4Sheet,
  downloadCardBothPreview,
  downloadPoster,
  downloadPosterPdf,
  renderCardA4SheetCanvas,
  renderCardBackCanvas,
  renderCardFrontCanvas,
  renderPosterCanvas,
} from './utils/exportCanvas';
import {
  buildSignagePrintDataUrl,
  downloadSignagePdf,
  downloadSignagePng,
  renderSignageCanvas,
} from './utils/signageExport';
import {
  buildExactPrintPdfBlob,
  pngDataUrlToJpegPage,
  triggerBlobDownload,
} from './utils/pdfExport';
import { downloadPrintArtboardSvg } from './utils/vectorExport';

export default function App() {
  const [data, setData] = useState<DesignData>(loadDesignData);
  const [printSettings, setPrintSettings] = useState<PrintSettings>(loadPrintSettings);
  const [mode, setMode] = useState<StudioMode>('card');
  const [template, setTemplate] = useState<CardTemplateId>('photo_dark');
  const [cardView, setCardView] = useState<CardSideView>('both');
  const [posterFormat, setPosterFormat] = useState<PosterFormat>('a5');
  const [posterLayout, setPosterLayout] = useState<PosterLayoutId>('splash_icons');
  const [signageLayout, setSignageLayout] = useState<SignageLayoutId>('storefront_bold');
  const [layers, setLayers] = useState<StudioLayers>(DEFAULT_STUDIO_LAYERS);
  const [showQr, setShowQr] = useState(true);
  const [compareOpen, setCompareOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [identities, setIdentities] = useState<BrandIdentity[]>(loadBrandIdentities);
  const [activeIdentityId, setActiveIdentityId] = useState<string | null>(() => {
    const initial = loadBrandIdentities();
    return initial[0]?.id ?? null;
  });
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printLabUrl, setPrintLabUrl] = useState<string | null>(null);
  const [printLabLabel, setPrintLabLabel] = useState<string>('');
  const [notice, setNotice] = useState('');
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printModalTitle, setPrintModalTitle] = useState('جاهز للطباعة');
  const [printModalError, setPrintModalError] = useState('');
  const [printPages, setPrintPages] = useState<ReadyPrintPage[]>([]);
  const [printPdfName, setPrintPdfName] = useState('q-branding-print.pdf');

  useEffect(() => {
    saveDesignData(data);
  }, [data]);

  useEffect(() => {
    savePrintSettings(printSettings);
  }, [printSettings]);

  useEffect(() => {
    saveBrandIdentities(identities);
  }, [identities]);

  useEffect(() => {
    if (printModalOpen && printPages.length > 0) {
      document.body.classList.add('has-direct-print');
    } else {
      document.body.classList.remove('has-direct-print');
    }
    return () => {
      document.body.classList.remove('has-direct-print');
    };
  }, [printModalOpen, printPages.length]);

  const cardSpec = useMemo(() => computeCardPrintSpec(printSettings), [printSettings]);
  const sheetCount = printSettings.cardPreset === 'eg_90x60' ? 8 : 10;
  const posterSpec = useMemo(
    () => computePosterPrintSpec(posterFormat, printSettings.posterDpi),
    [posterFormat, printSettings.posterDpi]
  );
  const signageSpec = useMemo(() => computeSignagePrintSpec(printSettings), [printSettings]);
  const handleToggleLayer = (layer: keyof StudioLayers) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };
  const preflightChecks = useMemo(
    () => computePreflightChecks(data, printSettings, showQr, mode),
    [data, printSettings, showQr, mode]
  );
  const preflightPassed = preflightChecks.filter((c) => c.ok).length;
  const allPreflightOk = preflightPassed === preflightChecks.length;

  const handleApplyPrintHousePreset = () => {
    setPrintSettings((prev) => ({
      ...prev,
      cardDpi: 600,
      includeBleed3mm: true,
      showCropMarks: true,
      posterDpi: 300,
      showColorBar: true,
      useBleedGutter: true,
    }));
    setShowQr(true);
    flashNotice('تم تفعيل مواصفات المطابع الكبيرة الكاملة (600 DPI · Bleed · CMYK · فواصل قص).');
  };

  const flashNotice = (text: string) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 3800);
  };

  // Non-destructive Undo / Redo History Engine (Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y)
  type StudioSnapshot = {
    data: DesignData;
    printSettings: PrintSettings;
    template: CardTemplateId;
    layers: StudioLayers;
  };
  const historyRef = useRef<{ past: StudioSnapshot[]; future: StudioSnapshot[] }>({
    past: [],
    future: [],
  });
  const lastPushAtRef = useRef<number>(0);
  const [historyMeta, setHistoryMeta] = useState<{ canUndo: boolean; canRedo: boolean; steps: number }>({
    canUndo: false,
    canRedo: false,
    steps: 0,
  });

  const syncHistoryMeta = () => {
    setHistoryMeta({
      canUndo: historyRef.current.past.length > 0,
      canRedo: historyRef.current.future.length > 0,
      steps: historyRef.current.past.length,
    });
  };

  const pushHistory = (force = false) => {
    const now = Date.now();
    if (!force && now - lastPushAtRef.current < 450) return;
    lastPushAtRef.current = now;
    const snap: StudioSnapshot = {
      data,
      printSettings,
      template,
      layers,
    };
    const nextPast = [...historyRef.current.past.slice(-39), snap];
    historyRef.current = { past: nextPast, future: [] };
    syncHistoryMeta();
  };

  const handleUndo = () => {
    const past = historyRef.current.past;
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    const current: StudioSnapshot = { data, printSettings, template, layers };
    historyRef.current = {
      past: past.slice(0, -1),
      future: [current, ...historyRef.current.future.slice(0, 39)],
    };
    setData(prev.data);
    setPrintSettings(prev.printSettings);
    setTemplate(prev.template);
    setLayers(prev.layers);
    syncHistoryMeta();
    flashNotice('تم التراجع عن آخر تعديل (Ctrl+Z).');
  };

  const handleRedo = () => {
    const future = historyRef.current.future;
    if (future.length === 0) return;
    const next = future[0];
    const current: StudioSnapshot = { data, printSettings, template, layers };
    historyRef.current = {
      past: [...historyRef.current.past.slice(-39), current],
      future: future.slice(1),
    };
    setData(next.data);
    setPrintSettings(next.printSettings);
    setTemplate(next.template);
    setLayers(next.layers);
    syncHistoryMeta();
    flashNotice('تم إعادة التعديل (Ctrl+Y).');
  };

  const handleSaveProject = () => {
    const payload = {
      version: 2,
      app: 'Q Branding tool',
      savedAt: new Date().toISOString(),
      mode,
      template,
      posterFormat,
      posterLayout,
      signageLayout,
      showQr,
      layers,
      printSettings,
      data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerBlobDownload(blob, `Q-Branding-project-${Date.now()}.qbrand.json`);
    flashNotice('تم حفظ ملف المشروع القابل للتعديل (.qbrand.json) بنجاح.');
  };

  const handleLoadProjectFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed || typeof parsed !== 'object' || !parsed.data) {
          flashNotice('ملف المشروع غير صالح.');
          return;
        }
        pushHistory(true);
        setData({ ...DEFAULT_DESIGN_DATA, ...parsed.data });
        if (parsed.printSettings) {
          setPrintSettings({ ...DEFAULT_PRINT_SETTINGS, ...parsed.printSettings });
        }
        if (parsed.layers) {
          setLayers({ ...DEFAULT_STUDIO_LAYERS, ...parsed.layers });
        }
        if (parsed.template) setTemplate(parsed.template);
        if (parsed.mode) setMode(parsed.mode);
        if (parsed.posterFormat) setPosterFormat(parsed.posterFormat);
        if (parsed.posterLayout) setPosterLayout(parsed.posterLayout);
        if (parsed.signageLayout) setSignageLayout(parsed.signageLayout);
        if (typeof parsed.showQr === 'boolean') setShowQr(parsed.showQr);
        flashNotice('تم فتح المشروع واستعادة جميع الطبقات والإعدادات بنجاح.');
      } catch {
        flashNotice('تعذّر قراءة ملف المشروع، تأكد أنه بصيغة .qbrand.json.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportIllustratorSvg = async () => {
    setDownloading(true);
    try {
      if (mode === 'signage') {
        const res = await renderSignageCanvas(
          data,
          template,
          signageLayout,
          printSettings,
          layers,
          showQr
        );
        downloadPrintArtboardSvg({
          canvas: res.canvas,
          widthMm: res.widthMm,
          heightMm: res.heightMm,
          bleedMm: res.bleedMm,
          title: `${data.businessName} — Signage ${signageSpec.widthCm}x${signageSpec.heightCm}cm`,
          filename: `Q-Branding-signage-${signageSpec.widthCm}x${signageSpec.heightCm}cm.svg`,
        });
      } else if (mode === 'poster') {
        const res = await renderPosterCanvas(
          data,
          template,
          posterFormat,
          posterLayout,
          showQr,
          printSettings.posterDpi,
          printSettings
        );
        downloadPrintArtboardSvg({
          canvas: res.canvas,
          widthMm: posterSpec.widthMm,
          heightMm: posterSpec.heightMm,
          bleedMm: 0,
          title: `${data.businessName} — Poster ${posterFormat.toUpperCase()}`,
          filename: `Q-Branding-poster-${posterLayout}-${posterFormat}.svg`,
        });
      } else {
        const side = cardView === 'back' ? 'back' : 'front';
        const res =
          side === 'back'
            ? await renderCardBackCanvas(data, template, showQr, printSettings)
            : await renderCardFrontCanvas(data, template, printSettings);
        downloadPrintArtboardSvg({
          canvas: res.canvas,
          widthMm: cardSpec.totalWidthMm,
          heightMm: cardSpec.totalHeightMm,
          bleedMm: cardSpec.bleedMm,
          title: `${data.businessName} — Card ${side}`,
          filename: `Q-Branding-card-${side}.svg`,
        });
      }
      flashNotice('تم تصدير ملف SVG بطبقات Illustrator ومقاس مليمتر حقيقي 1:1.');
    } catch {
      flashNotice('تعذّر تصدير ملف SVG حالياً.');
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isInput) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isInput) return;
        e.preventDefault();
        handleRedo();
        return;
      }
      if (isInput || e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === 'r') {
        setPrintSettings((prev) => ({ ...prev, showRulers: !prev.showRulers }));
      } else if (key === 'g') {
        setPrintSettings((prev) => ({
          ...prev,
          proofMode: prev.proofMode === 'cmyk_soft' ? 'rgb' : 'cmyk_soft',
        }));
      } else if (key === '=' || key === '+') {
        setPrintSettings((prev) => ({
          ...prev,
          canvasZoom: prev.canvasZoom < 75 ? 75 : prev.canvasZoom < 100 ? 100 : 125,
        }));
      } else if (key === '-') {
        setPrintSettings((prev) => ({
          ...prev,
          canvasZoom: prev.canvasZoom > 100 ? 100 : prev.canvasZoom > 75 ? 75 : 50,
        }));
      } else if (key === '0') {
        setPrintSettings((prev) => ({ ...prev, canvasZoom: 100 }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const updateField = <K extends keyof DesignData>(key: K, value: DesignData[K]) => {
    pushHistory(false);
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const updatePrint = <K extends keyof PrintSettings>(key: K, value: PrintSettings[K]) => {
    pushHistory(false);
    setPrintSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectTypographySystem = (sysId: TypographySystemId) => {
    const meta = TYPOGRAPHY_SYSTEMS.find((s) => s.id === sysId);
    setData((prev) => ({
      ...prev,
      typographySystem: sysId,
      brandFont: meta ? meta.defaultFont : prev.brandFont,
    }));
  };

  const handleReset = () => {
    setData(DEFAULT_DESIGN_DATA);
    setPrintSettings(DEFAULT_PRINT_SETTINGS);
    flashNotice('تمت استعادة البيانات وإعدادات الطباعة الافتراضية.');
  };

  const handleApplyIdentity = (identity: BrandIdentity) => {
    setData({ ...DEFAULT_DESIGN_DATA, ...identity.data });
    setTemplate(identity.template);
    setPosterLayout(identity.posterLayout);
    setShowQr(identity.showQr);
    setActiveIdentityId(identity.id);
    flashNotice(`تم تطبيق هوية "${identity.name}"`);
  };

  const handleSaveNewIdentity = (name: string, category: string) => {
    const newItem: BrandIdentity = {
      id: `brand-${Date.now()}`,
      name,
      category,
      data: { ...data },
      template,
      posterLayout,
      showQr,
      updatedAt: Date.now(),
      isBuiltIn: false,
    };
    setIdentities((prev) => [newItem, ...prev]);
    setActiveIdentityId(newItem.id);
  };

  const handleUpdateActiveIdentity = () => {
    if (!activeIdentityId) return;
    setIdentities((prev) =>
      prev.map((item) =>
        item.id === activeIdentityId
          ? {
              ...item,
              data: { ...data },
              template,
              posterLayout,
              showQr,
              updatedAt: Date.now(),
            }
          : item
      )
    );
  };

  const handleDuplicateIdentity = (id: string) => {
    const target = identities.find((i) => i.id === id);
    if (!target) return;
    const copy: BrandIdentity = {
      ...target,
      id: `brand-${Date.now()}`,
      name: `${target.name} (نسخة)`,
      data: { ...target.data },
      updatedAt: Date.now(),
      isBuiltIn: false,
    };
    setIdentities((prev) => [copy, ...prev]);
    setActiveIdentityId(copy.id);
  };

  const handleDeleteIdentity = (id: string) => {
    setIdentities((prev) => {
      const next = prev.filter((i) => i.id !== id);
      if (activeIdentityId === id) {
        setActiveIdentityId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleImportIdentities = (imported: BrandIdentity[]) => {
    setIdentities((prev) => [...imported, ...prev]);
    if (imported[0]) {
      setActiveIdentityId(imported[0].id);
    }
  };

  const handleDownloadFront = async () => {
    setDownloading(true);
    try {
      const res = await downloadBusinessCardFront(data, template, printSettings);
      flashNotice(
        `تم تحميل الوجه الأمامي (${res.width}×${res.height} بكسل · ${res.dpi} DPI · ${res.sizeKB} KB)`
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadBack = async () => {
    setDownloading(true);
    try {
      const res = await downloadBusinessCardBack(data, template, showQr, printSettings);
      flashNotice(
        `تم تحميل الوجه الخلفي (${res.width}×${res.height} بكسل · ${res.dpi} DPI · ${res.sizeKB} KB)`
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadBothPreview = async () => {
    setDownloading(true);
    try {
      const res = await downloadCardBothPreview(data, template, showQr, printSettings);
      flashNotice(
        `تم تحميل صورة معاينة الكرتين معاً (${res.width}×${res.height} بكسل · ${res.sizeKB} KB)`
      );
    } catch {
      flashNotice('حدث خطأ أثناء تجهيز صورة معاينة الكرتين.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPoster = async () => {
    setDownloading(true);
    try {
      const res = await downloadPoster(
        data,
        template,
        posterFormat,
        posterLayout,
        showQr,
        printSettings.posterDpi,
        printSettings
      );
      flashNotice(
        `تم تحميل البوستر PNG (${res.width}×${res.height} بكسل · ${res.dpi} DPI · ${res.sizeKB} KB)`
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPosterPdf = async () => {
    setDownloading(true);
    try {
      const res = await downloadPosterPdf(
        data,
        template,
        posterFormat,
        posterLayout,
        showQr,
        printSettings.posterDpi,
        printSettings
      );
      flashNotice(
        `تم تصدير البوستر PDF للمطبعة (${res.widthMm}×${res.heightMm} مم · ${res.dpi} DPI · جودة 0.99)`
      );
    } catch {
      flashNotice('تعذّر تصدير البوستر PDF حالياً.');
    } finally {
      setDownloading(false);
    }
  };

  const handleSendPosterToPrintLab = async () => {
    setDownloading(true);
    try {
      const { canvas } = await renderPosterCanvas(
        data,
        template,
        posterFormat,
        posterLayout,
        showQr && layers.qr,
        printSettings.posterDpi,
        printSettings
      );
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      setPrintLabUrl(dataUrl);
      setPrintLabLabel(`${data.businessName} — ${posterFormat.toUpperCase()} (${canvas.width}×${canvas.height} px)`);
      setMode('print_lab');
      flashNotice('تم إرسال البوستر إلى معمل الدقة وتجهيز الطباعة!');
    } catch {
      flashNotice('تعذّر إرسال البوستر إلى المعمل حالياً.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadA4Sheet = async (side: 'front' | 'back') => {
    setDownloading(true);
    try {
      const res = await downloadCardA4Sheet(data, template, side, showQr, printSettings);
      const sideText = side === 'front' ? 'الأمامي' : 'الخلفي';
      const count = printSettings.cardPreset === 'eg_90x60' ? 8 : 10;
      flashNotice(
        `تم تحميل ورقة A4 (${count} كروت - ${sideText}) بدقة ${res.dpi} DPI (${res.sizeKB} KB)`
      );
    } catch {
      flashNotice('حدث خطأ أثناء تجهيز ورقة A4 للتحميل.');
    } finally {
      setDownloading(false);
    }
  };

  const triggerMainWindowPrint = () => {
    document.body.classList.add('has-direct-print');
    window.setTimeout(async () => {
      const rootImgs = Array.from(
        document.querySelectorAll<HTMLImageElement>('.direct-print-root img')
      );
      await Promise.all(
        rootImgs.map(async (img) => {
          if (!img.complete) {
            await new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            });
          }
          if (typeof img.decode === 'function') {
            try {
              await img.decode();
            } catch {
              // Proceed
            }
          }
        })
      );
      window.setTimeout(() => {
        try {
          window.print();
        } catch {
          // If sandboxed iframe blocks print dialog, modal PDF download stays ready
        }
      }, 120);
    }, 80);
  };

  const handleDirectPrintCards = async (kind: 'sheet' | 'single') => {
    const sides: Array<'front' | 'back'> =
      cardView === 'both' ? ['front', 'back'] : [cardView];

    const label =
      kind === 'sheet'
        ? sides.length === 2
          ? `ورقة طباعة ${sheetCount} كروت — وجه وظهر (A4)`
          : `ورقة طباعة ${sheetCount} كروت — ${sides[0] === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي'} (A4)`
        : 'عينة كرت واحد بمقاس فعلي (A4)';

    setPrintModalTitle(label);
    setPrintPdfName(
      kind === 'sheet'
        ? `Q-Branding-${sheetCount}cards-${template}-A4.pdf`
        : `Q-Branding-single-card-${template}-A4.pdf`
    );
    setPrintModalError('');
    setPrintPages([]);
    setPrintModalOpen(true);
    setPrinting(true);

    try {
      const built: ReadyPrintPage[] = [];
      for (const side of sides) {
        const sideText = side === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي';
        const dataUrl =
          kind === 'sheet'
            ? await buildCardA4SheetDataUrl(data, template, side, showQr, printSettings)
            : await buildSingleCardPrintDataUrl(data, template, side, showQr, printSettings);
        built.push({
          label:
            kind === 'sheet'
              ? `10 كروت — ${sideText}`
              : `كرت واحد — ${sideText}`,
          dataUrl,
          pngFilename: `Q-Branding-${kind}-${side}-${template}-A4.png`,
        });
      }

      setPrintPages(built);
      triggerMainWindowPrint();
    } catch {
      setPrintModalError('تعذّر تجهيز ورقة الطباعة. جرّب تحميل الصورة PNG من الشريط الرئيسي.');
    } finally {
      setPrinting(false);
    }
  };

  const handleDirectPrintPoster = async () => {
    const labelText = `${posterFormat.toUpperCase()} (${posterSpec.widthMm}×${posterSpec.heightMm} مم)`;
    setPrintModalTitle(`بوستر إعلاني جاهز للطباعة — ${labelText}`);
    setPrintPdfName(`Q-Branding-poster-${posterLayout}-${posterFormat}.pdf`);
    setPrintModalError('');
    setPrintPages([]);
    setPrintModalOpen(true);
    setPrinting(true);

    try {
      const dataUrl = await buildPosterPrintDataUrl(
        data,
        template,
        posterFormat,
        posterLayout,
        showQr,
        printSettings
      );
      setPrintPages([
        {
          label: `البوستر الإعلاني ${labelText}`,
          dataUrl,
          pngFilename: `Q-Branding-poster-${posterLayout}-${posterFormat}-${posterSpec.dpi}dpi.png`,
        },
      ]);
      triggerMainWindowPrint();
    } catch {
      setPrintModalError('تعذّر تجهيز البوستر للطباعة. جرّب تحميل البوستر PDF أو PNG.');
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadSignagePng = async () => {
    setDownloading(true);
    try {
      const res = await downloadSignagePng(
        data,
        template,
        signageLayout,
        printSettings,
        layers,
        showQr
      );
      flashNotice(
        `تم تحميل اليافطة/البانر PNG (${res.width}×${res.height} بكسل · ${signageSpec.label})`
      );
    } catch {
      flashNotice('حدث خطأ أثناء تجهيز اليافطة للتحميل.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadSignagePdf = async () => {
    setDownloading(true);
    try {
      const { spec } = await downloadSignagePdf(
        data,
        template,
        signageLayout,
        printSettings,
        layers,
        showQr
      );
      flashNotice(`تم تصدير PDF جاهز للمطبعة (${spec.label}) بأعلى جودة 0.99`);
    } catch {
      flashNotice('تعذّر تصدير ملف PDF لليافطة.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDirectPrintSignage = async () => {
    setPrintModalTitle(`بانر / يافطة جاهزة للطباعة (${signageSpec.label})`);
    setPrintPdfName(`Q-Branding-signage-${signageSpec.widthCm}x${signageSpec.heightCm}cm.pdf`);
    setPrintModalError('');
    setPrintPages([]);
    setPrintModalOpen(true);
    setPrinting(true);
    try {
      const dataUrl = await buildSignagePrintDataUrl(
        data,
        template,
        signageLayout,
        printSettings,
        layers,
        showQr
      );
      setPrintPages([
        {
          label: `بانر / يافطة — ${signageSpec.label}`,
          dataUrl,
          pngFilename: `Q-Branding-signage-${signageSpec.widthCm}x${signageSpec.heightCm}cm.png`,
        },
      ]);
      triggerMainWindowPrint();
    } catch {
      setPrintModalError('تعذّر تجهيز اليافطة للطباعة المباشرة.');
    } finally {
      setPrinting(false);
    }
  };

  const handleExportBrandPackPdf = async () => {
    setDownloading(true);
    try {
      const [front, back, sheetA4, poster, signage] = await Promise.all([
        renderCardFrontCanvas(data, template, printSettings),
        renderCardBackCanvas(data, template, showQr, printSettings),
        renderCardA4SheetCanvas(data, template, 'front', showQr, printSettings),
        renderPosterCanvas(data, template, posterFormat, posterLayout, showQr, printSettings.posterDpi, printSettings),
        renderSignageCanvas(data, template, signageLayout, printSettings, layers, showQr),
      ]);

      const pages = await Promise.all([
        pngDataUrlToJpegPage(front.canvas.toDataURL('image/png'), 0.99, {
          pageWidthMm: cardSpec.totalWidthMm,
          pageHeightMm: cardSpec.totalHeightMm,
          bleedMm: cardSpec.bleedMm,
        }),
        pngDataUrlToJpegPage(back.canvas.toDataURL('image/png'), 0.99, {
          pageWidthMm: cardSpec.totalWidthMm,
          pageHeightMm: cardSpec.totalHeightMm,
          bleedMm: cardSpec.bleedMm,
        }),
        pngDataUrlToJpegPage(sheetA4.canvas.toDataURL('image/png'), 0.99, {
          pageWidthMm: 210,
          pageHeightMm: 297,
        }),
        pngDataUrlToJpegPage(poster.canvas.toDataURL('image/png'), 0.99, {
          pageWidthMm: posterSpec.widthMm,
          pageHeightMm: posterSpec.heightMm,
        }),
        pngDataUrlToJpegPage(signage.canvas.toDataURL('image/png'), 0.99, {
          pageWidthMm: signage.widthMm,
          pageHeightMm: signage.heightMm,
          bleedMm: signage.bleedMm,
        }),
      ]);

      const pdf = buildExactPrintPdfBlob(pages, {
        title: `${data.businessName} - Complete Press Ready Brand Pack`,
      });
      triggerBlobDownload(pdf, `Q-Branding-FULL-PACK-${Date.now()}.pdf`);
      flashNotice('تم تصدير ملف PDF موحّد للهوية الكاملة (5 صفحات جاهزة للمطبعة · جودة 0.99)');
    } catch {
      flashNotice('حدث خطأ أثناء تجميع ملف الهوية الموحّد PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrimaryExport = () => {
    if (mode === 'signage') {
      void handleDownloadSignagePdf();
    } else if (mode === 'poster') {
      void handleDownloadPoster();
    } else if (cardView === 'both') {
      void handleDownloadBothPreview();
    } else if (cardView === 'back') {
      void handleDownloadBack();
    } else {
      void handleDownloadFront();
    }
  };

  const handlePrimaryPrint = () => {
    if (mode === 'signage') {
      void handleDirectPrintSignage();
    } else if (mode === 'poster') {
      void handleDirectPrintPoster();
    } else {
      void handleDirectPrintCards('sheet');
    }
  };

  return (
    <>
    <div className="min-h-screen bg-wash-foam text-wash-navy">
      {/* Top Bar Contract: 3 zones */}
      <header className="no-print sticky top-0 z-40 border-b border-wash-line bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#studio"
            dir="ltr"
            className="inline-flex items-center gap-2.5 font-display text-lg font-black tracking-tight text-wash-navy whitespace-nowrap shrink-0 sm:text-xl"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-wash-deep text-base font-black text-white shadow-sm"
            >
              Q
            </span>
            <span>
              <span className="text-wash-deep">Q</span> Branding tool
            </span>
          </a>

          <nav
            aria-label="أقسام التصميم"
            className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex"
          >
            <button
              type="button"
              onClick={() => setMode('card')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'card'
                  ? 'text-wash-deep underline underline-offset-8'
                  : 'hover:text-wash-deep'
              }`}
            >
              تصميم الكارت
            </button>
            <button
              type="button"
              onClick={() => setMode('poster')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'poster'
                  ? 'text-wash-deep underline underline-offset-8'
                  : 'hover:text-wash-deep'
              }`}
            >
              6 بوسترات
            </button>
            <button
              type="button"
              onClick={() => setMode('signage')}
              className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'signage'
                  ? 'text-wash-deep underline underline-offset-8'
                  : 'hover:text-wash-deep'
              }`}
            >
              بانر ويفط
            </button>
            <button
              type="button"
              onClick={() => setMode('print_lab')}
              className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'print_lab'
                  ? 'text-wash-deep underline underline-offset-8'
                  : 'hover:text-wash-deep'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-wash-sky" />
              <span>معمل الدقة والطباعة</span>
            </button>
            <button
              type="button"
              onClick={() => setLibraryOpen(true)}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-wash-deep whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="h-4 w-4 text-wash-sky" />
              <span>مكتبة الهويات ({identities.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="transition-colors hover:text-wash-deep whitespace-nowrap shrink-0 cursor-pointer"
            >
              الكارت الأصلي
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              disabled={printing || downloading}
              onClick={handlePrimaryPrint}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm"
            >
              {printing ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <Printer className="h-4 w-4 shrink-0" />
              )}
              <span>{printing ? 'جارٍ التجهيز...' : 'طباعة الآن'}</span>
            </button>

            <button
              type="button"
              disabled={downloading || printing}
              onClick={handlePrimaryExport}
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-wash-deep px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>
                {mode === 'poster'
                  ? 'تحميل البوستر'
                  : cardView === 'both'
                    ? 'تحميل الكرتين'
                    : 'تحميل الكارت'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="studio" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        {/* Heading + Mode Selector */}
        <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-wash-line pb-5">
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight text-wash-navy sm:text-3xl">
              <span dir="ltr" className="inline-block text-wash-deep">Q Branding tool</span>
              {' — '}استوديو الكروت والبوسترات
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              مبني على أنظمة التايبوجرافي العربية الفنية مع مقاسات طباعة حقيقية (90×50 مم /
              A4)، هوامش قص 3 مم، وبيانات دقة DPI مدمجة داخل ملف PNG.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="نوع التصميم"
            className="flex items-center gap-1 rounded-xl bg-wash-mist p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'card'}
              onClick={() => setMode('card')}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'card'
                  ? 'bg-white text-wash-deep shadow-sm'
                  : 'text-slate-600 hover:text-wash-navy'
              }`}
            >
              كرت شخصي
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'poster'}
              onClick={() => setMode('poster')}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'poster'
                  ? 'bg-white text-wash-deep shadow-sm'
                  : 'text-slate-600 hover:text-wash-navy'
              }`}
            >
              بوستر إعلاني (6 تصاميم)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signage'}
              onClick={() => setMode('signage')}
              className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'signage'
                  ? 'bg-white text-wash-deep shadow-sm'
                  : 'text-slate-600 hover:text-wash-navy'
              }`}
            >
              بانر ويفط
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'print_lab'}
              onClick={() => setMode('print_lab')}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'print_lab'
                  ? 'bg-white text-wash-deep shadow-sm'
                  : 'text-slate-600 hover:text-wash-navy'
              }`}
            >
              <Sparkles className="h-4 w-4 text-wash-sky" />
              <span>معمل الدقة والطباعة</span>
            </button>
          </div>
        </div>

        {mode !== 'print_lab' && (
          <div className="mt-5">
            <DesignBrainPanel
              printSettings={printSettings}
              onApply={(concept: DesignConcept) => {
                pushHistory(false);
                setData((prev) => ({ ...prev, ...concept.data }));
                setTemplate(concept.template);
                flashNotice(`تم تطبيق اتجاه ${concept.name}، ويمكنك متابعة تعديله.`);
              }}
              onRoute={(route: ExportRoute) => {
                if (route.mode === 'poster') {
                  setPosterFormat('a4');
                  if (route.layout) setPosterLayout(route.layout as PosterLayoutId);
                } else if (route.mode === 'signage' && route.layout) {
                  setSignageLayout(route.layout as SignageLayoutId);
                }
                setMode(route.mode);
                flashNotice(`تم فتح مسار ${route.label}. راجع المعاينة ثم صدّر الملف.`);
              }}
            />
          </div>
        )}

        {/* Workspace Grid or Print Mastering Lab */}
        {mode === 'print_lab' ? (
          <PrintLabWorkspace
            incomingPosterUrl={printLabUrl}
            incomingPosterLabel={printLabLabel}
            onRequestCurrentPoster={handleSendPosterToPrintLab}
            businessName={data.businessName}
            onNotify={flashNotice}
          />
        ) : (
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
          {/* Live Preview Stage */}
          <section className="lg:col-span-8">
            {/* Toolbar */}
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
              {mode === 'card' ? (
                <div className="flex items-center gap-1 rounded-lg border border-wash-line bg-white p-1">
                  {(
                    [
                      ['both', 'معاينة الوجهين'],
                      ['front', 'الوجه الأمامي'],
                      ['back', 'الوجه الخلفي'],
                    ] as Array<[CardSideView, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCardView(val)}
                      aria-pressed={cardView === val}
                      className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        cardView === val
                          ? 'bg-wash-deep text-white'
                          : 'text-slate-600 hover:text-wash-navy'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : mode === 'signage' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="مقاس اليافطة أو البانر"
                    value={printSettings.signagePreset}
                    onChange={(e) =>
                      updatePrint('signagePreset', e.target.value as SignagePresetId)
                    }
                    className="min-h-[38px] rounded-lg border border-wash-line bg-white px-3 text-xs font-bold text-wash-navy focus:border-wash-sky focus:outline-none"
                  >
                    {SIGNAGE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  {printSettings.signagePreset === 'custom_cm' && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                      <input
                        type="number"
                        min={20}
                        max={2000}
                        aria-label="العرض بالسنتيمتر"
                        value={printSettings.signageCustomWidthCm}
                        onChange={(e) =>
                          updatePrint('signageCustomWidthCm', Number(e.target.value) || 300)
                        }
                        className="h-9 w-20 rounded-lg border border-wash-line bg-white px-2 text-center text-xs font-bold text-wash-navy"
                      />
                      <span>×</span>
                      <input
                        type="number"
                        min={20}
                        max={1000}
                        aria-label="الارتفاع بالسنتيمتر"
                        value={printSettings.signageCustomHeightCm}
                        onChange={(e) =>
                          updatePrint('signageCustomHeightCm', Number(e.target.value) || 100)
                        }
                        className="h-9 w-20 rounded-lg border border-wash-line bg-white px-2 text-center text-xs font-bold text-wash-navy"
                      />
                      <span>سم</span>
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-wash-line bg-white px-2.5 py-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={printSettings.showEyelets}
                      onChange={(e) => updatePrint('showEyelets', e.target.checked)}
                      className="accent-wash-deep"
                    />
                    <span>حلقات تثبيت</span>
                  </label>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg border border-wash-line bg-white p-1">
                    {(
                      [
                        ['a5', 'A5 (148×210 مم)'],
                        ['a4', 'A4 للطباعة'],
                        ['portrait', 'طولي 4:5'],
                        ['square', 'مربع 1:1'],
                      ] as Array<[PosterFormat, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setPosterFormat(val)}
                        aria-pressed={posterFormat === val}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          posterFormat === val
                            ? 'bg-wash-deep text-white'
                            : 'text-slate-600 hover:text-wash-navy'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-wash-line bg-white p-0.5">
                  <button
                    type="button"
                    disabled={!historyMeta.canUndo}
                    onClick={handleUndo}
                    title="تراجع (Ctrl+Z)"
                    aria-label="تراجع"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-wash-navy transition-colors hover:bg-sky-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Undo2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!historyMeta.canRedo}
                    onClick={handleRedo}
                    title="إعادة (Ctrl+Y)"
                    aria-label="إعادة"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-wash-navy transition-colors hover:bg-sky-50 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Redo2 className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setLibraryOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-wash-deep/30 bg-sky-50 px-3.5 py-1.5 text-xs font-bold text-wash-deep transition-colors hover:border-wash-deep hover:bg-sky-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderOpen className="h-4 w-4" />
                  <span>مكتبة الهويات ({identities.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-wash-line bg-white px-3.5 py-1.5 text-xs font-bold text-wash-navy transition-colors hover:border-wash-sky whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImageIcon className="h-4 w-4 text-wash-sky" />
                  <span>مقارنة بالكارت القديم</span>
                </button>
              </div>
            </div>

            {/* Signage Layout Selector */}
            {mode === 'signage' && (
              <div className="no-print mb-4 grid gap-2.5 sm:grid-cols-3">
                {SIGNAGE_LAYOUTS.map((item) => {
                  const active = signageLayout === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSignageLayout(item.id)}
                      aria-pressed={active}
                      className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-sky-50/90'
                          : 'border-wash-line bg-white hover:border-wash-sky'
                      }`}
                    >
                      <p className="font-display text-sm font-black text-wash-navy">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{item.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Poster Layout Selector */}
            {mode === 'poster' && (
              <div className="no-print mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {POSTER_LAYOUTS.map((item) => {
                  const active = posterLayout === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPosterLayout(item.id)}
                      aria-pressed={active}
                      className={`rounded-xl border p-3 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-sky-50/90'
                          : 'border-wash-line bg-white hover:border-wash-sky'
                      }`}
                    >
                      <p className="font-display text-sm font-black text-wash-navy">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {item.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Canvas Artboard Stage (Illustrator/Photoshop Rulers, Grid, Zoom & Print Color Preview) */}
            <StudioArtboardFrame
              showRulers={printSettings.showRulers}
              zoom={printSettings.canvasZoom}
              brightness={printSettings.colorBrightness}
              contrast={printSettings.colorContrast}
              saturation={printSettings.colorSaturation}
              proofMode={printSettings.proofMode}
              dimensionLabel={
                mode === 'signage'
                  ? signageSpec.label
                  : mode === 'poster'
                  ? posterSpec.label
                  : cardSpec.label
              }
            >
              {mode === 'card' ? (
                <div className="space-y-8">
                  {(cardView === 'front' || cardView === 'both') && (
                    <div>
                      <p className="no-print mb-2.5 text-center text-xs font-bold text-slate-500">
                        الوجه الأمامي — {cardSpec.label} ({cardSpec.pixelWidth}×{cardSpec.pixelHeight} بكسل)
                      </p>
                      <BusinessCardFront
                        data={data}
                        template={template}
                        sizePreset={printSettings.cardPreset}
                        showCropMarks={printSettings.showCropMarks}
                        showSafeZoneGuide={printSettings.showSafeZoneGuide}
                        includeBleed3mm={printSettings.includeBleed3mm}
                        finishPreset={printSettings.finishPreset}
                        roundedCorners={printSettings.roundedCorners}
                      />
                    </div>
                  )}
                  {(cardView === 'back' || cardView === 'both') && (
                    <div>
                      <p className="no-print mb-2.5 text-center text-xs font-bold text-slate-500">
                        الوجه الخلفي — صور الخدمات الأربعة + باركود واتساب مباشر
                      </p>
                      <BusinessCardBack
                        data={data}
                        template={template}
                        sizePreset={printSettings.cardPreset}
                        showQr={showQr && layers.qr}
                        showCropMarks={printSettings.showCropMarks}
                        showSafeZoneGuide={printSettings.showSafeZoneGuide}
                        includeBleed3mm={printSettings.includeBleed3mm}
                        finishPreset={printSettings.finishPreset}
                        roundedCorners={printSettings.roundedCorners}
                      />
                    </div>
                  )}
                </div>
              ) : mode === 'signage' ? (
                <SignagePreview
                  data={data}
                  template={template}
                  layout={signageLayout}
                  printSettings={printSettings}
                  layers={layers}
                  showQr={showQr}
                />
              ) : (
                <div>
                  <p className="no-print mb-3 text-center text-xs font-bold text-slate-500">
                    {posterSpec.label} ({posterSpec.pixelWidth}×{posterSpec.pixelHeight} بكسل)
                  </p>
                  <PosterPreview
                    data={data}
                    template={template}
                    format={posterFormat}
                    layout={posterLayout}
                    showQr={showQr && layers.qr}
                  />
                </div>
              )}
            </StudioArtboardFrame>

            {/* Print Output Spec Summary + Download Buttons */}
            <div className="no-print mt-4 rounded-xl border border-wash-line bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-wash-line pb-2.5 text-xs text-slate-600">
                <span>
                  المقاس الفعلي للتصدير:{' '}
                  <strong className="font-bold text-wash-navy tabular-nums">
                    {mode === 'card'
                      ? cardSpec.label
                      : mode === 'signage'
                      ? signageSpec.label
                      : posterSpec.label}
                  </strong>
                </span>
                <span className="tabular-nums">
                  {mode === 'card'
                    ? `${cardSpec.pixelWidth} × ${cardSpec.pixelHeight} px`
                    : mode === 'signage'
                    ? `${signageSpec.pixelWidth} × ${signageSpec.pixelHeight} px`
                    : `${posterSpec.pixelWidth} × ${posterSpec.pixelHeight} px`}{' '}
                  · PNG/PDF بمقاسات حقيقية للمطابع
                </span>
              </div>

              {/* Direct Printing Bar */}
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {mode === 'card' ? (
                      <>
                        <button
                          type="button"
                          disabled={printing || downloading}
                          onClick={() => void handleDirectPrintCards('sheet')}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {printing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Printer className="h-4 w-4" />
                          )}
                          <span>
                            {cardView === 'both'
                              ? `طباعة ${sheetCount} كروت وجه وظهر (A4)`
                              : `طباعة ${sheetCount} كروت ${cardView === 'front' ? 'أمامي' : 'خلفي'} (A4)`}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={printing || downloading}
                          onClick={() => void handleDirectPrintCards('single')}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-emerald-600 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>طباعة كرت واحد (تجربة)</span>
                        </button>

                        <button
                          type="button"
                          disabled={downloading || printing}
                          onClick={() =>
                            void handleDownloadA4Sheet(cardView === 'back' ? 'back' : 'front')
                          }
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-wash-line bg-white px-3.5 py-2 text-xs font-bold text-wash-navy transition-colors hover:border-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Layers className="h-3.5 w-3.5 text-wash-deep" />
                          <span>
                            تحميل ورقة A4 ({cardView === 'back' ? 'خلفي' : 'أمامي'})
                          </span>
                        </button>
                      </>
                    ) : mode === 'signage' ? (
                      <button
                        type="button"
                        disabled={printing || downloading}
                        onClick={() => void handleDirectPrintSignage()}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {printing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Printer className="h-4 w-4" />
                        )}
                        <span>طباعة اليافطة / البانر ({signageSpec.widthCm}×{signageSpec.heightCm} سم)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={printing || downloading}
                        onClick={() => void handleDirectPrintPoster()}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {printing ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Printer className="h-4 w-4" />
                        )}
                        <span>طباعة البوستر مباشرة ({posterSpec.label})</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-medium text-emerald-900/80">
                  في نافذة الطابعة اختر{' '}
                  <strong className="font-bold">الحجم الفعلي (100% / Actual Size)</strong> بدون
                  خيار احتواء الصفحة لتخرج المقاسات بالمليمتر والسنتيمتر الحقيقي.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {mode === 'card' ? (
                    <>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadBothPreview}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-wash-deep px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {downloading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ImageIcon className="h-4 w-4" />
                        )}
                        <span>تحميل الكرتين معاً للمعاينة PNG</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadFront}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>الوجه الأمامي PNG</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadBack}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>الوجه الخلفي PNG</span>
                      </button>
                    </>
                  ) : mode === 'signage' ? (
                    <>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadSignagePdf}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-wash-deep px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>تصدير اليافطة PDF للمطبعة ({signageSpec.scaleLabel})</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadSignagePng}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ImageIcon className="h-4 w-4" />
                        <span>تحميل PNG فائق الدقة</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={() => void handleDownloadPosterPdf()}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-wash-deep px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-wash-sky disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="h-4 w-4" />
                        <span>تصدير البوستر PDF ({posterFormat.toUpperCase()} · {posterSpec.widthMm}×{posterSpec.heightMm} مم)</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={handleDownloadPoster}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-wash-deep bg-white px-4 py-2 text-xs font-bold text-wash-deep transition-colors hover:bg-wash-foam disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <ImageIcon className="h-4 w-4" />
                        <span>تحميل PNG فائق الدقة ({posterSpec.dpi} DPI)</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloading || printing}
                        onClick={() => void handleSendPosterToPrintLab()}
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-400 bg-sky-50 px-4 py-2 text-xs font-bold text-sky-900 transition-colors hover:bg-sky-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4 text-sky-600" />
                        <span>إرسال لمعمل رفع الدقة والمقاسات</span>
                      </button>
                    </>
                  )}

                  {/* Layered Illustrator SVG Export */}
                  <button
                    type="button"
                    disabled={downloading || printing}
                    onClick={() => void handleExportIllustratorSvg()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-900 transition-colors hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileCode2 className="h-4 w-4" />
                    <span>SVG بطبقات Illustrator</span>
                  </button>

                  {/* Unified 5-page Press-Ready Brand Pack PDF */}
                  <button
                    type="button"
                    disabled={downloading || printing}
                    onClick={() => void handleExportBrandPackPdf()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-amber-300 transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    <span>PDF موحّد للمطبعة (الهوية كاملة)</span>
                  </button>
                </div>

                {notice && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>{notice}</span>
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Right Controls Sidebar */}
          <aside className="no-print space-y-6 rounded-2xl border border-wash-line bg-white p-5 sm:p-6 lg:col-span-4">
            <StudioProPanel
              data={data}
              printSettings={printSettings}
              layers={layers}
              onUpdateField={updateField}
              onUpdatePrint={updatePrint}
              onToggleLayer={handleToggleLayer}
              onSaveProject={handleSaveProject}
              onLoadProjectFile={handleLoadProjectFile}
              onNotify={flashNotice}
            />

            {/* 1. PDF Typography Systems */}
            <div>
              <h2 className="font-display text-base font-extrabold text-wash-navy">
                1. أنظمة التايبوجرافي (من مكتبة كريم عطية)
              </h2>
              <div className="mt-3 space-y-2">
                {TYPOGRAPHY_SYSTEMS.map((sys) => {
                  const active = data.typographySystem === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => handleSelectTypographySystem(sys.id)}
                      aria-pressed={active}
                      className={`w-full rounded-xl border p-2.5 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-sky-50/80'
                          : 'border-wash-line bg-white hover:border-wash-sky'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-wash-navy">
                          {sys.name}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {sys.sourceNote}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {sys.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Template Colors */}
            <div className="border-t border-wash-line pt-5">
              <h2 className="font-display text-base font-extrabold text-wash-navy">
                2. قالب الألوان والهوية
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {TEMPLATES.map((tpl) => {
                  const active = template === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplate(tpl.id)}
                      aria-pressed={active}
                      className={`rounded-xl border p-2.5 text-right transition-colors cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-sky-50/70'
                          : 'border-wash-line bg-white hover:border-wash-sky'
                      }`}
                    >
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: tpl.swatchPrimary }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: tpl.swatchSecondary }}
                        />
                        <span
                          className="h-4 w-4 rounded-full border border-slate-300"
                          style={{ backgroundColor: tpl.swatchAccent }}
                        />
                      </div>
                      <p className="mt-1.5 font-display text-xs font-bold text-wash-navy">
                        {tpl.name}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Logo Studio & Print Textures */}
            <div className="border-t border-wash-line pt-5">
              <h2 className="font-display text-base font-extrabold text-wash-navy">
                3. الشعار ومكانه وخامة التصميم
              </h2>

              <div className="mt-3">
                <span className="mb-1.5 block text-xs font-bold text-slate-600">
                  تصميم الشعار (فيكتور عالي الدقة)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {LOGO_MARKS.map((mark) => {
                    const active = data.logoMark === mark.id;
                    const logoTone =
                      template === 'navy' ||
                      template === 'espresso_cream' ||
                      template === 'obsidian_gold' ||
                      template === 'terracotta_sand'
                        ? 'gold'
                        : template === 'charcoal_aqua' ||
                          template === 'crimson_graphite' ||
                          template === 'emerald_ivory'
                        ? 'light'
                        : 'dark';
                    const previewDark =
                      template === 'navy' ||
                      template === 'espresso_cream' ||
                      template === 'charcoal_aqua' ||
                      template === 'obsidian_gold' ||
                      template === 'crimson_graphite' ||
                      template === 'emerald_ivory' ||
                      template === 'terracotta_sand';
                    return (
                      <button
                        key={mark.id}
                        type="button"
                        onClick={() => updateField('logoMark', mark.id as LogoMarkId)}
                        aria-pressed={active}
                        className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2 text-center transition-colors cursor-pointer ${
                          active
                            ? 'border-wash-deep bg-sky-50/90 ring-1 ring-wash-deep/20'
                            : 'border-wash-line bg-white hover:border-wash-sky'
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                            previewDark ? 'bg-[#071b36]' : 'bg-wash-foam'
                          }`}
                        >
                          {mark.id === 'none' ? (
                            <span className="text-[11px] font-black text-slate-400">
                              —
                            </span>
                          ) : (
                            <BrandLogoMark
                              mark={mark.id}
                              initial={resolveLogoInitial(data)}
                              tone={logoTone}
                              sizeClass="h-7 w-7"
                            />
                          )}
                        </div>
                        <span className="mt-1 block text-[10px] font-extrabold leading-tight text-wash-navy">
                          {mark.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {data.logoMark !== 'none' && (
                <div className="mt-3 space-y-2.5 rounded-xl bg-wash-foam/70 p-2.5">
                  {(data.logoMark === 'crest_circle' ||
                    data.logoMark === 'diamond_q' ||
                    data.logoMark === 'hex_modern') && (
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="logo-initial"
                        className="text-[11px] font-bold text-slate-600"
                      >
                        حرف/مونوجرام الشعار
                      </label>
                      <input
                        id="logo-initial"
                        type="text"
                        maxLength={2}
                        value={data.logoInitial}
                        onChange={(e) => updateField('logoInitial', e.target.value)}
                        placeholder={resolveLogoInitial({
                          businessName: data.businessName,
                          logoInitial: '',
                        })}
                        className="h-8 w-16 rounded-lg border border-wash-line bg-white px-2 text-center font-display text-sm font-black text-wash-navy focus:border-wash-sky focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <span className="mb-1 block text-[11px] font-bold text-slate-600">
                      مكان الشعار (المنطقة الآمنة دائماً)
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-wash-mist p-1">
                      {LOGO_PLACEMENTS.map((pl) => (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() =>
                            updateField('logoPlacement', pl.id as LogoPlacementId)
                          }
                          aria-pressed={data.logoPlacement === pl.id}
                          className={`min-h-[30px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            data.logoPlacement === pl.id
                              ? 'bg-white text-wash-deep shadow-sm'
                              : 'text-slate-600 hover:text-wash-navy'
                          }`}
                        >
                          {pl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1 block text-[11px] font-bold text-slate-600">
                      حجم الشعار
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-wash-mist p-1">
                      {(
                        [
                          ['sm', 'صغير'],
                          ['md', 'متوسط'],
                          ['lg', 'كبير'],
                        ] as Array<[LogoScale, string]>
                      ).map(([sz, label]) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => updateField('logoScale', sz)}
                          aria-pressed={data.logoScale === sz}
                          className={`min-h-[30px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            data.logoScale === sz
                              ? 'bg-white text-wash-deep shadow-sm'
                              : 'text-slate-600 hover:text-wash-navy'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-3">
                <span className="mb-1.5 block text-xs font-bold text-slate-600">
                  خامة خلفية الطباعة
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {PRINT_TEXTURES.map((tex) => {
                    const active = data.texture === tex.id;
                    const texImg = TEXTURE_IMAGE_MAP[tex.id];
                    return (
                      <button
                        key={tex.id}
                        type="button"
                        onClick={() => updateField('texture', tex.id as TextureId)}
                        aria-pressed={active}
                        className={`rounded-xl border p-1.5 text-center transition-colors cursor-pointer ${
                          active
                            ? 'border-wash-deep bg-sky-50/90 ring-1 ring-wash-deep/20'
                            : 'border-wash-line bg-white hover:border-wash-sky'
                        }`}
                      >
                        <div className="relative h-9 w-full overflow-hidden rounded-md border border-slate-200 bg-[#0b3a78]">
                          {texImg ? (
                            <img
                              src={texImg}
                              alt={tex.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <TextureOverlay texture={tex.id} isDark={true} />
                          )}
                        </div>
                        <span className="mt-1 block text-[10px] font-extrabold leading-tight text-wash-navy">
                          {tex.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 4. Font & Size */}
            <div className="border-t border-wash-line pt-5">
              <h2 className="font-display text-base font-extrabold text-wash-navy">
                4. الخط العربي وحجم الاسم
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {CALLIGRAPHY_FONTS.map((font) => {
                  const active = data.brandFont === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => updateField('brandFont', font.id as CalligraphyFontId)}
                      aria-pressed={active}
                      className={`rounded-xl border px-2 py-2 text-center transition-colors cursor-pointer ${
                        active
                          ? 'border-wash-deep bg-sky-50/80 text-wash-deep'
                          : 'border-wash-line bg-white text-wash-navy hover:border-wash-sky'
                      }`}
                    >
                      <span
                        className="block text-base leading-tight font-bold"
                        style={{ fontFamily: font.cssFamily }}
                      >
                        أولاد كتانه
                      </span>
                      <span className="mt-0.5 block text-[10px] font-medium text-slate-500">
                        {font.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-wash-mist p-1">
                {(
                  [
                    ['normal', 'عادي'],
                    ['large', 'كبير'],
                    ['huge', 'ضخم'],
                  ] as Array<[TitleScale, string]>
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => updateField('titleScale', val)}
                    aria-pressed={data.titleScale === val}
                    className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      data.titleScale === val
                        ? 'bg-white text-wash-deep shadow-sm'
                        : 'text-slate-600 hover:text-wash-navy'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Print Production Settings */}
            <div className="border-t border-wash-line pt-5">
              <h2 className="font-display text-base font-extrabold text-wash-navy">
                5. مقاسات وإعدادات الطباعة
              </h2>

              {mode === 'card' ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="card-size" className="mb-1 block text-xs font-bold text-slate-600">
                      مقاس الكارت الفعلي
                    </label>
                    <select
                      id="card-size"
                      value={printSettings.cardPreset}
                      onChange={(e) =>
                        updatePrint('cardPreset', e.target.value as CardSizePresetId)
                      }
                      className="min-h-[40px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-bold text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                    >
                      {(Object.keys(CARD_SIZE_PRESETS) as CardSizePresetId[]).map((key) => (
                        <option key={key} value={key}>
                          {CARD_SIZE_PRESETS[key].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-slate-600">
                      دقة التصدير (DPI مدمجة في الملف)
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-wash-mist p-1">
                      {([300, 600, 900] as PrintDpi[]).map((dpiVal) => (
                        <button
                          key={dpiVal}
                          type="button"
                          onClick={() => updatePrint('cardDpi', dpiVal)}
                          aria-pressed={printSettings.cardDpi === dpiVal}
                          className={`min-h-[36px] rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            printSettings.cardDpi === dpiVal
                              ? 'bg-white text-wash-deep shadow-sm'
                              : 'text-slate-600 hover:text-wash-navy'
                          }`}
                        >
                          {dpiVal} DPI
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 cursor-pointer">
                      <span className="font-bold text-wash-navy">
                        هامش قص 3 مم (Bleed)
                      </span>
                      <input
                        type="checkbox"
                        checked={printSettings.includeBleed3mm}
                        onChange={(e) => updatePrint('includeBleed3mm', e.target.checked)}
                        className="h-4 w-4 accent-wash-deep cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 cursor-pointer">
                      <span className="font-bold text-wash-navy">
                        علامات القص للمطبعة
                      </span>
                      <input
                        type="checkbox"
                        checked={printSettings.showCropMarks}
                        onChange={(e) => updatePrint('showCropMarks', e.target.checked)}
                        className="h-4 w-4 accent-wash-deep cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 cursor-pointer">
                      <span className="font-bold text-wash-navy">
                        شريط ألوان CMYK وعلامات التطابق
                      </span>
                      <input
                        type="checkbox"
                        checked={printSettings.showColorBar}
                        onChange={(e) => updatePrint('showColorBar', e.target.checked)}
                        className="h-4 w-4 accent-wash-deep cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 cursor-pointer">
                      <span className="font-bold text-wash-navy">
                        فاصل قص مع Bleed آمن (ورقة A4)
                      </span>
                      <input
                        type="checkbox"
                        checked={printSettings.useBleedGutter}
                        onChange={(e) => updatePrint('useBleedGutter', e.target.checked)}
                        className="h-4 w-4 accent-wash-deep cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 cursor-pointer">
                      <span className="font-bold text-wash-navy">
                        دليل المنطقة الآمنة (معاينة فقط)
                      </span>
                      <input
                        type="checkbox"
                        checked={printSettings.showSafeZoneGuide}
                        onChange={(e) => updatePrint('showSafeZoneGuide', e.target.checked)}
                        className="h-4 w-4 accent-wash-deep cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Finishing & Die-Cut Corners */}
                  <div className="border-t border-wash-line/70 pt-3 space-y-2.5">
                    <div>
                      <span className="mb-1.5 block text-xs font-bold text-slate-600">
                        تشطيب الورق للمطبعة (معاينة + أمر الطباعة)
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl bg-wash-mist p-1">
                        {CARD_FINISHES.map((fin) => (
                          <button
                            key={fin.id}
                            type="button"
                            onClick={() => updatePrint('finishPreset', fin.id as CardFinishId)}
                            aria-pressed={printSettings.finishPreset === fin.id}
                            className={`min-h-[34px] rounded-lg px-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                              printSettings.finishPreset === fin.id
                                ? 'bg-white text-wash-deep shadow-sm'
                                : 'text-slate-600 hover:text-wash-navy'
                            }`}
                          >
                            {fin.label}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {CARD_FINISHES.find((f) => f.id === printSettings.finishPreset)?.spec}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1 rounded-xl bg-wash-mist p-1">
                      <button
                        type="button"
                        onClick={() => updatePrint('roundedCorners', false)}
                        aria-pressed={!printSettings.roundedCorners}
                        className={`min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          !printSettings.roundedCorners
                            ? 'bg-white text-wash-deep shadow-sm'
                            : 'text-slate-600 hover:text-wash-navy'
                        }`}
                      >
                        حواف مستقيمة
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePrint('roundedCorners', true)}
                        aria-pressed={printSettings.roundedCorners}
                        className={`min-h-[32px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          printSettings.roundedCorners
                            ? 'bg-white text-wash-deep shadow-sm'
                            : 'text-slate-600 hover:text-wash-navy'
                        }`}
                      >
                        حواف دائرية R3 مم
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  <span className="block text-xs font-bold text-slate-600">
                    دقة البوستر
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-wash-mist p-1">
                    {([150, 300, 600] as Array<150 | 300 | 600>).map((dpiVal) => (
                      <button
                        key={dpiVal}
                        type="button"
                        onClick={() => updatePrint('posterDpi', dpiVal)}
                        aria-pressed={printSettings.posterDpi === dpiVal}
                        className={`min-h-[36px] rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                          printSettings.posterDpi === dpiVal
                            ? 'bg-white text-wash-deep shadow-sm'
                            : 'text-slate-600 hover:text-wash-navy'
                        }`}
                      >
                        {dpiVal === 600 ? '600 DPI فائق' : dpiVal === 300 ? '300 DPI مطبعة' : '150 DPI ويب'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-wash-foam px-3 py-2.5 text-xs cursor-pointer">
                <span className="font-bold text-wash-navy">
                  إظهار باركود واتساب (QR)
                </span>
                <input
                  type="checkbox"
                  checked={showQr}
                  onChange={(e) => setShowQr(e.target.checked)}
                  className="h-4 w-4 accent-wash-deep cursor-pointer"
                />
              </label>

              {/* Prepress Quality Audit (Preflight) */}
              <div
                className={`mt-3 rounded-xl border p-3 ${
                  allPreflightOk
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-amber-200 bg-amber-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-black ${
                      allPreflightOk ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {allPreflightOk ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <span>فحص جاهزية المطبعة</span>
                  </span>
                  <span
                    className={`text-[11px] font-black tabular-nums ${
                      allPreflightOk ? 'text-emerald-700' : 'text-amber-800'
                    }`}
                  >
                    {preflightPassed}/{preflightChecks.length}
                  </span>
                </div>

                <ul className="mt-2 space-y-1.5">
                  {preflightChecks.map((item) => (
                    <li key={item.id} className="flex items-start gap-1.5 text-[11px]">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          item.ok ? 'text-emerald-600' : 'text-slate-300'
                        }`}
                      />
                      <div className="min-w-0">
                        <span className="font-bold text-wash-navy">{item.label}</span>
                        <span className="block text-[10px] text-slate-600">
                          {item.detail}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                {!allPreflightOk && (
                  <button
                    type="button"
                    onClick={handleApplyPrintHousePreset}
                    className="mt-2.5 w-full min-h-[34px] rounded-lg bg-wash-deep px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-wash-sky cursor-pointer"
                  >
                    تفعيل مواصفات المطبعة الكاملة بضغطة واحدة
                  </button>
                )}
              </div>
            </div>

            {/* 6. Editable Data */}
            <div className="border-t border-wash-line pt-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-extrabold text-wash-navy">
                  6. تعديل البيانات
                </h2>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 transition-colors hover:text-wash-deep cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>استعادة</span>
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                <input
                  type="text"
                  aria-label="اسم المغسلة"
                  value={data.businessName}
                  onChange={(e) => updateField('businessName', e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="الخدمات سطر 1"
                  value={data.servicesLine1}
                  onChange={(e) => updateField('servicesLine1', e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="الخدمات سطر 2"
                  value={data.servicesLine2}
                  onChange={(e) => updateField('servicesLine2', e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label="الإدارة"
                    value={data.managerLabel}
                    onChange={(e) => updateField('managerLabel', e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                  />
                  <input
                    type="tel"
                    dir="ltr"
                    aria-label="رقم الهاتف"
                    value={data.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-right text-sm font-bold text-wash-navy tabular-nums focus:border-wash-sky focus:bg-white focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  aria-label="العنوان"
                  placeholder="العنوان"
                  value={data.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-sm font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label="وصف التوصيل"
                    placeholder="خدمة توصيل"
                    value={data.deliveryLabel}
                    onChange={(e) => updateField('deliveryLabel', e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-xs font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    aria-label="شارة البوستر"
                    placeholder="شارة البوستر"
                    value={data.posterBadgeText}
                    onChange={(e) => updateField('posterBadgeText', e.target.value)}
                    className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-xs font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  aria-label="العبارة التسويقية في ظهر الكارت"
                  placeholder="العبارة التسويقية في ظهر الكارت"
                  value={data.tagline}
                  onChange={(e) => updateField('tagline', e.target.value)}
                  className="min-h-[38px] w-full rounded-lg border border-wash-line bg-wash-foam/50 px-3 text-xs font-medium text-wash-navy focus:border-wash-sky focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </aside>
        </div>
        )}
      </main>

      <BusinessCardModal open={compareOpen} onClose={() => setCompareOpen(false)} />

      <BrandLibraryModal
        open={libraryOpen}
        identities={identities}
        activeIdentityId={activeIdentityId}
        currentData={data}
        currentTemplate={template}
        currentPosterLayout={posterLayout}
        currentShowQr={showQr}
        onClose={() => setLibraryOpen(false)}
        onApply={handleApplyIdentity}
        onSaveNew={handleSaveNewIdentity}
        onUpdateActive={handleUpdateActiveIdentity}
        onDuplicate={handleDuplicateIdentity}
        onDelete={handleDeleteIdentity}
        onImport={handleImportIdentities}
      />

      <PrintPreviewModal
        open={printModalOpen}
        title={printModalTitle}
        loading={printing && printPages.length === 0}
        error={printModalError}
        pages={printPages}
        pdfFilename={printPdfName}
        onClose={() => setPrintModalOpen(false)}
        onPrintNow={triggerMainWindowPrint}
      />

      <OfflineIndicator />
    </div>

    {/* Dedicated full-bleed A4 print root (hidden on screen, sole output in window.print) */}
    <div className="direct-print-root" aria-hidden="true">
      {printPages.map((page, idx) => (
        <div key={`print-${page.pngFilename}-${idx}`} className="direct-print-page">
          <img src={page.dataUrl} alt="" />
        </div>
      ))}
    </div>
    </>
  );
}
