# Tema editorial (brief "katalog travel premium") — ringkasan perubahan

File baru
- `editorial.css`   : tema terang untuk 11 beranda bahasa (dimuat setelah `premium.css`).

File diubah
- 11 beranda (`index.html`, `en.html`, ... `ar.html`): font Cormorant/Jost diganti DM Sans + Manrope + Caveat; tambah `<link>` ke `editorial.css?v=1`.
- `premium.css`: dua `@import` font lama (Montserrat, Cormorant/Jost) dihapus. Aturan lain tidak disentuh.
- `package-pages.css`: font baru + blok tema editorial di bagian akhir (berlaku untuk 44 halaman paket); versi naik ke `?v=4`.
- `scripts/build_seo_pages.py`: versi CSS `?v=4` agar halaman paket hasil generator ikut. Build + validator sudah dijalankan dan lulus.

Tidak diubah: teks, harga, nomor WhatsApp, SEO/hreflang/JSON-LD, CSP, `kapal.json`, JavaScript.

Mengubah warna/font: cukup blok `:root` di bagian atas `editorial.css` dan `package-pages.css` (bagian "Tema editorial").
Mengembalikan tema lama: hapus baris `<link ... editorial.css>` dari 11 beranda dan blok "Tema editorial" di `package-pages.css`.
