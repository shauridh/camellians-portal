// Migrate literal font-size / border-radius values onto the locked scales.
// Usage: node qa/migrate-tokens.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";

const FILES = ["src/styles.css", "src/styles-modern.css", "src/styles-glass.css"];

const TYPE = {
  12: "2xs",
  13: "xs",
  14: "sm",
  15: "md",
  16: "lg",
  18: "xl",
  20: "2xl",
  24: "3xl",
  28: "4xl",
  34: "5xl",
  44: "6xl",
};
// Off-scale sizes snap to the nearest step.
const TYPE_SNAP = {
  12.5: 12,
  13.5: 13,
  14.5: 14,
  15.5: 15,
  17: 16,
  18.5: 18,
  19: 18,
  21: 20,
  22: 20,
  23: 24,
  25: 24,
  26: 24,
  27: 28,
  29: 28,
  30: 28,
  31: 28,
  32: 34,
  33: 34,
  52: 44,
};

function typeToken(px) {
  const value = TYPE[px] ? px : TYPE_SNAP[px];
  if (value === undefined) return null;
  return `var(--text-${TYPE[value]})`;
}

function radiusToken(px) {
  if (px >= 999) return "var(--radius-pill)";
  if (px <= 4) return "var(--radius-xs)";
  if (px <= 9) return "var(--radius-sm)";
  if (px <= 14) return "var(--radius-md)";
  if (px <= 18) return "var(--radius-lg)";
  if (px <= 21) return "var(--radius-xl)";
  return "var(--radius-2xl)";
}

let typeHits = 0;
let radiusHits = 0;
const skipped = new Set();

for (const file of FILES) {
  let css = readFileSync(file, "utf8");

  css = css.replace(/font-size:\s*([\d.]+)px/g, (whole, raw) => {
    const px = Number(raw);
    const token = typeToken(px);
    if (!token) {
      skipped.add(`font-size ${raw}px`);
      return whole;
    }
    typeHits++;
    return `font-size: ${token}`;
  });

  css = css.replace(/border-radius:\s*([^;{}]+);/g, (whole, raw) => {
    const parts = raw.trim().split(/\s+/);
    // Zero corners and already-tokenised corners stay; plain px corners migrate.
    if (!parts.every((p) => /^[\d.]+px$/.test(p) || p === "0" || p.startsWith("var(") || p === "inherit")) {
      skipped.add(`radius "${raw.trim()}"`);
      return whole;
    }
    if (!parts.some((p) => /^[\d.]+px$/.test(p))) return whole;
    radiusHits++;
    const mapped = parts
      .map((p) => (/^[\d.]+px$/.test(p) ? radiusToken(Number(p.replace("px", ""))) : p))
      .join(" ");
    return `border-radius: ${mapped};`;
  });

  if (process.argv.includes("--write")) writeFileSync(file, css);
  else void 0;
}

console.log(`font-size -> ${typeHits} replacements`);
console.log(`border-radius -> ${radiusHits} replacements`);
const left = [...skipped].slice(0, 30);
if (left.length) console.log(`skipped (${skipped.size}): ${left.join(", ")}`);
