import { PEOPLE, type AppData, type Expense, type Person, type Scope } from './types.ts'

export const sum = (items: { amount: number }[]) => items.reduce((total, i) => total + i.amount, 0)

export const inMonth = <T extends { date: string }>(items: T[], month: string) =>
  items.filter((i) => i.date.startsWith(month))

export interface SummaryRow {
  category: string
  values: Record<Person, number>
  total: number
}

/** Tabla CONCEPTO | WILO | INGRID | TOTAL del Excel */
export function summarize(expenses: Expense[], scope: Scope): SummaryRow[] {
  const rows = new Map<string, SummaryRow>()
  for (const e of expenses) {
    if (e.scope !== scope) continue
    const row = rows.get(e.category) ?? { category: e.category, values: { WILO: 0, INGRID: 0 }, total: 0 }
    row.values[e.person] += e.amount
    row.total += e.amount
    rows.set(e.category, row)
  }
  return [...rows.values()].sort((a, b) => b.total - a.total)
}

/** Reparto 50/50 de la casa: cuánto debe dar quien pagó menos */
export function settlement(expenses: Expense[]) {
  const house = expenses.filter((e) => e.scope === 'casa')
  const paid = Object.fromEntries(PEOPLE.map((p) => [p, sum(house.filter((e) => e.person === p))])) as Record<Person, number>
  const half = (paid.WILO + paid.INGRID) / 2
  const difference = Math.abs(paid.WILO - half)
  const debtor: Person | null = difference < 1 ? null : paid.WILO < half ? 'WILO' : 'INGRID'
  return { paid, half, difference, debtor }
}

/** Efectivo de una persona en el mes: saldo anterior + entradas - gastos en efectivo */
export function cashBalance(data: AppData, person: Person, month: string) {
  const cash = data.expenses.filter((e) => e.person === person && e.method === 'efectivo')
  const entries = data.cashIns.filter((c) => c.person === person)
  const before = (i: { date: string }) => i.date.slice(0, 7) < month
  const previous = sum(entries.filter(before)) - sum(cash.filter(before))
  const received = sum(inMonth(entries, month))
  const spent = sum(inMonth(cash, month))
  return { previous, received, spent, balance: previous + received - spent }
}

export const byDate = <T extends { date: string }>(a: T, b: T) => a.date.localeCompare(b.date)
