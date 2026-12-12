# Komodo Season Trip — Modernisasi 2026

## Identitas visual utama
- Deep Ocean Blue sebagai warna dasar, Ivory sebagai latar konten, dan Coral sebagai aksen tombol serta interaksi.
- Stylesheet homepage dimuat dengan urutan yang benar pada 11 bahasa.
- Stylesheet detail paket dimuat pada 44 halaman dan versi generator disamakan.

## Pembaruan
- Tema visual baru untuk 11 beranda bahasa: ocean teal, coral, ivory, tipografi modern, hero foto, navigasi sticky, kartu paket, form pencarian, FAQ, dan CTA.
- Tema baru untuk 44 halaman detail paket.
- Tata letak responsif untuk desktop, tablet, dan ponsel.
- Fokus keyboard, kontras, dan preferensi reduced-motion tetap diperhatikan.
- Alur pemesanan, data paket, harga, nomor WhatsApp, serta pilihan bahasa dipertahankan.
- Proses GitHub Actions sekarang membangun 44 halaman detail dan menjalankan validasi SEO sebelum deploy.
- Perbaikan lokasi ROOT pada generator dan validator agar berjalan dari root repositori.

## Batas fungsi saat ini
Form cek ketersediaan masih mengirim permintaan melalui WhatsApp. Website belum memiliki inventori kapal real-time, pembayaran online, akun pelanggan, atau dashboard admin. Fitur tersebut membutuhkan backend dan integrasi layanan yang terpisah. Jangan menyebut pemesanan otomatis atau ketersediaan live sebelum backend tersebut dibuat.

## Penerapan
1. Cadangkan repositori lama.
2. Ekstrak ZIP ini.
3. Unggah seluruh isi folder proyek ke root repositori GitHub `Web-trip2` dan izinkan file diganti.
4. Commit ke branch `main`.
5. Periksa tab Actions sampai workflow berhasil, lalu cek website dari HP dan desktop.

## Validasi lokal
Jalankan:

```bash
python3 build_seo_pages.py
python3 validate_seo_output.py
```

Hasil validasi pada paket ini: 11 homepage, 44 halaman detail, 55 URL sitemap, canonical/hreflang, metadata, JSON-LD, WhatsApp, dan harga tampilan lolos.
