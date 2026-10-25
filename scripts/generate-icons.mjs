import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const BG = [31, 96, 68];
const PETALS = [
  [223, 243, 230],
  [196, 230, 209],
  [223, 243, 230],
  [196, 230, 209],
  [223, 243, 230],
];
const INNER_PETALS = [
  [244, 252, 247],
  [205, 235, 216],
  [244, 252, 247],
  [205, 235, 216],
  [244, 252, 247],
];
const CENTER = [244, 197, 66];
const STAMEN = [168, 115, 13];
const LEAF = [124, 185, 140];

/** Titik pada lingkaran bantu (radius r) untuk 5 kelopak dalam dan benang sari. */
function petalPoint(index, count, radius, offset = 0) {
  const angle = offset + (index * 360) / count;
  const rad = (angle * Math.PI) / 180;
  return {
    angle,
    cx: 24 + radius * Math.sin(rad),
    cy: 24 - radius * Math.cos(rad),
  };
}

function ellipseHit(x, y, cx, cy, rx, ry, angle) {
  const rad = (angle * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  const lx = dx * Math.cos(-rad) - dy * Math.sin(-rad);
  const ly = dx * Math.sin(-rad) + dy * Math.cos(-rad);
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

/** Warna untuk satu titik (0..512) memakai koordinat desain 48x48. */
function sample(px, py, size) {
  const u = (px / size) * 48;
  const v = (py / size) * 48;
  // Benang sari dan inti emas di tengah bunga.
  if (ellipseHit(u, v, 24, 24, 3.6, 3.6, 0)) {
    for (let index = 0; index < 5; index += 1) {
      const stamen = petalPoint(index, 5, 2.2);
      if (ellipseHit(u, v, stamen.cx, stamen.cy, 0.55, 0.55, 0)) return STAMEN;
    }
    return CENTER;
  }

  // Kelopak dalam (lebih kecil, digeser 36 derajat dari kelopak luar).
  for (let index = 0; index < 5; index += 1) {
    const petal = petalPoint(index, 5, 6.6, 36);
    if (ellipseHit(u, v, petal.cx, petal.cy, 4.8, 5.8, petal.angle)) {
      return INNER_PETALS[index];
    }
  }

  // Daun kecil di bawah bunga.
  const leaf = ellipseHit(u, v, 19.2, 43, 8, 3.2, -18) || ellipseHit(u, v, 28.8, 43, 8, 3.2, 18);

  // Lima kelopak luar.
  for (let index = 0; index < 5; index += 1) {
    const petal = petalPoint(index, 5, 13.5, 0);
    if (ellipseHit(u, v, petal.cx, petal.cy, 7.4, 8.8, petal.angle)) {
      return PETALS[index];
    }
  }

  if (leaf) return LEAF;
  return BG;
}

function render(size) {
  const data = Buffer.alloc(size * size * 4);
  const samples = 3;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const color = sample(
            x + (sx + 0.5) / samples,
            y + (sy + 0.5) / samples,
            size,
          );
          r += color[0];
          g += color[1];
          b += color[2];
        }
      }
      const total = samples * samples;
      const offset = (y * size + x) * 4;
      data[offset] = Math.round(r / total);
      data[offset + 1] = Math.round(g / total);
      data[offset + 2] = Math.round(b / total);
      data[offset + 3] = 255;
    }
  }
  return data;
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, payload) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), payload]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(size) {
  const raw = render(size);
  const stride = size * 4;
  const scanlines = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    scanlines[y * (stride + 1)] = 0;
    raw.copy(scanlines, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(scanlines, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(`public/icons/icon-${size}.png`, png(size));
  console.log(`wrote public/icons/icon-${size}.png`);
}
