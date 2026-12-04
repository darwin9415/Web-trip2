#!/usr/bin/env sh
# Pemakaian: sh set-base-url.sh https://alamat-baru.example/
set -eu
[ $# -eq 1 ] || { echo "Pemakaian: sh set-base-url.sh https://alamat-baru/"; exit 1; }
NEW="${1%/}"
OLD=$(grep -o 'rel="canonical" href="[^"]*"' index.html | head -1 | sed 's/.*href="//; s/"$//; s#/$##')
[ -n "$OLD" ] || { echo "Canonical di index.html tidak ditemukan"; exit 1; }
case "$NEW" in https://*|http://*) ;; *) echo "Alamat baru harus diawali http:// atau https://"; exit 1 ;; esac
python3 - "$OLD" "$NEW" <<'PY'
from pathlib import Path
import sys

old, new = sys.argv[1:]
extensions = {".html", ".xml", ".txt", ".md", ".py"}
for path in Path(".").rglob("*"):
    if not path.is_file() or ".git" in path.parts or "dist" in path.parts:
        continue
    if path.suffix.lower() not in extensions:
        continue
    text = path.read_text(encoding="utf-8")
    changed = text.replace(old, new)
    if changed != text:
        path.write_text(changed, encoding="utf-8")
print(f"Alamat dasar diperbarui: {old} -> {new}")
PY
