import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'

/**
 * Pratinjau + cetak. Dirender di #print-root (saudara #root) sehingga saat window.print()
 * seluruh aplikasi (sidebar, header, tombol) disembunyikan oleh CSS dan hanya lembar kertas yang tercetak.
 */
export default function PrintView({ title, onClose, canPrint = true, children }) {
  const target = document.getElementById('print-root')
  return createPortal(
    <div className="print-overlay fixed inset-0 z-[70] overflow-y-auto bg-slate-600/80 p-4">
      <div className="no-print mx-auto mb-3 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 rounded-lg bg-white p-3 shadow">
        <span className="font-semibold text-slate-800">{title}</span>
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={!canPrint} onClick={() => window.print()}>
            <Printer size={14} /> {canPrint ? 'Print / Simpan PDF' : 'Memuat gambar...'}
          </button>
          <button className="btn btn-outline" onClick={onClose}>
            <X size={14} /> Tutup
          </button>
        </div>
      </div>
      <div className="print-paper mx-auto max-w-[210mm] bg-white p-[10mm] text-black shadow">{children}</div>
    </div>,
    target
  )
}
