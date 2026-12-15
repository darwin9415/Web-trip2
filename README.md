# Komodo Season Trip — Labuan Bajo

Situs web multibahasa (11 bahasa) + sistem booking berbasis Google Apps Script untuk
**Komodo Season Trip**, penyedia layanan perjalanan wisata di Labuan Bajo.

Alamat publik: <https://darwin9415.github.io/Web-trip2/>

## Struktur penting

| Lokasi | Isi |
| --- | --- |
| `index.html`, `en.html`, … (11 berkas) | Beranda per bahasa — **URL lama dipertahankan** |
| `packages/` (44 berkas) | Halaman detail paket per bahasa — **URL lama dipertahankan** |
| `about-us/`, `contact/`, `faq/`, `gallery/`, `privacy-policy/`, `terms/`, `safety/` | Halaman informasi baru (11 bahasa) |
| `booking/` | Formulir pemesanan online (11 bahasa, noindex) |
| `blog/` | Indeks + artikel wisata (11 bahasa) |
| `admin/` | Dashboard admin (noindex, butuh login) |
| `assets/` | CSS, JavaScript, gambar, logo, favicon |
| `kapal.json` | Sumber data paket: nama, itinerary, FAQ, terjemahan 10 bahasa |
| `content/*.json` | Konten UI & halaman informasi per bahasa |
| `google-apps-script/Code.gs` | Backend booking (Google Apps Script) |
| `docs/` | Panduan pemasangan & manual admin (Bahasa Indonesia) |
| `scripts/build_site.py` | Generator seluruh situs dari data |
| `scripts/validate_site.py` | Validasi tautan, hreflang, harga, sitemap |
| `scripts/mock_api.py` | API tiruan untuk menguji dashboard admin secara lokal |

## Mengubah isi website

1. Edit `content/{bahasa}.json` (teks halaman) atau `kapal.json` (data paket).
2. Jalankan dari root repositori:
   ```sh
   python3 scripts/build_site.py
   python3 scripts/validate_site.py
   ```
3. Commit ke `main` — GitHub Actions otomatis membangun dan menerbitkan ke Pages.

Jangan menyunting file HTML hasil generate secara manual; file tersebut ditimpa
setiap kali generator dijalankan.

## Mengubah alamat website

Ganti nilai `BASE` di `scripts/build_site.py`, jalankan ulang generator dan validator.

## Menghubungkan sistem booking

Ikuti `docs/PANDUAN-PASANG.md` (bisa dikerjakan dari HP). Ringkasnya:
deploy `google-apps-script/Code.gs` sebagai Web App, lalu tempel URL `/exec`
ke `assets/js/config.js` pada variabel `KST_API_URL`.

## Harga paket (dari pemilik usaha)

- Half Day Trip — Rp600.000 /orang
- One Day Trip Komodo — Rp1.200.000 /orang
- City Tour Labuan Bajo — Rp700.000 /orang
- Private Charter — penawaran admin sesuai permintaan (tanpa harga tetap)

DP paket reguler 30%, jatuh tempo 24 jam setelah invoice. Pembatalan oleh tamu
setelah DP: DP tidak dikembalikan. Rincian lengkap ada di halaman Terms per bahasa.
