import { createContext, useContext, useState } from 'react'
import { supabase } from './supabase.js'

const KEY = 'admin_session'
const AuthContext = createContext(null)

function readSession() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    return s && s.role === 'admin_up_trandar' ? s : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession)

  /** Mengembalikan pesan error (string) atau null bila sukses. */
  async function login(username, password) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, username, role')
      .eq('username', username)
      .eq('password', password)
      .maybeSingle()

    if (error) return `Gagal terhubung: ${error.message}`
    if (!data) return 'Username atau password salah'
    if (data.role !== 'admin_up_trandar') return 'Akun ini bukan Admin UP Trandar.'

    localStorage.setItem(KEY, JSON.stringify(data))
    setUser(data)
    return null
  }

  function logout() {
    localStorage.removeItem(KEY)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
