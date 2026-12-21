# Deru Admin — Panel Pengelola Gerai Deru Matcha & Coffee

Panel admin terpisah untuk pemilik (`owner`) dan staf (`staff`) Gerai Deru Matcha & Coffee, menggunakan **project Supabase yang sama** dengan website utama pelanggan (`../Tugas website Putri`). Dirancang untuk di-deploy sebagai project Vercel tersendiri (misal `admin-deru.vercel.app` atau subdomain `admin.`).

---

## Fitur Utama

- **Login & Hak Akses Peran (`owner` vs `staff`):** akun Supabase Auth yang tidak terdaftar atau berstatus `aktif = false` di tabel `admins` otomatis ditolak dan dikeluarkan.
- **Dashboard Real-time:** ringkasan pesanan baru hari ini, penawaran belum dibalas, jumlah produk aktif, serta 5 pesanan & penawaran terbaru.
- **Pesanan Real-time (`orders`):** daftar real-time (Supabase Realtime) dengan notifikasi suara saat pesanan masuk, filter status & tanggal, ubah status (`baru -> dikonfirmasi -> diproses -> siap -> selesai / dibatalkan`) beserta `riwayat_status`, status pembayaran (`belum_bayar`, `menunggu_verifikasi`, `lunas`), pratinjau bukti transfer/QRIS dari bucket privat `payment-proofs` lewat signed URL, dan ekspor CSV.
- **Permintaan Penawaran (`quotes`):** lihat pengajuan paket acara dari web utama, hitung saran harga final internal berdasarkan `product_pricing.harga_dasar` + `pricing_rules` (rahasia internal), simpan `harga_final` & `catatan_internal`, serta **Balas via WhatsApp**.
- **Produk, Kategori & Banner:** tombol cepat **Habis / Tersedia**, unggah foto otomatis dikompres <= 500 KB ke bucket publik `product-images`, kelola harga min–maks publik & `harga_dasar` privat (`product_pricing`), serta blokir hapus kategori yang masih memiliki produk.
- **Paket & Harga:** kelola diskon bertingkat, biaya tambahan (tetap / per cup), pembulatan, jenis acara, dan paket siap pakai (`pricing_rules`, `event_types`, `packages`).
- **Pengaturan Gerai & Akun Admin (`owner`):** ubah info gerai & jam buka (`store_settings`), opsi **Tutup sementara**, serta kelola akun staf/owner melalui Vercel Serverless Function `api/admin-users.ts` (menggunakan `SUPABASE_SERVICE_ROLE_KEY` di sisi server).

---

## Prasyarat Database

Pastikan migrasi SQL dan data awal di folder `Tugas website Putri/supabase/` sudah diterapkan pada project Supabase Anda (`202612170001_initial_schema.sql` dan `seed.sql`), dan akun `owner` pertama sudah didaftarkan di **Authentication → Users** serta tabel `public.admins`. Lihat panduan lengkap di `../Tugas website Putri/README.md`.

---

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Isi variabel dengan project Supabase yang sama persis dengan Web Utama:
   ```env
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...

   # Hanya untuk Vercel Serverless Function (api/admin-users.ts)
   SUPABASE_URL=https://xxxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
   ```
3. Instal dependensi dan jalankan server dev (`http://localhost:5174`):
   ```powershell
   npm install
   npm run dev
   ```

*(Catatan: modul manajemen akun admin `/api/admin-users` membutuhkan `SUPABASE_SERVICE_ROLE_KEY` di environment server Vercel atau `vercel dev` lokal. Kunci `service_role` tidak pernah dikirim ke browser.)*

---

## Verifikasi & Deploy ke Vercel

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

Deploy ke Vercel sebagai **Project terpisah** dari Web Utama:
- **Framework Preset:** Vite (`npm run build`, output `dist`).
- **Environment Variables:** isi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, dan `SUPABASE_SERVICE_ROLE_KEY` (pastikan `SUPABASE_SERVICE_ROLE_KEY` tidak diawali `VITE_`).
