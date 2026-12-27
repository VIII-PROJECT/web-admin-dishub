# PROGRESS.md (Web Admin)
Stack: React 18 + Vite 5 + Tailwind 3 + lucide-react + supabase-js + react-router-dom 6 | npm run build lulus | vercel.json ada
SEMUA BAGIAN SELESAI. Route: / , /damage-reports, /workshop-approvals, /ramp-check, /fuel-reports, /master-data
Print: PrintView (portal ke #print-root, CSS @media print menyembunyikan #root) dipakai Ramp Check & Laporan BBM
Ramp Check: RampCheckSheet (3 kolom, 13 kategori dari lib/rampSpec.js), tanda tangan inspector_signature_url, koordinator BSD
BBM: filter harian/bulanan/tahunan (WITA) + bus, kartu ringkasan, edit nominal/liter/catatan, hapus, CSV(;), print + grand total
Master: BusTab (CRUD, status, odometer), PlottingTab (1 plotting aktif per sopir), UserTab (tanpa hapus, password opsional saat edit)
Belum diuji di browser dengan data nyata Supabase; RLS nonaktif + password teks biasa (prototipe)
AUTH: migrasi ke Supabase Auth (signInWithPassword email username@dishub.local) + profil public.users (auth_user_id, is_active); tanpa kolom password di frontend; UserTab = kelola profil (is_active, tautan Auth), panduan tambah akun
Berikutnya: uji, lalu update Android ke Supabase Auth, DROP kolom password, aktifkan RLS
