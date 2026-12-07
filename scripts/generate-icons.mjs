import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import zlib from "node:zlib";

const require = createRequire(import.meta.url);
const tauriCliPath = require.resolve("@tauri-apps/cli/tauri.js");

function runTauriIcon(args) {
  execFileSync(process.execPath, [tauriCliPath, "icon", ...args], {
    stdio: "inherit",
  });
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodeRgbaPng(pngBuf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  const idatChunks = [];

  while (offset < pngBuf.length) {
    const len = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString("ascii", offset + 4, offset + 8);
    const data = pngBuf.subarray(offset + 8, offset + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const bitDepth = data[8];
      const colorType = data[9];
      if (bitDepth !== 8 || colorType !== 6) {
        throw new Error(
          `Expected 8-bit RGBA PNG, got bitDepth=${bitDepth} colorType=${colorType}`,
        );
      }
    } else if (type === "IDAT") {
      idatChunks.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + len;
  }

  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const rowBytes = width * bpp;
  const stride = rowBytes + 1;
  const out = Buffer.alloc(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const filter = inflated[y * stride];
    const rowStart = y * stride + 1;
    const outRowStart = y * rowBytes;
    const prevOutRowStart = (y - 1) * rowBytes;

    for (let x = 0; x < rowBytes; x++) {
      const rawByte = inflated[rowStart + x];
      const a = x >= bpp ? out[outRowStart + x - bpp] : 0;
      const b = y > 0 ? out[prevOutRowStart + x] : 0;
      const c = y > 0 && x >= bpp ? out[prevOutRowStart + x - bpp] : 0;

      let recon = rawByte;
      if (filter === 1) recon = (rawByte + a) & 0xff;
      else if (filter === 2) recon = (rawByte + b) & 0xff;
      else if (filter === 3) recon = (rawByte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (rawByte + paethPredictor(a, b, c)) & 0xff;

      out[outRowStart + x] = recon;
    }
  }

  return { width, height, rgba: out };
}

function buildIco(entries) {
  // entries: [{ size, pngBuffer }]
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirSize = entries.length * 16;
  let dataOffset = 6 + dirSize;
  const dirs = [];
  const payloads = [];

  for (const { size, pngBuffer } of entries) {
    const dir = Buffer.alloc(16);
    dir[0] = size >= 256 ? 0 : size;
    dir[1] = size >= 256 ? 0 : size;
    dir[2] = 0;
    dir[3] = 0;
    dir.writeUInt16LE(1, 4); // color planes
    dir.writeUInt16LE(32, 6); // bits per pixel
    dir.writeUInt32LE(pngBuffer.length, 8);
    dir.writeUInt32LE(dataOffset, 12);
    dataOffset += pngBuffer.length;
    dirs.push(dir);
    payloads.push(pngBuffer);
  }

  return Buffer.concat([header, ...dirs, ...payloads]);
}

function buildIcns(chunks) {
  // chunks: [{ ostype, pngBuffer }]
  const encodedChunks = chunks.map(({ ostype, pngBuffer }) => {
    const hdr = Buffer.alloc(8);
    hdr.write(ostype, 0, 4, "ascii");
    hdr.writeUInt32BE(8 + pngBuffer.length, 4);
    return Buffer.concat([hdr, pngBuffer]);
  });

  const bodyLen = encodedChunks.reduce((acc, b) => acc + b.length, 0);
  const fileHdr = Buffer.alloc(8);
  fileHdr.write("icns", 0, 4, "ascii");
  fileHdr.writeUInt32BE(8 + bodyLen, 4);
  return Buffer.concat([fileHdr, ...encodedChunks]);
}

const iconsDir = path.resolve("src-tauri/icons");
const masterPngPath = path.join(iconsDir, "TrAi.png");
const masterSvgPath = path.join(iconsDir, "TrAi.svg");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trai-icons-"));

try {
  // 1. Extract vector inner group from TrAi.svg
  const rawSvg = fs.readFileSync(masterSvgPath, "utf8");
  const innerGroupMatch = rawSvg.match(/<g[\s\S]*<\/g>/);
  if (!innerGroupMatch) {
    throw new Error("Could not extract <g> vector group from TrAi.svg");
  }
  const vectorGroup = innerGroupMatch[0];
  const monoVectorGroup = vectorGroup.replace(
    /fill:rgb\([^)]+\)/g,
    "fill:#000000",
  );

  // 2. Build 1024x1024 master PNG from TrAi.png with macOS Big Sur+ safe margin (824x824 centered)
  const scaledMainDir = path.join(tmpDir, "scaled-main");
  fs.mkdirSync(scaledMainDir, { recursive: true });
  runTauriIcon([masterPngPath, "-p", "824", "-p", "256", "-p", "128", "-o", scaledMainDir]);

  const decoded824 = decodeRgbaPng(
    fs.readFileSync(path.join(scaledMainDir, "824x824.png")),
  );
  const canvasSize = 1024;
  const pad = Math.round((canvasSize - 824) / 2); // 100px safe margin
  const padded1024 = Buffer.alloc(canvasSize * canvasSize * 4, 0);

  for (let y = 0; y < 824; y++) {
    const srcStart = y * 824 * 4;
    const dstStart = ((y + pad) * canvasSize + pad) * 4;
    decoded824.rgba.copy(padded1024, dstStart, srcStart, srcStart + 824 * 4);
  }

  const appIconSourcePath = path.join(iconsDir, "app-icon-source.png");
  fs.writeFileSync(appIconSourcePath, encodePng(canvasSize, canvasSize, padded1024));

  // Generate full Tauri icon suite (128x128, 128x128@2x, Square*Logo, iOS, Android, etc.)
  runTauriIcon([appIconSourcePath, "-o", iconsDir]);

  // Also render unpadded full sizes (128, 256, 512, 1024) from padded1024 for hybrid .icns
  const icnsLargeDir = path.join(tmpDir, "icns-large");
  fs.mkdirSync(icnsLargeDir, { recursive: true });
  runTauriIcon([
    appIconSourcePath,
    "-p",
    "128",
    "-p",
    "256",
    "-p",
    "512",
    "-p",
    "1024",
    "-o",
    icnsLargeDir,
  ]);

  // 3. Create Small App Badge SVG (simplified TrAi.svg monogram on dark navy-violet squircle)
  const smallBadgeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2;">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#17244c" />
      <stop offset="55%" stop-color="#141838" />
      <stop offset="100%" stop-color="#211244" />
    </linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#58ccf9" />
      <stop offset="100%" stop-color="#9d58f5" />
    </linearGradient>
  </defs>
  <rect x="3" y="3" width="94" height="94" rx="22" ry="22" fill="url(#bg)" stroke="url(#rim)" stroke-width="2.6" />
  <g transform="translate(9, 9) scale(0.82)">
    ${vectorGroup}
  </g>
</svg>`;

  const smallBadgeSvgPath = path.join(tmpDir, "small-badge.svg");
  fs.writeFileSync(smallBadgeSvgPath, smallBadgeSvg);

  const smallOutDir = path.join(tmpDir, "small-out");
  fs.mkdirSync(smallOutDir, { recursive: true });
  runTauriIcon([
    smallBadgeSvgPath,
    "-p",
    "16",
    "-p",
    "24",
    "-p",
    "32",
    "-p",
    "48",
    "-p",
    "64",
    "-o",
    smallOutDir,
  ]);

  // Copy crisp simplified 32x32.png and 64x64.png into src-tauri/icons/
  fs.copyFileSync(
    path.join(smallOutDir, "32x32.png"),
    path.join(iconsDir, "32x32.png"),
  );
  fs.copyFileSync(
    path.join(smallOutDir, "64x64.png"),
    path.join(iconsDir, "64x64.png"),
  );

  // 4. Build Hybrid Windows icon.ico (16..64 from TrAi.svg badge, 128..256 from TrAi.png)
  const icoBuffer = buildIco([
    { size: 16, pngBuffer: fs.readFileSync(path.join(smallOutDir, "16x16.png")) },
    { size: 24, pngBuffer: fs.readFileSync(path.join(smallOutDir, "24x24.png")) },
    { size: 32, pngBuffer: fs.readFileSync(path.join(smallOutDir, "32x32.png")) },
    { size: 48, pngBuffer: fs.readFileSync(path.join(smallOutDir, "48x48.png")) },
    { size: 64, pngBuffer: fs.readFileSync(path.join(smallOutDir, "64x64.png")) },
    { size: 128, pngBuffer: fs.readFileSync(path.join(scaledMainDir, "128x128.png")) },
    { size: 256, pngBuffer: fs.readFileSync(path.join(scaledMainDir, "256x256.png")) },
  ]);
  fs.writeFileSync(path.join(iconsDir, "icon.ico"), icoBuffer);

  // 5. Build Hybrid macOS icon.icns (16/32/64 from TrAi.svg badge, 128..1024 with Dock margin from TrAi.png)
  const icnsBuffer = buildIcns([
    { ostype: "icp4", pngBuffer: fs.readFileSync(path.join(smallOutDir, "16x16.png")) },
    { ostype: "ic11", pngBuffer: fs.readFileSync(path.join(smallOutDir, "32x32.png")) },
    { ostype: "icp5", pngBuffer: fs.readFileSync(path.join(smallOutDir, "32x32.png")) },
    { ostype: "ic12", pngBuffer: fs.readFileSync(path.join(smallOutDir, "64x64.png")) },
    { ostype: "ic07", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "128x128.png")) },
    { ostype: "ic13", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "256x256.png")) },
    { ostype: "ic08", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "256x256.png")) },
    { ostype: "ic14", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "512x512.png")) },
    { ostype: "ic09", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "512x512.png")) },
    { ostype: "ic10", pngBuffer: fs.readFileSync(path.join(icnsLargeDir, "1024x1024.png")) },
  ]);
  fs.writeFileSync(path.join(iconsDir, "icon.icns"), icnsBuffer);

  // 6. Generate macOS Menu Bar monochrome template icon (44x44 @2x) from TrAi.svg
  const trayTemplateSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2;">
  <g transform="translate(6, 6) scale(0.88)">
    ${monoVectorGroup}
  </g>
</svg>`;
  const trayTemplateSvgPath = path.join(tmpDir, "tray-template.svg");
  fs.writeFileSync(trayTemplateSvgPath, trayTemplateSvg);

  const trayOutDir = path.join(tmpDir, "tray-out");
  fs.mkdirSync(trayOutDir, { recursive: true });
  runTauriIcon([trayTemplateSvgPath, "-p", "44", "-o", trayOutDir]);
  fs.copyFileSync(
    path.join(trayOutDir, "44x44.png"),
    path.join(iconsDir, "tray-icon.png"),
  );

  // Clean up temporary intermediate source PNG so git repo stays lean
  fs.rmSync(appIconSourcePath, { force: true });

  console.log("Successfully generated hybrid multi-platform icons from TrAi.png & TrAi.svg!");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
