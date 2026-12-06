import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileImage, Pencil, Printer, RefreshCw, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { formatDateTime, periodLabel, periodRange, rupiah, todayWita } from '../lib/format.js'
import Spinner from '../components/Spinner.jsx'
import ErrorBox from '../components/ErrorBox.jsx'
import Modal from '../components/Modal.jsx'
import ImageModal from '../components/ImageModal.jsx'
import PrintView from '../components/PrintView.jsx'
import Field from '../components/Field.jsx'

const PAGE = 1000

async function fetchAllLogs(start, end, busId) {
  const all = []
  for (let from = 0; ; from += PAGE) {
    let q = supabase
      .from('odometer_fuel_logs')
      .select('*')
      .gte('created_at', start)
      .lt('created_at', end)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE - 1)
    if (busId) q = q.eq('bus_id', busId)
    const { data, error } = await q
    if (error) throw error
    all.push(...(data || []))
    if (!data || data.length < PAGE) break
  }
  return all
}

const num = (n) => (n == null ? '' : String(n))

export default function FuelReports() {
  const today = todayWita()
  const [mode, setMode] = useState('bulanan')
  const [date, setDate] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [year, setYear] = useState(today.slice(0, 4))
  const [busId, setBusId] = useState('')

  const [rows, setRows] = useState([])
  const [buses, setBuses] = useState({})
  const [users, setUsers] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState(null)
  const [editing, setEditing] = useState(null)
  const [printing, setPrinting] = useState(false)

  const params = { date, month, year }
  const valid = mode === 'harian' ? !!date : mode === 'bulanan' ? !!month : /^\d{4}$/.test(year)

  const load = useCallback(async () => {
    if (!valid) return
    setError('')
    setLoading(true)
    try {
      const [start, end] = periodRange(mode, { date, month, year })
      const [logs, b, u] = await Promise.all([
        fetchAllLogs(start, end, busId),
        supabase.from('buses').select('id, plate_number, hull_number').order('plate_number'),
        supabase.from('users').select('id, name'),
      ])
      if (b.error) throw b.error
      if (u.error) throw u.error
      setRows(logs)
      setBuses(Object.fromEntries((b.data || []).map((x) => [x.id, x])))
      setUsers(Object.fromEntries((u.data || []).map((x) => [x.id, x.name])))
    } catch (e) {
      setError(e.message || 'Gagal memuat laporan BBM')
    } finally {
      setLoading(false)
    }
  }, [mode, date, month, year, busId, valid])

  useEffect(() => {
    load()
  }, [load])

  const totals = useMemo(
    () => ({
      cost: rows.reduce((s, r) => s + (Number(r.fuel_cost) || 0), 0),
      liters: rows.reduce((s, r) => s + (Number(r.fuel_liters) || 0), 0),
      count: rows.length,
    }),
    [rows]
  )

  const label = periodLabel(mode, params)
  const busLabel = busId ? buses[busId]?.plate_number || `Bus #${busId}` : 'Semua Bus'

  async function remove(r) {
    const ok = window.confirm(
      `Hapus log BBM ini (${rupiah(r.fuel_cost)})?\nOdometer bus TIDAK ikut dikembalikan.`
    )
    if (!ok) return
    const { error } = await supabase.from('odometer_fuel_logs').delete().eq('id', r.id)
    if (error) return setError(`Gagal menghapus: ${error.message}`)
    setRows((list) => list.filter((x) => x.id !== r.id))
  }

  function exportCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = [
      'sep=;',
      [`Laporan BBM`, label, busLabel].map(esc).join(';'),
      ['Tanggal', 'Plat Bus', 'Sopir', 'Odometer (km)', 'Liter', 'Nominal (Rp)', 'Catatan'].map(esc).join(';'),
      ...rows.map((r) =>
        [
          formatDateTime(r.created_at),
          buses[r.bus_id]?.plate_number || r.bus_id,
          users[r.recorded_by] || r.recorded_by,
          num(r.odometer_km),
          num(r.fuel_liters),
          num(r.fuel_cost),
          r.notes || '',
        ]
          .map(esc)
          .join(';')
      ),
      ['GRAND TOTAL', '', '', '', totals.liters.toFixed(2), totals.cost, `${totals.count} transaksi`]
        .map(esc)
        .join(';'),
    ]
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan-bbm-${mode}-${(mode === 'harian' ? date : mode === 'bulanan' ? month : year)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-800">Laporan Pengeluaran BBM</h1>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-outline" onClick={load}>
            <RefreshCw size={14} /> Muat ulang
          </button>
          <button className="btn btn-outline" onClick={exportCsv} disabled={rows.length === 0}>
            <Download size={14} /> Export CSV (Excel)
          </button>
          <button className="btn btn-primary" onClick={() => setPrinting(true)} disabled={rows.length === 0}>
            <Printer size={14} /> Print Laporan BBM
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div className="flex gap-1">
          {[
            ['harian', 'Harian'],
            ['bulanan', 'Bulanan'],
            ['tahunan', 'Tahunan'],
          ].map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} className={`btn ${mode === k ? 'btn-primary' : 'btn-outline'}`}>
              {l}
            </button>
          ))}
        </div>
        {mode === 'harian' && (
          <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
        )}
        {mode === 'bulanan' && (
          <input type="month" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} />
        )}
        {mode === 'tahunan' && (
          <input
            type="number"
            min="2020"
            max="2100"
            className="input w-28"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        )}
        <select className="input w-auto" value={busId} onChange={(e) => setBusId(e.target.value)}>
          <option value="">Semua Bus</option>
          {Object.values(buses).map((b) => (
            <option key={b.id} value={b.id}>
              {b.plate_number} ({b.hull_number})
            </option>
          ))}
        </select>
      </div>

      <ErrorBox message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-slate-500">Total Pengeluaran BBM</p>
          <p className="text-2xl font-bold text-emerald-700">{rupiah(totals.cost)}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Total Volume</p>
          <p className="text-2xl font-bold text-slate-800">
            {totals.liters.toLocaleString('id-ID', { maximumFractionDigits: 2 })} Liter
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">Jumlah Transaksi Pengisian</p>
          <p className="text-2xl font-bold text-slate-800">{totals.count}</p>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Plat Bus</th>
                <th className="px-4 py-3">Sopir</th>
                <th className="px-4 py-3 text-right">Odometer</th>
                <th className="px-4 py-3 text-right">Liter</th>
                <th className="px-4 py-3 text-right">Nominal</th>
                <th className="px-4 py-3">Catatan</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    Tidak ada transaksi BBM pada periode ini.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="whitespace-nowrap px-4 py-3">{formatDateTime(r.created_at)}</td>
                  <td className="px-4 py-3">{buses[r.bus_id]?.plate_number || `#${r.bus_id}`}</td>
                  <td className="px-4 py-3">{users[r.recorded_by] || `#${r.recorded_by}`}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{r.odometer_km ?? '-'} km</td>
                  <td className="px-4 py-3 text-right">{r.fuel_liters ?? '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium">{rupiah(r.fuel_cost)}</td>
                  <td className="max-w-xs break-words px-4 py-3 text-slate-600">{r.notes || '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {r.receipt_photo_url && (
                        <button
                          className="btn btn-outline whitespace-nowrap"
                          onClick={() => setPhoto({ src: r.receipt_photo_url, title: 'Foto Nota BBM' })}
                        >
                          <FileImage size={14} /> Lihat Foto Nota
                        </button>
                      )}
                      <button className="btn btn-outline" onClick={() => setEditing(r)}>
                        <Pencil size={14} /> Edit
                      </button>
                      <button className="btn btn-red" onClick={() => remove(r)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="bg-slate-50 font-semibold">
                <tr>
                  <td colSpan={4} className="px-4 py-3 text-right">
                    GRAND TOTAL
                  </td>
                  <td className="px-4 py-3 text-right">
                    {totals.liters.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700">{rupiah(totals.cost)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {photo && <ImageModal src={photo.src} title={photo.title} onClose={() => setPhoto(null)} />}
      {editing && (
        <EditFuelModal
          log={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setRows((list) => list.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)))
            setEditing(null)
          }}
        />
      )}

      {printing && (
        <PrintView title="Laporan BBM" onClose={() => setPrinting(false)}>
          <div className="text-black">
            <h1 className="text-center text-base font-bold">LAPORAN PENGELUARAN BBM BUS SEKOLAH</h1>
            <p className="text-center text-xs">UP Trandar — Dishub Kota Denpasar</p>
            <p className="mt-3 text-xs">
              Periode: <b>{label}</b> &nbsp;|&nbsp; Bus: <b>{busLabel}</b>
            </p>
            <table className="mt-2 w-full border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-100">
                  {['No', 'Tanggal', 'Plat Bus', 'Sopir', 'Odometer', 'Liter', 'Nominal (Rp)', 'Catatan'].map((h) => (
                    <th key={h} className="border border-black px-1.5 py-1 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} className="avoid-break">
                    <td className="border border-black px-1.5 py-1">{i + 1}</td>
                    <td className="border border-black px-1.5 py-1">{formatDateTime(r.created_at)}</td>
                    <td className="border border-black px-1.5 py-1">{buses[r.bus_id]?.plate_number || r.bus_id}</td>
                    <td className="border border-black px-1.5 py-1">{users[r.recorded_by] || r.recorded_by}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{r.odometer_km ?? '-'}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{r.fuel_liters ?? '-'}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{rupiah(r.fuel_cost)}</td>
                    <td className="border border-black px-1.5 py-1">{r.notes || ''}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td colSpan={5} className="border border-black px-1.5 py-1 text-right">
                    GRAND TOTAL ({totals.count} transaksi)
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right">
                    {totals.liters.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                  </td>
                  <td className="border border-black px-1.5 py-1 text-right">{rupiah(totals.cost)}</td>
                  <td className="border border-black" />
                </tr>
              </tbody>
            </table>
          </div>
        </PrintView>
      )}
    </div>
  )
}

function EditFuelModal({ log, onClose, onSaved }) {
  const [cost, setCost] = useState(String(log.fuel_cost ?? ''))
  const [liters, setLiters] = useState(log.fuel_liters == null ? '' : String(log.fuel_liters))
  const [notes, setNotes] = useState(log.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setError('')
    const costNum = Number(cost)
    if (!cost || Number.isNaN(costNum) || costNum <= 0) return setError('Nominal harus lebih dari 0')
    let litersNum = null
    if (liters.trim() !== '') {
      litersNum = Number(liters.replace(',', '.'))
      if (Number.isNaN(litersNum) || litersNum <= 0 || litersNum >= 10000) return setError('Jumlah liter tidak valid')
    }
    setSaving(true)
    const patch = { fuel_cost: costNum, fuel_liters: litersNum, notes: notes.trim() || null }
    const { error } = await supabase.from('odometer_fuel_logs').update(patch).eq('id', log.id)
    setSaving(false)
    if (error) return setError(error.message)
    onSaved({ id: log.id, ...patch })
  }

  return (
    <Modal title={`Edit Log BBM #${log.id}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Nominal (Rp)">
          <input type="number" className="input" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Liter (opsional)">
          <input className="input" value={liters} onChange={(e) => setLiters(e.target.value)} />
        </Field>
        <Field label="Catatan">
          <textarea className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <ErrorBox message={error} />
        <div className="flex justify-end gap-2">
          <button className="btn btn-outline" onClick={onClose}>
            Batal
          </button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
