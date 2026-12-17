# Perbaikan Premium 2026

Perubahan ini menyatukan lima arah visual yang diminta ke dalam sistem desain yang konsisten:

- **3D Interactive Website**: `scene3d.js` sekarang dimuat di 11 beranda bahasa. Engine memakai WebGL2 ringan dan otomatis tidak aktif pada perangkat yang tidak mendukung, hemat data, atau meminta reduced motion.
- **Brutalist Website**: section rute diberi treatment anchor yang lebih tegas melalui border, kontras, label route, dan komposisi editorial yang lebih berani.
- **Glassmorphism Website**: navigasi, language control, search card, dan label bento memakai blur/transparency dengan fallback yang tetap terbaca.
- **Bento Grid Website**: section baru `#experiences` diinjeksi oleh `premium.js` pada semua beranda, dengan copy Indonesia, English, dan Chinese; bahasa lain memakai fallback English.
- **Parallax Website**: background hero memakai fixed attachment pada desktop dan interaksi pointer yang sangat ringan; mobile memakai fallback scroll agar tetap hemat dan stabil.

## File utama yang berubah

- `premium.css` — layer visual final dan responsive rules.
- `premium.js` — bento section, pointer depth, dan parallax ringan.
- `scene3d.js` — sudah ada sebelumnya, kini diaktifkan pada semua homepage.
- `index.html`, `en.html`, `zh.html`, `ms.html`, `ru.html`, `es.html`, `pt.html`, `it.html`, `de.html`, `fr.html`, `ar.html` — menambahkan script 3D.

## Pemeriksaan

- `node --check premium.js`
- `node --check scene3d.js`
- Parsing HTML seluruh 57 halaman berhasil.
- Semua aset gambar bento ditemukan.
- 11 homepage terdeteksi memiliki `scene3d.js?v=1`.

Tidak ada perubahan pada harga, nomor WhatsApp, data paket, atau ketentuan booking.
