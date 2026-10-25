// Prune selectors that can no longer match: an unused class anywhere in a
// compound makes that comma-part unreachable. Parts that still contain live
// classes are kept; a rule with no live parts is deleted.
// Usage: node qa/prune-css.mjs [--write]
import { readFileSync, writeFileSync, readdirSync, statSync, copyFileSync, mkdirSync } from "node:fs";
import { join, extname } from "node:path";

const FILES = ["src/styles.css", "src/styles-modern.css", "src/styles-glass.css"];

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

const observed = new Set(JSON.parse(readFileSync("qa/observed-classes.json", "utf8")));
const literals = new Set();
const families = new Set();
for (const file of sourceFiles) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/[A-Za-z][A-Za-z0-9_-]+/g)) literals.add(m[0]);
  for (const m of text.matchAll(/([A-Za-z][A-Za-z0-9-]*?)\$\{/g)) {
    if (m[1].endsWith("-")) families.add(m[1]);
  }
}

function isUsed(cls) {
  if (observed.has(cls) || literals.has(cls)) return true;
  for (const prefix of families) if (cls.startsWith(prefix)) return true;
  return false;
}

function findRules(css) {
  const rules = [];
  const stack = [];
  let i = 0;
  while (i < css.length) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 2;
      continue;
    }
    if (ch === "{") {
      let start = i - 1;
      while (start >= 0 && !";{}".includes(css[start])) start--;
      start += 1;
      stack.push({ preludeStart: start, bodyStart: i });
      i++;
      continue;
    }
    if (ch === "}") {
      const open = stack.pop();
      if (open) rules.push({ ...open, end: i + 1 });
      i++;
      continue;
    }
    i++;
  }
  return rules;
}

const splitParts = (selector) =>
  selector
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(",")
    .map((p) => p.trim().replace(/\s+/g, " "))
    .filter(Boolean);

const classesOf = (part) => [...part.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((m) => m[1]);

mkdirSync("qa/css-backup-2", { recursive: true });
let droppedParts = 0;
let droppedRules = 0;
let rewritten = 0;

for (const file of FILES) {
  const original = readFileSync(file, "utf8");
  copyFileSync(file, file.replace("src/", "qa/css-backup-2/"));
  let css = original;

  const rules = findRules(css).filter(
    (r) =>
      !css.slice(r.preludeStart, r.bodyStart).trim().startsWith("@") &&
      !/^(from|to|\d+%)\b/.test(css.slice(r.preludeStart, r.bodyStart).trim()),
  );

  // Walk backwards so earlier offsets stay valid.
  for (const rule of rules.sort((a, b) => b.bodyStart - a.bodyStart)) {
    const prelude = css.slice(rule.preludeStart, rule.bodyStart);
    if (/:not\(|:is\(|:has\(|:where\(/.test(prelude)) continue;
    const parts = splitParts(prelude);
    if (parts.length === 0) continue;
    const live = parts.filter((p) => {
      const classes = classesOf(p);
      if (classes.length === 0) return true; // element-only part, keep
      return classes.every((c) => isUsed(c));
    });
    if (live.length === parts.length) continue;
    droppedParts += parts.length - live.length;
    if (live.length === 0) {
      css = css.slice(0, rule.preludeStart) + css.slice(rule.end);
      droppedRules++;
    } else {
      const lead = /^\s*/.exec(prelude)?.[0] ?? "";
      const gutter = /\n([ \t]*)\S/.exec(prelude)?.[1] ?? "";
      const sep = prelude.includes("\n") ? `,\n${gutter}` : ", ";
      css =
        css.slice(0, rule.preludeStart) + lead + live.join(sep) + " " + css.slice(rule.bodyStart);
      rewritten++;
    }
  }

  const body = css.replace(/\n{3,}/g, "\n\n");
  if (process.argv.includes("--write")) writeFileSync(file, body);
  console.log(`${file}: ${original.length - body.length} chars smaller`);
}

console.log(`dropped ${droppedParts} selector parts, ${droppedRules} whole rules, rewrote ${rewritten}`);
