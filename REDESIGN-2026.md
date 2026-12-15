# Redesain 2026 — "Tropical Light" (ringkasan perubahan)

Desain ulang total untuk keempat arah perubahan yang diminta: tampilan & warna,
tata letak beranda, kartu paket & foto, serta kecepatan & performa.

## Gaya baru
- Palet: putih pasir (#FBF7EF) + teal laut (#0C7480/#085E68) + aksen koral senja
  (#FF6A5A) + emas (#FFC24B). Fondasi terang, kartu putih membulat, bayangan lembut.
- Tipografi: Plus Jakarta Sans (judul & isi); halaman `ar.html` menambahkan
  Noto Sans Arabic. Font lama (DM Sans/Manrope/Caveat) diganti.
- Hero beranda: foto layar penuh (`hero.webp`) dengan overlay gradasi, chip
  fakta kaca, dan kartu form "Cek ketersediaan" menempel di bawah.
- Urutan beranda baru: hero → Paket → Galeri foto (baru) → Rute (tab) →
  Tentang → Cara memesan → FAQ → CTA → Footer gelap laut.

## File baru
- `assets/theme.css`    : sistem desain 11 beranda (menggantikan premium.css + editorial.css).
- `assets/package.css`  : sistem desain 44 halaman paket (menggantikan package-pages.css).
- `img/g-*.webp`        : thumbnail galeri beranda (dari foto repo, ~720px).
- `oneday-hero.webp`, `charter-hero.webp`, `citytour-hero.webp`: foto hero hasil
  ekstraksi base64 di `kapal.json` menjadi berkas nyata.
- `scripts/optimize_images.py`  : kompres ulang semua foto + ekstraksi base64.
- `scripts/redesign_homepages.py`: membangun ulang 11 beranda dari konten lama.

## File diubah
- 11 beranda: markup baru (layout + galeri), font & CSS baru, `theme-color`
  baru, preload hero. Seluruh teks terjemahan, SEO (title, description,
  canonical, hreflang, og/twitter, JSON-LD), CSP, dan logika JS dijamin sama.
- `kapal.json`: tiga foto `img` base64 diganti jalur berkas eksternal
  (~570KB base64 hilang dari setiap beranda dan halaman paket).
- `scripts/build_seo_pages.py`: template halaman paket baru (hero foto penuh,
  ringkasan kartu, timeline itinerary, band CTA), markup kartu beranda baru,
  preload + font di head, versi CSS `assets/package.css?v=1`.
- `scripts/validate_seo_output.py`: tidak diubah; validator lulus setelah build.
- `premium.js`: failsafe animasi reveal 6s → 3s. Perilaku lain tetap.
- `build-static.sh`: menyalin `assets/` dan `img/` ke `dist/` untuk GitHub Pages.
- Semua foto di root dikompres ulang WebP kualitas 72–74 (30–60% lebih kecil).

## Hasil performa
- Beranda: ~680KB → 87–110KB per halaman (BOATS data tanpa base64).
- Halaman paket: ~224KB → ~20KB per halaman (hero eksternal + preload).
- Total HTML 11 bahasa: ~7,5MB → ~0,9MB.

## Kembali ke tema lama
Berkas premium.css/editorial.css/package-pages.css telah dihapus karena
seluruh halaman memakai sistem baru. Pulihkan dari riwayat git bila diperlukan.
