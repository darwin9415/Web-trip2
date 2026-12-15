# Komodo Season Trip — Perbaikan Struktur Warna

## File
- `premium.css` → ganti file yang sama di repo kamu.

## Cara pakai
1. Backup `premium.css` lama.
2. Ganti dengan file ini.
3. Hard refresh (Ctrl+Shift+R) atau naikkan `?v=` di HTML.

## Sistem warna (token)

| Token        | Hex       | Penggunaan utama                    |
|--------------|-----------|-------------------------------------|
| `--deep`     | `#031330` | Background body/footer gelap        |
| `--bay`      | `#07254e` | Section rute, card info, CTA        |
| `--sand`     | `#f4ead9` | Background section terang + kartu   |
| `--coral`    | `#f1b9a3` | Tombol CTA, nomor step, aksen Pink Beach |
| `--coral-2`  | `#f7cdbb` | Hover tombol                        |
| `--gold`     | `#feb302` | Garis rute, border step             |
| `--gold-2`   | `#ffcf4d` | Eyebrow, angka statistik, highlight |
| `--ink`      | `#10232d` | Teks di atas surface terang         |
| `--mist`     | `#c8d6e8` | Teks sekunder di atas gelap         |
| `--white`    | `#f7f5ef` | Teks utama di atas gelap            |

## Perubahan utama vs versi sebelumnya
- Satu sistem token saja, tidak ada override bertumpuk.
- Kartu paket pakai `--sand` (terang), bukan navy.
- Tombol utama pakai `--coral` (Pink Beach), bukan orange keras.
- Section terang (About, Cara pesan, FAQ) tetap `--sand`.
- Section gelap (Rute, CTA) tetap `--bay`.
- Header putih bersih setelah scroll, transparan di atas hero.
- WhatsApp tetap hijau resmi `#1f9266`.

## Catatan
- Logo, gambar, struktur HTML, dan data (`kapal.json`) tidak diubah.
- Font tetap Cormorant Garamond + Jost.
- Responsive dan reduced-motion tetap dijaga.
