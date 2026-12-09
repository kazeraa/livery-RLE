# RLE · RANS LOGISTIK EUROPE

Situs livery Truckers of Europe 3 untuk komunitas RLE. Terdiri dari landing page
sinematik dan workspace admin/member untuk mengelola livery, kru, password, dan
identitas klub.

Semua data disimpan di `localStorage` browser. Tidak ada backend, tidak ada build
step, dan tidak ada dependency.

## Menjalankan

Buka `index.html` langsung di browser, atau jalankan server statis dari folder ini:

```bash
npx http-server . -p 5173 -c-1 --silent
```

Lalu buka `http://localhost:5173/`.

Membuka `index.html` langsung juga bisa. Server statis hanya memudahkan
pengujian di alamat yang sama untuk kedua halaman.

## Akses demo

| Peran | Masuk lewat | Kredensial |
| --- | --- | --- |
| Admin | `dashboard.html`, tab Admin | `admin` / `jaganamabaik` |
| Member | `dashboard.html`, tab Member | username Discord (min. 2 karakter) + centang konfirmasi |

Password admin bisa diganti dari menu **Branding** di dashboard.

## Halaman

- `index.html` — landing page: hero parallax, armada 11 truk, galeri livery,
  daftar kru, dan alur join Discord untuk membuka password livery.
- `dashboard.html` — login dan workspace. Menu berbeda untuk admin dan member:
  - Admin: Ringkasan, Livery, Kru, Armada, Branding.
  - Member: Ringkasan, Koleksi Livery, Panduan, Komunitas.

## Fitur

- **Preview livery di 11 truk**: MAN TGX, MAN TGA, Volvo FH, Scania R, Scania S,
  DAF XF, Ford F-MAX, Mercedes Actros, Mercedes Axor, Renault T, dan Iveco S-Way.
  Setiap model memakai foto unit asli dari game tanpa tint atau filter. Skema pola
  livery ditampilkan terpisah lewat tombol **Foto / Skema** di modal livery.
- **Manajemen livery**: tambah, ubah, hapus, pilih truk, pilih pola livery, atur
  status rilis, dan atur password per livery.
- **Manajemen kru**: tambah, ubah nama, dan hapus kreator. Kreator yang masih
  memiliki livery tidak bisa dihapus.
- **Branding**: unggah logo (disimpan sebagai data URL), ubah slogan, dan atur
  tautan invite Discord.
- **Parallax**: hero, ring, dan elemen dekoratif bergerak halus saat scroll dan
  pointer bergerak. Efek dimatikan otomatis saat `prefers-reduced-motion` aktif.
- **Aksesibilitas**: skip link, fokus terlihat, focus trap di modal, target sentuh
  minimal 44px di layar kecil, dan label ARIA pada kontrol utama.

## Alur password dan Discord

Landing page menampilkan password livery dalam keadaan terkunci. Pengunjung harus
bergabung ke Discord RLE untuk membukanya.

Tautan invite Discord kosong secara default. Atur lewat **Branding → Tautan
Discord** di dashboard admin. Selama tautan belum diisi, alur join menampilkan
pemberitahuan bahwa admin perlu mengisi URL invite terlebih dahulu.

> **Catatan keamanan.** Verifikasi member dan pengecekan password di proyek ini
> disimulasikan di sisi klien untuk keperluan demo. Untuk produksi, pindahkan
> verifikasi ke server, gunakan Discord OAuth, dan simpan password livery di
> database dengan kontrol akses yang benar. Jangan mengandalkan `localStorage`
> untuk data rahasia.

## Data dan penyimpanan

- State aplikasi: `localStorage` key `rle:state:v1`.
- Sesi login: `localStorage` key `rle:session:v1`.
- Event perubahan: `rle:change` dan `rle:session` di `document`.
- Data awal (demo) berisi 8 livery, 5 kru, dan aktivitas contoh. Tanggal dan
  statistik dashboard dihitung dari data yang benar-benar tersimpan.
- **Reset demo** di menu Branding mengembalikan seluruh data ke kondisi awal.

## Struktur file

```
index.html                  Landing page
dashboard.html              Login + workspace admin/member
README.md
assets/
  img/
    trucks/                 Foto unit asli untuk 11 model truk
  css/
    base.css                Token desain, reset, tombol, form, modal, toast
    landing.css             Gaya landing page dan parallax
    dashboard.css           Gaya login dan workspace
  js/
    data.js                 Data awal: truk, kru, livery, branding
    store.js                State, sesi, CRUD, dan helper localStorage
    truck.js                Foto truk dan renderer skema SVG 11 truk + 6 pola
    ui.js                   Ikon, modal, toast, konfirmasi, alur join
    landing.js              Perilaku landing page
    dashboard.js            Perilaku dashboard admin/member
```

## Catatan demo

- Logo default adalah monogram teks "RLE" sampai admin mengunggah logo sendiri.
- Angka di dashboard berasal dari data tersimpan, bukan analitik palsu.
- Belum ada integrasi pembayaran, unduhan file livery, atau backend. Semua kontrol
  yang terlihat berfungsi di dalam batas demo ini.

## Kredit

Dibangun untuk komunitas RLE. Slogan: `#JAGANAMABAIK`.
