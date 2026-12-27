import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { formatDateOnly, todayWita } from '../../lib/format.js'
import Modal from '../../components/Modal.jsx'
import Field from '../../components/Field.jsx'
import Spinner from '../../components/Spinner.jsx'
import ErrorBox from '../../components/ErrorBox.jsx'

export default function PlottingTab() {
  const [rows, setRows] = useState([])
  const [buses, setBuses] = useState([])
  const [drivers, setDrivers] = useState([])
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [p, b, u] = await Promise.all([
      supabase.from('driver_plottings').select('*').order('id', { ascending: false }),
      supabase.from('buses').select('id, plate_number, hull_number').order('plate_number'),
      supabase.from('users').select('id, name, is_active').eq('role', 'sopir_bus').order('name'),
    ])
    const err = p.error || b.error || u.error
    if (err) setError(err.message)
    else {
      setRows(p.data || [])
      setBuses(b.data || [])
      setDrivers(u.data || [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const busMap = Object.fromEntries(buses.map((b) => [b.id, b]))
  const driverMap = Object.fromEntries(drivers.map((d) => [d.id, d.name]))

  async function toggleActive(r) {
    const next = !r.is_active
    const { error } = await supabase.from('driver_plottings').update({ is_active: next }).eq('id', r.id)
    if (error) return setError(error.message)
    if (next) {
      // satu sopir hanya satu plotting aktif
      await supabase
        .from('driver_plottings')
        .update({ is_active: false })
        .eq('driver_id', r.driver_id)
        .neq('id', r.id)
        .eq('is_active', true)
    }
    load()
  }

  async function remove(r) {
    if (!window.confirm('Hapus plotting ini?')) return
    const { error } = await supabase.from('driver_plottings').delete().eq('id', r.id)
    if (error) return setError(error.message)
    setRows((list) => list.filter((x) => x.id !== r.id))
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Satu sopir hanya memiliki satu plotting aktif; plotting aktif lain otomatis dinonaktifkan.
        </p>
        <button className="btn btn-primary shrink-0" onClick={() => setEditing({})}>
          <Plus size={14} /> Tambah Plotting
        </button>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Sopir</th>
                <th className="px-4 py-3">Bus</th>
                <th className="px-4 py-3">Koridor / Rute</th>
                <th className="px-4 py-3">Shift</th>
                <th className="px-4 py-3">Ditugaskan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    Belum ada plotting.
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{driverMap[r.driver_id] || `#${r.driver_id}`}</td>
                  <td className="px-4 py-3">
                    {busMap[r.bus_id]?.plate_number || `#${r.bus_id}`}
                    <span className="block text-xs text-slate-500">{busMap[r.bus_id]?.hull_number}</span>
                  </td>
                  <td className="px-4 py-3">{r.route_name}</td>
                  <td className="px-4 py-3">{r.shift || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDateOnly(r.assigned_date, 'medium')}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(r)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        r.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                      title="Klik untuk mengubah"
                    >
                      {r.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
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
          </table>
        </div>
      )}
      {editing && (
        <PlottingForm
          row={editing}
          buses={buses}
          drivers={drivers}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function PlottingForm({ row, buses, drivers, onClose, onSaved }) {
  const isNew = !row.id
  const [form, setForm] = useState({
    driver_id: row.driver_id ? String(row.driver_id) : '',
    bus_id: row.bus_id ? String(row.bus_id) : '',
    route_name: row.route_name || '',
    shift: row.shift || 'Pagi & Siang',
    is_active: row.is_active ?? true,
    assigned_date: row.assigned_date || todayWita(),
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save() {
    setError('')
    if (!form.driver_id) return setError('Pilih sopir')
    if (!form.bus_id) return setError('Pilih bus')
    if (!form.route_name.trim()) return setError('Nama koridor / rute wajib diisi')

    const payload = {
      driver_id: Number(form.driver_id),
      bus_id: Number(form.bus_id),
      route_name: form.route_name.trim(),
      shift: form.shift.trim() || null,
      is_active: form.is_active,
      assigned_date: form.assigned_date || null,
    }
    setSaving(true)
    try {
      let savedId = row.id
      if (isNew) {
        const { data, error } = await supabase.from('driver_plottings').insert(payload).select('id').single()
        if (error) throw error
        savedId = data.id
      } else {
        const { error } = await supabase.from('driver_plottings').update(payload).eq('id', row.id)
        if (error) throw error
      }
      if (payload.is_active) {
        const { error } = await supabase
          .from('driver_plottings')
          .update({ is_active: false })
          .eq('driver_id', payload.driver_id)
          .neq('id', savedId)
          .eq('is_active', true)
        if (error) throw error
      }
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={isNew ? 'Tambah Plotting' : 'Edit Plotting'} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Sopir">
          <select className="input" value={form.driver_id} onChange={set('driver_id')}>
            <option value="">— pilih sopir —</option>
            {drivers
              .filter((d) => d.is_active !== false || String(d.id) === form.driver_id)
              .map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Bus">
          <select className="input" value={form.bus_id} onChange={set('bus_id')}>
            <option value="">— pilih bus —</option>
            {buses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.plate_number} ({b.hull_number})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nama Koridor / Rute">
          <input className="input" value={form.route_name} onChange={set('route_name')} />
        </Field>
        <Field label="Shift">
          <input className="input" list="shift-options" value={form.shift} onChange={set('shift')} />
          <datalist id="shift-options">
            <option value="Pagi & Siang" />
            <option value="Pagi" />
            <option value="Siang" />
          </datalist>
        </Field>
        <Field label="Tanggal Penugasan">
          <input type="date" className="input" value={form.assigned_date} onChange={set('assigned_date')} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
          />
          Plotting aktif
        </label>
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
