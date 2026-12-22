/**
 * Zero-dependency, standards-compliant PDF 1.4 writer that embeds one or more
 * high-resolution JPEG canvases onto exact A4 pages (210 × 297 mm = 595.28 × 841.89 pt).
 *
 * Ideal for direct printing from both desktop and mobile printers because PDF preserves
 * exact physical millimeter dimensions regardless of screen DPI or browser scaling.
 */

const A4_PT_W = 595.28; // 210 mm in PDF points (72 pt / inch)
const A4_PT_H = 841.89; // 297 mm in PDF points

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function concatBytes(chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(new ArrayBuffer(total));
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export interface PdfPageInput {
  jpegDataUrl: string;
  widthPx: number;
  heightPx: number;
  /** Optional zlib-compressed 8-bit CMYK pixels, used for a generic DeviceCMYK image XObject. */
  cmykCompressedData?: Uint8Array;
  /** Deflate-compressed ICC profile stream embedded for the CMYK image. */
  cmykIccProfileCompressedData?: Uint8Array;
  pageWidthMm?: number;
  pageHeightMm?: number;
  bleedMm?: number;
}

const MM_TO_PT = 72 / 25.4;

/**
 * Generates a real multi-page A4 PDF Blob from JPEG-encoded canvas pages.
 */
export function buildA4PdfBlob(pages: PdfPageInput[]): Blob {
  return buildExactPrintPdfBlob(
    pages.map((p) => ({
      ...p,
      pageWidthMm: A4_PT_W / MM_TO_PT,
      pageHeightMm: A4_PT_H / MM_TO_PT,
    }))
  );
}

export interface PdfBuildOptions {
  title?: string;
}

/**
 * Convert a fully-rendered opaque canvas to generic DeviceCMYK pixels and zlib-compress it.
 * This is not an ICC-managed separation. Printers may require their own output profile.
 */
export async function canvasToGenericCmykCompressed(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    throw new Error('CMYK PDF compression is unavailable in this browser');
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is unavailable');

  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const cmyk = new Uint8Array(new ArrayBuffer(canvas.width * canvas.height * 4));
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 4) {
    const r = rgba[i] / 255;
    const g = rgba[i + 1] / 255;
    const b = rgba[i + 2] / 255;
    const k = 1 - Math.max(r, g, b);
    let c = 0;
    let m = 0;
    let y = 0;
    if (k < 0.999999) {
      const chroma = 1 - k;
      c = (1 - r - k) / chroma;
      m = (1 - g - k) / chroma;
      y = (1 - b - k) / chroma;
    }
    cmyk[j] = Math.round(Math.max(0, Math.min(1, c)) * 255);
    cmyk[j + 1] = Math.round(Math.max(0, Math.min(1, m)) * 255);
    cmyk[j + 2] = Math.round(Math.max(0, Math.min(1, y)) * 255);
    cmyk[j + 3] = Math.round(k * 255);
  }

  const input = new Blob([cmyk.buffer], { type: 'application/octet-stream' });
  const compressed = input.stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(compressed).arrayBuffer());
}

/**
 * Generates a standards-compliant multi-page PDF 1.4 where every page uses its own
 * exact physical millimeter MediaBox, TrimBox, BleedBox, and ArtBox plus /Info
 * prepress metadata (accepted cleanly by Adobe Acrobat Pro & print-house RIPs).
 */
export function buildExactPrintPdfBlob(
  pages: PdfPageInput[],
  options?: PdfBuildOptions
): Blob {
  if (pages.length === 0) {
    throw new Error('لا توجد صفحات لإنشاء ملف PDF');
  }

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // object 0 is always free
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    bytePos += b.length;
  };

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };

  const startObj = (objNum: number) => {
    offsets[objNum] = bytePos;
    pushStr(`${objNum} 0 obj\n`);
  };

  const endObj = () => {
    pushStr('\nendobj\n');
  };

  const safeAscii = (s: string) =>
    s.replace(/[^\x20-\x7e]/g, ' ').replace(/[()\\]/g, '\\$&').trim() || 'Q Branding Print Pack';

  const now = new Date();
  const pdfDate = `D:${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}${String(now.getUTCSeconds()).padStart(2, '0')}Z`;

  // PDF header with binary marker
  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // 3: Info (Prepress metadata)
  // For each page i (0-based):
  //   pageObj = 4 + i * 3
  //   contentObj = 5 + i * 3
  //   imgObj = 6 + i * 3
  const hasIccProfile = pages.some((page) => !!page.cmykIccProfileCompressedData);
  const iccProfileObj = hasIccProfile ? 4 + pages.length * 3 : 0;
  const pageObjNums: number[] = [];
  for (let i = 0; i < pages.length; i++) {
    pageObjNums.push(4 + i * 3);
  }

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>');
  endObj();

  // 2: Pages
  startObj(2);
  pushStr(
    `<< /Type /Pages /Count ${pages.length} /Kids [ ${pageObjNums.map((n) => `${n} 0 R`).join(' ')} ] >>`
  );
  endObj();

  // 3: Info Dictionary
  startObj(3);
  pushStr(
    `<< /Title (${safeAscii(options?.title || 'Q Branding tool - Press Ready PDF')}) ` +
      `/Creator (Q Branding tool) ` +
      `/Producer (Q Branding Print PDF Export) ` +
      `/CreationDate (${pdfDate}) >>`
  );
  endObj();

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const pageObj = 4 + i * 3;
    const contentObj = 5 + i * 3;
    const imgObj = 6 + i * 3;
    const imgBytes = page.cmykCompressedData ?? dataUrlToBytes(page.jpegDataUrl);
    const imgColorSpace = page.cmykIccProfileCompressedData
      ? `[/ICCBased ${iccProfileObj} 0 R]`
      : page.cmykCompressedData ? '/DeviceCMYK' : '/DeviceRGB';
    const imgFilter = page.cmykCompressedData ? '/FlateDecode' : '/DCTDecode';

    // Exact physical page dimensions in PDF points (defaults to A4)
    const ptW = page.pageWidthMm ? page.pageWidthMm * MM_TO_PT : A4_PT_W;
    const ptH = page.pageHeightMm ? page.pageHeightMm * MM_TO_PT : A4_PT_H;
    const bleedPt = page.bleedMm ? page.bleedMm * MM_TO_PT : 0;

    // Fit full-bleed inside page preserving exact aspect ratio without cropping
    const scale = Math.min(ptW / page.widthPx, ptH / page.heightPx);
    const drawW = page.widthPx * scale;
    const drawH = page.heightPx * scale;
    const x = (ptW - drawW) / 2;
    const y = (ptH - drawH) / 2;

    const stream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm\n/Im${i} Do\nQ\n`;
    const streamBytes = enc.encode(stream);

    const trimRect = `[${bleedPt.toFixed(2)} ${bleedPt.toFixed(2)} ${(ptW - bleedPt).toFixed(2)} ${(ptH - bleedPt).toFixed(2)}]`;
    const trimBoxStr =
      bleedPt > 0 && bleedPt * 2 < ptW && bleedPt * 2 < ptH
        ? ` /BleedBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}] /TrimBox ${trimRect} /ArtBox ${trimRect}`
        : ` /ArtBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}]`;

    // Page object with prepress geometry boxes
    startObj(pageObj);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW.toFixed(2)} ${ptH.toFixed(2)}]${trimBoxStr} ` +
        `/Resources << /XObject << /Im${i} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>`
    );
    endObj();

    // Content stream
    startObj(contentObj);
    pushStr(`<< /Length ${streamBytes.length} >>\nstream\n`);
    pushBytes(streamBytes);
    pushStr('endstream');
    endObj();

    // Image XObject (DCTDecode = raw JPEG)
    startObj(imgObj);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} ` +
        `/ColorSpace ${imgColorSpace} /BitsPerComponent 8 /Filter ${imgFilter} /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream');
    endObj();
  }

  // Embed the CMYK output profile once and reference it from the image color space.
  if (hasIccProfile) {
    const profile = pages.find((page) => page.cmykIccProfileCompressedData)?.cmykIccProfileCompressedData;
    if (!profile || pages.some((page) => !!page.cmykCompressedData !== !!page.cmykIccProfileCompressedData)) {
      throw new Error('Every CMYK page must have a matching embedded ICC profile');
    }
    startObj(iccProfileObj);
    pushStr(`<< /N 4 /Alternate /DeviceCMYK /Filter /FlateDecode /Length ${profile.length} >>\nstream\n`);
    pushBytes(profile);
    pushStr('\nendstream');
    endObj();
  }

  // Cross-reference table
  const xrefPos = bytePos;
  const totalObjs = offsets.length;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjs; i++) {
    const off = String(offsets[i] ?? 0).padStart(10, '0');
    pushStr(`${off} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  return new Blob([concatBytes(chunks)], { type: 'application/pdf' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Converts a PNG data URL (or Canvas) to a crisp high-quality JPEG data URL
 * on a white background so PDF embedding is fast, tiny, and universally compatible.
 */
export async function pngDataUrlToJpegPage(
  pngDataUrl: string,
  quality = 0.99,
  extra?: Pick<PdfPageInput, 'pageWidthMm' | 'pageHeightMm' | 'bleedMm'>
): Promise<PdfPageInput> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);
      resolve({
        jpegDataUrl: c.toDataURL('image/jpeg', quality),
        widthPx: c.width,
        heightPx: c.height,
        ...extra,
      });
    };
    img.onerror = () => reject(new Error('تعذّر قراءة صفحة الطباعة'));
    img.src = pngDataUrl;
  });
}
