# Web Admin UP Trandar — Dishub Kota Denpasar

React (Vite) + Tailwind CSS + Lucide + supabase-js. Login hanya untuk role `admin_up_trandar`.

## Menjalankan
1. `npm install`
2. Salin `.env.example` menjadi `.env`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
   (Supabase -> Project Settings -> API; key "anon public", sama seperti di aplikasi Android).
3. `npm run dev`, buka http://localhost:5173
4. Login: `admin` / `admin123`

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

## Catatan
- Export CSV memakai pemisah `;` dengan baris `sep=;` agar langsung terbaca benar di Excel (termasuk Excel Indonesia).
  Jika dibuka di Google Sheets, baris pertama `sep=;` bisa dihapus.
- Cetak: tombol "Print / Simpan PDF" menyembunyikan sidebar dan header; pilih "Simpan sebagai PDF" di dialog printer.
  Untuk hasil terbaik di Chrome: skala 100%, margin Default, matikan "Header dan footer".
- Akun pengguna tidak bisa dihapus dari dashboard (relasi CASCADE akan ikut menghapus laporan terkait).
- RLS Supabase masih nonaktif dan password teks biasa (prototipe). Aktifkan RLS / pindah ke Supabase Auth sebelum produksi.
