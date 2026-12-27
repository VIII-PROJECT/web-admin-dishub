# Web Admin UP Trandar — Dishub Kota Denpasar

React (Vite) + Tailwind CSS + Lucide + supabase-js. Login hanya untuk role `admin_up_trandar`.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
   (Supabase -> Project Settings -> API; key "anon public", sama seperti di aplikasi Android).
3. `npm run dev`, buka http://localhost:5173
4. Login: username admin yang sudah dibuat di Supabase Authentication

## Deploy ke Vercel
Import repo (framework Vite), isi Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`, deploy.
`vercel.json` sudah mengatur rewrite SPA agar refresh tidak 404.

## Halaman
- `/` Dashboard Utama + Notifikasi
- `/damage-reports` Laporan Kerusakan (GPS, foto, ubah status)
- `/workshop-approvals` Approval Bengkel (full/partial, foto bukti)
- `/ramp-check` Daftar Ramp Check + cetak formulir resmi (Print / Simpan PDF)
- `/fuel-reports` Laporan BBM harian/bulanan/tahunan, edit/hapus, Export CSV, Print
- `/master-data` Data Bus, Plotting Sopir, Manajemen Akun

## Autentikasi (Supabase Auth)
- Login memakai `supabase.auth.signInWithPassword` dengan email internal `username@dishub.local`
  (admin cukup mengetik `username`). Profil dibaca dari `public.users` lewat `auth_user_id`; hanya
  `role = admin_up_trandar` dan `is_active = true` yang boleh masuk.
- Kolom `password` di `public.users` tidak lagi dibaca/dikirim oleh web (aman untuk di-DROP).
- Membuat akun baru / reset password: Supabase Dashboard -> Authentication -> Users (centang Auto Confirm User),
  lalu tautkan ke `public.users` (SQL contoh ada di menu Master Data -> Manajemen Akun -> "Cara Menambah Akun").
- Jangan pernah memakai `service_role` key di frontend.
- Setelah web & Android lolos uji, aktifkan RLS dengan kebijakan untuk role `authenticated`.

## Catatan
- Export CSV memakai pemisah `;` dengan baris `sep=;` agar langsung terbaca benar di Excel (termasuk Excel Indonesia).
  Jika dibuka di Google Sheets, baris pertama `sep=;` bisa dihapus.
- Cetak: tombol "Print / Simpan PDF" menyembunyikan sidebar dan header; pilih "Simpan sebagai PDF" di dialog printer.
  Untuk hasil terbaik di Chrome: skala 100%, margin Default, matikan "Header dan footer".
- Akun pengguna tidak bisa dihapus dari dashboard (relasi CASCADE akan ikut menghapus laporan terkait).
- RLS Supabase belum diaktifkan; aktifkan setelah pengujian.
