// CSS inventory v2: mark a class "used" when the DOM observed it, when it appears
// literally in source, or when it belongs to a class family built from a template
// literal (e.g. `badge badge-${tone}` makes every `badge-*` a live family).
// Usage: node qa/css-inventory.mjs [--dead]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const CSS_FILES = ["src/styles.css", "src/styles-modern.css", "src/styles-glass.css"];

function walk(path, out = []) {
  if (path === "index.html") return out.push(path), out;
  for (const name of readdirSync(path)) {
    const full = join(path, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const sourceFiles = ["src", "convex", "index.html"]
  .flatMap((p) => walk(p))
  .filter((f) => [".tsx", ".ts", ".html"].includes(extname(f)));

const observed = new Set(
  JSON.parse(readFileSync("qa/observed-classes.json", "utf8")),
);

const literals = new Set();
const families = new Set();
for (const file of sourceFiles) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/[A-Za-z][A-Za-z0-9_-]+/g)) literals.add(m[0]);
  // `prefix-${...}` inside a template literal or className string.
  for (const m of text.matchAll(/([A-Za-z][A-Za-z0-9-]*?)\$\{/g)) {
    const prefix = m[1];
    if (prefix.endsWith("-")) families.add(prefix);
  }
}

function isUsed(cls) {
  if (observed.has(cls) || literals.has(cls)) return true;
  for (const prefix of families) if (cls.startsWith(prefix)) return true;
  return false;
}

const report = [];
let totalRules = 0;
for (const file of CSS_FILES) {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of css.matchAll(/(^|[{}])\s*([^{}@;]+?)\s*\{/g)) {
    const selector = m[2].trim().replace(/\s+/g, " ");
    if (!selector || selector.startsWith("%") || /^(from|to)$/i.test(selector)) continue;
    totalRules += 1;
    const classes = [...selector.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((x) => x[1]);
    if (classes.length === 0) continue;
    // Functional pseudo-classes can still match on the other branch, so leave
    // those rules for a human to judge.
    if (/:(not|is|has|where)\(/.test(selector)) continue;
    // Strict: an unused class anywhere in the chain makes the rule unreachable.
    if (classes.some((c) => !isUsed(c))) {
      const line = css.slice(0, m.index).split("\n").length;
      report.push({ file, line, selector, classes });
    }
  }
}

const byFile = Object.fromEntries(CSS_FILES.map((f) => [f, report.filter((r) => r.file === f).length]));
if (process.argv.includes("--dead")) {
  for (const r of report) console.log(`${r.file}:${r.line}  ${r.selector}`);
  console.log(`\n${report.length} unreferenced rules of ${totalRules}`);
} else {
  console.log(JSON.stringify({ totalRules, deadRules: report.length, byFile }, null, 2));
}
