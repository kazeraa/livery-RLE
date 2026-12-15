# RLE · RANS LOGISTIK EUROPE

Situs livery Truckers of Europe 3 untuk komunitas RLE. Terdiri dari landing page
sinematik dan workspace admin/member untuk mengelola livery, kru, password, dan
identitas klub.

Logo, livery, gambar pola dan preview, kru, password livery, slogan, dan tautan
Discord disimpan terpusat di Supabase. Perubahan yang dilakukan admin langsung
tampil untuk semua pengunjung, di perangkat mana pun. Situsnya sendiri tetap
statis: HTML, CSS, dan JavaScript vanilla tanpa build step maupun dependency.

## Menjalankan

Jalankan server statis dari folder ini:

```bash
npx http-server . -p 5173 -c-1 --silent
```

Lalu buka `http://localhost:5173/`. `dashboard.html` diakses dari tombol **Masuk**
atau langsung di `http://localhost:5173/dashboard.html`.

Konfigurasi koneksi ada di bagian atas `assets/js/store.js`:

- `SUPABASE_URL`: `https://ammwiparzahttzyswlcu.supabase.co`
- `SUPABASE_KEY`: publishable key project RLE
- `STORAGE_BUCKET`: `rle-site`

Publishable key memang dirancang untuk dipakai di sisi klien. Jangan menggantinya
dengan `service_role` key atau secret lain di kode frontend.

## Backend Supabase

Migrasi idempotent tersimpan di `supabase/rle-site-shared.sql` dan sudah diterapkan
ke project Supabase RLE. Isinya:

- Tabel `rle_site_branding`, `rle_site_creators`, `rle_site_liveries`,
  `rle_site_activity`, dan `rle_site_sessions`.
- Fungsi RPC `rle_site_*` untuk membaca state, login/logout, dan semua perubahan
  admin.
- Seed awal 8 livery, 5 kru, 5 aktivitas, serta kredensial admin default.
- Bucket Storage `rle-site` beserta policy baca publik dan upload gambar.

Tabel dan bucket tidak dibuka lewat REST langsung. RLS aktif dan hak akses tabel
dicabut; semua baca/tulis melewati RPC `SECURITY DEFINER`.

### Kontrak data

- `rle_site_state(p_token)` mengembalikan `branding`, `creators`, `liveries`, dan
  `activity`. Untuk pengunjung publik, field `password` livery selalu string kosong
  dan diganti penanda `hasPassword`. Password admin tidak pernah ikut dikirim.
  Token admin atau member yang valid mendapat password livery di state.
- Password admin disimpan sebagai hash bcrypt (`extensions.crypt`) di
  `rle_site_branding`. Login admin membuat token sesi acak 64 hex di
  `rle_site_sessions` yang berlaku 30 hari; login member membuat token 7 hari.
- Semua RPC perubahan data mewajibkan token admin yang valid. Mengganti password
  admin mengakhiri sesi admin lain di perangkat lain.
- RPC perubahan mengembalikan `{ ok: true, id, state }` berisi state terbaru, atau
  `{ ok: false, message }` dan `{ ok: false, unauthorized: true, message }` bila
  sesi admin sudah berakhir.
- Bucket `rle-site` dapat dibaca publik dan menerima upload gambar anonim maksimal
  5 MB dengan tipe PNG, JPEG, WebP, SVG, GIF, atau AVIF. Database menyimpan URL
  publik gambar dari Storage.

Untuk menerapkan ulang dari nol, jalankan isi `supabase/rle-site-shared.sql` lewat
Supabase SQL editor atau CLI. Skripnya idempotent sehingga aman dijalankan ulang.

## Akses demo

| Peran | Masuk lewat | Kredensial |
| --- | --- | --- |
| Admin | `dashboard.html`, tab Admin | `admin` / `jaganamabaik` |
| Member | `dashboard.html`, tab Member | username Discord (min. 2 karakter) + centang konfirmasi |

Password admin bisa diganti dari menu **Branding** di dashboard. Karena data
tersimpan di server, password baru langsung berlaku untuk login berikutnya di
perangkat mana pun.

## Halaman

- `index.html` adalah landing page: hero parallax, armada 11 truk, galeri livery,
  daftar kru, dan alur join Discord untuk membuka password livery.
- `dashboard.html` berisi login dan workspace. Menu berbeda untuk admin dan member:
  - Admin: Ringkasan, Livery, Kru, Armada, Branding.
  - Member: Ringkasan, Koleksi Livery, Panduan, Komunitas.

## Fitur

- **Preview livery di 11 truk**: MAN TGX, MAN TGA, Volvo FH, Scania R, Scania S,
  DAF XF, Ford F-MAX, Mercedes Actros, Mercedes Axor, Renault T, dan Iveco S-Way.
  Setiap model memakai foto unit asli dari game tanpa tint atau filter.
- **Gambar livery dari RLE**: admin mengunggah dua gambar terpisah per livery, yaitu
  gambar pola untuk tab **Skema** dan gambar preview hasil akhir untuk tab **Hasil**.
  Preview tampil di kartu dan modal. File asli dibatasi 4 MB, dikompres di browser
  (sisi terpanjang pola maksimal 1100 px, preview maksimal 1280 px, format WebP/JPEG
  kualitas 0.82), lalu diunggah ke Supabase Storage. Livery lama tanpa gambar tetap
  memakai foto unit asli dan skema SVG sebagai fallback.
- **Manajemen livery**: tambah, ubah, hapus, pilih truk, unggah gambar pola dan
  preview, serta atur atau hapus password per livery. Livery baru wajib menyertakan
  gambar pola dan preview. Mengubah data livery tidak menghapus password yang sudah
  ada; password diubah lewat modal password.
- **Manajemen kru**: tambah, ubah nama, dan hapus kreator. Kreator yang masih
  memegang livery tidak bisa dihapus sebelum livery-nya dipindahkan.
- **Branding**: unggah atau hapus logo situs (maksimal 400 KB), ubah slogan, dan atur
  tautan undangan Discord. Logo dan perubahan langsung dipakai di seluruh situs
  untuk semua pengunjung.
- **Sinkronisasi**: halaman mengambil state terbaru saat dibuka, lalu menyegarkan
  otomatis saat tab kembali aktif, saat fokus, saat koneksi kembali online, dan
  setiap 45 detik selama tab terlihat. Perubahan admin pada tab lain ikut tampil
  tanpa perlu memuat ulang halaman.
- **Parallax**: hero, ring, dan elemen dekoratif bergerak halus saat scroll dan
  pointer bergerak. Efek dimatikan otomatis saat `prefers-reduced-motion` aktif.
- **Aksesibilitas**: skip link, fokus terlihat, focus trap di modal, tombol jeda
  marquee, target sentuh minimal 44px di layar kecil, dan label ARIA pada kontrol
  utama.

## Alur password dan Discord

Landing page menampilkan tombol untuk mengambil password livery. Pengunjung diarahkan
bergabung ke Discord RLE lalu memverifikasi username Discord lewat modal join untuk
membuka akses member. Setelah sesi member aktif, password livery bisa dilihat dan
disalin dari modal livery maupun dashboard member.

Tautan invite Discord kosong secara default. Atur lewat **Branding → Tautan
undangan Discord** di dashboard admin. Selama tautan belum diisi, alur join tetap
bisa dipakai untuk verifikasi username dan menampilkan petunjuk bahwa tautan belum
dipasang.

> **Catatan keamanan.** Verifikasi member belum memakai Discord OAuth asli. RPC login
> member menerima username minimal 2 karakter dan konfirmasi centang, lalu menerbitkan
> token sesi member. Password livery tidak lagi dikirim ke pengunjung publik, tetapi
> siapa pun yang bisa memanggil RPC login member bisa memperoleh akses member. Bucket
> Storage juga masih menerima upload anonim dalam batas ukuran dan tipe file, tanpa
> hak ubah atau hapus anonim. Untuk produksi, sambungkan Discord OAuth (misalnya lewat
> Supabase Edge Function dan Supabase Auth), batasi upload hanya untuk admin yang
> terautentikasi, dan tinjau policy Storage.

## Data dan penyimpanan

- Sumber kebenaran data situs adalah Supabase. `localStorage` hanya dipakai untuk
  menyimpan token sesi login (`rle:session:v1`) dan preferensi lipat sidebar.
- Event perubahan: `rle:change` dan `rle:session` di `document`. `RLEStore.ready`
  selesai setelah pemuatan awal, dan `RLEStore.refresh()` bisa dipanggil manual.
- Jika server tidak bisa dihubungi saat halaman pertama dibuka, halaman memakai data
  seed sementara dan menampilkan pemberitahuan agar memeriksa koneksi sebelum
  menyimpan perubahan.
- Data awal berisi 8 livery, 5 kru, dan 5 aktivitas. Daftar 11 truk adalah aset
  statis di `data.js`. Tanggal dan statistik dashboard dihitung dari data yang
  benar-benar tersimpan.
- Semua data livery, kru, branding, dan password tersimpan di database. File logo,
  gambar pola, dan gambar preview tersimpan di Supabase Storage.
- **Reset data situs** di menu Branding mengembalikan livery, kru, aktivitas, slogan,
  tautan Discord, dan logo ke kondisi awal untuk semua pengunjung. Password admin dan
  sesi admin yang sedang aktif tidak diubah. File gambar lama yang pernah diunggah
  tidak ikut dihapus dari Storage.

## Struktur file

```
index.html                  Landing page
dashboard.html              Login + workspace admin/member
README.md
supabase/
  rle-site-shared.sql       Migrasi tabel, RPC, seed, bucket, dan policy Storage
assets/
  img/
    trucks/                 Foto unit asli untuk 11 model truk
  css/
    base.css                Token desain, reset, tombol, form, modal, toast
    landing.css             Gaya landing page dan parallax
    dashboard.css           Gaya login dan workspace
  js/
    data.js                 Data awal: truk, kru, livery, branding
    store.js                Klien Supabase: RPC, upload Storage, sesi, sinkronisasi
    truck.js                Foto truk, gambar livery, dan renderer skema SVG fallback
    ui.js                   Ikon, modal, toast, konfirmasi, alur join
    landing.js              Perilaku landing page
    dashboard.js            Perilaku dashboard admin/member
```

## Catatan teknis

- Logo default adalah monogram teks "RLE" dan favicon bawaan sampai admin mengunggah
  logo sendiri.
- Angka di dashboard berasal dari data tersimpan, bukan analitik palsu.
- Kredensial admin default sebaiknya diganti lewat menu **Branding** setelah situs
  mulai dipakai.
- Belum ada integrasi pembayaran, unduhan file livery, atau verifikasi Discord OAuth.
  Semua kontrol yang terlihat berfungsi sesuai peran dan hak aksesnya.

## Kredit

Dibangun untuk komunitas RLE. Slogan: `#JAGANAMABAIK`.
