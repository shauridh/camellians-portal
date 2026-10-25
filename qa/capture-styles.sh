#!/usr/bin/env bash
# Usage: bash qa/capture-styles.sh <label>
# Writes qa/styles-<label>.json for every page/tab of the demo app.
set -euo pipefail
S="--session camellians-ledger"
OUT="qa/styles-$1.json"
: > "$OUT"
PAGES=(
  "/"
  "/kabar"
  "/kabar?tab=agenda"
  "/kabar?tab=galeri"
  "/kabar?tab=poling"
  "/kas-limbah?tab=kas"
  "/kas-limbah?tab=limbah"
  "/warga"
  "/profil"
  "/setelan"
  "/tidak-ada"
)
for width in 1440 390; do
  agent-browser $S set viewport "$width" 900 >/dev/null 2>&1 || true
  for p in "${PAGES[@]}"; do
    agent-browser $S eval "history.pushState({}, '', '$p'); window.dispatchEvent(new PopStateEvent('popstate')); 'ok'" >/dev/null 2>&1
    sleep 1.1
    agent-browser $S eval "$(cat qa/style-snapshot.js)" 2>/dev/null | tail -1 >> "$OUT"
    echo >> "$OUT"
  done
done
echo "wrote $OUT ($(wc -l < "$OUT") lines)"
