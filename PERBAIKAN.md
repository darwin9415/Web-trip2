# Perbaikan Komodo Season Trip

1. Alur pemesanan kini selalu membuka formulir sebelum WhatsApp.
2. Formulir membawa nama, nomor WhatsApp, paket, tanggal, jumlah tamu, dan catatan ke pesan WhatsApp.
3. Status setelah formulir tidak lagi mengklaim booking sudah terkirim. Pengunjung harus menekan tombol WhatsApp untuk mengirim permintaan.
4. Harga pada structured data SEO disamakan dengan harga paket yang tampil: One Day Rp1.200.000, Half Day Rp600.000, City Tour Rp700.000.
5. Klaim ketersediaan selalu tersedia di structured data dihapus karena ketersediaan kapal perlu dikonfirmasi.
6. Jumlah bahasa diperbarui menjadi 11.

Catatan:
- Website tetap menggunakan GitHub Pages. Formulir mengirim permintaan melalui WhatsApp, bukan menyimpan booking ke database.
- Untuk dashboard admin, kalender ketersediaan, pembayaran online, dan penyimpanan pesanan, diperlukan backend atau layanan booking terpisah.
- Pastikan harga, fasilitas, nomor WhatsApp, jadwal, dan kebijakan operator selalu diperiksa sebelum publikasi.

## Pembaruan berikutnya

1. Canonical, hreflang, og:url, og:image, sitemap.xml, dan robots.txt kini memakai https://darwin9415.github.io/Web-trip2/ (sebelumnya menunjuk ke repo /Komodo-season-trip/). Tersedia set-base-url.sh jika alamat berubah.
2. Structured data (JSON-LD) di semua 11 halaman benar-benar disamakan: One Day Rp1.200.000, Half Day Rp600.000, City Tour Rp700.000, dan klaim InStock dihapus. Sebelumnya masih Rp1.500.000/700.000/700.000 dan InStock.
3. Jumlah bahasa di bagian "Tentang" menjadi 11 di semua halaman (sebelumnya 9 di sembilan halaman).
4. Konten disamakan dengan versi Indonesia di semua bahasa: paragraf pengantar "cara memesan", empat langkah (cek ketersediaan, penawaran tertulis, bayar sesuai invoice), kotak "Sebelum Anda membayar, Anda menerima", dan dua FAQ (apa yang diterima, harus langsung bayar). Jam rute Half Day dan City Tour kini juga tampil di versi Indonesia.
5. Halaman fr dan ar sebelumnya sebagian besar masih berbahasa Inggris (hero, tentang, rute, langkah, FAQ, footer, formulir, meta). Kini diterjemahkan. Teks detail paket di panel (dari kapal.json) masih berbahasa Inggris untuk fr dan ar.
6. og:locale dan og:locale:alternate dilengkapi (10 alternatif di tiap halaman).
7. Tombol WhatsApp umum (CTA bawah dan footer) kini membawa pesan sapaan sesuai bahasa halaman.
8. Catatan harga menyebut bahwa tiket masuk taman nasional dan biaya resmi lain tidak selalu termasuk.
9. Label kecil di atas judul rute yang sama persis dengan judulnya (Half Day Trip, dst.) disembunyikan; tab di ponsel tetap memakai label itu.
10. Footer mendukung info usaha lewat kontak.json (email, Instagram, alamat, izin usaha). Kosong = tidak tampil.

## Foto sampul Half Day dan terjemahan detail paket

1. Foto sunset "Cahaya Rizky" menjadi sampul kartu Half Day dan foto pertama di galeri detail (file halfday-user-cover-sunset.webp, diperkecil ke lebar 1600 px, sekitar 148 KB). Data di kapal.json sebelumnya masih memakai foto lama, sehingga foto ini tidak tampil di situs.
2. kapal.json kini memiliki terjemahan Prancis (tr.fr) dan Arab (tr.ar) untuk keempat paket: deskripsi, spesifikasi, jadwal, fasilitas, ketentuan, dan FAQ. Sebelumnya halaman fr dan ar kembali ke teks Inggris setelah kapal.json dimuat.
3. Jika paket diubah lewat admin, pastikan admin tidak menghapus tr.fr dan tr.ar dari kapal.json.

## Tema premium v2

1. premium.css kini memuat tema "Laut malam & pasir merah muda": font Fraunces + Figtree, tombol utama merah muda pasir (tombol WhatsApp tetap hijau), kotak cek ketersediaan kaca gelap, kartu paket krem, nota kertas "Sebelum Anda membayar", header kaca gelap saat digulir.
2. premium.js menambah kelas `scrolled` pada body untuk header. Semua halaman memuat premium.css?v=2 dan premium.js?v=2 agar cache browser diperbarui.
3. Struktur HTML, kapal.json, terjemahan, formulir, dan SEO tidak diubah. Salinan CSS sebelumnya tidak disertakan; untuk kembali, hapus bagian "v2" di akhir premium.css dan baris @import di paling atas.
4. Garis kecil di bawah tombol bahasa (efek samping gaya `details` umum) dihapus.
5. Rute perjalanan kini memakai tab pil di semua ukuran layar dan garis titik-titik bergaya timeline (premium.js dan premium.css). Semua langkah, jam, dan teks rute tetap ada. Nomor urut disembunyikan secara visual tetapi tetap terbaca oleh pembaca layar. Versi cache menjadi ?v=3.
6. Tombol "Pesan sekarang" selalu tampil (bawah layar di ponsel, kanan bawah di desktop) dengan denyut halus dan kilau. Tombol ini, tombol "Pesan", dan "Cek ketersediaan" membuka formulir pesanan. Kolom: paket (bisa diganti), nama, WhatsApp, jumlah tamu, tanggal, catatan. Tombol kirim membuka WhatsApp dengan semua isian dalam bahasa halaman. Bila ORDER_URL di index.html diisi (Google Apps Script), alur lama (kirim ke Sheets) dipakai lagi.
7. Animasi: elemen muncul halus saat digulir, latar hero bergeser pelan, dialog muncul dengan efek pop. Semua mati bila perangkat meminta gerak dikurangi. Versi cache ?v=5.
8. Rute sehari (kelas .stops) kini memakai garis titik yang sama dengan rute lain; nomor urut disembunyikan secara visual. Animasi lembut: garis tergambar, titik dan langkah muncul bergantian, satu titik cahaya berlayar menyusuri garis. Tombol pesan menjadi ikon bulat tanpa tulisan (label tetap ada untuk pembaca layar). Versi cache ?v=6.
