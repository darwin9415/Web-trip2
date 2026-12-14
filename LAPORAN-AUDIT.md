# Laporan Audit & Perbaikan — Komodo Season Trip

## Temuan
1. Zip awal berstruktur datar: halaman paket memakai `../assets/...` tetapi berada di root, sehingga 2.464 tautan/gambar rusak di 55 halaman.
2. Folder halaman (`packages/`, `booking/`, `blog/`, `about-us/`, `faq/`, `gallery/`, `contact/`, `terms/`, `privacy-policy/`, `safety/`) tidak ada; situs live memberi 404 untuk halaman paket dan booking.
3. `admin/index.html` hilang (hanya sisa `views.js`), sehingga dashboard admin tidak bisa dibuka.
4. Workflow Pages tidak menjalankan generator; ada workflow Jekyll yang tidak relevan.
5. Salah ketik nama kolom `UCapan Terkirim` di Code.gs dan mock API.

## Perbaikan
- Struktur repo disusun ulang sesuai README; generator dijalankan ulang (187 halaman + sitemap 176 URL); validator lulus.
- Workflow Pages memakai build + validasi sebelum deploy; `.nojekyll` ditambah; workflow Jekyll dihapus.
- `admin/index.html` dibuat ulang (login, reset password via kode email, menu 11 tampilan, logout, token sesi di sessionStorage — bukan password). Halaman `noindex` dan dikecualikan di robots.txt.
- Typo kolom diperbaiki.

## Pengujian (lokal, API tiruan `scripts/mock_api.py`)
- Login salah ditolak; login benar membuka dashboard; reload tetap masuk; keluar kembali ke login.
- Semua 10 menu admin termuat tanpa error JavaScript; detail booking terbuka.
- Validator situs: lulus. Tautan rusak: 0.

## Belum diuji / belum ada
- Apps Script sungguhan belum dipasang (`KST_API_URL` masih kosong), jadi simpan ke Google Sheets, email, invoice PDF, dan pengingat belum diuji di akun Google Anda.
- Belum ada: kelola galeri/FAQ dari admin, pencarian global, ekspor Excel/PDF laporan, deteksi negara untuk mata uang, pemutar video galeri.
- Dashboard memakai autentikasi token Apps Script; ini cukup untuk skala kecil tetapi bukan setara backend khusus.
