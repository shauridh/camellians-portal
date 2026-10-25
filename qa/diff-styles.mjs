// Usage: node qa/diff-styles.mjs qa/styles-before.json qa/styles-after.json [--limit N]
import { readFileSync } from "node:fs";

const load = (file) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((l) => l.trim())
    .map((l) => {
      // Each line is the eval result: a JSON string holding the snapshot JSON.
      const inner = JSON.parse(l);
      return typeof inner === "string" ? JSON.parse(inner) : inner;
    });

const a = load(process.argv[2]);
const b = load(process.argv[3]);
const limit = Number(process.argv[4]?.replace("--limit", "")) || 40;

if (a.length !== b.length) console.log(`! snapshot count ${a.length} vs ${b.length}`);
let changed = 0;
const samples = [];
for (let i = 0; i < Math.min(a.length, b.length); i++) {
  const ra = a[i].rows;
  const rb = b[i].rows;
  let pageChanges = 0;
  for (let j = 0; j < Math.min(ra.length, rb.length); j++) {
    if (ra[j].k !== rb[j].k) {
      pageChanges++;
      continue;
    }
    for (const key of Object.keys(ra[j])) {
      if (key === "k" || key === "c") continue;
      if (ra[j][key] !== rb[j][key]) {
        pageChanges++;
        if (samples.length < limit)
          samples.push(
            `${a[i].url} @${ra[j].k.split(">").slice(-2).join(">")} [${ra[j].c}]\n   ${key}: ${ra[j][key]} -> ${rb[j][key]}`,
          );
        break;
      }
    }
  }
  if (ra.length !== rb.length)
    samples.push(`${a[i].url}: element count ${ra.length} -> ${rb.length}`);
  if (pageChanges) console.log(`${a[i].url}: ${pageChanges} changed`);
  changed += pageChanges;
}
console.log(`\ntotal changed properties: ${changed}`);
for (const s of samples) console.log("\n" + s);
