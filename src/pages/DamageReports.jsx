import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ban, CheckCircle2, ImageOff, MapPin, RefreshCw, Search, Wrench } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { formatDateTime, mapsUrl } from '../lib/format.js'
import StatusBadge from '../components/StatusBadge.jsx'
import ImageModal from '../components/ImageModal.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorBox from '../components/ErrorBox.jsx'

const FILTERS = ['Semua', 'Menunggu Tindakan', 'Sedang Diperbaiki', 'Selesai', 'Dibatalkan']

export default function DamageReports() {
  const [reports, setReports] = useState([])
  const [buses, setBuses] = useState({})
  const [users, setUsers] = useState({})
  const [filter, setFilter] = useState('Menunggu Tindakan')
  const [search, setSearch] = useState('')
  const [preview, setPreview] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      const [r, b, u] = await Promise.all([
        supabase.from('damage_reports').select('*').order('report_date', { ascending: false }).limit(500),
        supabase.from('buses').select('id, plate_number, hull_number'),
        supabase.from('users').select('id, name'),
      ])
      if (r.error) throw r.error
      if (b.error) throw b.error
      if (u.error) throw u.error
      setReports(r.data || [])
      setBuses(Object.fromEntries((b.data || []).map((x) => [x.id, x])))
      setUsers(Object.fromEntries((u.data || []).map((x) => [x.id, x.name])))
    } catch (e) {
      setError(e.message || 'Gagal memuat laporan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return reports.filter((r) => {
      if (filter !== 'Semua' && r.status !== filter) return false
      if (!q) return true
      const bus = buses[r.bus_id]
      return [r.title, r.description, r.category, bus?.plate_number, bus?.hull_number, users[r.driver_id]]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [reports, filter, search, buses, users])

  async function changeStatus(report, status, confirmText) {
    if (!window.confirm(confirmText)) return
    setBusyId(report.id)
    setError('')
    const { error } = await supabase.from('damage_reports').update({ status }).eq('id', report.id)
    setBusyId(null)
    if (error) return setError(`Gagal mengubah status: ${error.message}`)
    setReports((list) => list.map((r) => (r.id === report.id ? { ...r, status } : r)))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-800">Laporan Kerusakan (GPS)</h1>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={14} /> Muat ulang
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}
          >
            {f}
            {f !== 'Semua' && (
              <span className="rounded-full bg-black/10 px-1.5 text-xs">
                {reports.filter((r) => r.status === f).length}
              </span>
            )}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-3 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Cari bus / sopir / judul..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Bus</th>
                <th className="px-4 py-3">Sopir</th>
                <th className="px-4 py-3">Laporan</th>
                <th className="px-4 py-3">Urgensi</th>
                <th className="px-4 py-3">Foto</th>
                <th className="px-4 py-3">Lokasi</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    Tidak ada laporan untuk filter ini.
                  </td>
                </tr>
              )}
              {visible.map((r) => {
                const bus = buses[r.bus_id]
                const hasGps = r.latitude != null && r.longitude != null
                const busy = busyId === r.id
                return (
                  <tr key={r.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDateTime(r.report_date)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{bus?.plate_number || `Bus #${r.bus_id}`}</p>
                      <p className="text-xs text-slate-500">{bus?.hull_number}</p>
                    </td>
                    <td className="px-4 py-3">{users[r.driver_id] || `#${r.driver_id}`}</td>
                    <td className="max-w-xs px-4 py-3">
                      <p className="font-medium text-slate-800">{r.title}</p>
                      {r.category && <p className="text-xs text-slate-500">Kategori: {r.category}</p>}
                      <p className="mt-1 whitespace-pre-line break-words text-slate-600">{r.description}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={r.urgency} />
                    </td>
                    <td className="px-4 py-3">
                      {r.photo_url ? (
                        <img
                          src={r.photo_url}
                          alt="Foto kerusakan"
                          loading="lazy"
                          className="h-16 w-16 cursor-zoom-in rounded-lg border border-slate-200 object-cover"
                          onClick={() => setPreview({ src: r.photo_url, title: r.title })}
                        />
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <ImageOff size={14} /> Tidak ada
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {hasGps ? (
                        <a
                          href={mapsUrl(r.latitude, r.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-outline whitespace-nowrap"
                        >
                          <MapPin size={14} /> Buka di Google Maps
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Tanpa koordinat</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5">
                        {r.status === 'Menunggu Tindakan' && (
                          <button
                            className="btn btn-amber whitespace-nowrap"
                            disabled={busy}
                            onClick={() =>
                              changeStatus(r, 'Sedang Diperbaiki', 'Ubah status menjadi "Sedang Diperbaiki"?')
                            }
                          >
                            <Wrench size={14} /> Proses Perbaikan
                          </button>
                        )}
                        {(r.status === 'Menunggu Tindakan' || r.status === 'Sedang Diperbaiki') && (
                          <>
                            <button
                              className="btn btn-green whitespace-nowrap"
                              disabled={busy}
                              onClick={() => changeStatus(r, 'Selesai', 'Tandai laporan ini sebagai "Selesai"?')}
                            >
                              <CheckCircle2 size={14} /> Tandai Selesai
                            </button>
                            <button
                              className="btn btn-red whitespace-nowrap"
                              disabled={busy}
                              onClick={() =>
                                changeStatus(
                                  r,
                                  'Dibatalkan',
                                  'Batalkan laporan ini karena tidak valid / salah input sopir?'
                                )
                              }
                            >
                              <Ban size={14} /> Batalkan / Tidak Valid
                            </button>
                          </>
                        )}
                        {(r.status === 'Selesai' || r.status === 'Dibatalkan') && (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {preview && <ImageModal src={preview.src} title={preview.title} onClose={() => setPreview(null)} />}
    </div>
  )
}
