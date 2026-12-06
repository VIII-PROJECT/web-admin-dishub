import { useCallback, useEffect, useMemo, useState } from 'react'
import { Camera, Check, RefreshCw, X } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { formatDateTime, rupiah } from '../lib/format.js'
import StatusBadge from '../components/StatusBadge.jsx'
import Modal from '../components/Modal.jsx'
import ImageModal from '../components/ImageModal.jsx'
import Spinner from '../components/Spinner.jsx'
import ErrorBox from '../components/ErrorBox.jsx'

const FILTERS = ['Semua', 'Menunggu Persetujuan', 'Disetujui Semua', 'Disetujui Sebagian', 'Ditolak', 'Selesai Diperbaiki']

export default function WorkshopApprovals() {
  const [proposals, setProposals] = useState([])
  const [items, setItems] = useState([])
  const [buses, setBuses] = useState({})
  const [users, setUsers] = useState({})
  const [reports, setReports] = useState({})
  const [filter, setFilter] = useState('Menunggu Persetujuan')
  const [detailId, setDetailId] = useState(null)
  const [proof, setProof] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setError('')
    setLoading(true)
    try {
      const [p, it, b, u, r] = await Promise.all([
        supabase.from('workshop_proposals').select('*').order('id', { ascending: false }).limit(300),
        supabase.from('workshop_proposal_items').select('*').order('id', { ascending: true }),
        supabase.from('buses').select('id, plate_number, hull_number'),
        supabase.from('users').select('id, name'),
        supabase.from('damage_reports').select('id, title'),
      ])
      for (const res of [p, it, b, u, r]) if (res.error) throw res.error
      setProposals(p.data || [])
      setItems(it.data || [])
      setBuses(Object.fromEntries((b.data || []).map((x) => [x.id, x])))
      setUsers(Object.fromEntries((u.data || []).map((x) => [x.id, x.name])))
      setReports(Object.fromEntries((r.data || []).map((x) => [x.id, x.title])))
    } catch (e) {
      setError(e.message || 'Gagal memuat pengajuan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const itemsByProposal = useMemo(() => {
    const map = {}
    for (const i of items) (map[i.proposal_id] ||= []).push(i)
    return map
  }, [items])

  const visible = proposals.filter((p) => filter === 'Semua' || p.approval_status === filter)
  const detail = proposals.find((p) => p.id === detailId)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold text-slate-800">Persetujuan Perbaikan Bengkel</h1>
        <button className="btn btn-outline" onClick={load}>
          <RefreshCw size={14} /> Muat ulang
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'}`}>
            {f}
            {f !== 'Semua' && (
              <span className="rounded-full bg-black/10 px-1.5 text-xs">
                {proposals.filter((p) => p.approval_status === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <ErrorBox message={error} />

      {loading ? (
        <Spinner />
      ) : visible.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">Tidak ada pengajuan untuk filter ini.</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((p) => {
            const list = itemsByProposal[p.id] || []
            const bus = buses[p.bus_id]
            return (
              <div key={p.id} className="card space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Pengajuan #{p.id} • {bus?.plate_number || `Bus #${p.bus_id}`}
                    </p>
                    <p className="text-xs text-slate-500">
                      {users[p.workshop_user_id] || 'Bengkel'} • {formatDateTime(p.created_at || p.proposal_date)}
                    </p>
                  </div>
                  <StatusBadge value={p.approval_status} />
                </div>

                {p.damage_report_id && (
                  <p className="text-xs text-slate-500">
                    Terkait laporan #{p.damage_report_id}: {reports[p.damage_report_id] || '-'}
                  </p>
                )}

                <ul className="space-y-1 text-sm text-slate-600">
                  {list.slice(0, 3).map((i) => (
                    <li key={i.id} className="flex justify-between gap-2">
                      <span className="truncate">• {i.damage_component}</span>
                      <span className="shrink-0">{rupiah(i.estimated_cost)}</span>
                    </li>
                  ))}
                  {list.length > 3 && <li className="text-xs text-slate-400">+ {list.length - 3} item lainnya</li>}
                </ul>

                <div className="flex items-end justify-between border-t border-slate-100 pt-3">
                  <div className="text-sm">
                    <p className="text-slate-500">
                      Estimasi: <span className="font-semibold text-slate-800">{rupiah(p.total_estimated_cost)}</span>
                    </p>
                    {['Disetujui Semua', 'Disetujui Sebagian', 'Selesai Diperbaiki'].includes(p.approval_status) && (
                      <p className="text-slate-500">
                        Disetujui:{' '}
                        <span className="font-semibold text-emerald-700">{rupiah(p.total_approved_cost)}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {p.approval_status === 'Selesai Diperbaiki' && p.completion_photo_url && (
                      <button
                        className="btn btn-outline"
                        onClick={() => setProof({ src: p.completion_photo_url, title: `Bukti pengerjaan pengajuan #${p.id}` })}
                      >
                        <Camera size={14} /> Lihat Foto Bukti Pengerjaan
                      </button>
                    )}
                    <button className="btn btn-primary" onClick={() => setDetailId(p.id)}>
                      Buka Detail
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {detail && (
        <ProposalDetail
          key={detail.id}
          proposal={detail}
          items={itemsByProposal[detail.id] || []}
          bus={buses[detail.bus_id]}
          workshopName={users[detail.workshop_user_id]}
          reportTitle={reports[detail.damage_report_id]}
          onClose={() => setDetailId(null)}
          onSaved={() => {
            setDetailId(null)
            load()
          }}
          onShowProof={(src, title) => setProof({ src, title })}
        />
      )}

      {proof && <ImageModal src={proof.src} title={proof.title} onClose={() => setProof(null)} />}
    </div>
  )
}

function ProposalDetail({ proposal, items, bus, workshopName, reportTitle, onClose, onSaved, onShowProof }) {
  const readOnly = proposal.approval_status === 'Selesai Diperbaiki'

  // keputusan per item: 'Disetujui' | 'Ditolak' | null (belum diputuskan)
  const [decisions, setDecisions] = useState(() =>
    Object.fromEntries(items.map((i) => [i.id, i.item_status === 'Menunggu' ? null : i.item_status]))
  )
  const [notes, setNotes] = useState(proposal.admin_notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const approvedCost = items
    .filter((i) => decisions[i.id] === 'Disetujui')
    .reduce((sum, i) => sum + (Number(i.estimated_cost) || 0), 0)
  const approvedCount = items.filter((i) => decisions[i.id] === 'Disetujui').length
  const undecided = items.filter((i) => !decisions[i.id]).length

  const resultStatus =
    approvedCount === items.length ? 'Disetujui Semua' : approvedCount === 0 ? 'Ditolak' : 'Disetujui Sebagian'

  function setAll(value) {
    setDecisions(Object.fromEntries(items.map((i) => [i.id, value])))
  }

  async function save() {
    setError('')
    if (items.length === 0) return setError('Pengajuan ini tidak memiliki item.')
    if (undecided > 0) return setError(`Masih ada ${undecided} item yang belum diputuskan.`)
    if (resultStatus === 'Ditolak' && !notes.trim()) {
      return setError('Isi catatan sebagai alasan penolakan (akan terlihat oleh bengkel).')
    }

    setSaving(true)
    try {
      // 1) Proposal dulu, dengan pengaman agar tidak menimpa pengajuan yang sudah selesai.
      const { data: updated, error: pErr } = await supabase
        .from('workshop_proposals')
        .update({
          total_approved_cost: approvedCost,
          approval_status: resultStatus,
          admin_notes: notes.trim() || null,
        })
        .eq('id', proposal.id)
        .neq('approval_status', 'Selesai Diperbaiki')
        .select('id')
      if (pErr) throw pErr
      if (!updated || updated.length === 0) {
        throw new Error('Pengajuan sudah diselesaikan bengkel dan tidak bisa diubah lagi. Muat ulang halaman.')
      }

      // 2) Status tiap item
      const results = await Promise.all(
        items.map((i) =>
          supabase.from('workshop_proposal_items').update({ item_status: decisions[i.id] }).eq('id', i.id)
        )
      )
      const failed = results.find((r) => r.error)
      if (failed) {
        throw new Error(`Status pengajuan tersimpan, tetapi sebagian item gagal: ${failed.error.message}. Tekan Simpan lagi.`)
      }
      onSaved()
    } catch (e) {
      setError(e.message || 'Gagal menyimpan keputusan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Detail Pengajuan #${proposal.id}`} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <p>
            <span className="text-slate-500">Bus:</span>{' '}
            <b>{bus ? `${bus.plate_number} (${bus.hull_number})` : `#${proposal.bus_id}`}</b>
          </p>
          <p>
            <span className="text-slate-500">Bengkel:</span> <b>{workshopName || '-'}</b>
          </p>
          <p>
            <span className="text-slate-500">Diajukan:</span> {formatDateTime(proposal.created_at || proposal.proposal_date)}
          </p>
          <p>
            <span className="text-slate-500">Status:</span> <StatusBadge value={proposal.approval_status} />
          </p>
          {proposal.damage_report_id && (
            <p className="sm:col-span-2">
              <span className="text-slate-500">Laporan terkait:</span> #{proposal.damage_report_id} — {reportTitle || '-'}
            </p>
          )}
          {readOnly && (
            <p className="sm:col-span-2">
              <span className="text-slate-500">Selesai pada:</span> {formatDateTime(proposal.completed_at)}
            </p>
          )}
        </div>

        {readOnly && proposal.completion_photo_url && (
          <button
            className="btn btn-outline"
            onClick={() => onShowProof(proposal.completion_photo_url, `Bukti pengerjaan pengajuan #${proposal.id}`)}
          >
            <Camera size={14} /> Lihat Foto Bukti Pengerjaan
          </button>
        )}

        {!readOnly && items.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-outline" onClick={() => setAll('Disetujui')}>
              <Check size={14} /> Setujui Semua
            </button>
            <button className="btn btn-outline" onClick={() => setAll('Ditolak')}>
              <X size={14} /> Tolak Semua
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Komponen</th>
                <th className="px-3 py-2">Tindakan</th>
                <th className="px-3 py-2 text-right">Estimasi</th>
                <th className="px-3 py-2">Keputusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-500">
                    Tidak ada item.
                  </td>
                </tr>
              )}
              {items.map((i) => (
                <tr key={i.id} className="align-top">
                  <td className="px-3 py-2 font-medium text-slate-800">{i.damage_component}</td>
                  <td className="px-3 py-2 text-slate-600">{i.repair_action || '-'}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">{rupiah(i.estimated_cost)}</td>
                  <td className="px-3 py-2">
                    {readOnly ? (
                      <StatusBadge value={i.item_status} />
                    ) : (
                      <div className="flex gap-1">
                        <button
                          onClick={() => setDecisions((d) => ({ ...d, [i.id]: 'Disetujui' }))}
                          className={`btn ${decisions[i.id] === 'Disetujui' ? 'btn-green' : 'btn-outline'}`}
                        >
                          <Check size={14} /> Setujui
                        </button>
                        <button
                          onClick={() => setDecisions((d) => ({ ...d, [i.id]: 'Ditolak' }))}
                          className={`btn ${decisions[i.id] === 'Ditolak' ? 'btn-red' : 'btn-outline'}`}
                        >
                          <X size={14} /> Tolak
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Catatan Instruksi Admin</label>
            <textarea
              className="input min-h-24"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={readOnly}
              placeholder="Instruksi untuk bengkel / alasan penolakan"
            />
          </div>
          <div className="rounded-lg bg-slate-50 p-4 text-sm">
            <p className="flex justify-between">
              <span className="text-slate-500">Total Estimasi</span>
              <b>{rupiah(proposal.total_estimated_cost)}</b>
            </p>
            <p className="mt-1 flex justify-between">
              <span className="text-slate-500">Total Disetujui</span>
              <b className="text-emerald-700">{rupiah(readOnly ? proposal.total_approved_cost : approvedCost)}</b>
            </p>
            {!readOnly && (
              <p className="mt-2 flex items-center justify-between">
                <span className="text-slate-500">Hasil keputusan</span>
                {undecided > 0 ? (
                  <span className="text-xs text-slate-400">{undecided} item belum diputuskan</span>
                ) : (
                  <StatusBadge value={resultStatus} />
                )}
              </p>
            )}
          </div>
        </div>

        <ErrorBox message={error} />

        <div className="flex justify-end gap-2">
          <button className="btn btn-outline" onClick={onClose}>
            {readOnly ? 'Tutup' : 'Batal'}
          </button>
          {!readOnly && (
            <button className="btn btn-primary" onClick={save} disabled={saving || items.length === 0}>
              {saving ? 'Menyimpan...' : 'Simpan Keputusan'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
