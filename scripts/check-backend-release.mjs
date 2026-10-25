#!/usr/bin/env node
/**
 * Gerbang rilis: pastikan backend yang dituju sudah menerima `clientKey`.
 *
 * Frontend 0.4.0 mengirim `clientKey` pada sembilan mutation. Deployment yang
 * masih memakai fungsi lama akan menolak argumen itu (validator Convex menolak
 * field tak dikenal), sehingga setiap simpan gagal. Skrip ini membaca function
 * spec langsung dari deployment lalu berhenti dengan exit 1 bila ada yang
 * belum siap — jalankan sebelum build/deploy frontend.
 *
 * Pemakaian:
 *   node scripts/check-backend-release.mjs                # deployment dev default
 *   node scripts/check-backend-release.mjs --prod         # deployment production
 *   node scripts/check-backend-release.mjs --deployment clever-tapir-676  # preview/named
 *   node scripts/check-backend-release.mjs --spec file.json  # spec tersimpan (offline/CI)
 *
 * Deployment preview wajib disebut namanya: `convex function-spec` mengabaikan
 * CONVEX_DEPLOY_KEY kunci preview dan membaca dev yang sedang login, jadi gate
 * tanpa target bisa memberi lulus palsu untuk backend preview.
 */
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const EXPECTED = [
  "kas.js:create",
  "kas.js:pay",
  "waste.js:createDeposit",
  "waste.js:recordSale",
  "info.js:create",
  "agenda.js:create",
  "gallery.js:create",
  "polls.js:create",
  "households.js:save",
];

const SPEC_PREFIX = "function_spec_";

function fail(code, message) {
  console.error(`✗ ${message}`);
  process.exit(code);
}

function findNewestSpec() {
  const files = readdirSync(".")
    .filter((name) => name.startsWith(SPEC_PREFIX) && name.endsWith(".json"))
    .map((name) => ({ name, at: statSync(name).mtimeMs }))
    .sort((a, b) => b.at - a.at);
  return files[0]?.name ?? null;
}

const prod = process.argv.includes("--prod");
const specArgIndex = process.argv.indexOf("--spec");
const specPath = specArgIndex >= 0 ? process.argv[specArgIndex + 1] : null;
const deploymentArgIndex = process.argv.indexOf("--deployment");
const deploymentTarget =
  deploymentArgIndex >= 0 ? process.argv[deploymentArgIndex + 1] : null;

if (deploymentArgIndex >= 0 && !deploymentTarget) {
  fail(2, "--deployment butuh nama deployment, mis. `--deployment clever-tapir-676`.");
}

if (
  !specPath &&
  !prod &&
  !deploymentTarget &&
  (process.env.CONVEX_DEPLOY_KEY ?? "").startsWith("preview:")
) {
  fail(
    2,
    "CONVEX_DEPLOY_KEY berisi kunci preview, tetapi gate tanpa --deployment akan membaca dev. " +
      "Sebutkan deployment preview-nya (namanya tercetak saat `convex deploy`).",
  );
}

let spec;
if (specPath) {
  console.log(`Membaca function spec tersimpan: ${specPath}`);
  try {
    spec = JSON.parse(readFileSync(specPath, "utf8"));
  } catch (error) {
    fail(2, `Function spec tidak terbaca: ${error.message}`);
  }
} else {
  const args = ["convex", "function-spec", "--file"];
  if (prod) args.push("--prod");
  if (deploymentTarget) args.push("--deployment", deploymentTarget);

  const targetLabel = deploymentTarget ?? (prod ? "production" : "dev");
  console.log(`Membaca function spec (${targetLabel})…`);
  // Every argument is a fixed literal, so joining them into one shell command
  // is safe and keeps Node from warning about shell + args on Windows.
  const result = spawnSync(["npx", ...args].join(" "), {
    encoding: "utf8",
    shell: true,
    timeout: 120_000,
  });

  const specFile = findNewestSpec();
  if (result.status !== 0 || !specFile) {
    console.error(result.stderr?.trim() || result.stdout?.trim() || "");
    fail(
      2,
      "Tidak dapat membaca function spec. Periksa login Convex dan nama deployment, lalu ulangi.",
    );
  }

  try {
    spec = JSON.parse(readFileSync(join(".", specFile), "utf8"));
  } catch (error) {
    fail(2, `Function spec tidak terbaca: ${error.message}`);
  } finally {
    try {
      unlinkSync(specFile);
    } catch {
      // Sisa berkas sementara bukan alasan menggagalkan gerbang.
    }
  }
}

const functions = Array.isArray(spec.functions) ? spec.functions : [];
if (functions.length === 0) fail(2, "Function spec kosong; deployment belum berisi fungsi.");

const missing = [];
for (const identifier of EXPECTED) {
  const fn = functions.find((item) => item.identifier === identifier);
  if (!fn) {
    missing.push(`${identifier} — fungsi tidak ditemukan di deployment`);
    continue;
  }
  const fields = fn.args?.type === "object" ? fn.args.value : null;
  if (!fields || !Object.hasOwn(fields, "clientKey")) {
    missing.push(`${identifier} — tidak menerima clientKey`);
  }
}

if (missing.length > 0) {
  console.error(`✗ Backend ${spec.url ?? "(tidak diketahui)"} belum siap untuk frontend baru:`);
  for (const row of missing) console.error(`  · ${row}`);
  console.error(
    "\nPush backend lebih dulu: `npm run backend:push` (dev), `npm run backend:push:prod`,",
  );
  console.error("atau `convex deploy --preview-name <nama>` untuk preview, lalu ulangi gerbang ini.");
  process.exit(1);
}

console.log(`✓ ${spec.url} menerima clientKey pada ${EXPECTED.length} mutation.`);
console.log("  Frontend boleh dibangun dan dideploy.");
