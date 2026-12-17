# Audit dan perbaikan — Komodo Season Trip

Tanggal: 17 Desember 2026
Sumber kerja: paket proyek `Komodo-Season-Trip-Stage1.zip` yang tersedia, dibandingkan dengan homepage publik.

## Yang diperbaiki dalam paket ini

1. **Konsistensi identitas premium:** menyatukan warna ke deep ocean, warm gold, dan sea green. Menghapus sisa aksen biru elektrik dari tema eksperimen sebelumnya agar tombol, fokus, harga, rute, dan hover tidak terlihat seperti tema fitness/teknologi.
2. **Navigasi itinerary:** sebelumnya JavaScript memakai media query `(min-width: 0px)`, yang selalu cocok di semua ukuran layar. Akibatnya mode tab mobile juga aktif di desktop dan dapat menyembunyikan itinerary lain. Kini tab hanya aktif pada layar sampai 760px; desktop menampilkan ringkasan rute dalam grid.
3. **Formulir pemesanan:** form sudah meminta email dan nama hotel/lokasi jemput, tetapi pengiriman fallback WhatsApp sebelumnya tidak menyertakan kedua data tersebut. Kini email dan lokasi jemput ikut masuk ke pesan WhatsApp bersama nama, nomor, tanggal, jumlah tamu, dan catatan.
4. **Cache aset:** versi query CSS/JS dinaikkan agar browser tidak terus memakai aset lama setelah upload.
5. **Bahasa dan konten:** seluruh 11 homepage bahasa, 44 halaman paket, data harga, nomor WhatsApp, foto, halaman privasi/syarat, sitemap, serta struktur proyek dipertahankan. Tidak menambahkan testimoni, rating, sertifikasi, atau klaim layanan yang belum dibuktikan.

## Hasil pemeriksaan

- SEO validator: lulus — 11 homepage, 44 halaman paket, 55 URL sitemap, canonical/hreflang, metadata, JSON-LD, WhatsApp, dan harga tampilan.
- Pemeriksaan kode statis: perbaikan breakpoint itinerary dan penyertaan field email/hotel pada pesan WhatsApp.
- Uji visual lintas perangkat dan uji transaksi nyata belum dapat dinyatakan lulus hanya dari pemeriksaan source. Lakukan pemeriksaan di HP Android dan desktop setelah upload.

## Catatan penting tentang booking

Website GitHub Pages ini adalah frontend statis. Pada konfigurasi sumber, `orderUrl` masih kosong sehingga form mengirim detail permintaan melalui WhatsApp, bukan menyimpan pesanan ke database. Folder `backend/` berisi rancangan Google Apps Script tahap awal, tetapi belum terhubung/live. Belum tersedia dashboard admin aman, invoice otomatis, pengelolaan pembayaran, atau jaminan ketersediaan kapal. Jangan mengiklankan fitur-fitur tersebut sebagai aktif sebelum backend dipasang dan diuji.

## Cara memasang

1. Unduh ZIP ini dan ekstrak.
2. Buka folder `web-trip2` di dalam ZIP.
3. Upload **isi folder `web-trip2`** ke repository GitHub `Web-trip2`, bukan folder pembungkusnya.
4. Jika GitHub menanyakan penggantian file, pilih replace untuk file yang sama. Pastikan seluruh folder `packages/`, `assets`/foto, `backend/`, dan `scripts/` ikut terunggah.
5. Tunggu GitHub Pages selesai deploy, lalu buka website dan refresh keras/cache browser.
6. Uji semua bahasa, menu mobile, pemilihan tanggal, pilihan paket, tombol WhatsApp, formulir, serta tautan Terms dan Privacy.

Catatan: file ini tidak mengubah repository GitHub secara otomatis dan tidak mengaktifkan backend booking.
