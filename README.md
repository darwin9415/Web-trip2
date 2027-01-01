# Komodo Season Trip — situs statis multibahasa

Situs publik GitHub Pages ini memiliki 11 beranda bahasa dan 44 halaman detail paket statis yang dihasilkan dari `kapal.json`.

Alamat publik saat ini: <https://darwin9415.github.io/Web-trip2/>

## Struktur penting

- `index.html`, `en.html`, `zh.html`, `ms.html`, `ru.html`, `es.html`, `pt.html`, `it.html`, `de.html`, `fr.html`, `ar.html`: beranda per bahasa.
- `kapal.json`: sumber data paket, harga, nomor WhatsApp, fasilitas, itinerary, kebijakan, dan terjemahan.
- `packages/`: halaman statis detail paket, satu halaman per paket dan bahasa.
- `scripts/build_seo_pages.py`: menyelaraskan fallback paket pada beranda, metadata, robots/sitemap, dan membangun halaman detail.
- `scripts/validate_seo_output.py`: memeriksa canonical, hreflang, sitemap, structured data, tautan pemesanan, dan harga tampilan.
- `.github/workflows/static.yml`: menjalankan generator dan validasi sebelum menerbitkan ke GitHub Pages.
- `package-pages.css`: tampilan responsif halaman detail, termasuk dukungan tata letak Arab.
- `kontak.json`: informasi kontak yang digunakan footer; kosong berarti tidak ditampilkan.
- `og-komodo.jpg`, `hero.webp`, `bg.webp`, serta berkas gambar lain: aset situs.

## Membuat dan menguji halaman

Dengan Python 3.12 atau yang lebih baru, jalankan dari root repositori:

```sh
python3 scripts/build_seo_pages.py
python3 scripts/validate_seo_output.py
```

Workflow GitHub Actions menjalankan kedua langkah tersebut saat perubahan didorong ke branch `main`, lalu menerbitkan isi repositori ke GitHub Pages. Halaman di `packages/` juga disertakan dalam salinan proyek.

Jika alamat situs berubah, jalankan `sh set-base-url.sh https://alamat-baru.example/`, kemudian jalankan ulang generator dan validator. Periksa hasil `git diff` sebelum menerbitkan.

## Catatan pemilik situs

Sitemap setelah koreksi berada di <https://darwin9415.github.io/Web-trip2/sitemap.xml>. Setelah deploy, pemilik dapat memverifikasi properti di Google Search Console dan mengirim sitemap tersebut; pengindeksan tetap diputuskan oleh Google. Bila bisnis memenuhi syarat, lengkapi Google Business Profile dengan data, area layanan, jam, foto, dan ulasan yang benar-benar milik usaha. Jangan menambahkan alamat atau klaim yang belum terverifikasi. Pantau performa melalui Search Console dan ukur halaman dengan PageSpeed Insights sebelum memilih optimasi performa.

Informasi komersial—harga yang ditetapkan, nomor WhatsApp, biaya resmi, fasilitas, dan kebijakan pembatalan—harus ditinjau sebelum perubahan konten. Perubahan SEO dalam paket ini tidak dimaksudkan untuk mengubah ketentuan tersebut.

## Pembaruan 17 Desember 2026

Paket ini mencakup lapisan visual deep-ocean/gold/sea-green, perbaikan breakpoint tab rute, dan pengiriman email serta lokasi hotel ke pesan WhatsApp. Lihat `AUDIT-PERBAIKAN-2026-12.md` untuk ruang lingkup, batasan booking, dan langkah pemasangan.
