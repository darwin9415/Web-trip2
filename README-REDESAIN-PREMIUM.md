# Redesign Premium Komodo Season Trip

Pembaruan ini menambahkan `ultimate-theme.css` sebagai lapisan visual terakhir pada 11 halaman utama bahasa: Indonesia, Inggris, Mandarin, Melayu, Rusia, Spanyol, Portugis, Italia, Jerman, Prancis, dan Arab.

## Konsep visual
- Luxury Tropical Editorial dengan warna deep ocean, ivory, sea green, dan coral.
- Hero fotografi yang lebih dominan dengan judul editorial.
- Form pencarian trip dalam panel transparan.
- Bagian Tentang, Rute, Paket, Cara Memesan, FAQ, CTA, dan footer dengan kontras visual yang lebih jelas.
- Kartu paket dengan hover halus dan hierarki harga yang lebih tegas.
- Layout form dan konten yang disesuaikan untuk layar ponsel.
- Mengikuti preferensi `prefers-reduced-motion` perangkat.

## Cara menerapkan
1. Cadangkan repositori GitHub Pages.
2. Ekstrak seluruh isi ZIP ini ke root repositori dan izinkan file yang sama diperbarui.
3. Pastikan `ultimate-theme.css` berada sejajar dengan `index.html` dan file halaman bahasa lainnya.
4. Buka `index.html` di browser untuk pratinjau. Uji juga `en.html` dan `zh.html`.
5. Uji menu ponsel, pemilihan tanggal, jumlah tamu, pilihan paket, kartu detail, dan tombol WhatsApp.
6. Commit dan push ke branch yang digunakan GitHub Pages.

## Catatan
Redesign ini bekerja sebagai lapisan CSS. Data paket, harga, nomor WhatsApp, terjemahan, aset gambar, dan JavaScript pemesanan tidak sengaja diubah. Situs publik tidak berubah sampai file diunggah ke repositori dan proses deploy selesai.
