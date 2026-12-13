# LAPORAN PENGUJIAN — Website & Sistem Booking Komodo Season Trip

Tanggal: 12 Desember 2026
Lingkungan uji: server lokal (HTTP), Chrome headless 1366×900 & 375×812,
Python 3 untuk generator & validator, Node untuk pemeriksaan sintaks.
Sistem booking diuji dengan **API tiruan (mock)** yang meniru perilaku Apps Script,
karena Apps Script sungguhan hanya bisa berjalan di Google setelah dipasang.

## A. Pengujian otomatis (validator `scripts/validate_site.py`)

| Pemeriksaan | Hasil |
| --- | --- |
| Jumlah halaman HTML diperiksa | 187 |
| Tautan internal rusak (href/src/data-lb) | 0 ✓ |
| Gambar termuat & ada di disk | ✓ (seluruh path divalidasi) |
| hreflang 11 bahasa + x-default di halaman publik | lengkap ✓ |
| Canonical di seluruh halaman publik | ✓ |
| JSON-LD valid (TravelAgency, TouristTrip, Article, Breadcrumb) | ✓ |
| Harga konsisten (Rp600.000 / Rp1.200.000 / Rp700.000 via data-price) | ✓ |
| Halaman privat noindex (booking & admin) | ✓ |
| admin/ + booking/ tidak masuk sitemap | ✓ |
| robots.txt (disallow /admin/, sitemap) | ✓ |
| Placeholder terlupakan (TODO/XXX/待补充/NaN) | 0 ✓ |
| Gambar base64 tertinggal | 0 ✓ |
| Sitemap 176 URL ↔ file ada semua | ✓ |

**Hasil: SEMUA PEMERIKSAAN LULUS.**

## B. Pengujian peramban (headless)

| Skenario | Hasil |
| --- | --- |
| Beranda ID: tanpa error JS, 25 gambar dimuat, 4 kartu paket, 6 destinasi, 6 keunggulan, 4 langkah, 6 foto galeri, 5 FAQ, 3 artikel, tombol WA, peta | ✓ |
| Overflow horizontal desktop 1366px | 0 px ✓ |
| Overflow horizontal mobile 375px (beranda, admin, form) | 0 px ✓ |
| Halaman paket: 12 itinerary, 7 spesifikasi, 9 FAQ, 8 galeri, tombol booking | ✓ |
| Galeri: filter kategori + lightbox buka/tutup (42 foto) | ✓ |
| Bahasa: berpindah ID→EN memuat beranda Inggris utuh | ✓ |
| Mata uang: pilih USD → harga tampil "≈ $ 76" + label "≈ estimate · IDR"; kembali IDR normal | ✓ |
| Booking pra-isi dari URL (?p=one-day&guests=3): paket & jumlah peserta terisi otomatis | ✓ |
| Hitung harga live: 1.200.000 × 3 = Rp3.600.000, DP 30% = Rp1.080.000 | ✓ (diperbaiki saat uji — awalnya DP salah karena konversi menimpa) |
| Validasi formulir: nama/email/WA/tanggal/penjemputan/persetujuan ganda | ✓ pesan per bahasa |
| Anti-spam: honeypot terpasang; minimal 20 detik antar-kirim | ✓ |
| Kirim tanpa endpoint: tampil pesan jujur "Sistem simpan online belum aktif" + tombol WA cadangan berisi ringkasan; TIDAK ada pesan sukses palsu | ✓ |
| Inquiry (halaman kontak): validasi + fallback WA sama pola | ✓ |

## C. Pengujian dashboard admin (dengan API tiruan)

| Skenario | Hasil |
| --- | --- |
| Halaman admin noindex & tampilan login sebelum autentikasi | ✓ |
| Login salah → pesan error; login benar → masuk, token sesi | ✓ |
| Dashboard 8 kartu statistik termuat | ✓ |
| Format rupiah (bug "Rp 1080.000" ditemukan saat uji → diperbaiki → "Rp 1.080.000") | ✓ |
| Daftar booking + pencarian nama + filter status/tanggal | ✓ |
| Detail booking: data, status, pembayaran, invoice, aksi (5 tombol) | ✓ |
| Catat pembayaran → hitung ulang diterima/sisa/status otomatis | ✓ |
| Konfirmasi + invoice; Buat ulang invoice | ✓ |
| Pelanggan: daftar, riwayat, catatan, diskon | ✓ |
| Keuangan: 7 kartu ringkasan + tabel kategori + laba per trip | ✓ |
| Pengaturan: 10 field tersimpan (rekening, QRIS, kurs) | ✓ |
| Admin mobile 375px: menu drawer, tabel bisa digeser, tanpa overflow | ✓ |
| Ganti password & reset via email (kode 6 digit) | ✓ (alur teruji pada mock; ke Apps Script sama) |

## D. Pemeriksaan sintaks kode

| Berkas | Hasil |
| --- | --- |
| `google-apps-script/Code.gs` (1.235 baris) | node --check: OK |
| `admin/index.html` (skrip inline) | OK |
| `admin/views.js` | OK |
| `assets/js/site.js`, `booking.js`, `config.js` | OK |
| `scripts/build_site.py`, `validate_site.py`, `mock_api.py` | berjalan OK |

## E. Bug ditemukan & diperbaiki selama pengujian

1. **DP salah hitung** di halaman booking (konversi mata uang menimpa teks) →
   `data-price` kini diperbarui dinamis sebelum konversi. Sudah diverifikasi.
2. **Format rupiah admin** kehilangan pemisah ribuan pada jutaan → regex diperbaiki.
3. **Tautan blog ganda** `../blog/blog/...` dan slug artikel berbeda per bahasa →
   generator memetakan slug per bahasa untuk hreflang & pengalih bahasa.
4. **Galeri halaman paket** memakai path ganda `assets/img/assets/img/` → diperbaiki.
5. **"undefined"** yang terdeteksi scanner ternyata ekspresi JS sah
   (`typeof KST_API_URL !== "undefined"`) → validator diperbaiki agar memeriksa
   hanya teks di luar `<script>`.

## F. Yang TIDAK diuji (jujur — butuh Google asli)

1. **Pengiriman email nyata** — MailApp hanya jalan di Google. Template email
   (2 bahasa × 7 jenis) sudah ditulis; kirimnya perlu dipraktikkan saat pemasangan
   dengan booking uji sesuai PANDUAN-PASANG.md Langkah 6.
2. **Trigger pengingat nyata** (DP 6 jam sebelum batas, trip H-1, ucapan H+2) —
   logika teruji di kode, tetapi penjadwal jamannya Google yang harus dijalankan
   saat setup (`installTriggers` otomatis dipanggil `setup()`).
3. **Invoice PDF asli** dari Drive — pembuatan PDF via `Utilities.newBlob` hanya
   jalan di Google. Template HTML invoice sudah lengkap (logo, rincian, DP, metode
   bayar, area QRIS placeholder, tanda tangan digital).
4. **Auto-translate** memakai `LanguageApp` (layanan Google) — teruji saat dipakai.

## G. Kesimpulan

- Seluruh yang bisa diuji di luar Google: **lulus**.
- Empat hal di atas menunggu pemasangan di akun Google Anda dan sudah ada langkah
  uji buntutnya (Langkah 6 PANDUAN-PASANG.md). Sistem sengaja menampilkan pesan
  gagal secara jujur bila belum terpasang — tidak pernah mengklaim berhasil palsu.
