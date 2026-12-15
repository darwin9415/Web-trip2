# Panduan menerapkan paket koreksi SEO

ZIP ini adalah salinan proyek lengkap yang siap diperiksa dan diterapkan pada repositori GitHub Pages `darwin9415/Web-trip2`. Generator membuat 44 halaman paket statis (empat paket dalam 11 bahasa), menyelaraskan fallback paket pada beranda, dan membangun sitemap 55 URL.

## Sebelum menerbitkan

1. Cadangkan atau buat branch baru dari versi repositori saat ini.
2. Ekstrak isi ZIP ke root repositori `Web-trip2`, dengan struktur folder tetap dipertahankan.
3. Jalankan `python3 scripts/build_seo_pages.py`, lalu `python3 scripts/validate_seo_output.py` dari root.
4. Periksa `git diff` dan pastikan tidak ada perubahan yang tidak diinginkan pada isi komersial.
5. Commit perubahan ke branch `main` setelah setuju. GitHub Actions akan membangun ulang halaman dan menerbitkan GitHub Pages.
6. Setelah workflow berhasil, buka URL beranda, beberapa halaman detail, `robots.txt`, dan `sitemap.xml` melalui browser atau jendela privat.

Isi ini tidak mengubah harga yang ditetapkan, nomor WhatsApp `6285337591753`, biaya resmi, fasilitas, atau kebijakan pembatalan. Generator hanya menampilkan promo sesuai nominal yang telah berlaku dan memastikan City Tour tidak salah terklasifikasi karena nama terjemahannya.

## Setelah deploy

- Pastikan Search Console sudah memverifikasi properti situs, lalu kirim `https://darwin9415.github.io/Web-trip2/sitemap.xml` dan periksa halaman contoh dengan URL Inspection. Google menentukan sendiri apakah/kapankah URL diindeks.
- Jika bisnis memenuhi syarat, pemilik dapat mengelola Google Business Profile memakai informasi bisnis yang benar dan terverifikasi. Jangan menambahkan alamat, ulasan, jam, atau klaim yang belum dipastikan.
- Ukur halaman beranda dan paket lewat PageSpeed Insights, lalu pantau impresi, klik, kueri, dan halaman di Search Console sebelum memilih optimasi lanjutan.

Jangan mengedit file di `packages/` sebagai sumber utama; file tersebut dihasilkan dari `kapal.json` saat build. Ubah `kapal.json`, jalankan generator, dan validasi ulang.

## Keamanan dasar

- Workflow hanya mempublikasikan folder `dist/` (dibuat oleh `build-static.sh`), jadi `scripts/`, `README*.md`, dan file non-situs lain tidak ikut terbit.
- Jangan pernah commit `.env`, kunci API, atau token. `.gitignore` sudah memblokir pola umumnya.
- Setiap halaman memakai Content-Security-Policy via `<meta>` dan `referrer`. Jika `orderUrl` (Google Apps Script) diaktifkan, domainnya sudah diizinkan di `connect-src`. Jika menambah sumber eksternal baru, perbarui CSP di semua HTML dan di `scripts/build_seo_pages.py`.
- Aktifkan *Settings → Pages → Enforce HTTPS* di GitHub.
