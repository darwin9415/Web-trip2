# PANDUAN PEMASANGAN — Sistem Booking Komodo Season Trip

Panduan ini ditulis untuk pemilik usaha yang **bukan programmer** dan mengerjakan
semuanya **dari HP Android**. Ikuti langkah berurutan, jangan melompat.
Waktu pemasangan kira-kira 30–45 menit.

Kebutuhan: akun Google **komodoseasontriplabuanbajo@gmail.com** (akun bisnis Anda),
aplikasi Chrome (HP), dan koneksi internet.

---

## GAMBARAN BESAR (apa yang sedang dipasang)

```
[Website di GitHub Pages]  ──kirim data──▶  [Google Apps Script]  ──simpan──▶  [Google Sheets]
      tamu isi formulir                        (otak sistem)                  (database)
             │                                                                      │
             └──────────── WhatsApp konfirmasi ◀──── admin ◀──── Dashboard Admin ──┘
                                            (andalan: tautan /admin/ di website Anda)
```

- **Website** sudah berjalan di GitHub Pages. Formulir booking di dalamnya sudah siap.
- **Google Apps Script** = otaknya. Satu file bernama `Code.gs` (tersedia di folder
  `google-apps-script/` dalam ZIP website Anda).
- **Google Sheets** = tempat menyimpan data: booking, pelanggan, pembayaran, dll.
- **Dashboard Admin** = halaman `/admin/` di website Anda. Hanya bisa dibuka setelah login.

---

## LANGKAH 1 — Buat Google Spreadsheet

1. Buka Chrome, masuk ke **drive.google.com** dengan akun
   `komodoseasontriplabuanbajo@gmail.com`.
2. Tekan tombol **+ Baru** → **Google Sheets** → **Spreadsheet kosong**.
3. Beri nama: **KOMODO SEASON TRIP — DATABASE** (nama bebas, yang penting mudah dikenali).

## LANGKAH 2 — Tempel kode Apps Script

1. Di spreadsheet yang baru dibuat, buka menu **Ekstensi (Extensions)** → **Apps Script**.
2. Akan terbuka tab baru berjudul "Projek tanpa nama".
3. Di sebelah kiri ada file `Kode.gs` (atau `Code.gs`). Tekan file itu.
4. Hapus semua isi di layar editor (tekan lama → pilih semua → hapus).
5. Buka file `google-apps-script/Code.gs` dari ZIP website (unduh ZIP, ekstrak dengan
   aplikasi File Manager, buka file dengan teks editor apa pun, tekan lama → Salin semua).
6. Kembali ke editor Apps Script → tekan lama → Tempel.
7. Tekan ikon **💾 Simpan** (disket) di atas.
8. Ganti nama projek (pojok kiri atas): **KST Booking Backend**.

## LANGKAH 3 — Jalankan setup (sekali saja)

1. Di editor Apps Script, cari menu dropdown fungsi di baris atas (di sebelah tombol
   **Debug ▶︎**). Biasanya tertulis `myFunction`. Tekan dropdown itu → pilih **setup**.
2. Tekan tombol **▶︎ Jalankan (Run)**.
3. Muncul permintaan izin: **Otorisasi diperlukan** → tekan **Tinjau izin (Review permissions)**
   → pilih akun Google Anda → mungkin muncul peringatan "Google belum memverifikasi aplikasi ini"
   → tekan **Lanjutan (Advanced)** → **Buka KST Booking Backend (tidak aman)** — ini WAJAR
   karena aplikasi Anda sendiri, bukan pihak lain → tekan **Izinkan (Allow)**.
4. Tunggu sampai muncul tulisan berjalan (Execution log) berisi
   `Setup selesai. Periksa email ... untuk password awal admin.`
5. Buka Gmail Anda: ada email **"Password Admin Komodo Season Trip"** — berisi password
   awal. Catat password itu.

Hasil setup: 10 sheet otomatis dibuat (Bookings, Customers, Payments, Expenses,
Inquiries, Boats & Trips, Reviews, Settings, Activity Logs, Counters, Blog),
password admin dibuat, dan pengingat otomatis (jam-jaman) dipasang.

## LANGKAH 4 — Deploy sebagai Web App

1. Di editor Apps Script, tekan tombol **Terapkan (Deploy)** di kanan atas →
   **Deployment baru (New deployment)**.
2. Tekan ikon ⚙️ (roda gigi) di samping "Pilih jenis" → pilih **Aplikasi web (Web app)**.
3. Isi:
   - **Deskripsi**: `KST Booking API`
   - **Jalankan sebagai (Execute as)**: **Saya (akun Anda)**
   - **Siapa yang memiliki akses (Who has access)**: **Siapa saja (Anyone)**
4. Tekan **Terapkan (Deploy)**.
5. Muncul **URL Aplikasi Web** — bentuknya:
   `https://script.google.com/macros/s/AKfycb......./exec`
   **Salin URL ini.** Ini adalah "kunci" yang menghubungkan website dengan database Anda.

> Catatan: pilihan "Siapa saja" di sini berarti siapa saja boleh MENGIRIM data ke URL
> (seperti mengisi formulir). Data Anda tetap aman: membaca/mengubah data hanya bisa
> dengan login admin, dan email notifikasi hanya untuk Anda.

## LANGKAH 5 — Hubungkan website dengan URL tersebut

1. Buka GitHub di Chrome: **github.com** → masuk ke repo **darwin9415/Web-trip2**.
2. Buka file **assets/js/config.js** → tekan ikon pensil ✏️ (Edit).
3. Cari baris: `var KST_API_URL = "";`
4. Ubah menjadi (contoh):
   `var KST_API_URL = "https://script.google.com/macros/s/AKfycb......./exec";`
   (tempel URL Anda sendiri di antara tanda kutip).
5. Tulis pesan commit singkat: `pasang API booking` → tekan **Commit changes**.
6. Tunggu 2–3 menit (GitHub Actions sedang membangun ulang situs).

## LANGKAH 6 — Uji seluruh alur (PENTING — jangan lewati)

Uji 1 — Formulir booking:
1. Buka website Anda, pilih salah satu paket, tekan **Pesan sekarang**.
2. Isi formulir lengkap (nama, email, nomor WA — boleh pakai nomor sendiri untuk uji),
   centang kedua persetujuan, tekan **Kirim Pemesanan**.
3. Halaman harus menampilkan **kode booking** dengan format `KST-YYYYMMDD-001`.
4. Cek Google Sheets Anda: sheet **Bookings** harus berisi baris baru. ✓
5. Cek Gmail: ada 2 email (notifikasi untuk admin + terima kasih untuk tamu). ✓

Uji 2 — Dashboard admin:
1. Buka `https://darwin9415.github.io/Web-trip2/admin/`
2. Login: email `komodoseasontriplabuanbajo@gmail.com` + password dari email setup.
3. Booking uji Anda harus terlihat di menu **Booking**. ✓
4. Tekan **Detail** → **Konfirmasi + Kirim Invoice** → cek email tamu uji: harus berisi
   invoice PDF terlampir. ✓ (Invoice juga tersimpan di Drive, folder "KST Invoices")
5. Tekan **Catat Pembayaran** → isi jumlah DP → Simpan. Status berubah otomatis. ✓

Uji 3 — Inquiry (halaman Kontak):
1. Buka halaman **Kontak** di website → kirim formulir pertanyaan.
2. Cek sheet **Inquiries** dan email admin. ✓

Jika semua lolos: sistem siap dipakai. Jika ada langkah gagal, lihat
bagian **PEMECAHAN MASALAH** di bawah.

## LANGKAH 7 — Lengkapi data usaha (sekali saja)

Di Dashboard Admin → **Pengaturan**, isi:

1. **payment_bank** — rekening bank lengkap: nama bank, nomor rekening, atas nama.
   Ini hanya muncul di INVOICE (pribadi tamu), tidak pernah di halaman publik. ✓
2. **payment_qris** — caranya: unggah gambar QRIS asli ke Google Drive (akun bisnis),
   tekan Bagikan → "Siapa saja yang memiliki tautan" → Salin tautan → tempel ke sini.
   Sampai Anda mengisi, invoice menampilkan placeholder QRIS. 
3. **signature_url** — (opsional) tanda tangan digital: unggah gambar tanda tangan ke
   Drive seperti di atas, tempel tautannya. Ada area tanda tangan di invoice.
4. **currency_rates** — kurs estimasi tampilan (JSON). Perbarui sewaktu-waktu;
   transaksi tetap dalam IDR.

## LANGKAH 8 — Aktifkan backup mingguan otomatis (disarankan)

1. Buka spreadsheet → **Ekstensi** → **Apps Script**.
2. Di dropdown fungsi (sebelah ▶︎ Run), pilih **installWeeklyBackup** → tekan **▶︎ Run**.
3. Selesai. Setiap Senin jam 03.00 WITA salinan seluruh database otomatis dibuat di Drive.

---

## PEMECAHAN MASALAH

| Gejala | Penyebab | Solusi |
| --- | --- | --- |
| Formulir berkata "Sistem simpan online belum aktif" | `KST_API_URL` di config.js masih kosong / salah | Ulangi Langkah 5; pastikan URL diawali `https://script.google.com/...` dan diakhiri `/exec` |
| "Email atau password salah" padahal yakin benar | Password awal salah salin | Tekan "Lupa password?" di halaman login admin, ikuti email reset |
| Booking tercatat tapi email tidak masuk | Gmail memasukkan ke Spam; atau kuota email Apps Script habis | Cek folder Spam; Apps Script gratis ±100 email/hari — cek lagi besok |
| Halaman admin "Sesi berakhir" | Token 8 jam sudah lewat (wajar) | Login ulang |
| Setelah commit, website belum berubah | GitHub Actions masih membangun | Tunggu 2–3 menit, lalu refresh |
| Invoice tidak muncul gambarnya | Logo/QRIS tautan Drive tidak "publik" | Bagikan file Drive dengan "Siapa saja yang memiliki tautan" |
| Data booking ganda | (sangat jarang) koneksi tamu terputus lalu kirim ulang | Hapus baris ganda di sheet Bookings; kode booking unik per hari dijaga sistem |

## BATASAN YANG PERLU ANDA TAHUI (jujur, tanpa dibungkus)

1. **Google Apps Script gratis** dengan batas wajar: ±20.000 permintaan URL/hari dan
   ±100 email/hari. Untuk skala usaha tour ini sangat besar; jika suatu saat sudah
   ratusan booking per hari, barulah pertimbangkan backend berbayar (mulai ±Rp150rb/bln).
   Sistem ini dirancang agar pindah backend nanti tidak mengubah website Anda.
2. **Keamanan**: password admin disimpan sebagai hash (bukan teks polos) di dalam
   Apps Script, bukan di halaman web. Dashboard memakai token sesi 8 jam.
   Ini buatan sendiri dan standar untuk Apps Script — bukan pengganti sistem
   perusahaan besar, tetapi jauh lebih aman daripada membiarkan spreadsheet publik.
3. **GitHub Pages hanya menyajikan file statis** — tidak ada server di dalamnya.
   Itulah sebabnya otak sistem ditempatkan di Apps Script; semuanya gratis.
4. **Artikel blog buatan admin** dimuat dari server saat halaman dibuka (bukan file
   statis), sehingga indeks SEO-nya lebih lemah dibanding artikel bawaan. Untuk SEO
   terbaik, artikel penting tetap dibuat lewat `content/*.json` + rebuild.
5. **Ulasan** hanya tampil di beranda bila sudah Anda setujui. Sistem sengaja tidak
   menampilkan apa pun sebelum ada ulasan asli — sesuai prinsip bisnis Anda.
