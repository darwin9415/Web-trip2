# Audit proyek — tahap 1

- ZIP sumber berisi 121 file.
- Tersedia 11 homepage bahasa (ID, EN, ZH, MS, RU, ES, PT, IT, DE, FR, AR) dan 44 halaman paket (4 × 11).
- Ada generator/validator SEO, sitemap, robots.txt, GitHub Actions, data kapal, CSS/JS dan aset foto.
- `kapal.json` pada sumber memiliki `orderUrl` kosong; alur booking default menggunakan WhatsApp. `kontak.json` kosong.
- `python3 scripts/validate_seo_output.py` lulus: 11 homepage, 44 halaman paket, 55 URL sitemap, canonical/hreflang, metadata, JSON-LD, WhatsApp dan harga tampilan.
- Form awal belum meminta email, nama hotel/lokasi jemput, persetujuan Terms dan Privacy secara terpisah. Kolom tersebut ditambahkan pada 11 homepage.
- Belum ada backend live, dashboard admin aman, invoice PDF, manajemen pembayaran, reminder, backup Drive, atau CRUD admin.
- Belum ada akses GitHub/Google pemilik, sehingga deploy dan uji integrasi live tidak dapat dilakukan. Pemeriksaan visual lintas perangkat dan crawl broken links penuh juga belum dilakukan.

## Keputusan aman
GitHub Pages hanya frontend statis. Backend Apps Script disediakan terpisah sebagai tahap awal, tidak menyimpan fitur admin publik. Booking harus tetap berstatus Menunggu Konfirmasi sampai admin memeriksa kapal, harga dan detail perjalanan.
