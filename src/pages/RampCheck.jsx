import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, RefreshCw, Search } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { formatDateOnly } from '../lib/format.js'
import Spinner from '../components/Spinner.jsx'
import ErrorBox from '../components/ErrorBox.jsx'
import PrintView from '../components/PrintView.jsx'
import RampCheckSheet from '../components/RampCheckSheet.jsx'

const FILTERS = ['Semua', 'Layak Jalan', 'Tidak Layak']

export default function RampCheck() {
  const [rows, setRows] = useState([])
  const [buses, setBuses] = useState({})
  const [filter, setFilter] = useState('Semua')
  const [date, setDate] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [sigReady, setSigReady] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      const [p, b] = await Promise.all([
        supabase
          .from('p2h_checklists')
          .select('*')
          .not('report_number', 'is', null)
          .order('inspection_date', { ascending: false })
          .order('id', { ascending: false })
          .limit(300),
        supabase.from('buses').select('id, plate_number, hull_number'),
      ])
      if (p.error) throw p.error
      if (b.error) throw b.error
      setRows(p.data || [])
      setBuses(Object.fromEntries((b.data || []).map((x) => [x.id, x])))
    } catch (e) {
      setError(e.message || 'Gagal memuat Ramp Check')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (filter === 'Layak Jalan' && !r.is_roadworthy) return false
      if (filter === 'Tidak Layak' && r.is_roadworthy) return false
      if (date && r.inspection_date !== date) return false
      if (!q) return true
      return [r.report_number, r.inspector_name, buses[r.bus_id]?.plate_number]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [rows, filter, date, search, buses])

  function open(row) {
    setSigReady(!row.inspector_signature_url)
    setSelected(row)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-800">Ramp Check P2H</h1>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={14} /> Muat ulang
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}>
            {f}
          </button>
        ))}
        <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
        {date && (
          <button className="btn btn-outline" onClick={() => setDate('')}>
            Hapus tanggal
          </button>
        )}
        <div className="relative ml-auto w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-3 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Cari no. laporan / plat / pengawas..."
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
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">No. Laporan</th>
                <th className="px-4 py-3">Plat Bus</th>
                <th className="px-4 py-3">Pengawas Lapangan</th>
                <th className="px-4 py-3 text-right">KM Awal</th>
                <th className="px-4 py-3 text-right">KM Akhir</th>
                <th className="px-4 py-3 text-right">Tempuh</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500">
                    Tidak ada data Ramp Check.
                  </td>
                </tr>
              )}
              {visible.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-4 py-3">{formatDateOnly(r.inspection_date, 'medium')}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{r.report_number}</td>
                  <td className="px-4 py-3">{buses[r.bus_id]?.plate_number || `#${r.bus_id}`}</td>
                  <td className="px-4 py-3">{r.inspector_name || '-'}</td>
                  <td className="px-4 py-3 text-right">{r.km_start ?? '-'}</td>
                  <td className="px-4 py-3 text-right">{r.km_end ?? '-'}</td>
                  <td className="px-4 py-3 text-right">{r.km_distance ?? '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.is_roadworthy ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {r.is_roadworthy ? 'Layak Jalan' : 'Tidak Layak'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button className="btn btn-primary whitespace-nowrap" onClick={() => open(r)}>
                      <Eye size={14} /> Lihat & Print Form
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <PrintView
          title={`Form Ramp Check ${selected.report_number}`}
          canPrint={sigReady}
          onClose={() => setSelected(null)}
        >
          <RampCheckSheet row={selected} bus={buses[selected.bus_id]} onSignatureReady={() => setSigReady(true)} />
        </PrintView>
      )}
    </div>
  )
}
