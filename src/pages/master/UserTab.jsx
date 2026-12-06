import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../../lib/auth.jsx'
import Modal from '../../components/Modal.jsx'
import Field from '../../components/Field.jsx'
import Spinner from '../../components/Spinner.jsx'
import ErrorBox from '../../components/ErrorBox.jsx'

const ROLES = {
  sopir_bus: 'Sopir',
  petugas_p2h: 'Pengawas Lapangan (P2H)',
  bengkel: 'Bengkel',
  admin_up_trandar: 'Admin',
}
const ROLE_BADGE = {
  sopir_bus: 'bg-blue-100 text-blue-800',
  petugas_p2h: 'bg-violet-100 text-violet-800',
  bengkel: 'bg-amber-100 text-amber-800',
  admin_up_trandar: 'bg-slate-200 text-slate-700',
}

export default function UserTab() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState('Semua')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    // password sengaja tidak diambil ke halaman
    const { data, error } = await supabase
      .from('users')
      .select('id, name, username, role, phone, sim_number')
      .order('name')
    if (error) setError(error.message)
    else setUsers(data || [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'Semua' && u.role !== roleFilter) return false
      if (!q) return true
      return [u.name, u.username, u.phone].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))
    })
  }, [users, roleFilter, search])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {['Semua', ...Object.keys(ROLES)].map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`btn ${roleFilter === r ? 'btn-primary' : 'btn-outline'}`}
          >
            {r === 'Semua' ? 'Semua' : ROLES[r]}
            <span className="rounded-full bg-black/10 px-1.5 text-xs">
              {r === 'Semua' ? users.length : users.filter((u) => u.role === r).length}
            </span>
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-60">
          <Search size={14} className="absolute left-3 top-3 text-slate-400" />
          <input className="input pl-9" placeholder="Cari nama / username..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Plus size={14} /> Tambah Akun
        </button>
      </div>
      <ErrorBox message={error} />
      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">No. SIM</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    Tidak ada akun.
                  </td>
                </tr>
              )}
              {visible.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3">{u.username}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_BADGE[u.role] || ''}`}>
                      {ROLES[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">{u.phone || '-'}</td>
                  <td className="px-4 py-3">{u.sim_number || '-'}</td>
                  <td className="px-4 py-3">
                    <button className="btn btn-outline" onClick={() => setEditing(u)}>
                      <Pencil size={14} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-400">
        Akun tidak dapat dihapus dari sini karena data laporan terkait ikut terhapus. Kosongkan password saat edit
        untuk tidak mengubahnya.
      </p>
      {editing && (
        <UserForm
          row={editing}
          isSelf={editing.id && editing.id === me?.id}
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

function UserForm({ row, isSelf, onClose, onSaved }) {
  const isNew = !row.id
  const [form, setForm] = useState({
    name: row.name || '',
    username: row.username || '',
    password: '',
    role: row.role || 'sopir_bus',
    phone: row.phone || '',
    sim_number: row.sim_number || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save() {
    setError('')
    if (!form.name.trim()) return setError('Nama wajib diisi')
    if (!form.username.trim()) return setError('Username wajib diisi')
    if (isNew && !form.password) return setError('Password wajib diisi untuk akun baru')

    const payload = {
      name: form.name.trim(),
      username: form.username.trim(),
      role: form.role,
      phone: form.phone.trim() || null,
      sim_number: form.sim_number.trim() || null,
    }
    if (form.password) payload.password = form.password

    setSaving(true)
    const { error } = isNew
      ? await supabase.from('users').insert(payload)
      : await supabase.from('users').update(payload).eq('id', row.id)
    setSaving(false)
    if (error) return setError(error.code === '23505' ? 'Username sudah dipakai.' : error.message)
    onSaved()
  }

  return (
    <Modal title={isNew ? 'Tambah Akun' : `Edit Akun ${row.username}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Nama Lengkap">
          <input className="input" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="Username">
          <input className="input" value={form.username} onChange={set('username')} autoComplete="off" />
        </Field>
        <Field label={isNew ? 'Password' : 'Password (kosongkan bila tidak diganti)'}>
          <input type="password" className="input" value={form.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
        <Field label="Role" hint={isSelf ? 'Role akun Anda sendiri tidak dapat diubah.' : ''}>
          <select className="input" value={form.role} onChange={set('role')} disabled={isSelf}>
            {Object.entries(ROLES).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Telepon">
            <input className="input" value={form.phone} onChange={set('phone')} />
          </Field>
          <Field label="No. SIM (sopir)">
            <input className="input" value={form.sim_number} onChange={set('sim_number')} />
          </Field>
        </div>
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
