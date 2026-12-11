# Koreksi Visual — Komodo Season Trip

Paket ini merapikan tipografi, warna, jarak, header, panel pemesanan, kartu paket, bagian Tentang, dan bagian detail paket pada 11 halaman bahasa.

## Isi paket

- `release-polish.css` — lapisan gaya final yang dimuat setelah `premium.css`.
- `index.html`, `en.html`, `zh.html`, `ms.html`, `ru.html`, `es.html`, `pt.html`, `it.html`, `de.html`, `fr.html`, `ar.html` — halaman bahasa yang menautkan stylesheet tersebut.

## Cara menerapkan

1. Cadangkan salinan repositori saat ini.
2. Ekstrak seluruh isi ZIP ke root repositori `Web-trip2`, izinkan file bernama sama untuk diganti.
3. Tinjau perubahan dengan `git diff` dan pastikan seluruh aset yang sudah ada tetap di repositori.
4. Pratinjau desktop dan ponsel; periksa khususnya bagian Hero, Tentang, Paket, form tanggal, dan panel detail.
5. Jika sudah sesuai, commit ke branch yang dipakai GitHub Pages. Situs live tidak diubah oleh paket ini.

Perubahan ini hanya visual: harga, konten paket, nomor WhatsApp, data pemesanan, terjemahan, dan kebijakan tidak disentuh. Jangan rilis sebelum memeriksa ulang harga, fasilitas, biaya yang belum termasuk, dan ketentuan perjalanan.


Pembaruan terakhir juga merapikan dock pemesanan di panel detail ponsel: latar krem yang menyatu dengan panel, harga lebih kontras, input tanggal mint muda, dan tombol WhatsApp hijau yang lebih terbaca. Prompt tanggal tetap terbaca tanpa bertumpuk dengan segmen tanggal native.
