/**
 * Pure TypeScript PNG pHYs chunk injector.
 * Embeds real physical DPI metadata into exported PNG binaries so Photoshop,
 * Illustrator, CorelDRAW, and print shops automatically open the file at the
 * exact physical dimensions (e.g., 90×50 mm or A4 210×297 mm) and target DPI.
 */

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function writeUint32BE(target: Uint8Array, offset: number, value: number) {
  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

function createPhysChunk(dpi: number): Uint8Array {
  const ppm = Math.round(dpi / 0.0254); // pixels per meter
  // Length (4) + Type 'pHYs' (4) + Data (9) + CRC (4) = 21 bytes
  const chunk = new Uint8Array(21);
  writeUint32BE(chunk, 0, 9);
  chunk[4] = 0x70; // p
  chunk[5] = 0x48; // H
  chunk[6] = 0x59; // Y
  chunk[7] = 0x73; // s
  writeUint32BE(chunk, 8, ppm);
  writeUint32BE(chunk, 12, ppm);
  chunk[16] = 1; // unit specifier: meter

  const crcInput = chunk.subarray(4, 17);
  writeUint32BE(chunk, 17, crc32(crcInput));
  return chunk;
}

export async function canvasToPngBlobWithDpi(
  canvas: HTMLCanvasElement,
  dpi: number
): Promise<Blob> {
  const rawBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to export PNG blob'));
    }, 'image/png', 1.0);
  });

  const buffer = new Uint8Array(await rawBlob.arrayBuffer());
  // PNG signature (8 bytes) + IHDR chunk (25 bytes) = 33 bytes
  if (buffer.length < 33 || buffer[0] !== 0x89 || buffer[1] !== 0x50) {
    return rawBlob;
  }

  const physChunk = createPhysChunk(dpi);
  const out = new Uint8Array(buffer.length + physChunk.length);
  out.set(buffer.subarray(0, 33), 0);
  out.set(physChunk, 33);
  out.set(buffer.subarray(33), 33 + physChunk.length);
  return new Blob([out], { type: 'image/png' });
}

export async function downloadCanvasAsPrintPng(
  canvas: HTMLCanvasElement,
  dpi: number,
  filename: string
): Promise<{ width: number; height: number; dpi: number; sizeKB: number }> {
  const blob = await canvasToPngBlobWithDpi(canvas, dpi);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return {
    width: canvas.width,
    height: canvas.height,
    dpi,
    sizeKB: Math.round(blob.size / 1024),
  };
}
