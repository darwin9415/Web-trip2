#!/usr/bin/env python3
"""Validate the generated GitHub Pages SEO output using only Python's standard library."""
from __future__ import annotations

import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree as ET

from build_seo_pages import BASE, HOME, HOME_DESCRIPTIONS, HOME_TITLES, LANGS, SLUGS

ROOT = Path(__file__).resolve().parents[1]
WA_NUMBER = "6285337591753"
PRICE_BY_PACKAGE = [
    ("Rp 1.200.000", "Rp 1.500.000"),
    ("Rp 600.000", "Rp 700.000"),
    (None, None),
    ("Rp 700.000", None),
]


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta: dict[tuple[str, str], str] = {}
        self.links: list[dict[str, str]] = []
        self.text: list[str] = []
        self.scripts: list[str] = []
        self._in_title = False
        self._in_h1 = False
        self._in_script = False
        self._script_buffer: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v or "") for k, v in attrs}
        if tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.meta[("name" if a.get("name") else "property", key)] = a.get("content", "")
        elif tag == "link":
            self.links.append(a)
        elif tag == "title":
            self._in_title = True
        elif tag == "h1":
            self._in_h1 = True
        elif tag == "script":
            self._in_script = True
            self._script_buffer = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "h1":
            self._in_h1 = False
        elif tag == "script" and self._in_script:
            self.scripts.append("".join(self._script_buffer))
            self._in_script = False

    def handle_data(self, data: str) -> None:
        if self._in_script:
            self._script_buffer.append(data)
        elif not self._in_title and not self._in_h1:
            self.text.append(data)
        else:
            self.text.append(data)


def parse(path: Path) -> tuple[PageParser, str]:
    raw = path.read_text(encoding="utf-8")
    p = PageParser()
    p.feed(raw)
    p.close()
    return p, raw


def fail(message: str) -> None:
    raise AssertionError(message)


def check_page_metadata(path: Path, expected_url: str, expected_lang: str, expected_alternates: dict[str, str]) -> PageParser:
    parser, raw = parse(path)
    canonicals = [x.get("href", "") for x in parser.links if x.get("rel", "").lower() == "canonical"]
    if canonicals != [expected_url]:
        fail(f"{path.relative_to(ROOT)} canonical mismatch: {canonicals}")
    if parser.meta.get(("property", "og:url")) != expected_url:
        fail(f"{path.relative_to(ROOT)} og:url mismatch")
    alternates = {x.get("hreflang", ""): x.get("href", "") for x in parser.links if x.get("rel", "").lower() == "alternate"}
    if alternates != expected_alternates:
        fail(f"{path.relative_to(ROOT)} hreflang mismatch: {alternates}")
    description = parser.meta.get(("name", "description"), "")
    title = re.search(r"<title>(.*?)</title>", raw, re.I | re.S)
    title_text = html.unescape(title.group(1)).strip() if title else ""
    if not title_text or not description:
        fail(f"{path.relative_to(ROOT)} missing title or description")
    if not 30 <= len(title_text) <= 60 or not 50 <= len(description) <= 160:
        fail(f"{path.relative_to(ROOT)} title/description length outside configured range")
    if parser.meta.get(("property", "og:title")) != title_text:
        fail(f"{path.relative_to(ROOT)} og:title mismatch")
    if parser.meta.get(("property", "og:description")) != description:
        fail(f"{path.relative_to(ROOT)} og:description mismatch")
    if parser.meta.get(("name", "twitter:title")) != title_text:
        fail(f"{path.relative_to(ROOT)} twitter:title mismatch")
    if parser.meta.get(("name", "twitter:description")) != description:
        fail(f"{path.relative_to(ROOT)} twitter:description mismatch")
    if not parser.meta.get(("property", "og:image"), "").startswith("https://"):
        fail(f"{path.relative_to(ROOT)} og:image must be a public absolute URL")
    if not parser.meta.get(("name", "twitter:image"), "").startswith("https://"):
        fail(f"{path.relative_to(ROOT)} twitter:image must be a public absolute URL")
    if parser.meta.get(("name", "twitter:image")) != parser.meta.get(("property", "og:image")):
        fail(f"{path.relative_to(ROOT)} Twitter and Open Graph images differ")
    if expected_lang not in raw[:500]:
        fail(f"{path.relative_to(ROOT)} language code not found near document root")
    return parser


def main() -> None:
    data = json.loads((ROOT / "kapal.json").read_text(encoding="utf-8"))
    if len(data.get("boats", [])) != len(SLUGS):
        fail("kapal.json must contain exactly four packages")
    if data.get("wa") != WA_NUMBER:
        fail("WhatsApp number changed")

    home_alternates = {lang: f"{BASE}/" if lang == "id" else f"{BASE}/{HOME[lang]}" for lang in LANGS}
    home_alternates["x-default"] = f"{BASE}/"
    for lang in LANGS:
        path = ROOT / HOME[lang]
        parser = check_page_metadata(path, home_alternates[lang], lang, home_alternates)
        expected_title = HOME_TITLES[lang]
        expected_desc = HOME_DESCRIPTIONS[lang]
        raw = path.read_text(encoding="utf-8")
        if f"<title>{expected_title}</title>" not in raw:
            fail(f"{path.name} homepage title mismatch")
        if parser.meta.get(("name", "description")) != expected_desc:
            fail(f"{path.name} homepage description mismatch")
        if not (30 <= len(expected_title) <= 60 and 50 <= len(expected_desc) <= 160):
            fail(f"{path.name} homepage metadata length outside configured range")
        if not parser.meta.get(("property", "og:image"), "").startswith("https://"):
            fail(f"{path.name} missing absolute og:image")
        if not parser.meta.get(("name", "twitter:image"), "").startswith("https://"):
            fail(f"{path.name} missing absolute twitter:image")
    expected_urls = list(home_alternates.values())[:len(LANGS)]
    details_count = 0
    for pkg_index, pkg in enumerate(data["boats"]):
        slug = SLUGS[pkg_index]
        expected_price, expected_old = PRICE_BY_PACKAGE[pkg_index]
        for lang in LANGS:
            rel = f"packages/{slug}-{lang}.html"
            path = ROOT / rel
            if not path.is_file():
                fail(f"missing generated detail page: {rel}")
            page_url = f"{BASE}/{rel}"
            expected = {code: f"{BASE}/packages/{slug}-{code}.html" for code in LANGS}
            expected["x-default"] = f"{BASE}/packages/{slug}-id.html"
            parser = check_page_metadata(path, page_url, lang, expected)
            raw = path.read_text(encoding="utf-8")
            body_text = " ".join(parser.text)
            if not re.search(r"<h1\b", raw, re.I) or len(re.sub(r"\s+", " ", body_text).strip()) < 250:
                fail(f"{rel} has insufficient static body content")
            if f"https://wa.me/{WA_NUMBER}" not in raw:
                fail(f"{rel} WhatsApp link is missing or has changed")
            if expected_price and expected_price not in body_text:
                fail(f"{rel} displayed price mismatch (expected {expected_price})")
            if expected_old and expected_old not in body_text:
                fail(f"{rel} displayed original price mismatch (expected {expected_old})")
            if pkg_index == 2 and "Priced on request" not in body_text and lang != "id":
                # Localized charter pricing is checked against the translated source below.
                localized = (pkg.get("tr") or {}).get(lang, {}).get("p")
                if localized and localized not in body_text:
                    fail(f"{rel} charter price text mismatch")
            if pkg_index == 2 and lang == "id" and str(pkg.get("p")) not in body_text:
                fail(f"{rel} charter price text mismatch")
            ld_scripts = []
            for payload in parser.scripts:
                try:
                    value = json.loads(payload)
                except json.JSONDecodeError:
                    continue
                if isinstance(value, dict) and value.get("@type") in ("TouristTrip", "BreadcrumbList"):
                    ld_scripts.append(value)
            if not any(x.get("@type") == "TouristTrip" and x.get("url") == page_url for x in ld_scripts):
                fail(f"{rel} TouristTrip JSON-LD missing or invalid")
            trip = next(x for x in ld_scripts if x.get("@type") == "TouristTrip")
            trip_images = trip.get("image", [])
            if isinstance(trip_images, str):
                trip_images = [trip_images]
            if not trip_images or any(not str(image).startswith("https://") for image in trip_images):
                fail(f"{rel} TouristTrip JSON-LD image must use a public absolute URL")
            if not any(x.get("@type") == "BreadcrumbList" for x in ld_scripts):
                fail(f"{rel} BreadcrumbList JSON-LD missing or invalid")
            details_count += 1
            expected_urls.append(page_url)

    package_files = list((ROOT / "packages").glob("*.html"))
    if len(package_files) != len(SLUGS) * len(LANGS) or details_count != 44:
        fail(f"expected 44 package pages, found {len(package_files)}")

    sitemap = ET.parse(ROOT / "sitemap.xml").getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    sitemap_urls = [node.text or "" for node in sitemap.findall("sm:url/sm:loc", ns)]
    if len(sitemap_urls) != 55 or len(set(sitemap_urls)) != 55:
        fail(f"sitemap should contain 55 unique URLs, found {len(sitemap_urls)}")
    if set(sitemap_urls) != set(expected_urls):
        fail("sitemap URLs do not exactly match the 11 home and 44 package pages")
    if any("Komodo-season-trip2" in u for u in sitemap_urls):
        fail("sitemap contains an obsolete path")
    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    if f"Sitemap: {BASE}/sitemap.xml" not in robots or "Komodo-season-trip2" in robots:
        fail("robots.txt sitemap declaration is incorrect")

    print("SEO validation passed: 11 homepages, 44 package pages, 55 sitemap URLs, canonical/hreflang, metadata, JSON-LD, WhatsApp, and display prices.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"SEO validation failed: {exc}", file=sys.stderr)
        raise
