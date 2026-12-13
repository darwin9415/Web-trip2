/* ============================================================
   KONFIGURASI SITUS — satu-satunya file yang perlu Anda edit
   untuk menghubungkan website dengan Google Apps Script.
   ============================================================

   CARA MENGISI (bisa dari HP):
   1. Buka file ini di GitHub (repo Web-trip2) → tekan ikon pensil (Edit).
   2. Ganti tanda kutip kosong di bawah dengan URL Web App Anda,
      contoh:
      var KST_API_URL = "https://script.google.com/macros/s/AKfycb.../exec";
   3. Commit / simpan perubahan.

   Sebelum diisi, fitur yang butuh server (simpan booking, dashboard
   admin, ulasan) otomatis memakai MODE CADANGAN:
   - Formulir booking tetap tampil dan tetap mengarahkan tamu ke
     WhatsApp dengan ringkasan pesanan, TANPA mengklaim berhasil
     tersimpan ke database.
   - Detail lengkap ada di docs/PANDUAN-PASANG.md
*/
var KST_API_URL = "";

/* Kurs fallback (1 USD = X IDR, dst.) — hanya ESTIMASI tampilan.
   Nilai transaksi tetap IDR. Kurs terbaru otomatis diambil dari
   Settings sheet (kolom currency_rates) setelah API aktif. */
var KST_RATES_FALLBACK = {
  IDR: 1, USD: 15800, EUR: 17200, AUD: 10500, SGD: 11800, CNY: 2200, MYR: 3550, GBP: 20100
};
var KST_RATES_DATE = "2026-12-01";
