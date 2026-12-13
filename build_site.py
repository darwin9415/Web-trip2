#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
KOMODO SEASON TRIP — Generator situs statis multibahasa.

Membangun seluruh situs dari sumber data:
  - kapal.json          : data paket wisata (nama, itinerary, FAQ, terjemahan)
  - content/{lang}.json : konten UI & halaman informasi per bahasa (11 bahasa)

Output:
  - 11 beranda (index.html + {lang}.html)      -> URL lama dipertahankan
  - 44 halaman paket packages/{slug}-{lang}.html -> URL lama dipertahankan
  - 7 halaman info × 11 bahasa (about-us, contact, privacy-policy, terms, safety, faq, gallery)
  - 11 halaman booking + blog index ×11 + artikel blog ×33
  - sitemap.xml, robots.txt

Jalankan dari root repo:  python3 scripts/build_site.py
"""
from __future__ import annotations

import copy
import json
import re
from pathlib import Path
from urllib.parse import quote
from xml.etree.ElementTree import Element, SubElement, ElementTree

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://darwin9415.github.io/Web-trip2"
WA = "6285337591753"
WA_DISPLAY = "+62 853-3759-1753"
EMAIL = "komodoseasontriplabuanbajo@gmail.com"
ADDRESS = "Jalan Alo Tanis, Labuan Bajo, Nusa Tenggara Timur, Indonesia"
MAPS_EMBED = ("https://www.google.com/maps?q=" + quote("Jalan Alo Tanis, Labuan Bajo, Indonesia") + "&output=embed")

LANGS = ["id", "en", "zh", "ms", "ru", "es", "pt", "it", "de", "fr", "ar"]
LANG_NAMES = {
    "id": "Bahasa Indonesia", "en": "English", "zh": "中文（简体）", "ms": "Bahasa Melayu",
    "ru": "Русский", "es": "Español", "pt": "Português", "it": "Italiano",
    "de": "Deutsch", "fr": "Français", "ar": "العربية",
}
OG_LOCALE = {"id": "id_ID", "en": "en_US", "zh": "zh_CN", "ms": "ms_MY", "ru": "ru_RU",
             "es": "es_ES", "pt": "pt_PT", "it": "it_IT", "de": "de_DE", "fr": "fr_FR", "ar": "ar_AR"}

HOMEFILE = {"id": "index.html", **{l: f"{l}.html" for l in LANGS if l != "id"}}

# Harga resmi (dari pemilik usaha — jangan diubah tanpa persetujuan)
# urutan boat di kapal.json: one-day, half-day, charter, city-tour
PACKAGES = [
    {"slug": "one-day-trip-komodo", "price": 1200000, "old": 1500000, "unit": "per_person", "prefix": "pukaya", "img": "pukaya-cover.webp", "cover_alt": "Speedboat PUKAYA melaju menuju Taman Nasional Komodo"},
    {"slug": "half-day-kelor-manjarite-kalong", "price": 600000, "old": 700000, "unit": "per_person", "prefix": "halfday", "img": "halfday-user-cover-sunset.webp", "cover_alt": "Matahari terbenam di perairan Pulau Kalong"},
    {"slug": "private-charter-speedboat", "price": None, "old": None, "unit": "per_group", "prefix": "charter", "img": "charter-cover.webp", "cover_alt": "Speedboat saat senja"},
    {"slug": "city-tour-labuan-bajo", "price": 700000, "old": None, "unit": "per_person", "prefix": "citytour", "img": "citytour-cover.webp", "cover_alt": "Kolam jernih di dalam Gua Rangko"},
]
CHARTER_SLUG = "private-charter-speedboat"

INFO_PAGES = ["about-us", "contact", "privacy-policy", "terms", "safety", "faq", "gallery"]
# gambar artikel dipetakan kata kunci karena slug artikel berbeda di tiap bahasa
def blog_post_img(slug: str) -> str:
    s = slug.lower()
    if any(k in s for k in ("tiket", "ticket", "门票", "билет", "entrada", "bilhete", "bigliett", "تذاكر", "entrada", "entré")):
        return "komodo.jpg"
    if any(k in s for k in ("persiapan", "preparation", "packing", "准备", "подготовк", "preparac", "prepara", "vorbereitung", "تحضير")):
        return "padar.jpg"
    return "hero.webp"

RATES_FALLBACK = {"IDR": 1, "USD": 15800, "EUR": 17200, "AUD": 10500, "SGD": 11800, "CNY": 2200, "MYR": 3550, "GBP": 20100}
RATES_DATE = "2026-12-01"
CURRENCIES = ["IDR", "USD", "EUR", "AUD", "SGD", "CNY", "MYR", "GBP"]

DEST_IMG = {
    "padar": "padar.jpg", "komodo": "komodo.jpg", "pink": "pink.jpg", "kelor": "kelor.jpg",
    "rangko": "batu.jpg", "sylvia": "sylvia.jpg",
}

# ---------------------------------------------------------------- util
import html as _html


def e(v) -> str:
    return _html.escape(str(v if v is not None else ""), quote=True)

def fmt_idr(n: int) -> str:
    return "Rp " + f"{n:,}".replace(",", ".")

def shorten(text: str, limit: int = 158) -> str:
    text = re.sub(r"\s+", " ", str(text or "")).strip()
    if len(text) <= 160:
        return text
    cut = text[:limit]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:—-") + "…"

def merged_package(base: dict, lang: str) -> dict:
    out = copy.deepcopy(base)
    tr = out.pop("tr", {})
    loc = {} if lang == "id" else (tr.get(lang) or tr.get("en") or {})
    out.update(copy.deepcopy(loc))
    return out

# ---------------------------------------------------------------- muat data
KAPAL = json.loads((ROOT / "kapal.json").read_text(encoding="utf-8"))
CONTENT = {l: json.loads((ROOT / "content" / f"{l}.json").read_text(encoding="utf-8")) for l in LANGS}
BOATS = KAPAL["boats"]

def pkg_data(idx: int, lang: str) -> dict:
    """Gabungkan data kapal.json + harga resmi + path gambar."""
    merged = merged_package(BOATS[idx], lang)
    meta = PACKAGES[idx]
    merged["slug"] = meta["slug"]
    merged["price_int"] = meta["price"]
    merged["old_int"] = meta["old"]
    merged["unit"] = meta["unit"]
    merged["img"] = meta["img"]
    merged["cover_alt"] = meta["cover_alt"]
    # gal dengan path file relatif root
    merged["gal_files"] = [[f"assets/img/{g[0]}", g[1] if len(g) > 1 else ""] for g in merged.get("gal", [])]
    return merged

def duration_of(pkg: dict) -> str:
    for k, v in pkg.get("sp", []):
        if k.strip().lower() in ("durasi", "duration", "时长", "tempoh", "продолжительность", "duración", "duração", "durata", "dauer", "durée", "المدة"):
            return str(v)
    return ""

# ---------------------------------------------------------------- ikon SVG
IC = {
    "pin": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    "calendar": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    "users": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    "clock": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    "check": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    "star": '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
    "search": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    "wa": '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
    "globe": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/></svg>',
    "wallet": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>',
    "shield": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>',
    "compass": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z"/></svg>',
    "handshake": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg>',
    "leaf": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    "zap": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/></svg>',
    "chat": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/></svg>',
    "heart": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    "phone": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>',
    "mail": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    "arrow": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    "arrow-back": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
    "close": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    "menu": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    "chev-l": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    "chev-r": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    "image": '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>',
    "book": '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
    "sun": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    "up": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
}

# ---------------------------------------------------------------- hreflang & nav
def lang_url(kind: str, ident: str, lang: str, rel: str = "") -> str:
    """URL halaman untuk bahasa tertentu. kind: home|info|pkg|booking|blogidx|post|admin."""
    if kind == "home":
        return "" if lang == "id" else f"{lang}.html"
    if kind == "info":
        return f"{ident}/" if lang == "id" else f"{ident}/{lang}.html"
    if kind == "pkg":
        return f"packages/{ident}-{lang}.html"
    if kind == "booking":
        return "booking/" if lang == "id" else f"booking/{lang}.html"
    if kind == "blogidx":
        return "blog/" if lang == "id" else f"blog/{lang}.html"
    if kind == "post":
        return f"blog/{ident}/" if lang == "id" else f"blog/{ident}/{lang}.html"
    return ""

def hreflang_block(url_for) -> str:
    lines = [f'<link rel="alternate" hreflang="{l}" href="{BASE}/{url_for(l).lstrip("/")}">' for l in LANGS]
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{BASE}/{url_for("id").lstrip("/")}">')
    return "\n  ".join(lines)

def nav_html(c: dict, lang: str, active: str, rel: str, kind: str, ident: str, url_for=None) -> str:
    """Navbar lengkap. rel = prefix path ('' | '../' | '../../'). url_for(l) = URL root-relatif per bahasa."""
    ui = c["ui"]; n = ui["nav"]
    if url_for is None:
        url_for = lambda l: lang_url(kind, ident, l)
    home = f"{rel}{HOMEFILE[lang]}"
    links = [
        ("packages", n["packages"], f"{HOMEFILE[lang]}#packages" if kind == "home" else home + "#packages"),
        ("destinations", n["destinations"], f"{HOMEFILE[lang]}#destinations" if kind == "home" else home + "#destinations"),
        ("gallery", n["gallery"], f"{rel}gallery/" + ("" if lang == "id" else f"{lang}.html")),
        ("blog", n["blog"], f"{rel}blog/" + ("" if lang == "id" else f"{lang}.html")),
        ("about", n["about"], f"{rel}about-us/" + ("" if lang == "id" else f"{lang}.html")),
        ("faq", n["faq"], f"{rel}faq/" + ("" if lang == "id" else f"{lang}.html")),
        ("contact", n["contact"], f"{rel}contact/" + ("" if lang == "id" else f"{lang}.html")),
    ]
    nav_l = "".join(f'<li><a href="{e(u)}"{" aria-current=\"page\"" if k == active else ""}>{e(t)}</a></li>' for k, t, u in links)
    langs = "".join(
        f'<li><a href="{e(rel + url_for(l).lstrip("/")) if url_for(l).strip("/") else e(rel + HOMEFILE[l])}"'
        f' hreflang="{l}" lang="{l}"{" aria-current=\"true\"" if l == lang else ""}>{e(LANG_NAMES[l])}<span class="code">{l.upper()}</span></a></li>'
        for l in LANGS)
    cur = "".join(f'<button type="button" data-setcur="{cur}">{cur}</button>' for cur in CURRENCIES)
    return f'''<header class="nav" id="top">
  <div class="wrap nav-inner">
    <a class="brand" href="{home}" aria-label="Komodo Season Trip">
      <img class="logo-light" src="{rel}assets/img/logo-white.svg" alt="" width="220" height="59">
      <img class="logo-dark" src="{rel}assets/img/logo.svg" alt="" width="220" height="59">
    </a>
    <nav aria-label="{e(ui['common']['menu'])}"><ul class="nav-links">{nav_l}</ul></nav>
    <div class="nav-cta">
      <button type="button" class="icon-btn" data-search-open aria-label="{e(ui['common']['search'])}">{IC['search']}</button>
      <div class="drop">
        <button type="button" class="icon-btn" aria-haspopup="true" aria-expanded="false" aria-label="{e(ui['common']['language'])}">{IC['globe']}<span>{lang.upper()}</span></button>
        <ul class="drop-menu hide" role="menu">{langs}</ul>
      </div>
      <div class="drop">
        <button type="button" class="icon-btn" id="cur-btn" aria-haspopup="true" aria-expanded="false" aria-label="{e(ui['common']['currency'])}">{IC['wallet']}<span>IDR</span></button>
        <ul class="drop-menu hide" role="menu">{cur}</ul>
      </div>
      <a class="btn btn-primary btn-sm btn-book-desktop" href="{rel}{lang_url('booking', '', lang).lstrip('/')}">{e(n['book'])}</a>
      <button type="button" class="nav-toggle" id="nav-toggle" aria-label="{e(ui['common']['menu'])}" aria-expanded="false" aria-controls="mnav">{IC['menu']}</button>
    </div>
  </div>
</header>
<div class="mnav" id="mnav">
  <div class="mnav-back"></div>
  <div class="mnav-panel">
    <div class="mnav-head">
      <img src="{rel}assets/img/logo.svg" alt="Komodo Season Trip" width="170" height="45">
      <button type="button" class="mnav-close" id="mnav-close" aria-label="{e(ui['common']['menu_close'])}">{IC['close']}</button>
    </div>
    <ul class="mnav-links">{
      "".join(f'<li><a href="{e(u)}"><span class="n">{i + 1:02d}</span>{e(t)}</a></li>' for i, (k, t, u) in enumerate(links))
    }</ul>
    <div class="mnav-foot">
      <a class="btn btn-primary btn-block" href="{rel}{lang_url('booking', '', lang).lstrip('/')}">{e(n['book'])}</a>
      <div class="mnav-langs">{
        "".join(f'<a href="{e(rel + (url_for(l).lstrip("/") or HOMEFILE[l]))}" hreflang="{l}"{" aria-current=\"true\"" if l == lang else ""}>{e(LANG_NAMES[l])}</a>' for l in LANGS)
      }</div>
    </div>
  </div>
</div>'''

def footer_html(c: dict, lang: str, rel: str) -> str:
    f = c["ui"]["footer"]; nav = c["ui"]["nav"]; cm = c["ui"]["common"]
    pkgs = "".join(f'<li><a href="{rel}packages/{p["slug"]}-{lang}.html">{e(pkg_data(i, lang)["n"])}</a></li>' for i, p in enumerate(PACKAGES))
    explore = [
        (nav["about"], f"{rel}about-us/" + ("" if lang == "id" else f"{lang}.html")),
        (nav["faq"], f"{rel}faq/" + ("" if lang == "id" else f"{lang}.html")),
        (nav["gallery"], f"{rel}gallery/" + ("" if lang == "id" else f"{lang}.html")),
        (nav["blog"], f"{rel}blog/" + ("" if lang == "id" else f"{lang}.html")),
        (nav["contact"], f"{rel}contact/" + ("" if lang == "id" else f"{lang}.html")),
        (nav["terms"] if "terms" in nav else c["meta"]["terms_title"].split("|")[0].strip(), f"{rel}terms/" + ("" if lang == "id" else f"{lang}.html")),
        (c["meta"]["privacy_title"].split("|")[0].strip(), f"{rel}privacy-policy/" + ("" if lang == "id" else f"{lang}.html")),
    ]
    exp = "".join(f'<li><a href="{e(u)}">{e(t)}</a></li>' for t, u in explore)
    year = "2026"
    lang_links = "".join(f'<a href="{rel}{HOMEFILE[l]}" hreflang="{l}">{l.upper()}</a>' for l in LANGS)
    return f'''<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <img src="{rel}assets/img/logo-white.svg" alt="Komodo Season Trip" width="220" height="59">
        <p>{e(f['about'])}</p>
        <div class="foot-pay">{e(f['payment_note'])}</div>
      </div>
      <div><h4>{e(f['explore'])}</h4><ul>{exp}</ul></div>
      <div><h4>{e(f['our_trips'])}</h4><ul>{pkgs}</ul></div>
      <div>
        <h4>{e(f['contact'])}</h4>
        <ul>
          <li class="foot-c">{IC['pin']}<span>{e(f['address'])}</span></li>
          <li class="foot-c">{IC['phone']}<a href="https://wa.me/{WA}" target="_blank" rel="noopener">{WA_DISPLAY}</a></li>
          <li class="foot-c">{IC['mail']}<a href="mailto:{EMAIL}">{EMAIL}</a></li>
        </ul>
        <p class="foot-pay" style="margin-top:14px">{e(f['partner_note'])}</p>
      </div>
    </div>
    <div class="foot-bar">
      <span>© {year} Komodo Season Trip Labuan Bajo. {e(f['rights'])}</span>
      <nav class="lang-links" aria-label="Language">{lang_links}</nav>
    </div>
  </div>
</footer>'''

def fab_html(c: dict, wa_msg: str) -> str:
    cm = c["ui"]["common"]
    return f'''<div class="fab">
  <button type="button" class="fab-top" aria-label="Top">{IC['up']}</button>
  <a class="fab-wa" href="https://wa.me/{WA}?text={quote(wa_msg)}" target="_blank" rel="noopener" aria-label="WhatsApp">{IC['wa']}</a>
</div>
<div class="search-modal" id="search-modal" role="dialog" aria-modal="true" aria-label="{e(cm['search'])}">
  <div class="search-back" style="position:absolute;inset:0"></div>
  <div class="search-box">
    <div class="search-input">{IC['search']}<input id="search-input" type="search" placeholder="{e(cm['search_ph'])}" autocomplete="off"><kbd>Esc</kbd></div>
    <div class="search-results" id="search-results"></div>
  </div>
</div>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Gallery">
  <button type="button" class="lb-close" data-lb-close aria-label="{e(cm['close'])}">{IC['close']}</button>
  <button type="button" class="lb-nav lb-prev" data-lb-prev aria-label="{e(cm['prev'])}">{IC['chev-l']}</button>
  <button type="button" class="lb-nav lb-next" data-lb-next aria-label="{e(cm['next'])}">{IC['chev-r']}</button>
  <img id="lb-img" alt="">
  <p class="lb-cap" id="lb-cap"></p>
  <p class="lb-cnt" id="lb-cnt"></p>
</div>'''

def shell(c: dict, lang: str, *, title: str, desc: str, active: str, kind: str, ident: str,
          rel: str, body: str, scripts: str = "", jsonld: str = "", noindex: bool = False,
          extra_head: str = "", url_for=None) -> str:
    """Kerangka halaman lengkap. url_for(l) opsional untuk halaman dengan slug per-bahasa (blog)."""
    ui = c["ui"]; cm = ui["common"]
    if url_for is None:
        url_for = lambda l: lang_url(kind, ident, l)
    dir_attr = ' dir="rtl"' if lang == "ar" else ""
    robots = "noindex,nofollow" if noindex else "index,follow,max-image-preview:large"
    canonical = BASE + "/" + (url_for(lang).lstrip("/") or "")
    og_img = f"{BASE}/assets/img/og-komodo.jpg"
    return f'''<!doctype html>
<html lang="{lang}"{dir_attr}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="robots" content="{robots}">
<meta name="theme-color" content="#0A2540">
<link rel="canonical" href="{e(canonical)}">
{"" if noindex else hreflang_block(url_for)}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Komodo Season Trip">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{e(canonical)}">
<meta property="og:image" content="{og_img}">
<meta property="og:locale" content="{OG_LOCALE[lang]}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{e(title)}">
<meta name="twitter:description" content="{e(desc)}">
<meta name="twitter:image" content="{og_img}">
<link rel="icon" type="image/png" sizes="32x32" href="{rel}assets/img/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="{rel}assets/img/favicon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{rel}assets/css/site.css?v=4">
{extra_head}
{jsonld}
</head>
<body>
<a class="skip-link" href="#main">{e(cm['home'])}</a>
{nav_html(c, lang, active, rel, kind, ident, url_for)}
<main id="main">
{body}
</main>
{footer_html(c, lang, rel)}
{fab_html(c, wa_msg_for(kind, ident, c))}
<script src="{rel}assets/js/config.js?v=1"></script>
<script>
window.KST={{lang:"{lang}",wa:"{WA}",api:(typeof KST_API_URL!=="undefined"?KST_API_URL:""),rates:KST_RATES_FALLBACK,ratesDate:KST_RATES_DATE,t:{{no_result:{json.dumps(cm['no_result'], ensure_ascii=False)},est:{json.dumps(cm['estimate'], ensure_ascii=False)}}},search:{json.dumps(search_index(c, lang, rel), ensure_ascii=False)}}};
</script>
<script src="{rel}assets/js/site.js?v=6" defer></script>
{scripts}
</body>
</html>'''

def wa_msg_for(kind: str, ident: str, c: dict) -> str:
    name = c["lang"]
    home = c["ui"]["nav"]["home"]
    if kind == "pkg":
        return f"Hello Komodo Season Trip, I would like to ask about this package: {ident}"
    if kind in ("info", "blogidx", "post", "home", "booking", "admin"):
        return "Hello Komodo Season Trip! I would like to ask about a trip in Labuan Bajo."
    return "Hello Komodo Season Trip!"

def search_index(c: dict, lang: str, rel: str) -> list:
    """Indeks pencarian halaman ini (paket, destinasi, info, artikel) dalam bahasa aktif."""
    idx = []
    for i, meta in enumerate(PACKAGES):
        p = pkg_data(i, lang)
        idx.append({"t": p["n"], "k": f"trip package tour paket {meta['slug']} {fmt_idr(meta['price']) if meta['price'] else 'charter'}",
                    "u": rel + f"packages/{meta['slug']}-{lang}.html", "c": c["ui"]["nav"]["packages"], "i": "&#9878;"})
    for d in c["home"]["dest"]["items"]:
        idx.append({"t": d["name"], "k": f"destination pulau island beach bukit gua {d['id']} {d['loc']}",
                    "u": rel + HOMEFILE[lang] + "#destinations", "c": c["home"]["dest"]["title"], "i": "&#128506;"})
    faqs = [(q, a) for q, a in c["faq_page"]["items"][:13]]
    for q, a in faqs[:6]:
        idx.append({"t": q, "k": q.lower()[:60], "u": rel + info_url("faq", lang), "c": "FAQ", "i": "&#10067;"})
    for key, metakey in (("about-us", "about_title"), ("contact", "contact_title"), ("privacy-policy", "privacy_title"), ("terms", "terms_title"), ("safety", "safety_title"), ("gallery", "gallery_title")):
        idx.append({"t": c["meta"][metakey].split("|")[0].strip(), "k": key + " page halaman",
                    "u": rel + info_url(key, lang), "c": c["ui"]["nav"]["home"], "i": "&#128218;"})
    idx.append({"t": c["meta"]["blog_title"].split("|")[0].strip(), "k": "blog artikel article",
                "u": rel + lang_url("blogidx", "", lang), "c": c["ui"]["nav"]["blog"], "i": "&#128218;"})
    for post in c["posts"]:
        idx.append({"t": post["title"], "k": post["excerpt"][:70].lower(), "u": rel + f"blog/{post['slug']}/" + ("" if lang == "id" else f"{lang}.html"), "c": c["home"]["blog"]["title"], "i": "&#128221;"})
    return idx

def info_url(page: str, lang: str) -> str:
    return lang_url("info", page, lang).lstrip("/")


# Judul & deskripsi SEO beranda — dipertahankan dari situs lama demi kontinuitas
HOME_TITLES = {
    "id": "Paket Wisata Komodo dari Labuan Bajo | Komodo Season Trip",
    "en": "Komodo Island Tours from Labuan Bajo | Komodo Season Trip",
    "zh": "拉布安巴霍出发科莫多岛旅游｜Komodo Season Trip",
    "ms": "Pakej Komodo dari Labuan Bajo | Komodo Season Trip",
    "ru": "Туры на остров Комодо из Лабуан-Баджо | Komodo Season Trip",
    "es": "Tours de Komodo desde Labuan Bajo | Komodo Season Trip",
    "pt": "Passeios a Komodo saindo de Labuan Bajo | Komodo Season Trip",
    "it": "Tour di Komodo da Labuan Bajo | Komodo Season Trip",
    "de": "Komodo-Touren ab Labuan Bajo | Komodo Season Trip",
    "fr": "Excursions à Komodo depuis Labuan Bajo | Komodo Season Trip",
    "ar": "رحلات جزر كومودو من لابوان باجو | Komodo Season Trip",
}
HOME_DESCRIPTIONS = {
    "id": "Tur Komodo dari Labuan Bajo: one day trip speedboat, half day sunset Kalong, private charter, dan city tour. Pemesanan mudah via WhatsApp — DP 30%, penjemputan gratis.",
    "en": "Komodo National Park trips from Labuan Bajo: luxury speedboat day trips, half-day Kalong sunset, private charters and city tours. Easy booking on WhatsApp.",
    "zh": "科莫多国家公园旅游，拉布安巴霍出发：快艇一日游、卡龙岛日落半日游、私人包船及市区游。WhatsApp 轻松预订。",
    "ms": "Lawatan Komodo dari Labuan Bajo: pakej sehari bot laju, sunset Kalong, sewaan bot persendirian dan city tour. Tempahan mudah melalui WhatsApp.",
    "ru": "Туры по Комодо из Лабуан-Баджо: поездка на скоростном катере, закат на Калонге, частный чартер и экскурсия по городу. Бронирование через WhatsApp.",
    "es": "Tours por Komodo desde Labuan Bajo: excursión en lancha, atardecer en Kalong, chárter privado y city tour. Reserva fácil por WhatsApp.",
    "pt": "Passeios em Komodo saindo de Labuan Bajo: lancha de um dia, pôr do sol em Kalong, barco privativo e city tour. Reserva fácil pelo WhatsApp.",
    "it": "Tour a Komodo da Labuan Bajo: escursione in motoscafo, tramonto a Kalong, charter privato e city tour. Prenotazione facile su WhatsApp.",
    "de": "Komodo-Touren ab Labuan Bajo: Tagestour mit Speedboot, Sonnenuntergang in Kalong, privater Charter und Citytour. Einfache Buchung per WhatsApp.",
    "fr": "Excursions à Komodo depuis Labuan Bajo : speedboat, coucher de soleil à Kalong, bateau privé et city tour. Réservation facile sur WhatsApp.",
    "ar": "رحلات كومودو من لابوان باجو: جولة بالقارب السريع، غروب كالونغ، قارب خاص، وجولة مدينة. حجز سهل عبر واتساب.",
}


# ---------------------------------------------------------------- BERANDA
def home_jsonld(c: dict, lang: str) -> str:
    ui = c["ui"]
    agency = {
        "@context": "https://schema.org", "@type": "TravelAgency",
        "name": "Komodo Season Trip", "telephone": "+62" + WA[2:],
        "email": EMAIL, "address": {"@type": "PostalAddress", "streetAddress": "Jalan Alo Tanis",
                                     "addressLocality": "Labuan Bajo", "addressRegion": "Nusa Tenggara Timur",
                                     "addressCountry": "ID"},
        "areaServed": "Labuan Bajo, Flores, Indonesia", "url": f"{BASE}/",
        "priceRange": "Rp600.000 - Rp1.200.000",
    }
    trips = []
    for i, meta in enumerate(PACKAGES):
        p = pkg_data(i, lang)
        trip = {"@type": "TouristTrip", "name": p["n"], "description": shorten(p.get("d", ""), 200),
                "provider": {"@type": "TravelAgency", "name": "Komodo Season Trip"},
                "url": f"{BASE}/packages/{meta['slug']}-{lang}.html"}
        if meta["price"]:
            trip["offers"] = {"@type": "Offer", "priceCurrency": "IDR", "price": meta["price"],
                              "availability": "https://schema.org/InStock"}
        trips.append(trip)
    graph = [agency] + trips
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def render_home(lang: str) -> str:
    c = CONTENT[lang]
    ui = c["ui"]; h = c["home"]; cm = ui["common"]; bk = c["booking"]
    # --- hero ---
    pkg_opts = "".join(
        f'<option value="{m["slug"]}">{e(pkg_data(i, lang)["n"])}</option>' for i, m in enumerate(PACKAGES))
    guests_opts = "".join(f'<option value="{g}"{" selected" if g == 2 else ""}>{g}</option>' for g in range(1, 13))
    badges = "".join(
        f'<div class="hbadge">{IC["check"]}<span><b>{e(b[0])}</b><small>{e(b[1])}</small></span></div>'
        for b in h["badges"])
    # --- kartu paket ---
    cards = []
    for i, meta in enumerate(PACKAGES):
        p = pkg_data(i, lang)
        dur = duration_of(p)
        if p["price_int"]:
            price_html = (f'<div class="price"><small>{e(cm["from"])}</small>'
                          f'<span class="p-row">{f"<del>{fmt_idr(p['old_int'])}</del>" if p["old_int"] else ""}'
                          f'<strong data-price="{p["price_int"]}">{fmt_idr(p["price_int"])}</strong>'
                          f'<em>{e(cm["per_person"])}</em></span>'
                          f'<span class="cur-est hide" style="font-size:.72rem;color:var(--muted)"></span></div>')
        else:
            price_html = (f'<div class="price"><small>&nbsp;</small><span class="p-row">'
                          f'<strong style="font-size:1.05rem">{e(bk["labels"]["charter"].split(".")[0])}</strong></span>'
                          f'<span class="cur-est hide" style="font-size:.72rem;color:var(--muted)"></span></div>')
        cards.append(f'''<article class="card rv">
  <div class="card-media">
    <img src="assets/img/{e(p["img"])}" alt="{e(p["cover_alt"])}" loading="lazy" width="800" height="500">
    <span class="tag card-tag{" priv" if not p["price_int"] else ""}">{e(p.get("tag") or "")}</span>
    {f'<span class="card-dur">{IC["clock"]} {e(dur)}</span>' if dur else ""}
  </div>
  <div class="card-body">
    <h3><a href="packages/{meta["slug"]}-{lang}.html">{e(p["n"])}</a></h3>
    <p class="card-loc">{IC["pin"]}<span>{e(p["w"])}</span></p>
    <p class="card-desc">{e(shorten(p["d"], 150))}</p>
    <div class="card-price-row">
      {price_html}
    </div>
    <div class="card-actions">
      <a class="btn btn-outline btn-sm" href="packages/{meta["slug"]}-{lang}.html">{e(cm["view_details"])}</a>
      <a class="btn btn-primary btn-sm" href="{lang_url("booking", "", lang)}?p={meta["slug"]}">{e(cm["book_now"])}</a>
    </div>
  </div>
</article>''')
    # --- kartu destinasi ---
    dest = []
    for d in h["dest"]["items"]:
        dest.append(f'''<a class="dest-card rv" href="{HOMEFILE[lang]}#packages">
  <img src="assets/img/{DEST_IMG[d["id"]]}" alt="{e(d["name"])} — {e(d["loc"])}" loading="lazy" width="600" height="800">
  <div class="dest-body"><span class="loc">{IC["pin"]} {e(d["loc"])}</span><h3>{e(d["name"])}</h3><p>{e(d["desc"])}</p></div>
</a>''')
    # --- why ---
    why = "".join(f'''<article class="why-card rv"><div class="why-ic">{IC["check"]}</div><h3>{e(w["h"])}</h3><p>{e(w["p"])}</p></article>''' for w in h["why"]["items"])
    # --- steps ---
    steps = "".join(f'''<article class="step-card rv"><div class="step-n">{i + 1}</div><h3>{e(s["t"])}</h3><p>{e(s["d"])}</p></article>''' for i, s in enumerate(h["steps"]["items"]))
    # --- galeri preview (6 foto) ---
    gal_prev = [
        ("hero.webp", h["dest"]["items"][0]["name"], "dest"),
        ("pukaya-01.webp", pkg_data(0, lang)["gal_files"][0][1], "boat"),
        ("pink.jpg", h["dest"]["items"][2]["name"], "dest"),
        ("halfday-06.webp", pkg_data(1, lang)["gal_files"][5][1], "boat"),
        ("batu.jpg", h["dest"]["items"][4]["name"], "city"),
        ("citytour-02.webp", pkg_data(3, lang)["gal_files"][1][1], "city"),
    ]
    gal = "".join(
        f'''<button type="button" class="gal-item rv" data-lb="assets/img/{f}" data-lb-alt="{e(cap)}" data-cat="{cat}">
  <img src="assets/img/{f}" alt="{e(cap)}" loading="lazy" width="400" height="400"><span class="gal-cap">{e(cap)}</span></button>'''
        for f, cap, cat in gal_prev)
    # --- FAQ (5 teratas) ---
    faq_items = "".join(
        f'<details class="faq-item rv"><summary>{e(q)}</summary><div class="a">{e(a)}</div></details>'
        for q, a in c["faq_page"]["items"][:5])
    # --- blog ---
    posts = ""
    for post in c["posts"]:
        posts += f'''<article class="post-card rv">
  <div class="post-media"><img src="assets/img/{blog_post_img(post["slug"])}" alt="{e(post["title"])}" loading="lazy" width="600" height="338"></div>
  <div class="post-body">
    <div class="post-meta"><span>{post["date"]}</span><span>{e(post["read"])}</span></div>
    <h3><a href="blog/{post["slug"]}/{"" if lang == "id" else lang + ".html"}">{e(post["title"])}</a></h3>
    <p>{e(post["excerpt"])}</p>
    <a class="post-link" href="blog/{post["slug"]}/{"" if lang == "id" else lang + ".html"}">{e(cm["read_more"])} {IC["arrow"]}</a>
  </div>
</article>'''
    # --- kontak ---
    contact_cards = f'''
    <div class="cinfo-card rv"><span class="cinfo-ic">{IC["pin"]}</span><div><b>{e(h["contact"]["addr_l"])}</b><p>{e(ui["footer"]["address"])}</p></div></div>
    <div class="cinfo-card wa rv"><span class="cinfo-ic">{IC["phone"]}</span><div><b>{e(h["contact"]["wa_l"])} — {e(h["contact"]["wa_l"] and c["contact"]["wa_note"] or "")}</b><p><a href="https://wa.me/{WA}" target="_blank" rel="noopener">{WA_DISPLAY}</a></p></div></div>
    <div class="cinfo-card rv"><span class="cinfo-ic">{IC["mail"]}</span><div><b>{e(h["contact"]["email_l"])} — {e(c["contact"]["email_note"])}</b><p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div></div>'''
    body = f'''<!-- HERO -->
<section class="hero">
  <div class="hero-bg"><img src="assets/img/hero.webp" alt="{e(h["dest"]["items"][0]["name"])} — {e(ui["tagline"])}" fetchpriority="high" width="1600" height="903"></div>
  <div class="wrap hero-inner">
    <p class="eyebrow">{e(h["hero_eyebrow"])}</p>
    <h1>{e(h["hero_title"])}</h1>
    <p class="hero-lead">{e(h["hero_lead"])}</p>
    <div class="hero-cta">
      <a class="btn btn-primary" href="{lang_url("booking", "", lang)}">{e(h["hero_cta"])} {IC["arrow"]}</a>
      <a class="btn btn-ghost" href="#packages">{e(h["hero_cta2"])}</a>
    </div>
    <div class="hero-badges">{badges}</div>
    <form class="qf" id="quick-form" data-booking="{lang_url("booking", "", lang)}" aria-label="{e(h["qf"]["title"])}">
      <div class="qf-title">{IC["calendar"]} {e(h["qf"]["title"])}</div>
      <div class="qf-grid">
        <div class="field"><label for="qf-date">{e(h["qf"]["date"])}</label><input type="date" id="qf-date" name="date"></div>
        <div class="field"><label for="qf-guests">{e(h["qf"]["guests"])}</label><select id="qf-guests" name="guests">{guests_opts}</select></div>
        <div class="field"><label for="qf-package">{e(h["qf"]["package"])}</label><select id="qf-package" name="p">{pkg_opts}</select></div>
        <button class="btn btn-teal" type="submit">{e(h["qf"]["submit"])}</button>
      </div>
    </form>
  </div>
</section>

<!-- PAKET -->
<section class="sec" id="packages">
  <div class="wrap">
    <div class="sec-head center">
      <p class="eyebrow">{e(ui["tagline"])}</p>
      <h2>{e(ui["nav"]["packages"])}</h2>
      <p class="lead">{e(h["dest"]["lead"])}</p>
    </div>
    <div class="grid-cards">{''.join(cards)}</div>
  </div>
</section>

<!-- DESTINASI -->
<section class="sec sec-tint" id="destinations">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["dest"]["title"])}</p><h2>{e(h["dest"]["title"])}</h2><p class="lead">{e(h["dest"]["lead"])}</p></div>
    <div class="grid-dest">{''.join(dest)}</div>
  </div>
</section>

<!-- WHY -->
<section class="sec sec-alt" id="why">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["why"]["title"])}</p><h2>{e(h["why"]["title"])}</h2><p class="lead">{e(h["why"]["lead"])}</p></div>
    <div class="grid-why">{why}</div>
  </div>
</section>

<!-- CARA -->
<section class="sec sec-navy" id="how">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["steps"]["title"])}</p><h2>{e(h["steps"]["title"])}</h2><p class="lead">{e(h["steps"]["lead"])}</p></div>
    <div class="grid-steps">{steps}</div>
  </div>
</section>

<!-- GALERI -->
<section class="sec" id="gallery">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["gallery"]["title"])}</p><h2>{e(h["gallery"]["title"])}</h2><p class="lead">{e(h["gallery"]["lead"])}</p></div>
    <div class="grid-gal" data-lb-group>{gal}</div>
    <p style="text-align:center;margin-top:30px"><a class="btn btn-outline" href="gallery/{"" if lang == "id" else lang + ".html"}">{e(h["gallery"]["cta"])} {IC["arrow"]}</a></p>
  </div>
</section>

<!-- ULASAN -->
<section class="sec sec-tint" id="reviews">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["reviews"]["title"])}</p><h2>{e(h["reviews"]["title"])}</h2><p class="lead">{e(h["reviews"]["lead"])}</p></div>
    <div class="grid-reviews" id="reviews-box">
      <div class="reviews-empty">{IC["star"]}<p>{e(h["reviews"]["empty"])}</p></div>
    </div>
  </div>
</section>

<!-- FAQ -->
<section class="sec sec-alt" id="faq">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["faq"]["title"])}</p><h2>{e(h["faq"]["title"])}</h2><p class="lead">{e(h["faq"]["lead"])}</p></div>
    <div class="faq-list">{faq_items}</div>
    <p style="text-align:center;margin-top:28px"><a class="btn btn-outline" href="faq/{"" if lang == "id" else lang + ".html"}">{e(h["faq"]["cta"])} {IC["arrow"]}</a></p>
  </div>
</section>

<!-- BLOG -->
<section class="sec" id="blog">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["blog"]["title"])}</p><h2>{e(h["blog"]["title"])}</h2><p class="lead">{e(h["blog"]["lead"])}</p></div>
    <div class="grid-blog">{posts}</div>
    <p style="text-align:center;margin-top:28px"><a class="btn btn-outline" href="blog/{"" if lang == "id" else lang + ".html"}">{e(h["blog"]["cta"])} {IC["arrow"]}</a></p>
  </div>
</section>

<!-- KONTAK -->
<section class="sec sec-navy" id="contact">
  <div class="wrap">
    <div class="sec-head center"><p class="eyebrow">{e(h["contact"]["title"])}</p><h2>{e(h["contact"]["title"])}</h2><p class="lead">{e(h["contact"]["lead"])}</p></div>
    <div class="contact-grid">
      <div class="cinfo">{contact_cards}
        <a class="btn btn-primary" href="https://wa.me/{WA}?text={quote("Hello Komodo Season Trip! I would like to ask about a trip in Labuan Bajo.")}" target="_blank" rel="noopener">{e(h["contact"]["cta"])}</a>
        <p style="font-size:.82rem;color:#9FB8C8">{e(h["contact"]["response_note"])}</p>
      </div>
      <div class="map-frame"><iframe src="{MAPS_EMBED}" loading="lazy" title="{e(h["contact"]["map_title"])}" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    </div>
  </div>
</section>'''
    return shell(
        c, lang,
        title=HOME_TITLES[lang],
        desc=HOME_DESCRIPTIONS[lang],
        active="", kind="home", ident="", rel="",
        body=body, jsonld=home_jsonld(c, lang),
        # booking.js juga di beranda: handler form cepat "Mulai pesanan Anda" ada di file ini
        scripts='<script src="assets/js/booking.js?v=2" defer></script>')

# ---------------------------------------------------------------- PAKET
def render_package_page(idx: int, lang: str) -> str:
    meta = PACKAGES[idx]
    p = pkg_data(idx, lang)
    c = CONTENT[lang]
    ui = c["ui"]; cm = ui["common"]; bk = c["booking"]
    slug = meta["slug"]
    name = p["n"]
    desc = shorten(p.get("d", ""), 158)
    dur = duration_of(p)
    specs = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in p.get("sp", []))
    it_html = "".join(f'<li><time>{e(t)}</time><span>{e(x)}</span></li>' for t, x in p.get("it", []))
    it_note = f'<p class="form-note">{e(p["itn"])}</p>' if p.get("itn") else ""
    warn = f'<aside class="warning form-ok" style="display:flex;gap:12px;align-items:flex-start">{IC["shield"]}<p>{e(p["warn"])}</p></aside>' if p.get("warn") else ""
    details = ""
    for sec in p.get("info", []):
        blocks = []
        for b in sec.get("b", []):
            if b[0] == "p":
                blocks.append(f"<p>{e(b[1])}</p>")
            elif b[0] == "note":
                blocks.append(f'<p class="form-note">{e(b[1])}</p>')
            elif b[0] == "ul":
                blocks.append("<ul>" + "".join(f"<li>{e(i)}</li>" for i in b[1]) + "</ul>")
        details += f'<section class="doc"><h2>{e(sec.get("t", ""))}</h2>{"".join(blocks)}</section>'
    faq = "".join(f'<details class="faq-item"><summary>{e(q)}</summary><div class="a">{e(a)}</div></details>' for q, a in p.get("faq", []))
    gal = "".join(
        f'''<button type="button" class="gal-item rv" data-lb="../{f}" data-lb-alt="{e(cap)}" data-cat="boat">
  <img src="../{f}" alt="{e(cap)}" loading="lazy" width="400" height="400"><span class="gal-cap">{e(cap)}</span></button>'''
        for f, cap in p["gal_files"][:8])
    price_block = ""
    if p["price_int"]:
        price_block = f'''<div class="summary-rows">
  <div><span>{e(bk["total"])} / {e(cm["per_person"])}</span><b data-price="{p["price_int"]}">{fmt_idr(p["price_int"])}</b></div>
  <div><span>{e(bk["dp"])}</span><b data-price="{round(p["price_int"] * 0.3)}">{fmt_idr(round(p["price_int"] * 0.3))}</b></div>
</div>
<p class="summary-dp">{e(c["terms"]["sections"][2]["p"][0].split(".")[0])}.</p>'''
    else:
        price_block = f'<p class="summary-dp">{e(bk["labels"]["charter"])}</p>'
    body = f'''
<article class="package">
  <div class="wrap pkg-crumbs"><nav class="crumbs" aria-label="Breadcrumb"><a href="../{HOMEFILE[lang]}">{e(cm["home"])}</a> › <span>{e(name)}</span></nav></div>
  <div class="pkg-hero" style="display:grid;gap:26px;padding-top:20px">
    <div class="pkg-media" style="border-radius:26px;overflow:hidden;box-shadow:var(--shadow-lg)">
      <img src="../assets/img/{e(p["img"])}" alt="{e(p["cover_alt"])}" width="1200" height="750" fetchpriority="high" style="width:100%;aspect-ratio:16/10;object-fit:cover">
    </div>
    <div class="wrap">
      <p class="eyebrow">{e(p.get("tag") or "")}</p>
      <h1 style="margin-top:10px">{e(name)}</h1>
      <p class="card-loc" style="margin-top:12px;font-size:1rem">{IC["pin"]} {e(p["w"])}{(" · " + e(dur)) if dur else ""}</p>
      <p style="margin-top:14px;max-width:64ch;color:#41556A">{e(p.get("d", ""))}</p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="../{lang_url("booking", "", lang)}?p={slug}">{e(cm["book_now"])} {IC["arrow"]}</a>
        <a class="btn btn-ghost" style="color:var(--navy);border-color:var(--line-2)" href="https://wa.me/{WA}?text={quote(f'Hello Komodo Season Trip, I would like to ask about this package: {name}')}" target="_blank" rel="noopener">{e(ui["common"]["wa"])}</a>
      </div>
    </div>
  </div>
  <div class="wrap pkg-wrap">
    <div>
      <section class="sec" style="padding-block:0 34px">
        <h2 style="font-size:1.4rem;margin-bottom:16px">{e(c["ui"]["common"]["view_details"])}</h2>
        <dl class="specs" style="display:grid;gap:10px">{specs}</dl>
      </section>
      {warn}
      <section class="sec" style="padding-block:34px">
        <h2 style="font-size:1.4rem;margin-bottom:18px">{e(p.get("rt") or "Itinerary")}</h2>
        <ol class="itinerary" style="display:grid;gap:0;list-style:none">{it_html}</ol>
        {it_note}
      </section>
      {details if details else ''}
      {f'<section class="sec" style="padding-block:34px"><h2 style="font-size:1.4rem;margin-bottom:18px">{e(p.get("faqt") or c["faq_page"]["general_h"])}</h2><div class="faq-list" style="margin:0">{faq}</div></section>' if faq else ''}
      <section class="sec sec-tint" style="border-radius:26px;padding:34px">
        <h2 style="font-size:1.4rem;margin-bottom:18px">{e(c["ui"]["nav"]["gallery"])}</h2>
        <div class="grid-gal" data-lb-group>{gal}</div>
      </section>
    </div>
    <aside style="position:sticky;top:92px;align-self:start">
      <div class="summary-card">
        <div class="summary-body">
          <h3 style="font-size:1.1rem">{e(name)}</h3>
          {price_block}
          <a class="btn btn-primary btn-block" href="../{lang_url("booking", "", lang)}?p={slug}">{e(cm["book_now"])}</a>
          <p class="summary-note">{e(bk["note_public"])}</p>
        </div>
      </div>
    </aside>
  </div>
</article>'''
    trip = {"@context": "https://schema.org", "@type": "TouristTrip", "name": name,
            "description": p.get("d", ""), "url": f"{BASE}/packages/{slug}-{lang}.html",
            "image": [f"{BASE}/assets/img/{p['img']}"],
            "provider": {"@type": "TravelAgency", "name": "Komodo Season Trip", "url": f"{BASE}/"}}
    if p["price_int"]:
        trip["offers"] = {"@type": "Offer", "priceCurrency": "IDR", "price": p["price_int"]}
    bread = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": cm["home"], "item": f"{BASE}/{'' if lang == 'id' else HOMEFILE[lang]}"},
        {"@type": "ListItem", "position": 2, "name": name, "item": f"{BASE}/packages/{slug}-{lang}.html"}]}
    jsonld = ("<script type=\"application/ld+json\">" +
              json.dumps({"@context": "https://schema.org", "@graph": [trip, bread]}, ensure_ascii=False).replace("</", "<\\/") +
              "</script>")
    return shell(c, lang, title=f"{name.split(' · ')[0]} | Komodo Season Trip", desc=desc,
                 active="packages", kind="pkg", ident=slug, rel="../", body=body, jsonld=jsonld,
                 extra_head='<style>body{background:linear-gradient(180deg,var(--bg-2),var(--bg) 300px)}</style>')

# ---------------------------------------------------------------- INFO
def page_hero(c: dict, lang: str, title: str, lead: str, crumb: str, rel: str) -> str:
    cm = c["ui"]["common"]
    return f'''<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{rel}{HOMEFILE[lang]}">{e(cm["home"])}</a> › <span>{e(crumb)}</span></nav>
    <h1>{e(title)}</h1>
    <p class="lead">{e(lead)}</p>
  </div>
</section>'''

def render_info_page(page: str, lang: str) -> str:
    c = CONTENT[lang]
    cm = c["ui"]["common"]
    rel = "../"
    body = ""
    scripts = ""
    if page == "about-us":
        d = c["about"]
        secs = "".join(f'<section class="doc rv"><h2>{e(s["h"])}</h2>{"".join(f"<p>{e(p)}</p>" for p in s["p"])}</section>' for s in d["sections"])
        body = page_hero(c, lang, d["title"], d["lead"], c["ui"]["nav"]["about"], rel) + f'''
<section class="sec"><div class="wrap" style="display:grid;grid-template-columns:1fr 340px;gap:40px">
  <div>{secs}</div>
  <aside style="position:sticky;top:92px;align-self:start">
    <div class="form-card">
      <h3 style="font-size:1.05rem">{e(c["home"]["contact"]["title"])}</h3>
      <p class="form-note" style="margin:10px 0 16px">{e(c["home"]["contact"]["lead"])}</p>
      <a class="btn btn-primary btn-block" href="https://wa.me/{WA}?text={quote('Hello Komodo Season Trip!')}" target="_blank" rel="noopener">{e(c["home"]["contact"]["cta"])}</a>
      <a class="btn btn-outline btn-block" style="margin-top:10px" href="../{lang_url("booking", "", lang)}">{e(c["ui"]["nav"]["book"])}</a>
    </div>
  </aside>
</div></section>
<style>@media(max-width:960px){{.wrap[style*="340px"]{{grid-template-columns:1fr!important}}aside{{position:static!important}}}}</style>'''
    elif page == "contact":
        d = c["contact"]
        subjects = "".join(f'<option value="{e(s)}">{e(s)}</option>' for s in d["fields"]["subjects"])
        body = page_hero(c, lang, d["title"], d["lead"], c["ui"]["nav"]["contact"], rel) + f'''
<section class="sec"><div class="contact-grid">
  <div>
    <h3 style="font-size:1.2rem;margin-bottom:16px">{e(d["info_title"])}</h3>
    <div class="cinfo">
      <div class="cinfo-card"><span class="cinfo-ic">{IC["pin"]}</span><div><b>{e(d["address_l"])}</b><p>{e(c["ui"]["footer"]["address"])}</p></div></div>
      <div class="cinfo-card wa"><span class="cinfo-ic">{IC["phone"]}</span><div><b>{e(d["wa_l"])} — {e(d["wa_note"])}</b><p><a href="https://wa.me/{WA}" target="_blank" rel="noopener">{WA_DISPLAY}</a></p></div></div>
      <div class="cinfo-card"><span class="cinfo-ic">{IC["mail"]}</span><div><b>{e(d["email_l"])} — {e(d["email_note"])}</b><p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div></div>
      <div class="cinfo-card"><span class="cinfo-ic">{IC["clock"]}</span><div><b>{e(cm["wa"])}</b><p>{e(d["response_note"])}</p></div></div>
    </div>
    <div class="map-frame" style="margin-top:16px"><iframe src="{MAPS_EMBED}" loading="lazy" title="{e(c["home"]["contact"]["map_title"])}" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
  </div>
  <div class="form-card">
    <h3 style="font-size:1.2rem">{e(d["form_title"])}</h3>
    <p class="form-note" style="margin:8px 0 18px">{e(d["form_lead"])}</p>
    <form id="inquiry-form" novalidate>
      <div class="form-grid">
        <div class="field"><label for="iq-name">{e(d["fields"]["name"])} <span class="required-star">*</span></label><input id="iq-name" name="name" type="text" maxlength="80" autocomplete="name" required></div>
        <div class="field"><label for="iq-email">{e(d["fields"]["email"])} <span class="required-star">*</span></label><input id="iq-email" name="email" type="email" maxlength="120" autocomplete="email" required></div>
        <div class="field"><label for="iq-phone">{e(d["fields"]["phone"])}</label><input id="iq-phone" name="phone" type="tel" maxlength="24" autocomplete="tel"></div>
        <div class="field"><label for="iq-subject">{e(d["fields"]["subject"])}</label><select id="iq-subject">{subjects}</select></div>
        <div class="field full"><label for="iq-message">{e(d["fields"]["message"])} <span class="required-star">*</span></label><textarea id="iq-message" maxlength="1500" placeholder="{e(d["fields"]["message_ph"])}" required></textarea></div>
        <div class="full"><label class="consent"><input type="checkbox" id="iq-consent"><span>{e(d["fields"]["consent"])}</span></label></div>
        <input type="text" id="iq-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
        <p class="form-err hide" id="iq-err" role="alert"></p>
        <div class="full"><button class="btn btn-primary" type="submit" id="iq-submit">{e(d["fields"]["send"])}</button><button class="btn btn-primary hide" type="button" id="iq-sending" disabled>{e(cm["sending"])}</button></div>
      </div>
    </form>
    <div class="form-ok hide" id="iq-ok"><b>{e(d["fields"]["success_title"])}</b><p style="margin-top:8px">{e(d["fields"]["success_body"])}</p></div>
    <div class="hide" id="iq-fallback" style="margin-top:14px"><div class="form-err">{e(d["email_note"])}.</div><a class="btn btn-teal" id="iq-wa-fallback" style="margin-top:12px" target="_blank" rel="noopener">{e(cm["wa"])}</a></div>
  </div>
</div></section>'''
        scripts = f'<script>window.KST_BOOKING_TEXT={json.dumps(c["booking"], ensure_ascii=False)};</script>\n<script src="../assets/js/booking.js?v=2" defer></script>'
    elif page in ("privacy-policy", "terms", "safety"):
        key = {"privacy-policy": "privacy", "terms": "terms", "safety": "safety"}[page]
        d = c[key]
        secs = "".join(
            f'<section class="doc rv"><h2>{e(s["h"])}</h2>{"".join(f"<p>{e(p)}</p>" for p in s["p"])}</section>'
            for s in d["sections"])
        body = page_hero(c, lang, d["title"], d["lead"], d["title"], rel) + f'''
<section class="sec"><div class="wrap doc">
  <span class="doc-updated{' hide' if not d.get('updated') else ''}">{IC["calendar"]} {e(d.get("updated") or "")}</span>
  {secs}
</div></section>'''
    elif page == "faq":
        d = c["faq_page"]
        general = "".join(f'<details class="faq-item rv"><summary>{e(q)}</summary><div class="a">{e(a)}</div></details>' for q, a in d["items"])
        pkg_sections = ""
        for i, meta in enumerate(PACKAGES):
            p = pkg_data(i, lang)
            faq = "".join(f'<details class="faq-item rv"><summary>{e(q)}</summary><div class="a">{e(a)}</div></details>' for q, a in p.get("faq", []))
            if faq:
                pkg_sections += f'<h3 class="faq-cat">{IC["compass"]} {e(p["n"])}</h3><div class="faq-list">{faq}</div>'
        body = page_hero(c, lang, c["meta"]["faq_title"].split("|")[0].strip(), d["lead"], c["ui"]["nav"]["faq"], rel) + f'''
<section class="sec"><div class="wrap doc">
  <h3 class="faq-cat">{IC["chat"]} {e(d["general_h"])}</h3>
  <div class="faq-list" style="margin:0">{general}</div>
  {pkg_sections}
  <p style="margin-top:34px;text-align:center"><a class="btn btn-primary" href="https://wa.me/{WA}?text={quote('Hello Komodo Season Trip!')}" target="_blank" rel="noopener">{e(cm["wa"])}</a></p>
</div></section>'''
    elif page == "gallery":
        g = c["gallery_page"]
        items = []
        for d in c["home"]["dest"]["items"]:
            items.append((DEST_IMG[d["id"]], d["name"], "dest"))
        for d in c["home"]["dest"]["items"][:2]:
            pass
        items.append(("hero.webp", c["home"]["dest"]["items"][0]["name"], "dest"))
        items.append(("waerebo.jpg", "Wae Rebo", "dest"))
        items.append(("bg.webp", "Labuan Bajo", "dest"))
        for i in range(9):
            items.append((f"pukaya-{i+1:02d}.webp", pkg_data(0, lang)["gal_files"][i][1], "boat"))
        for i in range(10):
            items.append((f"halfday-{i+1:02d}.webp", pkg_data(1, lang)["gal_files"][i][1], "boat"))
        for i in range(5):
            items.append((f"charter-{i+1:02d}.webp", pkg_data(2, lang)["gal_files"][i][1], "boat"))
        for i in range(8):
            items.append((f"citytour-{i+1:02d}.webp", pkg_data(3, lang)["gal_files"][i][1], "city"))
        items.append(("sylvia.jpg", c["home"]["dest"]["items"][5]["name"], "city"))
        gal = "".join(
            f'''<button type="button" class="gal-item rv{' tall' if i % 7 == 3 else ''}" data-lb="../assets/img/{f}" data-lb-alt="{e(cap)}" data-cat="{cat}">
  <img src="../assets/img/{f}" alt="{e(cap)}" loading="lazy" width="400" height="400"><span class="gal-cap">{e(cap)}</span></button>'''
            for i, (f, cap, cat) in enumerate(items))
        chips = "".join(
            f'<button type="button" class="chip{" on" if k == "*" else ""}" data-gal-filter="{k}">{e(v)}</button>'
            for k, v in [("*", g["cats"]["all"]), ("dest", g["cats"]["dest"]), ("boat", g["cats"]["boat"]), ("city", g["cats"]["city"])])
        body = page_hero(c, lang, c["meta"]["gallery_title"].split("|")[0].strip(), g["lead"], c["ui"]["nav"]["gallery"], rel) + f'''
<section class="sec"><div class="wrap">
  <div class="filters">{chips}</div>
  <div class="grid-gal" data-lb-group>{gal}</div>
</div></section>'''
    meta_title = c["meta"][{"about-us": "about_title", "contact": "contact_title", "privacy-policy": "privacy_title",
                            "terms": "terms_title", "safety": "safety_title", "faq": "faq_title", "gallery": "gallery_title"}[page]]
    return shell(c, lang, title=meta_title, desc=meta_title and c["meta"][{"about-us": "about_desc", "contact": "contact_desc",
                "privacy-policy": "privacy_desc", "terms": "terms_desc", "safety": "safety_desc", "faq": "faq_desc",
                "gallery": "gallery_desc"}[page]], active=page.split("-")[0] if page != "about-us" else "about",
                 kind="info", ident=page, rel=rel, body=body, scripts=scripts)

# ---------------------------------------------------------------- BOOKING
def render_booking(lang: str) -> str:
    c = CONTENT[lang]
    b = c["booking"]; cm = c["ui"]["common"]; ui = c["ui"]
    pkg_opts = "".join(f'<option value="{m["slug"]}"{" selected" if m["slug"] == PACKAGES[0]["slug"] else ""}>{e(pkg_data(i, lang)["n"])}</option>' for i, m in enumerate(PACKAGES))
    guests = "".join(f'<option value="{g}"{" selected" if g == 2 else ""}>{g}</option>' for g in range(1, 21))
    kst_pkgs = {m["slug"]: {"name": pkg_data(i, lang)["n"], "price": m["price"], "img": "../assets/img/" + m["img"]} for i, m in enumerate(PACKAGES)}
    steps = "".join(f'<span class="step-p{" on" if i == 0 else ""}" data-step-label>{e(s)}</span>' for i, s in enumerate(b["steps"]))
    body = f'''
<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="../{HOMEFILE[lang]}">{e(cm["home"])}</a> › <span>{e(b["title"])}</span></nav>
    <h1>{e(b["title"])}</h1>
    <p class="lead">{e(b["lead"])}</p>
  </div>
</section>
<section class="sec"><div class="wrap bookk-grid" id="bk-steps">
  <div>
    <div class="steps-h">{steps}</div>
    <form class="form-card" id="booking-form" novalidate>
      <div class="form-grid">
        <div class="field full"><label for="bk-package">{e(b["labels"]["package"])} <span class="required-star">*</span></label><select id="bk-package" name="package">{pkg_opts}</select></div>
        <div class="field"><label for="bk-date">{e(b["labels"]["date"])} <span class="required-star">*</span></label><input type="date" id="bk-date" name="date" required></div>
        <div class="field"><label for="bk-guests">{e(b["labels"]["guests"])} <span class="required-star">*</span></label><select id="bk-guests" name="guests">{guests}</select></div>
        <div class="field"><label for="bk-name">{e(b["labels"]["name"])} <span class="required-star">*</span></label><input id="bk-name" name="name" type="text" maxlength="80" autocomplete="name" required></div>
        <div class="field"><label for="bk-email">{e(b["labels"]["email"])} <span class="required-star">*</span></label><input id="bk-email" name="email" type="email" maxlength="120" autocomplete="email" required></div>
        <div class="field full"><label for="bk-wa">{e(b["labels"]["wa"])} <span class="required-star">*</span></label><input id="bk-wa" name="wa" type="tel" maxlength="20" placeholder="08xxxxxxxxxx / 62xxxxxxxxxx" autocomplete="tel" required></div>
        <div class="field full"><label for="bk-pickup">{e(b["labels"]["pickup"])} <span class="required-star">*</span></label><input id="bk-pickup" name="pickup" type="text" maxlength="160" placeholder="{e(b["labels"]["pickup_ph"])}" required></div>
        <div class="field full"><label for="bk-notes">{e(b["labels"]["notes"])}</label><textarea id="bk-notes" name="notes" maxlength="500" placeholder="{e(b["labels"]["notes_ph"])}"></textarea></div>
        <div class="full"><label class="consent"><input type="checkbox" id="bk-terms"><span>{e(b["labels"]["terms"])}</span></label></div>
        <div class="full"><label class="consent"><input type="checkbox" id="bk-privacy"><span>{e(b["labels"]["privacy"])}</span></label></div>
        <input type="text" id="bk-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
        <p class="form-err hide full" id="bk-err" role="alert"></p>
        <div class="full"><button class="btn btn-primary btn-block" type="submit" id="bk-submit">{e(b["submit"])}</button>
        <button class="btn btn-primary btn-block hide" type="button" id="bk-sending" disabled>{e(b["sending"])}</button></div>
      </div>
    </form>
    <div class="form-card hide" id="bk-success">
      <div class="success-box">
        <div class="success-ic">{IC["check"]}</div>
        <h2 style="font-size:1.5rem">{e(b["success_title"])}</h2>
        <p style="margin-top:10px">{e(b["success_body"])}</p>
        <div class="code-box" id="bk-code">—</div>
        <p class="form-note" style="max-width:52ch;margin:0 auto">{e(b["success_note"])}</p>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:24px;flex-wrap:wrap">
          <a class="btn btn-teal" id="bk-wa-confirm" target="_blank" rel="noopener">{IC["wa"]} {e(b["wa_confirm"])}</a>
        </div>
        <div class="summary-card" style="margin-top:26px;text-align:start"><div class="summary-body">
          <h3 style="font-size:1rem">{e(b["wa_summary_title"])}</h3>
          <div class="summary-rows" id="bk-summary-clone"></div>
        </div></div>
      </div>
    </div>
    <div class="form-card hide" id="bk-fallback">
      <div class="success-box">
        <div class="form-err" style="display:block" id="bk-fb-msg"></div>
        <p class="form-note" style="margin:14px 0">{e(b["note_public"])}</p>
        <a class="btn btn-teal" id="bk-wa-fallback" target="_blank" rel="noopener">{IC["wa"]} {e(cm["wa"])}</a>
      </div>
    </div>
  </div>
  <aside class="bookk-summary">
    <div class="summary-card">
      <div class="summary-media"><img id="bk-img" src="../assets/img/{PACKAGES[0]["img"]}" alt="{e(pkg_data(0, lang)["n"])}" width="800" height="450"></div>
      <div class="summary-body">
        <h3 id="bk-name-label">{e(pkg_data(0, lang)["n"])}</h3>
        <div class="summary-rows">
          <div><span>{e(b["total"])}</span><b id="bk-total" data-price="{PACKAGES[0]["price"] or 0}">{fmt_idr(PACKAGES[0]["price"] or 0)}</b></div>
          <div><span>{e(b["dp"])}</span><b id="bk-dp" data-price="{round((PACKAGES[0]["price"] or 0) * 0.3)}">{fmt_idr(round((PACKAGES[0]["price"] or 0) * 0.3))}</b></div>
        </div>
        <p class="summary-dp hide" id="bk-charter-note">{e(b["labels"]["charter"])}</p>
        <p class="summary-note">{e(b["note_public"])}</p>
      </div>
    </div>
  </aside>
</div></section>'''
    L = dict(c["booking"])
    CHARTER_SHORT = {"id": "Sesuai permintaan", "en": "On request", "zh": "按需报价", "ms": "Atas permintaan",
                     "ru": "По запросу", "es": "A solicitud", "pt": "Sob consulta", "it": "Su richiesta",
                     "de": "Auf Anfrage", "fr": "Sur demande", "ar": "حسب الطلب"}
    L["charter_short"] = CHARTER_SHORT[lang]
    # fallback teks JS: ambil dari konten bila ada (None = JS memakai pesan default)
    # fallback teks JS: null = JS memakai pesan default yang sesuai
    WA_INTRO = {"id": "Halo, saya baru mengirim pemesanan melalui website.",
                "en": "Hello, I just submitted a booking through the website.",
                "zh": "您好，我刚通过网站提交了预订。",
                "ms": "Helo, saya baru menghantar tempahan melalui laman web.",
                "ru": "Здравствуйте, я только что отправил бронирование через сайт.",
                "es": "Hola, acabo de enviar una reserva a través del sitio web.",
                "pt": "Olá, acabei de enviar uma reserva pelo site.",
                "it": "Salve, ho appena inviato una prenotazione dal sito.",
                "de": "Hallo, ich habe gerade eine Buchung über die Website gesendet.",
                "fr": "Bonjour, je viens d'envoyer une réservation via le site.",
                "ar": "مرحبًا، لقد أرسلت للتو حجزًا عبر الموقع."}
    L["wa_msg_intro"] = WA_INTRO[lang]
    L["wa_msg_intro_inq"] = WA_INTRO[lang]
    L["err_fast"] = L.get("err_send")
    L["err_msg_short"] = None
    L["err_consent"] = None
    L["err_pkg"] = None
    L["total"] = b.get("total", "Total")
    L["dp"] = b.get("dp", "DP 30%")
    scripts = (
        '<script>window.KST_PACKAGES=' + json.dumps(kst_pkgs, ensure_ascii=False) + ';</script>\n'
        '<script>window.KST_BOOKING_TEXT=' + json.dumps(L, ensure_ascii=False) + ';</script>\n'
        '<script src="../assets/js/booking.js?v=2" defer></script>'
    )
    return shell(c, lang, title=c["meta"]["booking_title"], desc=c["meta"]["booking_desc"],
                 active="book", kind="booking", ident="", rel="../", body=body,
                 scripts=scripts, noindex=True)

# ---------------------------------------------------------------- BLOG
def render_blog_index(lang: str) -> str:
    c = CONTENT[lang]
    cards = ""
    for post in c["posts"]:
        cards += f'''<article class="post-card rv">
  <div class="post-media"><img src="../assets/img/{blog_post_img(post["slug"])}" alt="{e(post["title"])}" loading="lazy" width="600" height="338"></div>
  <div class="post-body">
    <div class="post-meta"><span>{post["date"]}</span><span>{e(post["read"])}</span></div>
    <h3><a href="../blog/{post["slug"]}/{"" if lang == "id" else lang + ".html"}">{e(post["title"])}</a></h3>
    <p>{e(post["excerpt"])}</p>
    <a class="post-link" href="../blog/{post["slug"]}/{"" if lang == "id" else lang + ".html"}">{e(c["ui"]["common"]["read_more"])} {IC["arrow"]}</a>
  </div>
</article>'''
    body = page_hero(c, lang, c["meta"]["blog_title"].split("|")[0].strip(), c["blog_page"]["lead"], c["ui"]["nav"]["blog"], "../") + f'''
<section class="sec"><div class="wrap"><div class="grid-blog">{cards}</div></div></section>'''
    return shell(c, lang, title=c["meta"]["blog_title"], desc=c["meta"]["blog_desc"],
                 active="blog", kind="blogidx", ident="", rel="../", body=body)

def render_blog_post(idx: int, lang: str) -> str:
    post = CONTENT[lang]["posts"][idx]
    c = CONTENT[lang]
    cm = c["ui"]["common"]

    def post_url(l: str, i: int = idx) -> str:
        slug = CONTENT[l]["posts"][i]["slug"]
        return f"blog/{slug}/" if l == "id" else f"blog/{slug}/{l}.html"

    parts = ""
    for kind, val in post["body"]:
        if kind == "p":
            parts += f"<p>{e(val)}</p>"
        elif kind == "h":
            parts += f"<h2>{e(val)}</h2>"
        elif kind == "ul":
            parts += "<ul>" + "".join(f"<li>{e(i)}</li>" for i in val) + "</ul>"
    body = f'''
<section class="page-hero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="../../{HOMEFILE[lang]}">{e(cm["home"])}</a> › <a href="../../{lang_url("blogidx", "", lang)}">{e(c["ui"]["nav"]["blog"])}</a> › <span>{e(post["title"])}</span></nav>
    <h1>{e(post["title"])}</h1>
    <p class="lead">{e(post["excerpt"])}</p>
  </div>
</section>
<section class="sec"><div class="wrap article">
  <a class="back" href="../../{lang_url("blogidx", "", lang)}">{IC["arrow-back"]} {e(cm["back"])}</a>
  <div class="meta"><span>{IC["calendar"]} {post["date"]}</span><span>{IC["clock"]} {e(post["read"])}</span></div>
  <figure><img src="../../assets/img/{blog_post_img(post["slug"])}" alt="{e(post["title"])}" width="1200" height="675"></figure>
  {parts}
</div></section>'''
    art = {"@context": "https://schema.org", "@type": "Article", "headline": post["title"],
           "description": post["excerpt"], "datePublished": post["date"],
           "inLanguage": lang, "url": f"{BASE}/{post_url(lang)}",
           "image": f"{BASE}/assets/img/{blog_post_img(post['slug'])}",
           "author": {"@type": "Organization", "name": "Komodo Season Trip"}}
    jsonld = '<script type="application/ld+json">' + json.dumps(art, ensure_ascii=False).replace("</", "<\\/") + "</script>"
    return shell(c, lang, title=f"{post['title']} | Komodo Season Trip", desc=shorten(post["excerpt"], 158),
                 active="blog", kind="post", ident=post["slug"], rel="../../", body=body, jsonld=jsonld,
                 url_for=post_url)

# ---------------------------------------------------------------- MAIN
def main() -> None:
    # beranda
    for lang in LANGS:
        (ROOT / HOMEFILE[lang]).write_text(render_home(lang), encoding="utf-8")
    # paket (URL lama dipertahankan)
    pkg_dir = ROOT / "packages"
    pkg_dir.mkdir(exist_ok=True)
    for f in pkg_dir.glob("*.html"):
        f.unlink()
    for i, meta in enumerate(PACKAGES):
        for lang in LANGS:
            (pkg_dir / f"{meta['slug']}-{lang}.html").write_text(render_package_page(i, lang), encoding="utf-8")
    # halaman info
    for page in INFO_PAGES:
        d = ROOT / page
        d.mkdir(exist_ok=True)
        for lang in LANGS:
            out = d / ("index.html" if lang == "id" else f"{lang}.html")
            out.write_text(render_info_page(page, lang), encoding="utf-8")
    # booking
    bd = ROOT / "booking"
    bd.mkdir(exist_ok=True)
    for lang in LANGS:
        (bd / ("index.html" if lang == "id" else f"{lang}.html")).write_text(render_booking(lang), encoding="utf-8")
    # blog
    blog = ROOT / "blog"
    blog.mkdir(exist_ok=True)
    for lang in LANGS:
        (blog / ("index.html" if lang == "id" else f"{lang}.html")).write_text(render_blog_index(lang), encoding="utf-8")
        for idx, post in enumerate(CONTENT[lang]["posts"]):
            pd = blog / post["slug"]
            pd.mkdir(exist_ok=True)
            (pd / ("index.html" if lang == "id" else f"{lang}.html")).write_text(render_blog_post(idx, lang), encoding="utf-8")

    # sitemap & robots (admin & booking dikecualikan: noindex)
    urls = [f"{BASE}/" if l == "id" else f"{BASE}/{l}.html" for l in LANGS]
    urls += [f"{BASE}/packages/{m['slug']}-{l}.html" for m in PACKAGES for l in LANGS]
    for page in INFO_PAGES:
        urls += [f"{BASE}/{info_url(page, l)}" for l in LANGS]
    urls += [f"{BASE}/blog/" if l == "id" else f"{BASE}/blog/{l}.html" for l in LANGS]
    for l in LANGS:
        for post in CONTENT[l]["posts"]:
            urls.append(f"{BASE}/blog/{post['slug']}/" if l == "id" else f"{BASE}/blog/{post['slug']}/{l}.html")
    urlset = Element("urlset", {"xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9"})
    for u in urls:
        item = SubElement(urlset, "url")
        SubElement(item, "loc").text = u
    ElementTree(urlset).write(ROOT / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")

    n_home = len(LANGS)
    n_pkg = len(PACKAGES) * len(LANGS)
    n_info = len(INFO_PAGES) * len(LANGS)
    n_book = len(LANGS)
    n_blog = len(LANGS) * (1 + len(CONTENT["id"]["posts"]))
    print(f"OK: {n_home} beranda + {n_pkg} paket + {n_info} info + {n_book} booking + {n_blog} blog = {n_home+n_pkg+n_info+n_book+n_blog} halaman; sitemap {len(urls)} URL.")

if __name__ == "__main__":
    main()
