// Reports WCAG contrast for text nodes collected by collect-viewport.js.
// Usage: node qa/contrast/sample.mjs <elements.json> <shot.png>
// The screenshot must be taken *after* collect-viewport.js hid every glyph,
// so each sample pixel is the real composited background (glass included).
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";

function decodePng(file) {
  const buf = readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a png");
  let pos = 8;
  let width = 0;
  let height = 0;
  let depth = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colorType = data[9];
      if (depth !== 8) throw new Error(`bit depth ${depth} unsupported`);
      if (data[12] !== 0) throw new Error("interlaced png unsupported");
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  if (!channels) throw new Error(`color type ${colorType} unsupported`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  let src = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[src++];
    const row = raw.subarray(src, src + stride);
    src += stride;
    const cur = out.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev ? prev[x] : 0;
      const c = prev && x >= channels ? prev[x - channels] : 0;
      let value = row[x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = value & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

const channel = (v) => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const ratio = (a, b) => {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
};

const png = decodePng(process.argv[3]);
const elements = JSON.parse(readFileSync(process.argv[2], "utf8"));

const rows = [];
for (const el of elements) {
  const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(el.color);
  if (!m) continue;
  const alpha = m[4] === undefined ? 1 : Number(m[4]);
  const inkRgb = [Number(m[1]), Number(m[2]), Number(m[3])];
  // Sample the middle band of the box, away from borders and rounded corners.
  const x0 = Math.round(el.x + el.w * 0.2);
  const x1 = Math.round(el.x + el.w * 0.8);
  const y0 = Math.round(el.y + el.h * 0.25);
  const y1 = Math.round(el.y + el.h * 0.75);
  if (x0 < 0 || y0 < 0 || x1 >= png.width || y1 >= png.height) continue;
  const samples = [];
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = (y * png.width + x) * png.channels;
      samples.push([png.data[i], png.data[i + 1], png.data[i + 2]]);
    }
  }
  if (!samples.length) continue;
  const lum = (px) => luminance(px);
  // Translucent ink is composited over the measured background, exactly as
  // the browser paints it: ink_eff = a * ink + (1 - a) * bg.
  const composite = (bg) =>
    inkRgb.map((c, i) => Math.round(alpha * c + (1 - alpha) * bg[i]));
  const darkest = samples.reduce((a, b) => (lum(a) <= lum(b) ? a : b));
  const lightest = samples.reduce((a, b) => (lum(a) >= lum(b) ? a : b));
  const size = el.fontSize;
  const weight = Number(el.fontWeight) || 400;
  const large = size >= 24 || (size >= 18.66 && weight >= 700);
  const threshold = large ? 3 : 4.5;
  const inkBase = luminance(inkRgb);
  const against = inkBase < lum(darkest) ? darkest : lightest;
  const value = ratio(luminance(composite(against)), lum(against));
  rows.push({
    text: el.text,
    selector: el.selector,
    size,
    weight,
    ink: el.color,
    bg: `rgb(${against.join(", ")})`,
    ratio: Number(value.toFixed(2)),
    threshold,
    pass: value >= threshold,
  });
}

rows.sort((a, b) => a.ratio - b.ratio);
for (const r of rows) {
  console.log(
    `${r.pass ? "PASS" : "FAIL"} ${String(r.ratio).padEnd(5)} (min ${r.threshold}) ${String(
      r.size,
    ).padEnd(5)}w${String(r.weight).padEnd(4)} ${r.ink} on ${r.bg}  ${r.selector} — "${r.text}"`,
  );
}
console.log(
  `\n${rows.filter((r) => r.pass).length}/${rows.length} pass · ${rows.filter((r) => !r.pass).length} fail`,
);
