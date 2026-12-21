# PRD Admin Deru (Vercel + Supabase)

Pasangan dari web utama Deru Matcha & Coffee (folder Tugas Website Putri, sudah di Vercel). Admin dipakai pemilik dan staf untuk mengelola semua isi yang tampil di web utama, jadi data dan tampilannya harus nyambung dengan web utama.

## 1. Ringkasan
- **Produk:** Deru Admin
- **Gerai:** Deru Matcha & Coffee ("Matcha, Coffee, and Joy"), Jl. Letda Kajeng No.14, Dangin Puri Klod, Denpasar Timur, buka 13.00-21.00
- **Tujuan:** pemilik bisa ubah menu, harga, paket acara, dan memantau pesanan atau permintaan penawaran tanpa menyentuh kode.
- **Konteks:** tugas kuliah (Bisnis Digital) sekaligus dipakai usaha sungguhan, jadi MVP harus benar-benar jalan.

### Sasaran
- Menu, harga, dan jam buka di web utama bisa diubah dari admin dan langsung berubah.
- Permintaan penawaran paket acara masuk ke satu kotak masuk.
- Pesanan dari web tercatat rapi dan statusnya bisa diubah.
- Nyaman dipakai dari HP.

### Bukan sasaran (MVP)
- Payment gateway otomatis (fase 2)
- Stok bahan baku dan laporan keuangan lengkap
- Aplikasi mobile native

## 2. Prinsip nyambung dengan web utama
- Satu project Supabase dipakai web utama dan admin. Tidak ada salinan data.
- Dua project Vercel dari repo yang sama atau terpisah: web utama dan admin. Keduanya memakai variabel lingkungan Supabase yang sama.
- Satu skema database (bagian 6) sebagai acuan tunggal.
- Satu design token (hijau matcha, cokelat kopi, krem/putih susu).
- Web utama hanya membaca data menu/pengaturan dan hanya membuat `orders` dan `quotes` lewat fungsi database yang aman (`create_quote`, `create_order`). Semua pengubahan lain lewat admin.
- Harga publik berupa kisaran. Harga dasar yang tepat hanya ada di tabel privat `product_pricing` dan dipakai server untuk menghitung penawaran.

## 3. Pengguna dan peran
| Peran | Siapa | Akses |
| --- | --- | --- |
| `owner` | Pemilik Deru | Semua modul, termasuk kelola akun admin dan pengaturan |
| `staff` | Karyawan | Ubah ketersediaan produk, pesanan, penawaran. Tidak bisa hapus produk atau kelola akun |

Peran disimpan di tabel `admins` (terhubung ke `auth.users`) dan dicek lewat fungsi SQL `is_admin()` / `is_owner()` di kebijakan RLS.

## 4. Tech stack
- **Hosting:** Vercel (kedua aplikasi).
- **Database, Auth, Storage, Realtime:** Supabase (Postgres).
- **Framework:** React + TypeScript + Vite + Tailwind CSS (sesuai web utama).
- **Auth:** email + password. Pendaftaran publik dimatikan, akun admin dibuat dari dashboard Supabase atau oleh owner.
- **Foto produk:** Supabase Storage, bucket publik `product-images`.
- **Realtime:** Supabase Realtime pada tabel `orders` dan `quotes`.

## 5. Fitur dan kriteria penerimaan
- **5.1 Login dan sesi:** email + password; akun valid di luar `admins` atau `aktif = false` langsung ditolak dan keluar.
- **5.2 Dashboard:** pesanan baru hari ini, penawaran belum dibalas, produk aktif; 5 pesanan/penawaran terbaru secara real-time.
- **5.3 Kelola produk:** tambah, ubah, hapus (khusus `owner`), urutkan; tombol cepat Habis/Tersedia; kompres foto browser (maks ~500 KB) ke `product-images`; pencarian & filter kategori.
- **5.4 Kategori:** tambah, ubah, urutkan; kategori yang masih punya produk tidak bisa dihapus.
- **5.5 Paket acara dan aturan harga:** `event_types`, `pricing_rules` (diskon bertingkat, biaya tambahan tetap/per cup, pembulatan), `packages`.
- **5.6 Permintaan penawaran (`quotes`):** daftar masuk, status `baru -> dibalas -> deal / batal`, `harga_final`, `catatan_internal`, tombol Balas via WhatsApp.
- **5.7 Pesanan (`orders`):** daftar real-time, filter status & tanggal, status `baru -> dikonfirmasi -> diproses -> siap -> selesai / dibatalkan`, `status_bayar` (`belum_bayar`, `menunggu_verifikasi`, `lunas`), bukti bayar via signed URL (`payment-proofs`), bunyi notifikasi, ekspor CSV.
- **5.8 Pengaturan gerai (`store_settings`):** nama, tagline, alamat, Maps, jam buka, `tutup_sementara`, WhatsApp, GrabFood, sosmed.
- **5.9 Banner beranda (`banners`):** gambar, judul, tautan, mulai-selesai, urutan, produk unggulan.
- **5.10 Kelola akun admin (khusus `owner`):** tambah staf, nonaktifkan, reset password lewat Vercel serverless function memakai `SUPABASE_SERVICE_ROLE_KEY`.

## 6. Skema database (Postgres)
- `admins (user_id uuid pk references auth.users, nama text, email text, peran text check (peran in ('owner','staff')), aktif bool default true, created_at timestamptz)`
- `categories (id uuid pk, nama text, urutan int, aktif bool default true, created_at timestamptz)`
- `products (id uuid pk, nama text, deskripsi text, category_id uuid references categories, foto_url text, harga_min int, harga_maks int, ukuran jsonb default '[]', tersedia bool default true, tampil bool default true, unggulan bool default false, urutan int, created_at timestamptz, updated_at timestamptz)`
- `product_pricing (product_id uuid pk references products on delete cascade, harga_dasar int not null)`
- `event_types (id uuid pk, nama text, min_cup int, catatan text, aktif bool default true, created_at timestamptz)`
- `pricing_rules (id int pk default 1, diskon_bertingkat jsonb default '[]', biaya_tambahan jsonb default '[]', pembulatan int default 500)`
- `packages (id uuid pk, nama text, deskripsi text, item jsonb, harga_paket int, aktif bool default true)`
- `quotes (id uuid pk, nama text, whatsapp text, event_type_id uuid, tanggal_acara date, item jsonb, budget int, estimasi_min int, estimasi_maks int, catatan text, status text default 'baru', harga_final int, catatan_internal text, created_at timestamptz, updated_at timestamptz)`
- `orders (id uuid pk, nama text, whatsapp text, item jsonb, total int, metode text check (metode in ('whatsapp','grabfood','web')), cara_terima text, status text default 'baru', status_bayar text default 'belum_bayar', bukti_bayar_path text, catatan text, riwayat_status jsonb default '[]', created_at timestamptz, updated_at timestamptz)`
- `store_settings (id int pk default 1, nama text, tagline text, alamat text, maps_url text, jam_buka time, jam_tutup time, tutup_sementara bool default false, pesan_tutup_sementara text, whatsapp text, grabfood_name text, grabfood_url text, teks_sambutan text, sosmed jsonb default '{}')`
- `banners (id uuid pk, gambar_url text, judul text, tautan text, mulai date, selesai date, aktif bool default true, urutan int)`

## 7. Keamanan (RLS wajib aktif di semua tabel)
- `products`, `categories`, `event_types`, `pricing_rules`, `packages`, `store_settings`, `banners`: select publik (`anon`), tulis `is_admin()` (hapus hanya `is_owner()`, `store_settings` hanya `is_owner()`).
- `product_pricing`, `admins`: select/tulis hanya admin (`admins` hanya `owner` yang menulis).
- `orders` dan `quotes`: tanpa insert langsung untuk `anon`. Pelanggan membuat lewat `create_quote(...)` dan `create_order(...)` (`security definer`). Admin select/update; hapus hanya `owner`.
- Storage: `product-images` baca publik, tulis admin. `payment-proofs` privat, upload lewat signed upload URL dari fungsi, baca hanya admin.
