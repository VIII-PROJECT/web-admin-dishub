const TZ = 'Asia/Makassar' // WITA

export const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    Number(n) || 0
  )

export const formatDateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ }).format(
        new Date(iso)
      )
    : '-'

export const formatDate = (iso) =>
  iso ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: TZ }).format(new Date(iso)) : '-'

/** Awal bulan ini (00:00 WITA) sebagai ISO dengan offset, untuk filter created_at. */
export function startOfMonthWita() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit' })
    .formatToParts(new Date())
    .reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {})
  return `${parts.year}-${parts.month}-01T00:00:00+08:00`
}

export const mapsUrl = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`

/** Tanggal hari ini (WITA) format YYYY-MM-DD. */
export const todayWita = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())

/** Untuk kolom DATE (YYYY-MM-DD) tanpa pergeseran zona waktu. */
export const formatDateOnly = (d, style = 'long') =>
  d ? new Intl.DateTimeFormat('id-ID', { dateStyle: style, timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`)) : '-'

const pad = (n) => String(n).padStart(2, '0')
const shiftDate = (d, n) => {
  const [y, m, dd] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, dd + n)).toISOString().slice(0, 10)
}

/** Rentang [awal, akhir) dalam WITA untuk filter created_at. */
export function periodRange(mode, { date, month, year }) {
  const T = 'T00:00:00+08:00'
  if (mode === 'harian') return [`${date}${T}`, `${shiftDate(date, 1)}${T}`]
  if (mode === 'bulanan') {
    const [y, m] = month.split('-').map(Number)
    const ny = m === 12 ? y + 1 : y
    const nm = m === 12 ? 1 : m + 1
    return [`${y}-${pad(m)}-01${T}`, `${ny}-${pad(nm)}-01${T}`]
  }
  const y = Number(year)
  return [`${y}-01-01${T}`, `${y + 1}-01-01${T}`]
}

export function periodLabel(mode, { date, month, year }) {
  if (mode === 'harian') return formatDateOnly(date)
  if (mode === 'bulanan') {
    const [y, m] = month.split('-').map(Number)
    return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      new Date(Date.UTC(y, m - 1, 1))
    )
  }
  return `Tahun ${year}`
}
