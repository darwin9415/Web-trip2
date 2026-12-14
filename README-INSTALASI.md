# Backend Google Sheets — tahap awal

**Belum live/terhubung.** Ini menerima booking, membuat ID berurutan per hari dengan LockService, validasi dasar, membuat 9 sheet, dan mengirim email pemberitahuan admin. Belum ada dashboard admin, invoice, pembayaran admin, reminder, atau backup otomatis.

1. Buat Google Sheets baru bernama `KST Booking Database` dengan akun pemilik.
2. Extensions → Apps Script. Salin `Code.gs`, simpan.
3. Jalankan `setupKST`, lalu berikan izin.
4. Deploy → New deployment → Web app; Execute as **Me**. Akses **Anyone** hanya untuk menerima booking publik. Spreadsheet tetap privat.
5. Salin URL `/exec`. Isi `orderUrl` di `kapal.json` dengan URL tersebut, lalu unggah ZIP hasil revisi ke GitHub.
6. Sebelum live, integrasi frontend wajib diperbaiki: kode lama memakai `fetch(..., mode:'no-cors')`, sehingga browser tidak dapat membaca hasil backend dan dapat menampilkan sukses palsu. Jangan menerima booking sungguhan sebelum mekanisme konfirmasi respons ini diperbaiki dan diuji.

Jangan bagikan spreadsheet. Jangan menaruh password atau secret di HTML/JavaScript. Endpoint ini tidak menyediakan fungsi baca/ubah admin. Autentikasi dashboard perlu backend tepercaya terpisah. Harga dihitung dari nama paket yang dikenali; untuk varian/penawaran khusus admin harus memeriksa dan menetapkan total akhir. Ketersediaan kapal tidak otomatis dijamin.
