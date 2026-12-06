import { RAMP_CATEGORIES } from '../lib/rampSpec.js'
import { formatDateOnly } from '../lib/format.js'

const COORDINATOR = 'Anak Agung Ngurah Agung Jamiadmika, SE'

function categoryResult(cat, data) {
  const saved = data?.[cat.key]
  if (saved?.status) return saved.status
  const values = cat.items.map((n) => saved?.items?.[n])
  if (values.some((v) => v === 'RUSAK')) return cat.fail
  return values.every((v) => v === 'BAIK') ? cat.pass : '-'
}

function Info({ label, value }) {
  return (
    <div className="flex gap-1 text-[11px] leading-5">
      <span className="w-40 shrink-0 font-semibold">{label}</span>
      <span>: {value ?? '-'}</span>
    </div>
  )
}

export default function RampCheckSheet({ row, bus, onSignatureReady }) {
  const data = row.checklist_data
  const roadworthy = row.is_roadworthy

  return (
    <div className="text-black">
      <h1 className="text-center text-base font-bold tracking-wide">FORM RAMP CHECK BUS SEKOLAH KOTA DENPASAR</h1>

      <div className="mt-3 grid grid-cols-2 gap-x-6 border border-black p-2">
        <div>
          <Info label="TANGGAL PEMERIKSAAN" value={formatDateOnly(row.inspection_date)} />
          <Info label="NOMOR KENDARAAN" value={bus?.plate_number} />
          <Info label="KODE TRAYEK/NOMOR BUS" value={bus?.hull_number} />
          <Info label="NOMOR LAPORAN" value={row.report_number} />
        </div>
        <div>
          <Info label="KILOMETER AWAL" value={row.km_start != null ? `${row.km_start} km` : null} />
          <Info label="KILOMETER AKHIR" value={row.km_end != null ? `${row.km_end} km` : null} />
          <Info label="KILOMETER TEMPUH" value={row.km_distance != null ? `${row.km_distance} km` : null} />
          <Info label="BAHAN BAKAR" value={row.fuel_type || 'Dexlite'} />
        </div>
      </div>

      {!data ? (
        <p className="mt-3 border border-black p-3 text-center text-xs">Data checklist tidak tersedia.</p>
      ) : (
        <div className="mt-2 gap-2 [column-count:3]">
          {RAMP_CATEGORIES.map((cat, idx) => {
            const result = categoryResult(cat, data)
            const failed = result === cat.fail
            return (
              <div key={cat.key} className="avoid-break mb-2 break-inside-avoid border border-black">
                <div className="flex items-start justify-between gap-1 border-b border-black bg-slate-100 px-1.5 py-1 text-[9px] font-bold leading-tight">
                  <span>
                    {idx + 1}. {cat.title}
                  </span>
                  <span className={failed ? 'underline' : ''}>{result}</span>
                </div>
                <ul className="px-1.5 py-1">
                  {cat.items.map((name) => {
                    const v = data?.[cat.key]?.items?.[name]
                    return (
                      <li key={name} className="flex items-start justify-between gap-1 text-[9px] leading-[13px]">
                        <span>{name}</span>
                        <span className="w-3 shrink-0 text-center font-bold">
                          {v === 'BAIK' ? '✓' : v === 'RUSAK' ? 'X' : ''}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      )}

      <div className="avoid-break mt-1 grid grid-cols-[1fr_2fr] gap-2">
        <div className="border border-black p-2 text-[11px]">
          <p className="font-semibold">Air Mineral</p>
          <p className="mt-1 text-base font-bold">{row.mineral_water_count ?? 0} Buah</p>
          <p className="mt-2 font-semibold">Status Kendaraan</p>
          <p className="font-bold">{roadworthy ? 'LAYAK JALAN' : 'TIDAK LAYAK JALAN'}</p>
        </div>
        <div className="min-h-20 border border-black p-2 text-[11px]">
          <p className="font-semibold">CATATAN</p>
          <p className="mt-1 whitespace-pre-line">{row.notes || ''}</p>
        </div>
      </div>

      <div className="avoid-break mt-4 grid grid-cols-2 text-center text-[11px]">
        <div>
          <p>Mengetahui</p>
          <p className="font-semibold">KOORDINATOR BSD</p>
          <div className="h-24" />
          <p className="font-semibold">( {row.coordinator_name || COORDINATOR} )</p>
        </div>
        <div>
          <p>&nbsp;</p>
          <p className="font-semibold">PENGAWAS LAPANGAN</p>
          <div className="flex h-24 items-center justify-center">
            {row.inspector_signature_url && (
              <img
                src={row.inspector_signature_url}
                alt="Tanda tangan pengawas"
                className="max-h-24 max-w-full object-contain"
                onLoad={onSignatureReady}
                onError={onSignatureReady}
              />
            )}
          </div>
          <p className="font-semibold">( {row.inspector_name || '-'} )</p>
        </div>
      </div>
    </div>
  )
}
