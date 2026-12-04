# Audit dan Koreksi — Komodo Season Trip

Situs yang diperiksa: <https://darwin9415.github.io/Web-trip2/>  
Repositori sumber: <https://github.com/darwin9415/Web-trip2>

## Ringkasan

Tampilan utama sudah punya identitas visual yang konsisten, pilihan paket yang mudah ditemukan, CTA WhatsApp, serta catatan tentang cuaca, satwa liar, pembayaran, dan biaya yang mungkin belum termasuk. Struktur CSS juga menyediakan breakpoint responsif. Pemeriksaan sumber tidak menemukan referensi aset lokal yang hilang.

Saya menyiapkan koreksi teks untuk dua hal yang bisa dipastikan dari konten situs:

1. **Harga awal tidak menyebut paketnya.** Kalimat “mulai Rp600.000/orang” bisa disangka berlaku untuk semua paket, padahal harga itu adalah Half Day Trip. Kalimat ini sekarang menyebut Half Day Trip secara eksplisit pada 11 halaman bahasa.
2. **Durasi City Tour bertentangan.** Ringkasan paket menyebut ±8 jam, dan itinerary berjalan dari penjemputan 10.00 sampai agenda sunset 16.30–18.15. Namun beberapa bagian FAQ/keterangan menyebut 4–6 jam. Salinan sumber yang disiapkan menyelaraskan semua keterangan tersebut menjadi sekitar 8 jam, mengikuti itinerary.

**Mohon pastikan lagi durasi City Tour dengan operator sebelum perubahan dipublikasikan.** Angka ±8 jam dipilih karena cocok dengan jadwal yang saat ini tertulis di situs; ini bukan verifikasi independen atas durasi operasional sebenarnya.

## Yang masih perlu ditingkatkan

- **Terjemahan detail paket belum lengkap.** Situs menawarkan 11 bahasa, tetapi rincian `info`/FAQ di `kapal.json` untuk beberapa bahasa selain Prancis dan Arab masih berbahasa Indonesia. Pengunjung yang memilih bahasa Inggris, Mandarin, Melayu, Rusia, Spanyol, Portugis, Italia, atau Jerman dapat kembali melihat rincian berbahasa Indonesia. Ini perlu diterjemahkan penuh dan diperiksa penutur bahasa terkait.
- **Ketersediaan bukan kalender real-time.** Tombol “Cek ketersediaan” menyiapkan permintaan lewat WhatsApp; operator masih perlu memeriksa dan membalas. Ini sudah dijelaskan sebagian di halaman, tetapi sebaiknya tetap dinyatakan jelas dekat tombol agar tidak dianggap sebagai pemesanan otomatis.
- **Bersihkan arsip lama di repo.** Ada beberapa file ZIP lama yang tersimpan bersama kode sumber. Tidak merusak situs, tetapi bisa membuat pemilik bingung memilih versi yang benar. Simpan arsip di luar root situs atau tandai dengan jelas sebagai backup.
- **Uji akhir pada ponsel.** CSS memiliki aturan responsif, tetapi audit ini tidak menjalankan uji interaksi lengkap pada perangkat Android nyata. Setelah patch diterapkan, periksa menu, kartu paket, formulir WhatsApp, dan tombol mengambang pada ponsel.

## Perubahan yang disiapkan

- Memperjelas teks harga awal pada 11 halaman bahasa agar menyebut Half Day Trip.
- Menyelaraskan durasi City Tour pada `kapal.json` dengan itinerary yang tampil, termasuk keterangan dan FAQ bahasa Indonesia, Prancis, dan Arab serta salinan fallback yang digunakan halaman bahasa lain.
- Tidak mengubah harga, nomor WhatsApp, biaya resmi, fasilitas, atau kebijakan pembatalan.

## Validasi teknis

- JSON `kapal.json` berhasil diparse.
- Pemeriksaan teks memastikan 11 hero menyebut konteks Half Day Trip dan harga awal.
- Tidak ditemukan lagi keterangan lama “4–6 jam” di data City Tour yang diedit.
- `git diff --check` lulus.
- Pemeriksaan referensi aset lokal di HTML/CSS/JSON tidak menemukan file yang dirujuk tetapi tidak tersedia.

## Status publikasi

Koreksi sudah dibuat pada salinan sumber dan disertakan dalam paket unduhan. **Situs live belum berubah**: sesi GitHub saat ini belum masuk ke akun yang memiliki akses menulis ke repositori. Setelah file diterapkan dan di-commit ke branch `main`, workflow GitHub Pages yang sudah ada akan menjalankan deploy.
