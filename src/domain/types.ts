export const PEOPLE = ['WILO', 'INGRID'] as const
export type Person = (typeof PEOPLE)[number]

export const METHODS = ['efectivo', 'debito', 'credito'] as const
export type Method = (typeof METHODS)[number]

export type Scope = 'casa' | 'personal'

/** Fecha en formato AAAA-MM-DD */
export type IsoDate = string

export interface Expense {
  id: string
  date: IsoDate
  person: Person
  scope: Scope
  method: Method
  cardLast4?: string
  category: string
  amount: number
  note?: string
  formula?: string
  warning?: string
  source?: 'excel' | 'manual'
  cellRef?: string
}

/** Retiro o dinero recibido en efectivo (negativo = ajuste) */
export interface CashIn {
  id: string
  date: IsoDate
  person: Person
  amount: number
  note?: string
  label?: string
  source?: 'excel' | 'manual'
}

/** Movimiento de ahorros (Cuenta Caja Social - Juli 2026 y 2027) */
export interface SavingsMovement {
  id: string
  accountName: string
  date: IsoDate | null
  monthLabel?: string
  income: number
  withdrawal: number
  balance: number | null
  concept: string
  note?: string
  sourceRow?: number
}

/** Negativo = préstamo entregado, positivo = abono recibido */
export interface Loan {
  id: string
  groupName: string
  date: IsoDate | null
  amount: number
  concept: string
  note?: string
  warning?: string
}

/** Concepto creado por el usuario, además de los de config/categories.ts */
export interface CustomCategory {
  id: string
  scope: Scope
  name: string
  icon: string
}

/** Saldos arrastrados a 2027, Arriendo 2026 y referencias preservadas */
export interface Carryover {
  id: string
  year: number
  section: string
  label: string
  amount: number | null
  note?: string
  formula?: string
  warning?: string
  metadata?: Record<string, unknown> | null
}

export interface AppData {
  version: 2
  expenses: Expense[]
  cashIns: CashIn[]
  savings: SavingsMovement[]
  loans: Loan[]
  categories: CustomCategory[]
  carryovers: Carryover[]
}

export const emptyData: AppData = {
  version: 2,
  expenses: [],
  cashIns: [],
  savings: [],
  loans: [],
  categories: [],
  carryovers: [],
}
