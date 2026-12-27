import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Bus, KeyRound, TriangleAlert } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { isConfigured } from '../lib/supabase.js'
import ErrorBox from '../components/ErrorBox.jsx'

export default function Login() {
  const { user, login, notice } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi')
      return
    }
    setLoading(true)
    const msg = await login(username.trim(), password)
    setLoading(false)
    if (msg) setError(msg)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-900 to-brand-600 p-4">
      <div className="w-full max-w-md space-y-4">
        {!isConfigured && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="mb-1 flex items-center gap-2 font-semibold">
              <TriangleAlert size={16} /> Konfigurasi Supabase belum diisi
            </p>
            <p>
              Salin <code className="rounded bg-amber-100 px-1">.env.example</code> menjadi{' '}
              <code className="rounded bg-amber-100 px-1">.env</code>, isi{' '}
              <code className="rounded bg-amber-100 px-1">VITE_SUPABASE_URL</code> dan{' '}
              <code className="rounded bg-amber-100 px-1">VITE_SUPABASE_ANON_KEY</code>, lalu jalankan ulang{' '}
              <code className="rounded bg-amber-100 px-1">npm run dev</code>. Di Vercel, isi keduanya pada
              Environment Variables lalu redeploy.
            </p>
          </div>
        )}

        <form onSubmit={submit} className="card space-y-4 p-6">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <Bus size={28} />
            </div>
            <h1 className="text-xl font-bold text-slate-800">Admin UP Trandar</h1>
            <p className="text-sm text-slate-500">Sistem Manajemen Armada Bus Sekolah — Dishub Kota Denpasar</p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Username</label>
            <input
              type="text"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <ErrorBox message={error || notice} />

          <button type="submit" className="btn btn-primary w-full py-2.5" disabled={loading || !isConfigured}>
            <KeyRound size={16} /> {loading ? 'Memeriksa...' : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  )
}
