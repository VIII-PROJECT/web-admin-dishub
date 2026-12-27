import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'

export const AUTH_DOMAIN = '@dishub.local'

/** "admin" -> "admin@dishub.local". Input yang sudah memuat "@" dipakai apa adanya. */
export function toAuthEmail(input) {
  const v = String(input ?? '').trim().toLowerCase()
  return v.includes('@') ? v : `${v}${AUTH_DOMAIN}`
}

const PROFILE_COLUMNS = 'id, name, username, role, phone, sim_number, auth_user_id, is_active'

const MSG = {
  invalid: 'Username atau password salah.',
  network: 'Gagal terhubung ke server. Periksa koneksi internet Anda.',
  inactive: 'Akun Anda sudah dinonaktifkan. Hubungi Admin UP Trandar.',
  notAdmin: 'Akun ini tidak memiliki akses ke Web Admin.',
  tooMany: 'Terlalu banyak percobaan. Coba lagi beberapa saat lagi.',
  generic: 'Terjadi kesalahan. Coba lagi beberapa saat lagi.',
  profile: 'Gagal memuat profil akun. Coba lagi.',
}

const isNetworkError = (e) =>
  !!e &&
  (e.name === 'AuthRetryableFetchError' ||
    e.status === 0 ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(e.message || ''))

function authErrorMessage(error) {
  if (isNetworkError(error)) return MSG.network
  if (error.status === 429) return MSG.tooMany
  if (error.status === 400 || error.status === 401 || error.code === 'invalid_credentials') return MSG.invalid
  return MSG.generic
}

/** Ambil profil dari public.users lalu validasi akses. Mengembalikan { profile } atau { message }. */
async function loadAdminProfile(authUserId) {
  const { data, error } = await supabase
    .from('users')
    .select(PROFILE_COLUMNS) // sengaja TANPA kolom password
    .eq('auth_user_id', authUserId)
    .maybeSingle()

  if (error) return { message: isNetworkError(error) ? MSG.network : MSG.profile }
  if (!data || data.role !== 'admin_up_trandar') return { message: MSG.notAdmin }
  if (data.is_active !== true) return { message: MSG.inactive }
  return { profile: data }
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = belum diketahui
  const [profile, setProfile] = useState(null)
  const [resolvedFor, setResolvedFor] = useState(null) // id auth user yang profilnya sudah diperiksa
  const [notice, setNotice] = useState('')
  const loginBusy = useRef(false)

  // 1) Sesi: getSession + onAuthStateChange. Callback HANYA menyimpan state (tanpa await query).
  useEffect(() => {
    localStorage.removeItem('admin_session') // sisa sesi manual versi lama
    if (!supabase) {
      setSession(null)
      return
    }
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session ?? null)
    })
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next ?? null)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const sessionKnown = session !== undefined
  const userId = session?.user?.id ?? null

  // 2) Profil: diambil di luar callback auth, dipicu perubahan user id (mis. refresh halaman).
  useEffect(() => {
    if (!sessionKnown) return
    if (!userId) {
      setProfile(null)
      return
    }
    if (loginBusy.current || resolvedFor === userId) return // login() menangani sendiri / sudah selesai

    let cancelled = false
    loadAdminProfile(userId).then(async (res) => {
      if (cancelled) return
      if (res.profile) {
        setProfile(res.profile)
        setResolvedFor(userId)
      } else {
        setNotice(res.message)
        await supabase.auth.signOut()
      }
    })
    return () => {
      cancelled = true
    }
  }, [sessionKnown, userId, resolvedFor])

  /** Mengembalikan pesan error (string) atau null bila sukses. */
  async function login(username, password) {
    if (!supabase) return MSG.generic
    setNotice('')
    loginBusy.current = true
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: toAuthEmail(username),
        password,
      })
      if (error) return authErrorMessage(error)

      const res = await loadAdminProfile(data.user.id)
      if (!res.profile) {
        await supabase.auth.signOut()
        return res.message
      }
      setProfile(res.profile)
      setResolvedFor(data.user.id)
      return null
    } catch {
      return MSG.network
    } finally {
      loginBusy.current = false
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    setProfile(null)
    setResolvedFor(null)
  }

  const user = userId && profile?.auth_user_id === userId ? profile : null
  const loading = !sessionKnown || (userId !== null && resolvedFor !== userId)

  return (
    <AuthContext.Provider value={{ user, session, loading, login, logout, notice }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
