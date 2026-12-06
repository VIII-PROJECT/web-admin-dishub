import { useCallback, useEffect, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import Modal from '../../components/Modal.jsx'
import Field from '../../components/Field.jsx'
import Spinner from '../../components/Spinner.jsx'
import ErrorBox from '../../components/ErrorBox.jsx'

const EMPTY = { plate_number: '', hull_number: '', brand_model: '', current_odometer: '0', status: 'Aktif' }

export default function BusTab() {
  const [buses, setBuses] = useState([])
  const [editing, setEditing] = useState(null) // objek bus, atau {} untuk baru
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error } = await supabase.from('buses').select('*').order('plate_number')
    if (error) setError(error.message)
    else setBuses(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function changeStatus(bus, status) {
    const { error } = await supabase.from('buses').update({ status }).eq('id', bus.id)
    if (error) return setError(error.message)
    setBuses((list) => list.map((b) => (b.id === bus.id ? { ...b, status } : b)))
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={14} /> Tambah Bus
        </button>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Plat Nomor</th>
                <th className="px-4 py-3">No. Lambung</th>
                <th className="px-4 py-3">Merek / Model</th>
                <th className="px-4 py-3 text-right">Odometer (km)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {buses.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Belum ada bus.
                  </td>
                </tr>
              )}
              {buses.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium">{b.plate_number}</td>
                  <td className="px-4 py-3">{b.hull_number}</td>
                  <td className="px-4 py-3">{b.brand_model || '-'}</td>
                  <td className="px-4 py-3 text-right">{(b.current_odometer ?? 0).toLocaleString('id-ID')}</td>
                  <td className="px-4 py-3">
                    <select
                      className={`rounded-lg border px-2 py-1 text-xs font-semibold ${
                        b.status === 'Aktif'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                      value={b.status || 'Aktif'}
                      onChange={(e) => changeStatus(b, e.target.value)}
                    >
                      <option>Aktif</option>
                      <option>Perbaikan</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button className="btn btn-outline" onClick={() => setEditing(b)}>
                      <Pencil size={14} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <BusForm
          bus={editing}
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

function BusForm({ bus, onClose, onSaved }) {
  const isNew = !bus.id
  const [form, setForm] = useState(
    isNew
      ? EMPTY
      : {
          plate_number: bus.plate_number || '',
          hull_number: bus.hull_number || '',
          brand_model: bus.brand_model || '',
          current_odometer: String(bus.current_odometer ?? 0),
          status: bus.status || 'Aktif',
        }
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const odoChanged = !isNew && Number(form.current_odometer) !== Number(bus.current_odometer ?? 0)

  async function save() {
    setError('')
    const odo = Number(form.current_odometer)
    if (!form.plate_number.trim()) return setError('Plat nomor wajib diisi')
    if (!form.hull_number.trim()) return setError('Nomor lambung wajib diisi')
    if (!Number.isInteger(odo) || odo < 0) return setError('Odometer harus bilangan bulat >= 0')

    const payload = {
      plate_number: form.plate_number.trim(),
      hull_number: form.hull_number.trim(),
      brand_model: form.brand_model.trim() || null,
      current_odometer: odo,
      status: form.status,
    }
    setSaving(true)
    const { error } = isNew
      ? await supabase.from('buses').insert(payload)
      : await supabase.from('buses').update(payload).eq('id', bus.id)
    setSaving(false)
    if (error) {
      return setError(error.code === '23505' ? 'Plat nomor sudah terdaftar.' : error.message)
    }
    onSaved()
  }

  return (
    <Modal title={isNew ? 'Tambah Bus' : `Edit Bus ${bus.plate_number}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Plat Nomor">
          <input className="input" value={form.plate_number} onChange={set('plate_number')} placeholder="DK 7001 BS" />
        </Field>
        <Field label="Nomor Lambung / Kode Trayek">
          <input className="input" value={form.hull_number} onChange={set('hull_number')} placeholder="BUS-SEKOLAH-01" />
        </Field>
        <Field label="Merek / Model">
          <input className="input" value={form.brand_model} onChange={set('brand_model')} />
        </Field>
        <Field
          label="Odometer Saat Ini (km)"
          hint={
            odoChanged
              ? 'Angka ini menjadi acuan validasi kenaikan maksimal 500 km di aplikasi Android. Ubah hanya untuk koreksi.'
              : ''
          }
        >
          <input type="number" className="input" value={form.current_odometer} onChange={set('current_odometer')} />
        </Field>
        <Field label="Status">
          <select className="input" value={form.status} onChange={set('status')}>
            <option>Aktif</option>
            <option>Perbaikan</option>
          </select>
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
