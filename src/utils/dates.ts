const pad = (n: number) => String(n).padStart(2, '0')

export const isoDate = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`

export const todayIso = () => {
  const d = new Date()
  return isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

export const currentMonth = () => todayIso().slice(0, 7)

export const daysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate()

export const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  const label = new Date(y, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export const shiftMonth = (month: string, delta: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}
