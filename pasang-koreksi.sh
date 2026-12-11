#!/usr/bin/env bash
# Pasang koreksi visual Komodo Season Trip (font, warna, mobile).
# Jalankan dari ROOT repo Web-trip2 (folder yang berisi index.html).
set -euo pipefail

ROOT="$(pwd)"
if [[ ! -f "$ROOT/index.html" ]]; then
  echo "Error: jalankan skrip ini dari root repo (folder yang berisi index.html)."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "→ Menyalin release-polish.css (v2)..."
cp -f "$SCRIPT_DIR/release-polish.css" "$ROOT/release-polish.css"

echo "→ Update cache-bust CSS di semua HTML (v=1 → v=2)..."
# Mac & Linux compatible
count=0
while IFS= read -r -d '' f; do
  if grep -q 'release-polish\.css' "$f"; then
    if sed --version >/dev/null 2>&1; then
      sed -i 's/release-polish\.css?v=[0-9]*/release-polish.css?v=2/g' "$f"
      # jika tanpa query string
      sed -i 's|href="release-polish\.css"|href="release-polish.css?v=2"|g' "$f"
    else
      sed -i '' 's/release-polish\.css?v=[0-9]*/release-polish.css?v=2/g' "$f"
      sed -i '' 's|href="release-polish\.css"|href="release-polish.css?v=2"|g' "$f"
    fi
    count=$((count + 1))
  fi
done < <(find "$ROOT" -maxdepth 2 -name '*.html' -print0)

echo "  $count file HTML diperbarui."

if [[ -f "$ROOT/premium.css" ]]; then
  echo "→ Menghapus import Montserrat yang tidak terpakai di premium.css..."
  if sed --version >/dev/null 2>&1; then
    sed -i '/fonts\.googleapis\.com\/css2?family=Montserrat/d' "$ROOT/premium.css"
  else
    sed -i '' '/fonts\.googleapis\.com\/css2?family=Montserrat/d' "$ROOT/premium.css"
  fi
fi

echo ""
echo "Selesai. Langkah berikutnya:"
echo "  1. git add release-polish.css premium.css *.html"
echo "  2. git commit -m 'Visual polish v2: font, warna, mobile select'"
echo "  3. git push"
echo "  4. Hard-refresh browser (Ctrl+Shift+R) setelah GitHub Pages build."
