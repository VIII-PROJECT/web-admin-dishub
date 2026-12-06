const COLORS = {
  // laporan kerusakan
  'Menunggu Tindakan': 'bg-amber-100 text-amber-800',
  'Sedang Diperbaiki': 'bg-blue-100 text-blue-800',
  Selesai: 'bg-emerald-100 text-emerald-800',
  Dibatalkan: 'bg-slate-200 text-slate-600',
  // pengajuan bengkel
  'Menunggu Persetujuan': 'bg-amber-100 text-amber-800',
  'Disetujui Semua': 'bg-emerald-100 text-emerald-800',
  'Disetujui Sebagian': 'bg-blue-100 text-blue-800',
  Ditolak: 'bg-red-100 text-red-800',
  'Selesai Diperbaiki': 'bg-slate-200 text-slate-700',
  // item
  Menunggu: 'bg-amber-100 text-amber-800',
  Disetujui: 'bg-emerald-100 text-emerald-800',
  // urgensi
  Tinggi: 'bg-red-100 text-red-800',
  Sedang: 'bg-amber-100 text-amber-800',
  Rendah: 'bg-emerald-100 text-emerald-800',
}

export default function StatusBadge({ value }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        COLORS[value] || 'bg-slate-100 text-slate-600'
      }`}
    >
      {value || '-'}
    </span>
  )
}
