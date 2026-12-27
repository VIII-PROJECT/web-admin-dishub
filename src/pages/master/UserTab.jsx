import { useCallback, useEffect, useMemo, useState } from 'react'
import { Info, Link2, Link2Off, Pencil, Search } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { AUTH_DOMAIN, useAuth } from '../../lib/auth.jsx'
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

// Kolom password TIDAK pernah diambil, dikirim, maupun ditampilkan.
const COLUMNS = 'id, name, username, role, phone, sim_number, auth_user_id, is_active'

export default function UserTab() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState('Semua')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [showGuide, setShowGuide] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error } = await supabase.from('users').select(COLUMNS).order('name')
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

  async function toggleActive(u) {
    if (u.id === me?.id) return setError('Anda tidak dapat menonaktifkan akun Anda sendiri.')
    const next = u.is_active !== true
    const ok = window.confirm(
      next
        ? `Aktifkan kembali akun "${u.name}"?`
        : `Nonaktifkan akun "${u.name}"?\nAkun ini tidak akan bisa login, riwayat datanya tetap tersimpan.`
    )
    if (!ok) return
    const { error } = await supabase.from('users').update({ is_active: next }).eq('id', u.id)
    if (error) return setError(error.message)
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, is_active: next } : x)))
  }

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
          <input
            className="input pl-9"
            placeholder="Cari nama / username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-outline" onClick={() => setShowGuide(true)}>
          <Info size={14} /> Cara Menambah Akun
        </button>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Telepon</th>
                <th className="px-4 py-3">No. SIM</th>
                <th className="px-4 py-3">Akun Login</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500">
                    Tidak ada akun.
                  </td>
                </tr>
              )}
              {visible.map((u) => (
                <tr key={u.id} className={u.is_active === true ? '' : 'bg-slate-50 text-slate-500'}>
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
                    {u.auth_user_id ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        <Link2 size={12} /> Tertaut
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                        <Link2Off size={12} /> Belum ditautkan
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(u)}
                      title="Klik untuk mengubah"
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        u.is_active === true ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {u.is_active === true ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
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
        Akun tidak dihapus dari sini; gunakan status Nonaktif agar riwayat laporan tetap utuh. Password dikelola di
        Supabase Authentication dan tidak pernah ditampilkan di halaman ini.
      </p>

      {editing && (
        <UserForm
          row={editing}
          isSelf={editing.id === me?.id}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
    </div>
  )
}

function UserForm({ row, isSelf, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: row.name || '',
    role: row.role || 'sopir_bus',
    phone: row.phone || '',
    sim_number: row.sim_number || '',
    is_active: row.is_active === true,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save() {
    setError('')
    if (!form.name.trim()) return setError('Nama wajib diisi')
    const payload = {
      name: form.name.trim(),
      role: form.role,
      phone: form.phone.trim() || null,
      sim_number: form.sim_number.trim() || null,
      is_active: form.is_active,
    }
    setSaving(true)
    const { error } = await supabase.from('users').update(payload).eq('id', row.id)
    setSaving(false)
    if (error) return setError(error.message)
    onSaved()
  }

  return (
    <Modal title={`Edit Profil ${row.username}`} onClose={onClose}>
      <div className="space-y-3">
        <Field label="Username (tidak dapat diubah)">
          <input className="input bg-slate-50" value={row.username} readOnly />
        </Field>
        <Field label="Nama Lengkap">
          <input className="input" value={form.name} onChange={set('name')} />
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
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            disabled={isSelf}
            onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
          />
          Akun aktif {isSelf && <span className="text-xs text-amber-700">(akun sendiri tidak dapat dinonaktifkan)</span>}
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

function GuideModal({ onClose }) {
  const sql = `insert into public.users (name, username, role, auth_user_id, is_active)
select 'Nama Lengkap', 'username', 'sopir_bus', id, true
from auth.users where email = 'username${AUTH_DOMAIN}';`
  return (
    <Modal title="Cara Menambah Akun Login Baru" onClose={onClose} wide>
      <div className="space-y-3 text-sm text-slate-700">
        <p>
          Pendaftaran umum dimatikan, jadi akun login dibuat dari Supabase Dashboard:
        </p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Buka <b>Supabase Dashboard → Authentication → Users → Add user → Create new user</b>.
          </li>
          <li>
            Isi email dengan format <code className="rounded bg-slate-100 px-1">username{AUTH_DOMAIN}</code> dan
            password, lalu centang <b>Auto Confirm User</b>.
          </li>
          <li>
            Tautkan ke profil dengan menjalankan SQL berikut di <b>SQL Editor</b> (sesuaikan nama, username, role):
          </li>
        </ol>
        <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">{sql}</pre>
        <p>
          Nilai role: <code>sopir_bus</code>, <code>petugas_p2h</code>, <code>bengkel</code>,{' '}
          <code>admin_up_trandar</code>. Pengguna login memakai <b>username saja</b> (tanpa {AUTH_DOMAIN}).
        </p>
        <p>
          <b>Reset password:</b> Authentication → Users → pilih pengguna → ubah password (atau kirim recovery).
        </p>
        <div className="flex justify-end">
          <button className="btn btn-outline" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  )
}
