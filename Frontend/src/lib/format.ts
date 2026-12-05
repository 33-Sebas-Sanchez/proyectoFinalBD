const numberFormatter = new Intl.NumberFormat('es-CO')

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value)
}

/**
 * Formatea una fecha ISO (`YYYY-MM-DD` o timestamp) en locale `es-CO` sin desfase de zona horaria.
 */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (isoDateOnly) {
    const [, year, month, day] = isoDateOnly
    return `${Number(day)}/${Number(month)}/${year}`
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('es-CO')
}

/**
 * Devuelve la fecha local actual en formato `YYYY-MM-DD`.
 */
export function todayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
