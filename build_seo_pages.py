#!/usr/bin/env python3
"""Generate localized static tour pages and synchronize the site's SEO documents."""
from __future__ import annotations

import copy
import html
import json
import re
import shutil
from pathlib import Path
from urllib.parse import quote
from xml.etree.ElementTree import Element, SubElement, ElementTree

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://darwin9415.github.io/Web-trip2"
WA_NUMBER = "6285337591753"  # Preserve the site's existing booking number.

LANGS = ["id", "en", "zh", "ms", "ru", "es", "pt", "it", "de", "fr", "ar"]
HOME = {"id": "index.html", **{lang: f"{lang}.html" for lang in LANGS if lang != "id"}}
PACKAGE_CSS_V = "1"
IMG_DIMS = {
    "oneday-hero.webp": (1000, 750),
    "charter-hero.webp": (1000, 750),
    "citytour-hero.webp": (1000, 1000),
    "halfday-user-cover-sunset.webp": (1600, 1066),
}
SLUGS = [
    "one-day-trip-komodo",
    "half-day-kelor-manjarite-kalong",
    "private-charter-speedboat",
    "city-tour-labuan-bajo",
]
# Label tombol di kartu paket yang menuju halaman detail statis di packages/.
FULL_LABELS = {
    "id": "Itinerary lengkap",
    "en": "Full itinerary",
    "zh": "完整行程",
    "ms": "Itinerari lengkap",
    "ru": "Полный маршрут",
    "es": "Itinerario completo",
    "pt": "Roteiro completo",
    "it": "Itinerario completo",
    "de": "Vollständige Reiseroute",
    "fr": "Itinéraire complet",
    "ar": "البرنامج الكامل",
}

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
    "id": "Tur Komodo dari Labuan Bajo: one day trip speedboat luxury, half day sunset Kalong, private charter, dan city tour Gua Rangko. Grup kecil; pesan via WhatsApp.",
    "en": "Komodo National Park trips from Labuan Bajo: luxury speedboat day trips, half-day Kalong sunset, private charters and Rangko Cave city tours. Ask on WhatsApp.",
    "zh": "科莫多国家公园旅游，拉布安巴焦出发：豪华快艇一日游、卡龙岛日落半日游、私人包船及朗科洞穴城市游。小团出行，可通过 WhatsApp 预订。",
    "ms": "Lawatan Komodo dari Labuan Bajo: pakej sehari bot laju, sunset Kalong, sewaan bot persendirian dan lawatan Gua Rangko. Kumpulan kecil; tanya melalui WhatsApp.",
    "ru": "Туры по Комодо из Лабуан-Баджо: поездка на скоростном катере, закат на Калонге, частный чартер и экскурсия к пещере Рангко. Уточняйте в WhatsApp.",
    "es": "Tours por Komodo desde Labuan Bajo: excursión en lancha, atardecer en Kalong, chárter privado y visita a la cueva Rangko. Consulta disponibilidad por WhatsApp.",
    "pt": "Passeios em Komodo saindo de Labuan Bajo: lancha de um dia, pôr do sol em Kalong, barco privativo e visita à Caverna Rangko. Consulte pelo WhatsApp.",
    "it": "Tour a Komodo da Labuan Bajo: escursione in motoscafo, tramonto a Kalong, charter privato e visita alla grotta di Rangko. Chiedi disponibilità su WhatsApp.",
    "de": "Komodo-Touren ab Labuan Bajo: Tagestour mit Speedboot, Sonnenuntergang in Kalong, privater Charter und Rangko-Höhle. Infos per WhatsApp.",
    "fr": "Excursions à Komodo depuis Labuan Bajo : speedboat, coucher de soleil à Kalong, bateau privé et grotte de Rangko. Infos sur WhatsApp.",
    "ar": "رحلات كومودو من لابوان باجو: جولة بالقارب السريع، غروب كالونغ، قارب خاص، وجولة إلى كهف رانغكو. استفسر عن التوفر عبر واتساب.",
}
HOME_H1 = {
    "id": "Paket Wisata Komodo dari Labuan Bajo",
    "en": "Komodo Tours from Labuan Bajo",
    "zh": "从拉布安巴焦出发的科莫多旅游",
    "ms": "Pakej Lawatan Komodo dari Labuan Bajo",
    "ru": "Туры на Комодо из Лабуан-Баджо",
    "es": "Tours a Komodo desde Labuan Bajo",
    "pt": "Passeios a Komodo saindo de Labuan Bajo",
    "it": "Tour a Komodo da Labuan Bajo",
    "de": "Komodo-Touren ab Labuan Bajo",
    "fr": "Excursions à Komodo depuis Labuan Bajo",
    "ar": "رحلات كومودو من لابوان باجو",
}
LABELS = {
    "id": {"home": "Beranda", "back": "Kembali ke semua paket", "from": "Harga mulai", "overview": "Ringkasan paket", "itinerary": "Itinerary perjalanan", "notes": "Informasi penting", "details": "Detail paket", "faq": "Pertanyaan yang sering diajukan", "book": "Tanya ketersediaan via WhatsApp", "breadcrumbs": "Navigasi halaman", "unit": "per orang"},
    "en": {"home": "Home", "back": "Back to all trips", "from": "Starting price", "overview": "Package overview", "itinerary": "Trip itinerary", "notes": "Important information", "details": "Package details", "faq": "Frequently asked questions", "book": "Ask availability on WhatsApp", "breadcrumbs": "Breadcrumbs", "unit": "per person"},
    "zh": {"home": "首页", "back": "返回全部行程", "from": "起价", "overview": "行程概览", "itinerary": "行程安排", "notes": "重要信息", "details": "套餐详情", "faq": "常见问题", "book": "通过 WhatsApp 查询档期", "breadcrumbs": "面包屑导航", "unit": "每人"},
    "ms": {"home": "Laman utama", "back": "Kembali ke semua pakej", "from": "Harga bermula", "overview": "Ringkasan pakej", "itinerary": "Itinerari perjalanan", "notes": "Maklumat penting", "details": "Butiran pakej", "faq": "Soalan lazim", "book": "Tanya ketersediaan melalui WhatsApp", "breadcrumbs": "Navigasi halaman", "unit": "seorang"},
    "ru": {"home": "Главная", "back": "Ко всем турам", "from": "Цена от", "overview": "Обзор тура", "itinerary": "Маршрут поездки", "notes": "Важная информация", "details": "Подробности тура", "faq": "Часто задаваемые вопросы", "book": "Уточнить наличие мест в WhatsApp", "breadcrumbs": "Навигация", "unit": "на человека"},
    "es": {"home": "Inicio", "back": "Volver a todos los tours", "from": "Precio desde", "overview": "Resumen del paquete", "itinerary": "Itinerario", "notes": "Información importante", "details": "Detalles del paquete", "faq": "Preguntas frecuentes", "book": "Consultar disponibilidad por WhatsApp", "breadcrumbs": "Ruta de navegación", "unit": "por persona"},
    "pt": {"home": "Início", "back": "Voltar a todos os passeios", "from": "Preço a partir de", "overview": "Resumo do pacote", "itinerary": "Roteiro", "notes": "Informações importantes", "details": "Detalhes do pacote", "faq": "Perguntas frequentes", "book": "Consulte a disponibilidade pelo WhatsApp", "breadcrumbs": "Navegação estrutural", "unit": "por pessoa"},
    "it": {"home": "Home", "back": "Torna a tutti i tour", "from": "Prezzo da", "overview": "Riepilogo del pacchetto", "itinerary": "Itinerario", "notes": "Informazioni importanti", "details": "Dettagli del pacchetto", "faq": "Domande frequenti", "book": "Chiedi disponibilità su WhatsApp", "breadcrumbs": "Percorso di navigazione", "unit": "a persona"},
    "de": {"home": "Startseite", "back": "Zurück zu allen Touren", "from": "Preis ab", "overview": "Paketübersicht", "itinerary": "Reiseplan", "notes": "Wichtige Informationen", "details": "Paketdetails", "faq": "Häufige Fragen", "book": "Verfügbarkeit per WhatsApp anfragen", "breadcrumbs": "Brotkrumennavigation", "unit": "pro Person"},
    "fr": {"home": "Accueil", "back": "Retour à toutes les excursions", "from": "À partir de", "overview": "Aperçu du forfait", "itinerary": "Itinéraire", "notes": "Informations importantes", "details": "Détails du forfait", "faq": "Questions fréquentes", "book": "Demander les disponibilités sur WhatsApp", "breadcrumbs": "Fil d’Ariane", "unit": "par personne"},
    "ar": {"home": "الرئيسية", "back": "العودة إلى جميع الرحلات", "from": "يبدأ السعر من", "overview": "نظرة عامة على الباقة", "itinerary": "برنامج الرحلة", "notes": "معلومات مهمة", "details": "تفاصيل الباقة", "faq": "الأسئلة الشائعة", "book": "استفسر عن التوفر عبر واتساب", "breadcrumbs": "مسار التنقل", "unit": "للشخص"},
}
WHATSAPP_TEXT = {
    "id": "Halo, saya tertarik dengan {name}. Mohon info ketersediaan, itinerary, dan penawaran terbaru.",
    "en": "Hello, I'm interested in {name}. Please share availability, itinerary, and the latest offer.",
    "zh": "您好，我对{name}感兴趣。请告知可用日期、行程和最新报价。",
    "ms": "Helo, saya berminat dengan {name}. Mohon maklumkan ketersediaan, itinerari dan tawaran terkini.",
    "ru": "Здравствуйте, меня интересует {name}. Сообщите, пожалуйста, о наличии мест, маршруте и актуальном предложении.",
    "es": "Hola, me interesa {name}. ¿Podrían informarme sobre disponibilidad, itinerario y oferta actual?",
    "pt": "Olá, tenho interesse em {name}. Por favor, informe a disponibilidade, o roteiro e a oferta atual.",
    "it": "Salve, sono interessato a {name}. Potreste indicarmi disponibilità, itinerario e offerta attuale?",
    "de": "Hallo, ich interessiere mich für {name}. Bitte teilen Sie mir Verfügbarkeit, Reiseplan und aktuelles Angebot mit.",
    "fr": "Bonjour, cette excursion m’intéresse : {name}. Merci de m’indiquer les disponibilités, l’itinéraire et l’offre actuelle.",
    "ar": "مرحباً، أنا مهتم بـ {name}. يرجى إخباري بالتوافر وخطة الرحلة والعرض الحالي.",
}


def e(value: object) -> str:
    return html.escape(str(value if value is not None else ""), quote=True)


def merged_package(base: dict, lang: str) -> dict:
    result = copy.deepcopy(base)
    translations = result.pop("tr", {})
    localized = {} if lang == "id" else (translations.get(lang) or translations.get("en") or {})
    result.update(copy.deepcopy(localized))
    return result


def asset_url(value: str | None) -> str:
    if not value:
        return f"{BASE}/og-komodo.jpg"
    if value.startswith("http://") or value.startswith("https://") or value.startswith("data:"):
        return value
    return f"{BASE}/{value.lstrip('./')}"


def asset_src(value: str | None) -> str:
    if not value:
        return "../og-komodo.jpg"
    if value.startswith("http://") or value.startswith("https://") or value.startswith("data:"):
        return value
    return "../" + value.lstrip("./")


def shorten(text: str, limit: int = 157, lang: str | None = None) -> str:
    text = re.sub(r"\s+", " ", str(text or "")).strip()
    if lang == "zh" and len(text) < 50:
        text += " 查看行程安排、服务内容和预订须知；出发前请确认具体路线。"
    if len(text) <= 160:
        return text
    first = re.split(r"(?<=[.!?。！？])\s+", text, maxsplit=1)[0]
    if len(first) <= 160:
        return first
    cut = text[:limit]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:—-") + "…"


def short_title(name: str, lang: str) -> str:
    short = name.split(" · ", 1)[0].split(" — ", 1)[0].strip()
    if lang == "zh":
        short += "（拉布安巴焦出发）"
    suffix = " | Komodo Season Trip"
    max_name = 60 - len(suffix)
    if len(short) > max_name:
        candidate = short[:max_name - 1]
        short = candidate.rsplit(" ", 1)[0] + "…" if " " in candidate else candidate + "…"
    return short + suffix


def apply_display_price(package: dict, pkg_index: int) -> tuple[str, str]:
    """Mirror the homepage's intended current prices independent of translated product names."""
    p = str(package.get("p") or "")
    oldp = str(package.get("oldp") or "")
    if pkg_index == 0:
        oldp, p = "Rp 1.500.000", "Rp 1.200.000"
    elif pkg_index == 1:
        oldp, p = "Rp 700.000", "Rp 600.000"
    elif pkg_index == 3:
        oldp, p = "", "Rp 700.000"
    return p, oldp


def render_info(info: list) -> str:
    sections = []
    for section in info or []:
        blocks = []
        for block in section.get("b", []):
            kind = block[0]
            if kind == "p":
                blocks.append(f"<p>{e(block[1])}</p>")
            elif kind == "note":
                blocks.append(f'<p class="note">{e(block[1])}</p>')
            elif kind == "ul":
                blocks.append("<ul>" + "".join(f"<li>{e(item)}</li>" for item in block[1]) + "</ul>")
        sections.append(f"<section class=\"detail-section\"><h3>{e(section.get('t',''))}</h3>{''.join(blocks)}</section>")
    return "".join(sections)


def render_package_page(pkg: dict, pkg_index: int, lang: str) -> tuple[str, str]:
    p = merged_package(pkg, lang)
    slug = SLUGS[pkg_index]
    page_rel = f"packages/{slug}-{lang}.html"
    page_url = f"{BASE}/{page_rel}"
    home_url = f"{BASE}/" if lang == "id" else f"{BASE}/{HOME[lang]}"
    name = p.get("n", pkg.get("n", "Komodo Trip"))
    description = p.get("d", pkg.get("d", ""))
    meta_description = shorten(description, lang=lang)
    title = short_title(name, lang)
    photos = p.get("gal") or pkg.get("gal") or []
    image_value = p.get("img") or (photos[0][0] if photos else None)
    image = asset_url(image_value)
    if image.startswith("data:"):
        image = asset_url(photos[0][0] if photos else None)
    image_src = asset_src(image_value)
    image_alt = (photos[0][1] if photos and len(photos[0]) > 1 else name)
    labels = LABELS[lang]
    price, old_price = apply_display_price(p, pkg_index)
    unit = p.get("pu") or labels["unit"]
    dir_attr = ' dir="rtl"' if lang == "ar" else ""
    home_file = HOME[lang]
    wa_text = WHATSAPP_TEXT[lang].format(name=name)
    wa_url = "https://wa.me/" + WA_NUMBER + "?text=" + quote(wa_text, safe="")

    alternates = "\n".join(
        f'<link rel="alternate" hreflang="{code}" href="{BASE}/packages/{slug}-{code}.html">'
        for code in LANGS
    )
    alternate_default = f'<link rel="alternate" hreflang="x-default" href="{BASE}/packages/{slug}-id.html">'

    specs = p.get("sp") or []
    specs_html = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in specs)
    itinerary = p.get("it") or []
    itinerary_html = "".join(f"<li><time>{e(time)}</time><span>{e(text)}</span></li>" for time, text in itinerary)
    tiers = p.get("pt") or []
    tiers_html = ""
    if tiers:
        tiers_html = (
            f'<section class="price-tiers"><h2>{e(labels["overview"])}</h2><dl>'
            + "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in tiers)
            + "</dl></section>"
        )
    warning = f'<aside class="warning"><h2>{e(labels["notes"])}</h2><p>{e(p["warn"])}</p></aside>' if p.get("warn") else ""
    itinerary_note = f'<p class="note">{e(p["itn"])}</p>' if p.get("itn") else ""
    details = render_info(p.get("info", []))
    faq = p.get("faq") or []
    faq_title = p.get("faqt") or labels["faq"]
    faq_html = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in faq)
    structured_data = {
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        "name": name,
        "description": description,
        "url": page_url,
        "image": [image],
        "provider": {"@type": "TravelAgency", "name": "Komodo Season Trip", "url": f"{BASE}/"},
    }
    breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": labels["home"], "item": home_url},
            {"@type": "ListItem", "position": 2, "name": name, "item": page_url},
        ],
    }
    ld1 = json.dumps(structured_data, ensure_ascii=False).replace("</", "<\\/")
    ld2 = json.dumps(breadcrumb, ensure_ascii=False).replace("</", "<\\/")
    old_markup = f'<del>{e(old_price)}</del>' if old_price else ""
    fonts_url = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;display=swap"
    if lang == "ar":
        fonts_url = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;family=Noto+Sans+Arabic:wght@400;600;800&amp;display=swap"
    dims = IMG_DIMS.get(str(image_value).lstrip("./"), (1600, 903))
    dims_attr = f' width="{dims[0]}" height="{dims[1]}"'
    page = f'''<!doctype html>
<html lang="{e(lang)}"{dir_attr}>
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://commons.wikimedia.org https://upload.wikimedia.org; connect-src 'self' https://script.google.com https://script.googleusercontent.com; form-action 'self'; base-uri 'self'; object-src 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="icon" type="image/png" sizes="32x32" href="../favicon-32.png">
  <link rel="apple-touch-icon" href="../apple-touch-icon.png">
  <meta name="theme-color" content="#073C43">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(meta_description)}">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="{e(page_url)}">
  {alternates}
  {alternate_default}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Komodo Season Trip">
  <meta property="og:title" content="{e(title)}">
  <meta property="og:description" content="{e(meta_description)}">
  <meta property="og:url" content="{e(page_url)}">
  <meta property="og:image" content="{e(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{e(title)}">
  <meta name="twitter:description" content="{e(meta_description)}">
  <meta name="twitter:image" content="{e(image)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="{fonts_url}" rel="stylesheet">
  <link rel="preload" as="image" href="{e(image_src)}"{dims_attr} fetchpriority="high">
  <link rel="stylesheet" href="../assets/package.css?v={PACKAGE_CSS_V}">
  <script type="application/ld+json">{ld1}</script>
  <script type="application/ld+json">{ld2}</script>
</head>
<body>
  <header class="pt-top">
    <a class="brand" href="../{e(home_file)}" aria-label="Komodo Season Trip — Labuan Bajo"><img src="../logo-sm.webp" width="360" height="238" alt="Komodo Season Trip — Labuan Bajo"></a>
    <a class="back-link" href="../{e(home_file)}">← {e(labels['back'])}</a>
  </header>
  <main>
    <div class="pt-hero">
      <img class="pt-hero-img" src="{e(image_src)}" alt="{e(image_alt)}"{dims_attr} fetchpriority="high" decoding="async">
      <div class="pt-hero-shade"></div>
      <div class="pt-hero-copy">
        <nav class="breadcrumbs" aria-label="{e(labels['breadcrumbs'])}"><a href="../{e(home_file)}">{e(labels['home'])}</a><span aria-hidden="true">›</span><span>{e(name)}</span></nav>
        <p class="eyebrow">{e(p.get('tag',''))}</p>
        <h1>{e(name)}</h1>
        <p class="description">{e(description)}</p>
        <div class="hero-row">
          <div class="price-box"><span>{e(labels['from'])}</span><p>{old_markup}<strong>{e(price)}</strong><small>{e(unit)}</small></p></div>
          <a class="book-button" href="{e(wa_url)}" target="_blank" rel="noopener noreferrer">{e(labels['book'])}</a>
        </div>
      </div>
    </div>
    <div class="page-wrap">
      <article class="package">
        <section class="content-block"><h2>{e(labels['overview'])}</h2><dl class="specs">{specs_html}</dl></section>
        {warning}
        {tiers_html}
        <section class="content-block"><h2>{e(p.get('rt') or labels['itinerary'])}</h2><ol class="itinerary">{itinerary_html}</ol>{itinerary_note}</section>
        <section class="content-block"><h2>{e(labels['details'])}</h2>{details}</section>
        <section class="content-block faq"><h2>{e(faq_title)}</h2>{faq_html}</section>
        <div class="bottom-band">
          <div class="price-box"><span>{e(labels['from'])}</span><p>{old_markup}<strong>{e(price)}</strong><small>{e(unit)}</small></p></div>
          <a class="book-button bottom-cta" href="{e(wa_url)}" target="_blank" rel="noopener noreferrer">{e(labels['book'])}</a>
        </div>
      </article>
    </div>
  </main>
  <footer class="site-footer"><a href="../{e(home_file)}" aria-label="Komodo Season Trip — Labuan Bajo"><img src="../logo.webp" width="720" height="475" alt="Komodo Season Trip — Labuan Bajo" loading="lazy"></a></footer>
  <a class="wa-float" href="{e(wa_url)}" target="_blank" rel="noopener noreferrer" aria-label="{e(labels['book'])}" title="{e(labels['book'])}"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="2.6"/></svg></a>
</body>
</html>
'''
    return page, page_rel


def replace_meta(html_doc: str, attr: str, key: str, content: str) -> str:
    pattern = re.compile(rf'<meta\b(?=[^>]*\b{re.escape(attr)}="{re.escape(key)}")[^>]*>', re.I)
    match = pattern.search(html_doc)
    escaped = html.escape(content, quote=True)
    if match:
        tag = match.group(0)
        if re.search(r'\bcontent="[^"]*"', tag, re.I):
            tag = re.sub(r'\bcontent="[^"]*"', f'content="{escaped}"', tag, count=1, flags=re.I)
        else:
            tag = tag[:-1] + f' content="{escaped}">'
        return html_doc[:match.start()] + tag + html_doc[match.end():]
    insertion = f'<meta {attr}="{html.escape(key, quote=True)}" content="{escaped}">\n'
    return html_doc.replace("</head>", insertion + "</head>", 1)


def sync_homepage(lang: str) -> None:
    path = ROOT / HOME[lang]
    doc = path.read_text(encoding="utf-8")
    canonical = f"{BASE}/" if lang == "id" else f"{BASE}/{HOME[lang]}"
    title = HOME_TITLES[lang]
    description = HOME_DESCRIPTIONS[lang]
    if len(title) > 60 or not (50 <= len(description) <= 160):
        raise ValueError(f"Homepage metadata length out of range for {lang}: title={len(title)}, desc={len(description)}")

    doc = re.sub(r"<title>.*?</title>", f"<title>{e(title)}</title>", doc, count=1, flags=re.S | re.I)
    doc = replace_meta(doc, "name", "description", description)
    doc = replace_meta(doc, "property", "og:title", title)
    doc = replace_meta(doc, "property", "og:description", description)
    doc = replace_meta(doc, "property", "og:url", canonical)
    doc = replace_meta(doc, "property", "og:image", f"{BASE}/og-komodo.jpg")
    doc = replace_meta(doc, "name", "twitter:title", title)
    doc = replace_meta(doc, "name", "twitter:description", description)
    doc = replace_meta(doc, "name", "twitter:image", f"{BASE}/og-komodo.jpg")

    canon_pattern = re.compile(r'<link\s+rel="canonical"\s+href="[^"]*"\s*/?>', re.I)
    canon_tag = f'<link rel="canonical" href="{canonical}">'
    if canon_pattern.search(doc):
        doc = canon_pattern.sub(canon_tag, doc, count=1)
    else:
        doc = doc.replace("</head>", canon_tag + "\n</head>", 1)

    h1_pattern = re.compile(r"<h1\b[^>]*>.*?</h1>", re.S | re.I)
    h1_match = h1_pattern.search(doc)
    if h1_match:
        old_html = h1_match.group(0)
        old_inner = re.sub(r"^<h1\b[^>]*>|</h1>$", "", old_html, flags=re.S | re.I)
        tagline = html.unescape(re.sub(r"<[^>]+>", "", old_inner)).strip()
        is_current_h1 = tagline == HOME_H1[lang]
        doc = doc[:h1_match.start()] + f"<h1>{highlight_h1(e(HOME_H1[lang]))}</h1>" + doc[h1_match.end():]
        lead_match = re.search(r'<p\s+class="lead"\s*>', doc, re.I)
        if lead_match and tagline and not is_current_h1:
            start = lead_match.end()
            doc = doc[:start] + f"<strong>{e(tagline)}</strong> " + doc[start:]

    # Include the existing French and Arabic city-tour names so the client-side
    # promo logic preserves the same Rp700.000 price in every locale.
    city_pattern = r"city[\s-]*tour|lawatan bandar|tur darat|tour della città|city tour|городской тур|城市游"
    city_pattern_localized = city_pattern + r"|visite de la ville|جولة في مدينة"
    if city_pattern_localized in doc:
        pass
    elif city_pattern in doc:
        doc = doc.replace(city_pattern, city_pattern_localized, 1)
    else:
        raise ValueError(f"Could not find city-tour price rule in {path.name}")

    # Build a compact, fully localized no-JS fallback from the current package data.
    data = json.loads((ROOT / "kapal.json").read_text(encoding="utf-8"))
    fallback = [dict(merged_package(b, lang), slug=SLUGS[i]) for i, b in enumerate(data["boats"])]
    fallback_json = json.dumps(fallback, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    boats_pattern = re.compile(r"var BOATS=\[.*?\];", re.S)
    if not boats_pattern.search(doc):
        raise ValueError(f"Could not find embedded BOATS fallback in {path.name}")
    doc = boats_pattern.sub(lambda _: "var BOATS=" + fallback_json + ";", doc, count=1)

    # Kartu paket menautkan ke halaman detail statis ("Itinerary lengkap"). Hapus
    # deklarasi lama lebih dulu supaya build tetap idempoten.
    doc = re.sub(r"var PACKAGE_SLUGS=.*?;\n", "", doc, count=1)
    doc = re.sub(r"var FULL_LABEL=.*?;\n", "", doc, count=1)

    new_mount = r'''function mount(){
  $('cards').innerHTML=BOATS.map(function(b0,i){
    var b=loc(b0);
    var pin='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-5.2-7-11.2a7 7 0 1 1 14 0C19 15.8 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/></svg>';
    return '<article class="card" data-i="'+i+'">'+
      '<figure class="card-media">'+(b.img?'<img src="'+esc(b.img)+'" alt="'+esc(b.n)+'" loading="lazy" decoding="async" width="800" height="600"'+(b.fit==='contain'?' class="fit-contain"':'')+'>':'')+(b.tag?'<span class="card-tag">'+esc(b.tag)+'</span>':'')+'</figure>'+
      '<div class="card-body"><h3 class="card-title">'+esc(b.n)+'</h3><p class="card-where">'+pin+esc(b.w)+'</p>'+
      (b.d?'<p class="card-desc">'+esc(b.d)+'</p>':'')+
      '<div class="card-meta"><div class="card-price">'+(b.pu?'<small>'+esc(T.from)+'</small>':'')+(b.oldp?'<del class="price-old">'+esc(b.oldp)+'</del>':'')+'<strong>'+esc(b.p)+'</strong>'+(b.pu?' <em>/ '+esc(b.pu)+'</em>':'')+'</div>'+
      '<div class="card-actions"><button type="button" class="quick-view" data-open="'+i+'" aria-label="'+esc(T.view+' '+b.n)+'">'+esc(T.view)+'</button>'+(b0.slug?'<a class="full-detail" href="packages/'+b0.slug+'-'+LANG+'.html" aria-label="'+esc(FULL_LABEL+' '+b.n)+'">'+esc(FULL_LABEL)+'</a>':'')+'</div></div></div></article>';
  }).join('');
  $('h-pkg').innerHTML=BOATS.map(function(b,i){return '<option value="'+i+'">'+esc(loc(b).n)+'</option>'}).join('');
}
function applyWA(){'''
    mount_pattern = re.compile(r"function mount\(\)\{.*?function applyWA\(\)\{", re.S)
    if not mount_pattern.search(doc):
        raise ValueError(f"Could not find mount() in {path.name}")
    doc = mount_pattern.sub("var FULL_LABEL=" + json.dumps(FULL_LABELS[lang], ensure_ascii=False) + ";\n" + new_mount, doc, count=1)

    old_events = "function pick(e){var c=e.target.closest('.card[data-i]');return c?+c.dataset.i:null}\n$('cards').addEventListener('click',function(e){var i=pick(e);if(i!==null)openBoat(i)});\n$('cards').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){var i=pick(e);if(i!==null){e.preventDefault();openBoat(i)}}});"
    button_events = "function pick(e){var b=e.target.closest('button[data-open]');return b?+b.dataset.open:null}\n$('cards').addEventListener('click',function(e){var i=pick(e);if(i!==null)openBoat(i)});"
    # Seluruh kartu bisa diketuk untuk membuka panel detail (sama seperti tombol
    # "Lihat detail"); tautan "Itinerary lengkap" tetap menuju halaman paketnya.
    new_events = "function pick(e){if(e.target.closest('a'))return null;var c=e.target.closest('.card[data-i]');return c?+c.dataset.i:null}\n$('cards').addEventListener('click',function(e){var i=pick(e);if(i!==null)openBoat(i)});"
    for previous in (old_events, button_events):
        if previous in doc:
            doc = doc.replace(previous, new_events, 1)
            break
    else:
        if new_events not in doc:
            raise ValueError(f"Could not find card event handlers in {path.name}")
    path.write_text(doc, encoding="utf-8")


H1_HIGHLIGHT = re.compile("(" + "|".join(map(re.escape, ["Labuan-Баджо", "Лабуан-Баджо", "لابوان باجو", "拉布安巴焦", "Labuan Bajo", "科莫多", "كومودو", "Комодо", "Komodo"])) + ")")


def highlight_h1(text):
    """Bungkus nama destinasi pada H1 agar dapat diberi warna aksen biru."""
    return H1_HIGHLIGHT.sub(r'<span class="hl">\1</span>', text)


def main() -> None:
    data = json.loads((ROOT / "kapal.json").read_text(encoding="utf-8"))
    if len(data.get("boats", [])) != len(SLUGS):
        raise ValueError("Expected exactly four packages for the configured stable page slugs")
    if any(set(boat.get("tr", {}).keys()) != set(LANGS[1:]) for boat in data["boats"]):
        raise ValueError("Every package must include all ten non-Indonesian locales")
    if len(set(HOME_TITLES.values())) != len(LANGS) or len(set(HOME_DESCRIPTIONS.values())) != len(LANGS):
        raise ValueError("Homepage metadata must be unique across locales")

    package_dir = ROOT / "packages"
    if package_dir.exists():
        for file in package_dir.glob("*.html"):
            file.unlink()
    package_dir.mkdir(parents=True, exist_ok=True)
    urls = [f"{BASE}/" if lang == "id" else f"{BASE}/{HOME[lang]}" for lang in LANGS]
    for pkg_index, pkg in enumerate(data["boats"]):
        for lang in LANGS:
            page, relative = render_package_page(pkg, pkg_index, lang)
            (ROOT / relative).write_text(page, encoding="utf-8")
            urls.append(f"{BASE}/{relative}")

    # Synchronize the no-JS fallback, root metadata, social tags, and self-canonicals.
    for lang in LANGS:
        sync_homepage(lang)

    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\n\nSitemap: " + BASE + "/sitemap.xml\n",
        encoding="utf-8",
    )
    urlset = Element("urlset", {"xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9"})
    for url in urls:
        item = SubElement(urlset, "url")
        SubElement(item, "loc").text = url
    ElementTree(urlset).write(ROOT / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    print(f"Generated {len(LANGS) * len(data['boats'])} localized package pages and sitemap with {len(urls)} URLs.")


if __name__ == "__main__":
    main()
