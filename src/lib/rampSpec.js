// Harus sama dengan RampCheckSpec.kt di aplikasi Android (key + nama item dipakai di checklist_data).
export const RAMP_CATEGORIES = [
  {
    key: 'sistem_penerangan', title: 'SISTEM PENERANGAN',
    items: ['Lampu Utama Dekat', 'Lampu Utama Jauh', 'Arah Lampu (sesuai/tidak)', 'Lampu Posisi Depan',
      'Lampu Posisi Belakang', 'Lampu Penunjuk Arah/Belok', 'Lampu Rem', 'Lampu Mundur',
      'Lampu Tambahan (kabut/plat nomor)', 'Kondisi Kabel-kabel (rapi/baik)'],
  },
  {
    key: 'ban_roda', title: 'BAN - RODA',
    items: ['Kondisi Ban', 'Ukuran', 'Kondisi Alur Ban (>1mm)', 'Kondisi Velg', 'Tekanan Angin (cukup/kurang)',
      'Baut Roda (lengkap)', 'Ban Cadangan'],
  },
  { key: 'per', title: 'PER', items: ['Per/Spring', 'Gantungan Per', 'Bushing', 'Pengikat Per', 'U Bolt/Baut U'] },
  { key: 'rangka', title: 'RANGKA', items: ['Kondisi Rangka', 'Dukungan Body'] },
  {
    key: 'body_kendaraan', title: 'BODY KENDARAAN',
    items: ['Kebersihan', 'Kondisi Body', 'Ruang Mesin', 'Pintu-pintu', 'Ruang Kemudi', 'Ruang Penumpang',
      'Tempat Duduk', 'Master Cylinder', 'Tutup Tangki', 'Bemper dan Sepatbor', 'Kaca-kaca', 'Kipas Kaca'],
  },
  {
    key: 'sistem_rem', title: 'SISTEM REM',
    items: ['Kondisi Pedal Rem', 'Spelling Pedal Rem', 'Selang Saluran Minyak Rem', 'Kanvas Rem'],
  },
  {
    key: 'pembuangan', title: 'PEMBUANGAN', pass: 'LULUS', fail: 'TIDAK',
    items: ['Kondisi Pipa Gas Buang', 'Gantungan/Pengikat'],
  },
  {
    key: 'kebocoran_oli', title: 'KEBOCORAN OLI',
    items: ['Oli Mesin', 'Oli Transmisi', 'Oli Gardan', 'Engine Mounting'],
  },
  {
    key: 'perlengkapan_peralatan', title: 'PERLENGKAPAN-PERALATAN',
    items: ['Kotak Obat', 'Pemadam Api', 'Segi Tiga Pengaman', 'Traffic Cone', 'Alat-alat/Kunci Roda', 'Dongkrak'],
  },
  {
    key: 'power_train', title: 'POWER TRAIN',
    items: ['Universal Joint', 'Propheler Shaft', 'Baut Pengikat Propheler Shaft'],
  },
  { key: 'bahan_bakar', title: 'BAHAN BAKAR', items: ['Kondisi Tangki BBM', 'Pipa Penyalur BBM'] },
  {
    key: 'axle_play', title: 'AXLE PLAY',
    items: ['Kondisi Ball Joint/King Pin', 'Bearing Roda', 'Tie Rod End', 'Lengan Penarik/Strut Bar'],
  },
  {
    key: 'ruang_kemudi_penumpang', title: 'RUANG KEMUDI - RUANG PENUMPANG',
    items: ['Kondisi Dash Board', 'Kondisi Alat Kontrol/Indikator', 'Free Ply Roda Kemudi',
      'Free Ply Roda Pedal Rem/Kopling', 'Kondisi Lantai/Atap', 'Tabir Matahari', 'Pandangan Pengemudi',
      'Kaca Spion', 'Speedo Meter', 'Perlengkapan: LED TV', 'Perlengkapan: CCTV/GPS/RFID',
      'Perlengkapan: Sabuk Keselamatan', 'Perlengkapan: Pegangan Tangan', 'Perlengkapan: Power Outlet'],
  },
].map((c) => ({ pass: 'BAIK', fail: 'RUSAK', ...c }))
