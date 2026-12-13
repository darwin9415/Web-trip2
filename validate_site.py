#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Validator situs statis Komodo Season Trip.

Memeriksa: tautan internal, aset gambar, hreflang, canonical, JSON-LD,
harga, noindex halaman privat, placeholder terlupakan, dan sitemap.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LANGS = ["id", "en", "zh", "ms", "ru", "es", "pt", "it", "de", "fr", "ar"]
errors: list[str] = []
warnings: list[str] = []

ANCHOR_OK = re.compile(r"^#|^[a-z]+:")

def check_file(html_path: Path) -> None:
    doc = html_path.read_text(encoding="utf-8")
    rel = html_path.parent.relative_to(ROOT)
    noindex = "noindex" in doc
    # 1. tautan & aset internal
    for attr in re.findall(r'(?:href|src|data-lb)="([^"]+)"', doc):
        if ANCHOR_OK.match(attr) or attr.startswith("data:"):
            continue
        target = attr.split("#")[0].split("?")[0]
        if not target:
            continue
        p = (html_path.parent / target).resolve()
        if not p.exists():
            errors.append(f"{html_path.relative_to(ROOT)}: tautan rusak -> {attr}")
    # 2. hreflang lengkap pada halaman publik
    if not noindex:
        for i, l in enumerate(LANGS):
            if f'hreflang="{l}"' not in doc:
                errors.append(f"{html_path.relative_to(ROOT)}: hreflang {l} hilang")
        if 'hreflang="x-default"' not in doc:
            errors.append(f"{html_path.relative_to(ROOT)}: x-default hilang")
    # 3. canonical
    if not noindex and '<link rel="canonical"' not in doc:
        errors.append(f"{html_path.relative_to(ROOT)}: canonical hilang")
    # 4. JSON-LD valid
    for i, m in enumerate(re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S)):
        try:
            json.loads(m)
        except Exception as ex:
            errors.append(f"{html_path.relative_to(ROOT)}: JSON-LD #{i + 1} tidak valid: {ex}")
    # 5. placeholder terlupakan (di luar <script>)
    visible = re.sub(r"<script\b.*?</script>", "", doc, flags=re.S)
    for pat in ("TODO", "XXX", "待补充", "undefined", "NaN", "【"):
        if pat in visible:
            errors.append(f"{html_path.relative_to(ROOT)}: placeholder '{pat}' ditemukan")
    # 6. gambar base64 tidak boleh ada lagi
    if "data:image" in doc:
        errors.append(f"{html_path.relative_to(ROOT)}: masih ada gambar base64")
    # 7. harga konsisten
    for slug_price in (("one-day-trip-komodo", 1200000), ("half-day-kelor-manjarite-kalong", 600000),
                       ("city-tour-labuan-bajo", 700000)):
        slug, price = slug_price
        if slug in html_path.name:
            if f'data-price="{price}"' not in doc:
                errors.append(f"{html_path.name}: harga {price} tidak ditemukan")
    # 8. halaman privat harus noindex
    if "admin" in str(rel) or "booking" in str(rel):
        if not noindex:
            errors.append(f"{html_path.relative_to(ROOT)}: harus noindex")
    # 9. viewport
    if 'name="viewport"' not in doc:
        errors.append(f"{html_path.relative_to(ROOT)}: viewport hilang")

def main() -> None:
    pages = sorted(ROOT.rglob("*.html"))
    for p in pages:
        if ".git" in str(p):
            continue
        check_file(p)
    # sitemap: semua URL harus punya file
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    locs = re.findall(r"<loc>(.*?)</loc>", sitemap)
    base = "https://darwin9415.github.io/Web-trip2/"
    for loc in locs:
        rel = loc.replace(base, "").rstrip("/")
        if rel == "":
            f = ROOT / "index.html"
        elif rel.endswith(".html"):
            f = ROOT / rel
        else:
            f = ROOT / rel / "index.html"
        if not f.exists():
            errors.append(f"sitemap: URL tanpa file -> {loc}")
    # robots
    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    for must in ("User-agent: *", "Disallow: /admin/", "Sitemap: https://darwin9415.github.io/Web-trip2/sitemap.xml"):
        if must not in robots:
            errors.append(f"robots.txt: '{must}' hilang")
    # admin & booking tidak boleh ada di sitemap
    for loc in locs:
        if "/admin" in loc or "/booking" in loc:
            errors.append(f"sitemap: halaman privat masuk sitemap -> {loc}")

    print(f"Halaman diperiksa : {len(pages)}")
    print(f"URL sitemap       : {len(locs)}")
    if warnings:
        print("\nPERINGATAN:")
        for w in warnings[:20]:
            print(" -", w)
    if errors:
        print(f"\nGAGAL — {len(errors)} masalah:")
        for e in errors[:60]:
            print(" -", e)
        sys.exit(1)
    print("\nSEMUA PEMERIKSAAN LULUS ✓")

if __name__ == "__main__":
    main()
