# MANUAL ADMIN — Mengelola Komodo Season Trip dari HP

Panduan sehari-hari untuk dashboard admin. Alamat:
**https://darwin9415.github.io/Web-trip2/admin/**
Login memakai email bisnis + password admin (token sesi aktif 8 jam, setelah itu
login ulang — ini wajar dan menjaga keamanan).

---

## A. ALUR KERJA HARIAN (5 menit)

1. **Cek notifikasi email/WA** — setiap booking baru masuk mengirim email ke
   komodoseasontriplabuanbajo@gmail.com. Balas cepat itu pelayanan.
2. Buka **Dashboard Admin** → lihat kartu *Menunggu Konfirmasi*.
3. Untuk tiap booking baru → menu **Booking** → **Detail**:
   - **Periksa ketersediaan kapal dulu** (hubungi operator/mitra Anda).
   - Kalau ada: tekan **Konfirmasi + Kirim Invoice** → tamu menerima email berisi
     invoice PDF dengan rincian DP 30% dan batas waktu 24 jam.
   - Kalau tanggal itu tidak memungkinkan: hubungi tamu lewat tombol **Chat WA**,
     tawarkan tanggal alternatif. Jangan konfirmasi sebelum yakin ada kapal.
4. Catat kapal yang dipakai: di detail booking, tekan **Catat Kapal** → isi nama
   kapal, kontak pemilik, dan nama kapten. (Dipakai untuk laporan biaya per trip.)
5. Saat tamu transfer DP masuk: buka detail booking → **Catat Pembayaran** →
   jenis **DP**, metode **Bank Transfer**, isi jumlah. Status otomatis berubah
   menjadi *DP Dibayar* dan sisa pembayaran terhitung ulang. Tamu menerima email.
6. Setelah pelunasan: catat lagi dengan jenis **Pelunasan** → status otomatis
   *Lunas*.
7. Sehari setelah trip selesai: sistem otomatis mengirim ucapan terima kasih dan
   permintaan ulasan; tamu yang jadi draf ulasan muncul di menu **Ulasan** dengan
   status *Pending*.

## B. MENU PER MENU

### 📊 Dashboard
Gambaran hari ini: jumlah booking per status, uang diterima, sisa tagihan, biaya
operasional, dan laba bersih. Buka pagi hari untuk memantau.

### 🗓️ Booking
- **Cari**: ketik nama tamu atau kode booking (cth. `KST-20261212-001`), atau
  filter menurut tanggal trip / status.
- **Detail** menampilkan semua data tamu, harga, DP, pembayaran, dan invoice.
- **Ubah Status / Data**: untuk memperbarui lokasi penjemputan (misal tamu pindah
  hotel), jumlah peserta, atau menandai **Selesai** / **Dibatalkan**.
- Perubahan tanggal setelah DP diperbolehkan selama kapal tersedia — cukup ubah
  tanggalnya di sini lalu kabari tamu lewat WA.

> Status booking: Menunggu Konfirmasi → Dikonfirmasi → Lunas → Selesai (atau
> Dibatalkan). Status pembayaran: Belum Bayar → DP Dibayar → Lunas. Sistem TIDAK
> membatalkan otomatis meski DP lewat jatuh tempo — keputusan tetap di tangan Anda.

### 👥 Pelanggan
Semua tamu otomatis mendapat ID `KST-0001, KST-0002, …` saat pertama kali memesan.
- Kolom **Total Transaksi** dan **Jumlah Booking** terisi otomatis.
- **Kelola**: tulis catatan internal (mis. "alergi laut"), dan beri **diskon %**
  untuk pelanggan lama — dipakai saat Anda menghitung penawaran manual.
- **Riwayat** menampilkan semua booking tamu tersebut.

### ⛵ Kapal & Trip
Pencatatan kapal **per perjalanan** (bukan armada permanen): tanggal, booking,
nama kapal, jenis, kontak pemilik, kapten, kapasitas, dan biaya sewa. Data ini
yang dipakai laporan *Laba per Trip*.

### 💰 Laporan Keuangan
Pilih periode (harian / mingguan / bulanan / tahunan / per trip) + rentang tanggal.
Yang tampil:
- **Total harga trip, DP tercatat, uang diterima, sisa tagihan** (hak tamu yang
  belum diterima)
- **Biaya operasional** per kategori: Boat, Fuel, Meals, Tickets, Commissions, Others
- **Laba kotor** (= uang diterima) dan **laba bersih** (= diterima − biaya)
- **Laba per trip**: perbandingan pemasukan dan biaya tiap booking
- Tombol **Ekspor CSV (Excel)** dan **Backup Semua Data** (salinan spreadsheet
  penuh ke Drive).

> Prinsip pencatatan: uang tamu (diterima) SELALU dicatat terpisah dari biaya
> operasional, sehingga laba tidak pernah tertukar dengan kas.

### 🧾 Biaya Operasional
Catat pengeluaran: pilih kategori, tulis deskripsi (mis. "Solar trip 20 Des"),
isi jumlah, opsional tautkan ke Booking ID. Bisa dihapus bila salah.

### ⭐ Ulasan
- Draf ulasan otomatis muncul setelah trip selesai (berasal dari email ucapan
  terima kasih).
- **Edit** → isi kata-kata tamu **persis** (jangan diubah maknanya), atur rating
  dan tanggal, lalu set **Status = Tampil** agar muncul di beranda website.
- Ulasan harus ASLI. Jangan menulis ulasan atas nama tamu yang tidak pernah
  mengatakannya — reputasi usaha lebih mahal dari rating.

### ✉️ Inquiry
Pertanyaan dari formulir halaman Kontak. Ada tombol langsung **WA** dan **Email**
untuk membalas. Inquiry booking (sudah jadi booking) tidak ada di sini — itu di menu Booking.

### 📝 Blog
1. **+ Tulis Artikel** → pilih bahasa `id`, status `draft`, isi judul, ringkasan,
   dan isi artikel (paragraf dipisah baris kosong) → **Simpan**.
2. Buka kembali artikel → tekan **Auto-Translate ke 10 bahasa (draf)** — sistem
   membuat draf terjemahan tiap bahasa.
3. **Edit tiap draf**, rapikan pilihan kata bila perlu, lalu ubah status ke
   `published` agar tampil di website.
4. Artikel dengan status `published` dimuat di halaman Blog; artikel bawaan dari
   file statis tetap ada keduanya.

### ⚙️ Pengaturan
- `payment_bank` — rekening untuk invoice (tidak pernah tampil di halaman publik).
- `payment_qris` — tautan gambar QRIS asli (unggah ke Drive → bagikan "siapa saja
  yang memiliki tautan" → salin tautan).
- `signature_url` — tautan gambar tanda tangan digital (opsional).
- `currency_rates` — kurs tampilan estimasi dalam bentuk JSON; transaksi tetap IDR.
- Tombol backup & ekspor CSV per sheet, plus tautan **Log Aktivitas** (semua aksi
  admin tercatat: siapa, kapan, apa).

### 🔑 Ganti Password
Password minimal 8 karakter. Jangan pakai tanggal lahir — ini halaman yang
menyimpan data pelanggan Anda.

## C. KETENTUAAN YANG SUDAH TERTANAM DI SISTEM (ringkasan)

- DP reguler 30% (Private Charter: sesuai kesepakatan tertulis Anda).
- DP jatuh tempo 24 jam setelah invoice; pengingat otomatis terkirim 6 jam sebelum
  batas; lewat jatuh tempo status TIDAK berubah sendiri (tetap menunggu konfirmasi).
- Pengingat trip terkirim otomatis 24 jam sebelum keberangkatan.
- Penjemputan gratis area Labuan Bajo; di luar area biaya dihitung manual — tulis
  di catatan booking.
- Waktu tunggu penjemputan maksimal 15 menit; hubungi tamu dulu sebelum mengambil
  keputusan bila tidak hadir.
- Pembatalan oleh tamu setelah DP: tidak direfund. Perubahan tanggal: boleh selama
  kapal tersedia.
- Rekening bank & QRIS hanya tampil di invoice pribadi tamu — bukan di website.

## D. BACKUP & KEBERSIHAN DATA

- Backup manual: **Pengaturan → Backup Semua Data** (salinan spreadsheet penuh).
- Backup otomatis mingguan: aktifkan satu kali lewat Apps Script (fungsi
  `installWeeklyBackup`) — langkahnya di PANDUAN-PASANG.md.
- Semua tindakan Anda di dashboard tercatat di sheet **Activity Logs**.
- Bila tamu meminta penghapusan data (hak privasi): hapus barisnya di sheet
  Customers/Bookings, atau minta bantuan lewat WA admin website Anda.
