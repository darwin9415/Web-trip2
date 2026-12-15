#!/usr/bin/env python3
"""Komodo Season Trip — homepage redesign ("Tropical Light", 2026).

Rebuilds the 11 language homepages with a new layout while preserving every
piece of per-language content, all SEO metadata, JSON-LD, hreflang, the CSP,
and the booking/panel JS logic:

  new order:  full-screen hero -> packages -> photo gallery -> routes ->
              about -> how to book -> FAQ -> CTA -> footer

Performance: the inline <style> block and the premium/editorial CSS stack are
replaced by assets/theme.css; hero.webp is preloaded. The big BOATS data line
loses its embedded base64 photos automatically when build_seo_pages.py runs
(kapal.json now references external .webp files).
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LANGS = ["id", "en", "zh", "ms", "ru", "es", "pt", "it", "de", "fr", "ar"]
HOME = {"id": "index.html", **{lang: f"{lang}.html" for lang in LANGS if lang != "id"}}
CSS_V = "1"
JS_V = "10"

FONT_URL = (
    "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800"
    "&family=Noto+Sans+Arabic:wght@400;600;800&display=swap"
)

GALLERY_LABELS = {
    "id": ("Galeri foto", "Destinasi yang menanti Anda", "Pulau, pantai, dan satwa liar di Taman Nasional Komodo — cuplikan suasana perjalanan bersama kami."),
    "en": ("Photo gallery", "Destinations waiting for you", "Islands, beaches, and wildlife across Komodo National Park — glimpses of the journeys we run."),
    "zh": ("照片墙", "等待您的目的地", "科莫多国家公园的岛屿、海滩与野生动物——我们旅程的掠影。"),
    "ms": ("Galeri foto", "Destinasi yang menanti anda", "Pulau, pantai dan hidupan liar di Taman Nasional Komodo — sedikit gambaran perjalanan bersama kami."),
    "ru": ("Фотогалерея", "Места, которые ждут вас", "Острова, пляжи и дикая природа Национального парка Комодо — мгновения наших путешествий."),
    "es": ("Galería de fotos", "Destinos que te esperan", "Islas, playas y fauna del Parque Nacional de Komodo — así se ven nuestros viajes."),
    "pt": ("Galeria de fotos", "Destinos que esperam por você", "Ilhas, praias e vida selvagem do Parque Nacional de Komodo — vislumbres das nossas viagens."),
    "it": ("Galleria fotografica", "Destinazioni che ti aspettano", "Isole, spiagge e fauna selvatica del Parco Nazionale di Komodo — scorci dei nostri viaggi."),
    "de": ("Fotogalerie", "Ziele, die auf Sie warten", "Inseln, Strände und Wildtiere im Komodo-Nationalpark — Impressionen unserer Touren."),
    "fr": ("Galerie photos", "Des destinations qui vous attendent", "Îles, plages et faune du parc national de Komodo — aperçus de nos excursions."),
    "ar": ("معرض الصور", "وجهات تنتظرك", "جزر وشواطئ وحياة برية في حديقة كومودو الوطنية — لمحات من رحلاتنا."),
}

GALLERY_NAMES = {
    "id": ["Pulau Padar", "Pulau Komodo", "Pink Beach", "Panorama dari udara", "Senja di perairan Komodo", "Pulau Kelor", "Gua Batu Cermin", "Pelayaran speedboat", "Wae Rebo", "Bukit Sylvia"],
    "en": ["Padar Island", "Komodo Island", "Pink Beach", "Aerial panorama", "Sunset over Komodo waters", "Kelor Island", "Mirror Cave (Batu Cermin)", "Speedboat cruise", "Wae Rebo", "Sylvia Hill"],
    "zh": ["帕达尔岛", "科莫多岛", "粉红沙滩", "航拍全景", "科莫多海上日落", "凯洛尔岛", "镜石洞", "快艇巡游", "瓦埃雷博村", "西尔维亚山"],
    "ms": ["Pulau Padar", "Pulau Komodo", "Pink Beach", "Panorama udara", "Senja di perairan Komodo", "Pulau Kelor", "Gua Batu Cermin", "Pelayaran bot laju", "Wae Rebo", "Bukit Sylvia"],
    "ru": ["Остров Падар", "Остров Комодо", "Пляж Пинк-Бич", "Панорама с высоты", "Закат над водами Комодо", "Остров Келор", "Пещера Бату-Чермин", "Круиз на катере", "Ваэребо", "Холм Сильвия"],
    "es": ["Isla Padar", "Isla Komodo", "Playa Pink", "Panorama aéreo", "Atardecer en Komodo", "Isla Kelor", "Cueva Batu Cermin", "Crucero en lancha", "Wae Rebo", "Cerro Sylvia"],
    "pt": ["Ilha Padar", "Ilha Komodo", "Praia Pink", "Panorama aéreo", "Pôr do sol em Komodo", "Ilha Kelor", "Gruta Batu Cermin", "Passeio de lancha", "Wae Rebo", "Morro Sylvia"],
    "it": ["Isola Padar", "Isola Komodo", "Spiaggia Pink", "Panorama aereo", "Tramonto a Komodo", "Isola Kelor", "Grotta Batu Cermin", "Crociera in motoscafo", "Wae Rebo", "Collina Sylvia"],
    "de": ["Insel Padar", "Insel Komodo", "Pink Beach", "Luftaufnahme", "Sonnenuntergang bei Komodo", "Insel Kelor", "Höhle Batu Cermin", "Speedboot-Tour", "Wae Rebo", "Sylvia-Hügel"],
    "fr": ["Île Padar", "Île Komodo", "Plage Pink", "Panorama aérien", "Coucher de soleil à Komodo", "Île Kelor", "Grotte Batu Cermin", "Croisière en speedboat", "Wae Rebo", "Colline Sylvia"],
    "ar": ["جزيرة بادار", "جزيرة كومودو", "شاطئ بينك", "منظر جوي", "غروب على مياه كومودو", "جزيرة كيلور", "كهف باتو تشيرمين", "رحلة بالقارب السريع", "واي ريبو", "تل سيلفيا"],
}

GALLERY_FILES = [
    ("img/g-padar.webp", 720, 612),
    ("img/g-komodo.webp", 720, 480),
    ("img/g-pink.webp", 720, 420),
    ("img/g-aerial.webp", 720, 540),
    ("img/g-sunset.webp", 720, 1280),
    ("img/g-kelor.webp", 720, 405),
    ("img/g-batu.webp", 720, 405),
    ("img/g-boat.webp", 720, 540),
    ("img/g-waerebo.webp", 720, 405),
    ("img/g-sylvia.webp", 720, 479),
]

VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}


def balanced_block(s: str, pos: int) -> str:
    """Return the full tag block starting at `pos` (position of '<')."""
    m = re.match(r"<([a-zA-Z0-9]+)\b", s[pos:])
    if not m:
        raise ValueError(f"no tag at {pos}")
    tag = m.group(1).lower()
    depth = 0
    i = pos
    pat = re.compile(r"<(/?)(" + tag + r")\b[^>]*(/?)>", re.I)
    while True:
        mm = pat.search(s, i)
        if not mm:
            raise ValueError(f"unbalanced {tag} at {pos}")
        i = mm.end()
        if mm.group(3) == "/" or tag in VOID_TAGS:
            if depth == 0:
                return s[pos:i]
            continue
        if mm.group(1) == "":
            depth += 1
        else:
            depth -= 1
            if depth == 0:
                return s[pos:i]


def inner(block: str) -> str:
    """Strip the outer wrapper tag from a balanced block."""
    start = block.index(">") + 1
    end = block.rfind("</")
    return block[start:end]


def cut(s: str, start_marker: str, end_marker: str) -> tuple[str, int]:
    a = s.index(start_marker)
    b = s.index(end_marker, a + len(start_marker))
    return s[a:b], a


def extract(doc: str) -> dict:
    out = {}
    # html tag attrs
    m = re.search(r"<html ([^>]*)>", doc)
    out["html_attrs"] = m.group(1)
    # flags svg right after <body>
    out["flags"] = balanced_block(doc, doc.index("<svg xmlns=\"http://www.w3.org/2000/svg\""))
    # header pieces
    out["menu"] = inner(balanced_block(doc, doc.index('<nav class="menu"')))
    out["lang_details"] = balanced_block(doc, doc.index('<details class="lang">'))
    out["nav_toggle"] = balanced_block(doc, doc.index('<button type="button" class="nav-toggle"'))
    mb = balanced_block(doc, doc.index('<div class="mnav"'))
    out["mnav"] = mb
    out["mnav_label"] = re.search(r'aria-label="([^"]*)"', mb).group(1)
    out["logo_aria"] = re.search(r'<a class="logo" href="#" aria-label="([^"]*)"', doc).group(1)
    # hero pieces
    hero_start = doc.index('<div class="hero">')
    hero_end = doc.index("<main>", hero_start)
    hero = doc[hero_start:hero_end]
    out["eyebrow"] = re.search(r'<div class="eyebrow">(.*?)</div>', hero, re.S).group(1)
    out["h1"] = re.search(r"<h1>(.*?)</h1>", hero, re.S).group(1)
    out["lead"] = re.search(r'<p class="lead">(.*?)</p>', hero, re.S).group(1)
    fm = re.search(r'<div class="facts">(.*?)</div>\s*<p class="hero-cta-note">', hero, re.S)
    out["facts"] = fm.group(1)
    out["cta_note"] = re.search(r'<p class="hero-cta-note">(.*?)</p>', hero, re.S).group(1)
    out["form"] = balanced_block(hero, hero.index('<form class="cari"'))
    out["cari_micro"] = re.search(r'<p class="cari-micro">(.*?)</p>', hero, re.S).group(1)
    # about
    ab, _ = cut(doc, '<section class="about"', '<section class="rute"')
    out["ab_text"] = inner(balanced_block(ab, ab.index('<div class="ab-text">')))
    out["ab_card"] = balanced_block(ab, ab.index('<aside class="ab-card"'))
    # routes
    rt, _ = cut(doc, '<section class="rute"', '<section id="paket"')
    rs_pos = rt.rindex("<div", 0, rt.index('class="route-slides"'))
    out["routes"] = inner(balanced_block(rt, rs_pos))
    out["routes_label"] = re.search(r'aria-label="([^"]*)" class="route-slides"', rt).group(1)
    # paket
    pk, _ = cut(doc, '<section id="paket"', '<section id="cara"')
    out["paket_head"] = balanced_block(pk, pk.index('<div class="sec-head">'))
    out["paket_note"] = re.search(r'<p class="note">(.*?)</p>', pk, re.S).group(1)
    # cara
    ca, _ = cut(doc, '<section id="cara"', '<section id="faq"')
    out["cara_head"] = balanced_block(ca, ca.index('<div class="sec-head">'))
    out["steps"] = balanced_block(ca, ca.index('<div class="steps">'))
    out["booking_next"] = balanced_block(ca, ca.index('<div class="booking-next">'))
    # faq
    fq, _ = cut(doc, '<section id="faq"', '<section class="cta">')
    out["faq_head"] = balanced_block(fq, fq.index('<div class="sec-head"'))
    out["faq_items"] = "\n".join(re.findall(r"<details>.*?</details>", fq, re.S))
    # cta + footer
    out["cta"] = balanced_block(doc, doc.index('<section class="cta">'))
    ft = balanced_block(doc, doc.index('<footer class="foot">'))
    out["foot_logo_img"] = re.search(r'<img src="logo\.webp"[^>]*>', ft).group(0)
    out["foot_tagline"] = re.search(r"</a>\s*<p[^>]*>(.*?)</p>", ft, re.S).group(1)
    out["foot_wa"] = balanced_block(ft, ft.index("<div><p>"))
    out["foot_copy"] = re.search(r'<div class="copy">(.*?)</div>', ft, re.S).group(1)
    # panel + dialog
    out["overlay"] = '<div class="overlay" id="overlay"></div>'
    out["panel"] = balanced_block(doc, doc.index('<aside class="panel"'))
    out["dialog"] = balanced_block(doc, doc.index('<dialog class="od"'))
    # head blocks to carry over verbatim
    head = doc[: doc.index("</head>")]
    out["hreflang"] = "\n".join(re.findall(r'<link rel="alternate" hreflang[^>]*>', head))
    out["jsonld"] = re.search(r'<script type="application/ld\+json">.*?</script>', head, re.S).group(0)
    # script block (whole app logic)
    out["script"] = balanced_block(doc, doc.rindex("<script>"))
    out["premium"] = re.search(r'<script src="premium\.js[^"]*"[^>]*></script>', doc).group(0)
    return out


def build_gallery(lang: str) -> str:
    eyebrow, h2, sub = GALLERY_LABELS[lang]
    names = GALLERY_NAMES[lang]
    items = []
    for (src, w, h), cap in zip(GALLERY_FILES, names):
        cap_e = cap.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
        items.append(
            f'<figure class="gal-item"><img src="{src}" alt="{cap_e}" loading="lazy" decoding="async" width="{w}" height="{h}">'
            f"<figcaption>{cap_e}</figcaption></figure>"
        )
    return (
        '<section class="galeri" id="galeri">\n'
        '  <div class="wrap"><div class="sec-head center">'
        f'<div class="eyebrow">{eyebrow}</div><h2>{h2}</h2><p>{sub}</p></div></div>\n'
        f'  <div class="gal-strip" aria-label="{eyebrow}">\n    ' + "\n    ".join(items) + "\n  </div>\n"
        "</section>"
    )


def build_head(doc: str, lang: str) -> str:
    """Keep the old <head> verbatim and swap only styling-related tags."""
    head = doc[: doc.index("</head>") + len("</head>")]
    fonts = FONT_URL if lang == "ar" else FONT_URL.replace("&family=Noto+Sans+Arabic:wght@400;600;800", "")
    fonts = fonts.replace("&family=", "&amp;family=")
    fonts_link = f'<link href="{fonts}" rel="stylesheet">'

    # 1. replace the old Google Fonts request
    head = re.sub(
        r'<link href="https://fonts\.googleapis\.com[^>]*rel="stylesheet">',
        "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n"
        "<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin>\n"
        + fonts_link,
        head, count=1,
    )
    # 2. drop the inline <style> block (now served as an external stylesheet)
    head = re.sub(r"<style>.*?</style>\n?", "", head, count=1, flags=re.S)
    # 3. swap the old stylesheet stack for the new design system
    head = re.sub(r'<link rel="stylesheet" href="premium\.css[^>]*>\s*', "", head, count=1)
    head = re.sub(
        r'<link rel="stylesheet" href="editorial\.css[^>]*>',
        f'<link rel="preload" as="image" href="hero.webp" fetchpriority="high">\n'
        f'<link rel="stylesheet" href="assets/theme.css?v={CSS_V}">',
        head, count=1,
    )
    # 4. update the browser UI color
    head = head.replace('<meta name="theme-color" content="#00244e">', '<meta name="theme-color" content="#073C43">')
    return head


def build_page(lang: str, doc: str) -> str:
    p = extract(doc)
    head = build_head(doc, lang)

    return f'''<!DOCTYPE html>
<html {p["html_attrs"]}>
{head}
<body>{p["flags"]}

<header class="top">
  <div class="wrap">
    <a class="logo" href="#" aria-label="{p["logo_aria"]}"><img src="logo-sm.webp" width="360" height="238" alt="{p["logo_aria"]}"></a>
    <nav class="menu" aria-label="Menu utama">
      {p["menu"]}
    </nav>
    <div class="hr">{p["lang_details"]}{p["nav_toggle"]}</div>
  </div>
</header>
{p["mnav"]}

<div class="hero">
  <img class="hero-img" src="hero.webp" width="1600" height="903" alt="" fetchpriority="high" decoding="async">
  <div class="hero-shade"></div>
  <div class="wrap">
    <div class="eyebrow">{p["eyebrow"]}</div>
    <h1>{p["h1"]}</h1>
    <p class="lead">{p["lead"]}</p>
    <div class="facts">{p["facts"]}</div>

    <p class="hero-cta-note">{p["cta_note"]}</p>
    {p["form"]}
    <p class="cari-micro">{p["cari_micro"]}</p>
  </div>
</div>

<main>
<section id="paket">
  <div class="wrap">
    {p["paket_head"]}
    <div class="cards" id="cards"></div>
    <p class="note pak-note">{p["paket_note"]}</p>
  </div>
</section>

{build_gallery(lang)}

<section class="rute" id="rute">
  <div class="wrap">
    <div aria-label="{p["routes_label"]}" class="route-slides">
    {p["routes"]}
    </div>
  </div>
</section>

<section class="about" id="tentang">
  <div class="wrap"><div class="ab-grid">
    <div class="ab-text">
      {p["ab_text"]}
    </div>
    {p["ab_card"]}
  </div></div>
</section>

<section id="cara">
  <div class="wrap">
    {p["cara_head"]}
    {p["steps"]}
    {p["booking_next"]}
  </div>
</section>

<section id="faq" style="padding-top:0">
  <div class="wrap faq">
    {p["faq_head"]}
    {p["faq_items"]}
  </div>
</section>

{p["cta"]}
</main>

<footer class="foot">
  <div class="wrap">
    <div class="row">
      <div><a class="logo" href="#" aria-label="{p["logo_aria"]}">{p["foot_logo_img"]}</a><p style="margin-top:10px">{p["foot_tagline"]}</p></div>
      {p["foot_wa"]}
    </div>
    <div class="copy">{p["foot_copy"]}</div>
  </div>
</footer>

{p["overlay"]}
{p["panel"]}
{p["dialog"]}

{p["script"]}
<script src="premium.js?v={JS_V}" defer></script>
</body>
</html>
'''


def main() -> None:
    for lang in LANGS:
        path = ROOT / HOME[lang]
        doc = path.read_text(encoding="utf-8")
        new = build_page(lang, doc)
        path.write_text(new, encoding="utf-8")
        kb = len(new.encode()) // 1024
        print(f"  {HOME[lang]:12s} rebuilt ({kb}KB)")


if __name__ == "__main__":
    main()
