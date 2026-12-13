# LAPORAN AUDIT WEBSITE LAMA — Komodo Season Trip

Tanggal audit: 12 Desember 2026
Objek: `Web-trip2-fitness-blue-fixed-1.zip` (situs berjalan di
https://darwin9415.github.io/Web-trip2/)

## 1. Ringkasan temuan

| # | Temuan | Dampak | Tindakan di proyek baru |
| --- | --- | --- | --- |
| 1 | Setiap beranda berukuran ±680 KB karena data BOATS (termasuk gambar base64 ±600 KB) tertanam di dalam HTML | Core Web Vitals buruk; boros kuota pengunjung | Kartu paket dirender jadi HTML murni saat build; total beranda baru ±60 KB (turun ±91%) |
| 2 | `data.js` berisi data DEMO bisnis lama (hotel/restoran) — tidak dipakai halaman mana pun | Kode mati, membingungkan | Dihapus |
| 3 | `manus-routes.json` tidak direferensikan apa pun | File sampah | Dihapus |
| 4 | `kontak.json` kosong (`{"items":[]}`) namun tetap di-repo | Kode mati | Dihapus; kontak kini dari generator |
| 5 | Dua workflow GitHub Actions (jekyll-docker.yml + static.yml) aktif bersamaan | Build dobel; jekyll tidak diperlukan untuk situs statis | Hanya static.yml dipertahankan, diarahkan ke generator baru |
| 6 | Desain bertema emas/navy "luxury", bukan identitas yang diinginkan (navy/turquoise/orange) | Tidak sesuai brief | Design system baru dibangun dari nol sesuai palet yang diminta |
| 7 | Belum ada halaman About, Contact, Privacy, Terms, Safety, FAQ, Gallery, Blog | Ketentuan bisnis & SEO belum terpenuhi | Dibuat 7 jenis halaman × 11 bahasa |
| 8 | Booking hanya membuka WhatsApp dengan teks — tanpa penyimpanan, tanpa kode booking | Tidak ada jejak data; tidak bisa laporan | Sistem booking Apps Script + Google Sheets + kode booking KST-YYYYMMDD-NNN |
| 9 | Tidak ada dashboard admin, database, invoice, laporan keuangan | Operasional manual | Dashboard admin lengkap dibangun |
| 10 | 44 halaman paket digenerate dari `kapal.json` (bagus) namun berbagi desain minim | UI kurang meyakinkan | Generator dipertahankan konsepnya, template didesain ulang |
| 11 | Logo hanya berupa teks; tidak ada file logo | Identitas lemah | Logo SVG + favicon PNG dibuat sesuai palet (matahari, ombak, horizon) |
| 12 | Harga tampil tidak seragam sumbernya (harga promo di-hardcode di build lama) | Risiko salah harga | Harga resmi ditetapkan satu tempat (generator) dan tervalidasi otomatis |

## 2. Yang DIPERTAHANKAN (tidak dibuang)

- **Seluruh struktur URL lama**: `index.html`, `{lang}.html`, dan
  `packages/{slug}-{lang}.html` — tidak ada satu pun tautan terindeks yang pindah,
  jadi tidak perlu redirect 301.
- **Data `kapal.json`** lengkap: itinerary, spesifikasi, FAQ, dan terjemahan 10 bahasa
  karya asli situs lama — dipakai ulang seluruhnya (dicopot gambarnya yang base64,
  diganti file webp yang identik, sudah diverifikasi byte-per-byte).
- **Judul & deskripsi SEO beranda** per bahasa (kontinuitas hasil pencarian).
- **robots.txt + sitemap.xml** dengan URL yang sama ditambah halaman baru.
- Semua 47 foto lama dipakai kembali tanpa diubah.

## 3. Verifikasi integritas gambar lama → baru

Seluruh gambar galeri base64 di `kapal.json` lama dibandingkan hash-nya dengan file
`.webp` di repo: **22 dari 22 identik** (pukaya 1–9, charter 1–5, citytour 1–8).
Tiga gambar sampul base64 diekstrak menjadi file baru
(`pukaya-cover.webp`, `charter-cover.webp`, `citytour-cover.webp`).

## 4. Kesimpulan

Situs lama sehat secara struktur dan datanya, tetapi lemah pada performa
(temuan #1), identitas visual (#6), kelengkapan halaman (#7), dan belum punya
sistem operasional (#8–9). Proyek baru memperbaiki semuanya tanpa memutus
struktur URL dan tanpa membuang aset yang masih berguna.
