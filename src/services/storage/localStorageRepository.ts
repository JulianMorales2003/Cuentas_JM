import type { Method, Person } from '../../domain/types.ts'

const PREFS_KEY = 'cuentas-jm/prefs'
const BACKUP_DATE_KEY = 'cuentas-jm/ultimo-respaldo'
const DRAFT_KEY = 'cuentas-jm/borrador-gasto'

export interface UserPrefs {
  lastPerson: Person
  lastMethod: Method
  lastCardLast4: string
}

const DEFAULT_PREFS: UserPrefs = {
  lastPerson: 'WILO',
  lastMethod: 'efectivo',
  lastCardLast4: '2145',
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return DEFAULT_PREFS
    const parsed = JSON.parse(raw) as Partial<UserPrefs>
    return {
      lastPerson: parsed.lastPerson === 'INGRID' ? 'INGRID' : 'WILO',
      lastMethod:
        parsed.lastMethod === 'debito' || parsed.lastMethod === 'credito' || parsed.lastMethod === 'efectivo'
          ? parsed.lastMethod
          : 'efectivo',
      lastCardLast4: typeof parsed.lastCardLast4 === 'string' ? parsed.lastCardLast4 : '2145',
    }
  } catch {
    return DEFAULT_PREFS
  }
}

export function savePrefs(prefs: Partial<UserPrefs>): UserPrefs {
  const next = { ...loadPrefs(), ...prefs }
  localStorage.setItem(PREFS_KEY, JSON.stringify(next))
  return next
}

export interface ExpenseDraft {
  scope: 'casa' | 'personal'
  date: string
  rawAmount: string
  category: string
  note: string
}

export function loadDraft(): ExpenseDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    return raw ? (JSON.parse(raw) as ExpenseDraft) : null
  } catch {
    return null
  }
}

export function saveDraft(draft: ExpenseDraft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // ignore quota errors
  }
}

export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY)
}

export const lastBackupDate = () => localStorage.getItem(BACKUP_DATE_KEY)
export const markBackupSaved = () => localStorage.setItem(BACKUP_DATE_KEY, new Date().toISOString().slice(0, 10))
