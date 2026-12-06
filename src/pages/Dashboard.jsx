import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Banknote, Bell, Bus, CheckCheck, RefreshCw, TriangleAlert, Wrench } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { formatDateTime, rupiah, startOfMonthWita } from '../lib/format.js'
import Spinner from '../components/Spinner.jsx'
import ErrorBox from '../components/ErrorBox.jsx'

const ALERT_STYLE = {
  KERUSAKAN: { label: 'Kerusakan', cls: 'bg-red-100 text-red-800', to: '/damage-reports' },
  P2H_TIDAK_LAYAK: { label: 'P2H Tidak Layak', cls: 'bg-orange-100 text-orange-800', to: '/ramp-check' },
  PENGAJUAN_BENGKEL: { label: 'Pengajuan Bengkel', cls: 'bg-blue-100 text-blue-800', to: '/workshop-approvals' },
  PERBAIKAN_SELESAI: { label: 'Perbaikan Selesai', cls: 'bg-emerald-100 text-emerald-800', to: '/workshop-approvals' },
}

function StatCard({ icon: Icon, label, value, tone, to }) {
  const body = (
    <div className="card flex items-center gap-4 p-5 transition hover:shadow-md">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={24} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  )
  return to ? <Link to={to}>{body}</Link> : body
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [notifs, setNotifs] = useState([])
  const [buses, setBuses] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    try {
      const count = (q) => q.then(({ count, error }) => { if (error) throw error; return count ?? 0 })

      const [activeBus, openDamage, waitingProposals, fuel, notif, busList] = await Promise.all([
        count(supabase.from('buses').select('id', { count: 'exact', head: true }).eq('status', 'Aktif')),
        count(
          supabase.from('damage_reports').select('id', { count: 'exact', head: true }).eq('status', 'Menunggu Tindakan')
        ),
        count(
          supabase
            .from('workshop_proposals')
            .select('id', { count: 'exact', head: true })
            .eq('approval_status', 'Menunggu Persetujuan')
        ),
        supabase.from('odometer_fuel_logs').select('fuel_cost').gte('created_at', startOfMonthWita()),
        supabase
          .from('notifications')
          .select('*')
          .eq('is_read', false)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('buses').select('id, plate_number, hull_number'),
      ])
      if (fuel.error) throw fuel.error
      if (notif.error) throw notif.error
      if (busList.error) throw busList.error

      setStats({
        activeBus,
        openDamage,
        waitingProposals,
        fuelTotal: (fuel.data || []).reduce((sum, r) => sum + (Number(r.fuel_cost) || 0), 0),
      })
      setNotifs(notif.data || [])
      setBuses(Object.fromEntries((busList.data || []).map((b) => [b.id, b])))
    } catch (e) {
      setError(e.message || 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 30000) // refresh otomatis tiap 30 detik
    return () => clearInterval(t)
  }, [load])

  async function markRead(id) {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    if (error) return setError(error.message)
    setNotifs((list) => list.filter((n) => n.id !== id))
  }

  async function markAllRead() {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false)
    if (error) return setError(error.message)
    setNotifs([])
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-800">Dashboard Utama</h1>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={14} /> Muat ulang
        </button>
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Bus} label="Total Bus Aktif" value={stats?.activeBus ?? '-'} tone="bg-blue-100 text-blue-700" />
            <StatCard
              icon={TriangleAlert}
              label="Laporan Kerusakan Aktif"
              value={stats?.openDamage ?? '-'}
              tone="bg-red-100 text-red-700"
              to="/damage-reports"
            />
            <StatCard
              icon={Wrench}
              label="Pengajuan Bengkel Menunggu"
              value={stats?.waitingProposals ?? '-'}
              tone="bg-amber-100 text-amber-700"
              to="/workshop-approvals"
            />
            <StatCard
              icon={Banknote}
              label="Pengeluaran BBM Bulan Ini"
              value={rupiah(stats?.fuelTotal)}
              tone="bg-emerald-100 text-emerald-700"
            />
          </div>

          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3">
              <h2 className="flex items-center gap-2 font-semibold text-slate-800">
                <Bell size={18} /> Notifikasi Alert Terbaru
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">{notifs.length}</span>
              </h2>
              <button className="btn btn-outline" onClick={markAllRead} disabled={notifs.length === 0}>
                <CheckCheck size={14} /> Tandai Semua Dibaca
              </button>
            </div>

            {notifs.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Tidak ada notifikasi baru.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifs.map((n) => {
                  const style = ALERT_STYLE[n.alert_type] || { label: n.alert_type, cls: 'bg-slate-100 text-slate-700' }
                  const bus = buses[n.bus_id]
                  return (
                    <li key={n.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.cls}`}>
                            {style.label}
                          </span>
                          {bus && <span className="text-xs text-slate-500">{bus.plate_number}</span>}
                          <span className="text-xs text-slate-400">{formatDateTime(n.created_at)}</span>
                        </div>
                        <p className="break-words text-sm text-slate-700">{n.message}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        {style.to && (
                          <Link to={style.to} className="btn btn-outline">
                            Buka
                          </Link>
                        )}
                        <button className="btn btn-primary" onClick={() => markRead(n.id)}>
                          Tandai Sudah Dibaca
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
