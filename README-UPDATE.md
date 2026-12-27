# Update Tombol Hamburger (Mirip Meruorah)

## Perubahan
Saat menu mobile dibuka (`aria-expanded="true"`), tombol hamburger sekarang:
- Background transparan (tidak ada kotak gelap)
- Border & box-shadow dihilangkan
- Hanya menampilkan ikon **X** putih bersih
- Ukuran sedikit lebih kecil agar lebih elegan

Ini meniru tampilan close button di website Meruorah Komodo Labuan Bajo.

## File yang diubah
- `index.html` → CSS inline untuk `.nav-toggle[aria-expanded="true"]`
- `premium.css` → override kuat di bagian akhir file

## Cara pakai
1. Ganti file `index.html` dan `premium.css` di repository GitHub kamu
2. Commit & push
3. Tunggu GitHub Pages update (biasanya 1-2 menit)

Kalau ingin animasi X yang lebih smooth (morph garis → X), bilang saja nanti.
