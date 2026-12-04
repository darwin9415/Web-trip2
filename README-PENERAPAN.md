# Cara menerapkan koreksi

Paket ini berisi 11 halaman HTML bahasa dan `kapal.json` yang sudah dikoreksi.

1. Cadangkan versi repo saat ini.
2. Ekstrak isi ZIP ke root repositori `Web-trip2`, lalu izinkan penggantian file dengan nama yang sama.
3. Periksa `git diff` sebelum menerbitkan.
4. Commit perubahan ke branch `main`. Workflow GitHub Pages yang ada akan menerbitkan pembaruan.
5. Setelah deploy, buka situs dalam mode privat atau hapus cache untuk memastikan teks terbaru tampil.

Jangan terbitkan sebelum memastikan durasi City Tour sekitar 8 jam memang sesuai layanan operator. Jika durasi aslinya berbeda, perbarui `kapal.json` di semua bahasa sebelum deploy.

File dalam paket: `index.html`, `en.html`, `zh.html`, `ms.html`, `ru.html`, `es.html`, `pt.html`, `it.html`, `de.html`, `fr.html`, `ar.html`, dan `kapal.json`.
