import { emptyData, type AppData, type Method, type Person, type Scope } from '../../domain/types.ts'
import { daysInMonth, isoDate } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'

export type Cell = string | number | boolean | Date | null | undefined
export interface Sheet {
  sheet: string
  data: Cell[][]
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const HOUSE_COLUMN = 6 // columna G
const DAY_COLUMNS = 31

const normalize = (v: Cell) =>
  typeof v === 'string' ? v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase() : ''

const ALIASES: Record<string, string> = {
  carnes: 'Carne',
  vigilancia: 'Vigilancia / Administración',
  administracion: 'Vigilancia / Administración',
  'telefono e internet': 'Teléfono',
  telefono: 'Teléfono',
  'moto / celular': 'Moto',
}

const categoryName = (label: string) => ALIASES[normalize(label)] ?? label.trim()

const round = (n: number) => Math.round(n * 100) / 100

interface Carry {
  balance: number
}

/** Lee el bloque de un mes para una persona (etiquetas en `labelColumn`, días a la derecha). */
function readBlock(rows: Cell[][], labelColumn: number, person: Person, year: number, month: number, carry: Carry, out: AppData) {
  let scope: Scope = 'casa'
  let method: Method = 'efectivo'
  const lastDay = daysInMonth(year, month)
  const spentByDay = new Array<number>(DAY_COLUMNS).fill(0)
  const date = (offset: number) => isoDate(year, month, Math.min(offset + 1, lastDay))
  const values = (row: Cell[]) =>
    Array.from({ length: DAY_COLUMNS }, (_, i) => row[labelColumn + 1 + i]).map((v) => (typeof v === 'number' ? v : null))

  for (const row of rows) {
    const label = String(row[labelColumn] ?? row[HOUSE_COLUMN] ?? '').trim()
    const key = normalize(label)
    if (!key) continue
    if (key.startsWith('retiro o')) {
      // En el Excel cada día arrastra el saldo anterior: solo el excedente es dinero nuevo.
      values(row).forEach((value, i) => {
        if (value !== null) {
          const added = round(value - carry.balance)
          if (added) out.cashIns.push({ id: newId(), date: date(i), person, amount: added })
          carry.balance = value
        }
        carry.balance = round(carry.balance - spentByDay[i])
      })
      return
    }
    if (key === 'gastos personales') { scope = 'personal'; method = 'efectivo'; continue }
    if (key.startsWith('total')) {
      if (key === 'total tarjeta debito') method = 'credito'
      continue
    }
    if (key === 'efectivo') { method = 'efectivo'; continue }
    if (key.startsWith('tarjeta debito')) { method = 'debito'; continue }
    if (key.startsWith('tarjeta cred')) { method = 'credito'; continue }
    if (key === 'concepto' || key === 'saldo' || key === 'casa' || key.startsWith('pago ')) continue

    values(row).forEach((amount, i) => {
      if (!amount) return
      if (method === 'efectivo') spentByDay[i] += amount
      out.expenses.push({ id: newId(), date: date(i), person, scope, method, category: categoryName(label), amount })
    })
  }
}

function readYear(sheet: Sheet, year: number, carry: Record<Person, Carry>, out: AppData) {
  const rows = sheet.data
  const starts = rows.flatMap((r, i) => (normalize(r[HOUSE_COLUMN]) === 'casa' ? [i] : []))
  starts.forEach((start, n) => {
    const month = MONTHS.indexOf(normalize(rows[start][1])) + 1
    const header = rows[start + 1] ?? []
    if (!month || normalize(header[HOUSE_COLUMN]) !== 'concepto') return
    const second = header.findIndex((v, i) => i > HOUSE_COLUMN && normalize(v) === 'concepto')
    const block = rows.slice(start + 2, starts[n + 1] ?? rows.length)
    readBlock(block, HOUSE_COLUMN, 'WILO', year, month, carry.WILO, out)
    if (second > 0) readBlock(block, second, 'INGRID', year, month, carry.INGRID, out)
  })
}

const dateFromCell = (v: Date) => isoDate(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate())

/** Hoja "Juli AAAA": extracto de la cuenta (B fecha, C ingreso, D retiro, E saldo, F objeto). */
function readBank(sheet: Sheet, year: number, state: { balance: number | null }, out: AppData) {
  let lastDate = isoDate(year, 1, 1)
  let opened = false
  for (const row of sheet.data) {
    const [, rawDate, income, withdrawal, balance, concept] = row
    if (rawDate instanceof Date) lastDate = dateFromCell(rawDate)
    if (typeof balance !== 'number') continue
    const moved = (typeof income === 'number' ? income : 0) + (typeof withdrawal === 'number' ? withdrawal : 0)
    if (!opened) {
      opened = true
      const difference = round(balance - moved - (state.balance ?? 0))
      if (difference) {
        const label = state.balance === null ? 'Saldo inicial' : `Ajuste de saldo ${year}`
        out.bank.push({ id: newId(), date: lastDate, amount: difference, concept: label })
      }
      state.balance = round(balance - moved)
    }
    const continues = Math.abs(balance - (state.balance! + moved)) < 1
    if (!moved || (!continues && !(rawDate instanceof Date))) continue
    out.bank.push({ id: newId(), date: lastDate, amount: round(balance - state.balance!), concept: String(concept ?? '').trim() })
    state.balance = balance
  }

  const header = sheet.data.flatMap((r) => r).find((v) => normalize(v).startsWith('prestamos '))
  if (!header) return
  const name = String(header).trim().split(/\s+/).slice(1).join(' ')
  const titleRow = sheet.data.findIndex((r) => r.includes(header))
  const column = sheet.data[titleRow].indexOf(header)
  for (const row of sheet.data.slice(titleRow + 1)) {
    const when = row[column]
    const amount = row[column + 1]
    if (when instanceof Date && typeof amount === 'number') {
      out.loans.push({ id: newId(), date: dateFromCell(when), name, amount })
    }
  }
}

export function importSheets(sheets: Sheet[]): AppData {
  const out: AppData = structuredClone(emptyData)
  const ordered = (pattern: RegExp) =>
    sheets
      .flatMap((s) => {
        const match = s.sheet.trim().match(pattern)
        return match ? [{ sheet: s, year: Number(match[1]) }] : []
      })
      .sort((a, b) => a.year - b.year)

  const carry = { WILO: { balance: 0 }, INGRID: { balance: 0 } }
  for (const { sheet, year } of ordered(/^(\d{4})$/)) readYear(sheet, year, carry, out)
  const bank = { balance: null as number | null }
  for (const { sheet, year } of ordered(/^juli (\d{4})$/i)) readBank(sheet, year, bank, out)
  return out
}
