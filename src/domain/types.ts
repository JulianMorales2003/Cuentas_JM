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
  category: string
  amount: number
}

/** Retiro o dinero recibido en efectivo (negativo = ajuste) */
export interface CashIn {
  id: string
  date: IsoDate
  person: Person
  amount: number
}

/** Positivo = ingreso, negativo = retiro */
export interface BankMovement {
  id: string
  date: IsoDate
  amount: number
  concept: string
}

/** Negativo = préstamo entregado, positivo = abono recibido */
export interface Loan {
  id: string
  date: IsoDate
  name: string
  amount: number
}

/** Concepto creado por el usuario, además de los de config/categories.ts */
export interface CustomCategory {
  scope: Scope
  method: Method
  name: string
}

export interface AppData {
  version: 1
  expenses: Expense[]
  cashIns: CashIn[]
  bank: BankMovement[]
  loans: Loan[]
  categories?: CustomCategory[]
}

export const emptyData: AppData = { version: 1, expenses: [], cashIns: [], bank: [], loans: [] }
