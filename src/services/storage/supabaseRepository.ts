import {
  emptyData,
  type AppData,
  type Carryover,
  type CashIn,
  type CustomCategory,
  type Expense,
  type Loan,
  type SavingsMovement,
} from '../../domain/types.ts'
import { supabase } from '../supabase/client.ts'

const CACHE_KEY = 'cuentas-jm/cache-v2'
const LEGACY_DATA_KEY = 'cuentas-jm/datos'
const MIGRATED_KEY = 'cuentas-jm/migrated-v2'
const PENDING_OPS_KEY = 'cuentas-jm/pending-ops'

type PendingOp =
  | { type: 'upsert_expense'; payload: Expense }
  | { type: 'delete_expense'; id: string }
  | { type: 'upsert_category'; payload: CustomCategory }
  | { type: 'upsert_savings'; payload: SavingsMovement }
  | { type: 'delete_savings'; id: string }

function readCache(): AppData {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return emptyData
    const parsed = JSON.parse(raw) as AppData
    return { ...emptyData, ...parsed, version: 2 }
  } catch {
    return emptyData
  }
}

function writeCache(data: AppData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage quota errors
  }
}

export function getPendingOps(): PendingOp[] {
  try {
    const raw = localStorage.getItem(PENDING_OPS_KEY)
    return raw ? (JSON.parse(raw) as PendingOp[]) : []
  } catch {
    return []
  }
}

function savePendingOps(ops: PendingOp[]) {
  localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(ops))
}

function enqueueOp(op: PendingOp) {
  const ops = getPendingOps()
  ops.push(op)
  savePendingOps(ops)
}

function mapExpenseRow(r: Record<string, unknown>): Expense {
  return {
    id: String(r.id),
    date: String(r.date),
    person: r.person === 'INGRID' ? 'INGRID' : 'WILO',
    scope: r.scope === 'personal' ? 'personal' : 'casa',
    method: r.method === 'debito' || r.method === 'credito' ? r.method : 'efectivo',
    ...(r.card_last4 ? { cardLast4: String(r.card_last4) } : {}),
    category: String(r.category),
    amount: Number(r.amount) || 0,
    ...(r.note ? { note: String(r.note) } : {}),
    ...(r.formula ? { formula: String(r.formula) } : {}),
    ...(r.warning ? { warning: String(r.warning) } : {}),
    source: r.source === 'excel' ? 'excel' : 'manual',
    ...(r.cell_ref ? { cellRef: String(r.cell_ref) } : {}),
  }
}

function toDbExpense(e: Expense, userId?: string) {
  return {
    id: e.id,
    date: e.date,
    person: e.person,
    scope: e.scope,
    method: e.method,
    card_last4: e.cardLast4 ?? null,
    category: e.category,
    amount: e.amount,
    note: e.note ?? null,
    formula: e.formula ?? null,
    warning: e.warning ?? null,
    source: e.source ?? 'manual',
    cell_ref: e.cellRef ?? null,
    ...(userId ? { created_by: userId } : {}),
    updated_at: new Date().toISOString(),
  }
}

async function fetchAllRows<T>(table: string, orderCol: string, ascending = false): Promise<T[]> {
  if (!supabase) return []
  const all: T[] = []
  const pageSize = 1000
  let from = 0
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(orderCol, { ascending })
      .range(from, from + pageSize - 1)
    if (error) throw error
    if (!data || data.length === 0) break
    all.push(...(data as T[]))
    if (data.length < pageSize) break
    from += pageSize
  }
  return all
}

export async function migrateLegacyLocalData(userId?: string): Promise<number> {
  if (!supabase || localStorage.getItem(MIGRATED_KEY) === 'true') return 0
  const raw = localStorage.getItem(LEGACY_DATA_KEY)
  if (!raw) {
    localStorage.setItem(MIGRATED_KEY, 'true')
    return 0
  }
  try {
    const parsed = JSON.parse(raw) as { expenses?: Expense[] }
    const manualExpenses = (parsed.expenses ?? []).filter((e) => !e.id.startsWith('xl-'))
    if (manualExpenses.length > 0) {
      const rows = manualExpenses.map((e) => toDbExpense({ ...e, source: 'manual' }, userId))
      const { error } = await supabase.from('expenses').upsert(rows, { onConflict: 'id' })
      if (error) throw error
    }
    localStorage.setItem(MIGRATED_KEY, 'true')
    return manualExpenses.length
  } catch {
    return 0
  }
}

export async function flushPendingOps(userId?: string): Promise<number> {
  if (!supabase || !navigator.onLine) return 0
  const ops = getPendingOps()
  if (ops.length === 0) return 0

  const remaining: PendingOp[] = []
  let flushed = 0
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i]
    try {
      if (op.type === 'upsert_expense') {
        const { error } = await supabase.from('expenses').upsert(toDbExpense(op.payload, userId), { onConflict: 'id' })
        if (error) throw error
      } else if (op.type === 'delete_expense') {
        const { error } = await supabase.from('expenses').delete().eq('id', op.id)
        if (error) throw error
      } else if (op.type === 'upsert_category') {
        const { error } = await supabase
          .from('categories')
          .upsert(op.payload, { onConflict: 'id' })
        if (error) throw error
      } else if (op.type === 'upsert_savings') {
        const s = op.payload
        const { error } = await supabase.from('savings_movements').upsert(
          {
            id: s.id,
            account_name: s.accountName,
            date: s.date,
            month_label: s.monthLabel ?? null,
            income: s.income,
            withdrawal: s.withdrawal,
            balance: s.balance,
            concept: s.concept,
            note: s.note ?? null,
            source_row: s.sourceRow ?? null,
          },
          { onConflict: 'id' },
        )
        if (error) throw error
      } else if (op.type === 'delete_savings') {
        const { error } = await supabase.from('savings_movements').delete().eq('id', op.id)
        if (error) throw error
      }
      flushed++
    } catch {
      remaining.push(...ops.slice(i))
      break
    }
  }
  savePendingOps(remaining)
  return flushed
}

export async function loadAllFromSupabase(): Promise<AppData> {
  if (!supabase) return readCache()
  if (!navigator.onLine) return readCache()

  const [expRows, cashRows, savRows, loanRows, catRows, carryRows] = await Promise.all([
    fetchAllRows<Record<string, unknown>>('expenses', 'date', false),
    fetchAllRows<Record<string, unknown>>('cash_ins', 'date', false),
    fetchAllRows<Record<string, unknown>>('savings_movements', 'source_row', true),
    fetchAllRows<Record<string, unknown>>('loans', 'date', true),
    fetchAllRows<Record<string, unknown>>('categories', 'name', true),
    fetchAllRows<Record<string, unknown>>('carryovers', 'id', true),
  ])

  const data: AppData = {
    version: 2,
    expenses: expRows.map(mapExpenseRow),
    cashIns: cashRows.map((r) => ({
      id: String(r.id),
      date: String(r.date),
      person: r.person === 'INGRID' ? 'INGRID' : 'WILO',
      amount: Number(r.amount) || 0,
      ...(r.note ? { note: String(r.note) } : {}),
      ...(r.label ? { label: String(r.label) } : {}),
      source: r.source === 'excel' ? 'excel' : 'manual',
    })) as CashIn[],
    savings: savRows.map((r) => ({
      id: String(r.id),
      accountName: String(r.account_name ?? 'Cuenta Caja Social'),
      date: r.date ? String(r.date) : null,
      ...(r.month_label ? { monthLabel: String(r.month_label) } : {}),
      income: Number(r.income) || 0,
      withdrawal: Number(r.withdrawal) || 0,
      balance: r.balance !== null && r.balance !== undefined ? Number(r.balance) : null,
      concept: String(r.concept ?? ''),
      ...(r.note ? { note: String(r.note) } : {}),
      ...(r.source_row ? { sourceRow: Number(r.source_row) } : {}),
    })) as SavingsMovement[],
    loans: loanRows.map((r) => ({
      id: String(r.id),
      groupName: String(r.group_name ?? 'Préstamos'),
      date: r.date ? String(r.date) : null,
      amount: Number(r.amount) || 0,
      concept: String(r.concept ?? ''),
      ...(r.note ? { note: String(r.note) } : {}),
      ...(r.warning ? { warning: String(r.warning) } : {}),
    })) as Loan[],
    categories: catRows.map((r) => ({
      id: String(r.id),
      scope: r.scope === 'personal' ? 'personal' : 'casa',
      name: String(r.name),
      icon: String(r.icon ?? '🏷️'),
    })) as CustomCategory[],
    carryovers: carryRows.map((r) => ({
      id: String(r.id),
      year: Number(r.year) || 2027,
      section: String(r.section),
      label: String(r.label),
      amount: r.amount !== null && r.amount !== undefined ? Number(r.amount) : null,
      ...(r.note ? { note: String(r.note) } : {}),
      ...(r.formula ? { formula: String(r.formula) } : {}),
      ...(r.warning ? { warning: String(r.warning) } : {}),
      metadata: (r.metadata as Record<string, unknown> | null) ?? null,
    })) as Carryover[],
  }

  writeCache(data)
  return data
}

export async function remoteUpsertExpense(expense: Expense, userId?: string): Promise<boolean> {
  if (!supabase || !navigator.onLine) {
    enqueueOp({ type: 'upsert_expense', payload: expense })
    return false
  }
  const { error } = await supabase.from('expenses').upsert(toDbExpense(expense, userId), { onConflict: 'id' })
  if (error) {
    enqueueOp({ type: 'upsert_expense', payload: expense })
    return false
  }
  return true
}

export async function remoteDeleteExpense(id: string): Promise<boolean> {
  if (!supabase || !navigator.onLine) {
    enqueueOp({ type: 'delete_expense', id })
    return false
  }
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) {
    enqueueOp({ type: 'delete_expense', id })
    return false
  }
  return true
}

export async function remoteUpsertCategory(cat: CustomCategory): Promise<boolean> {
  if (!supabase || !navigator.onLine) {
    enqueueOp({ type: 'upsert_category', payload: cat })
    return false
  }
  const { error } = await supabase.from('categories').upsert(cat, { onConflict: 'id' })
  if (error) {
    enqueueOp({ type: 'upsert_category', payload: cat })
    return false
  }
  return true
}

export async function remoteUpsertSavings(mov: SavingsMovement): Promise<boolean> {
  if (!supabase || !navigator.onLine) {
    enqueueOp({ type: 'upsert_savings', payload: mov })
    return false
  }
  const { error } = await supabase.from('savings_movements').upsert(
    {
      id: mov.id,
      account_name: mov.accountName,
      date: mov.date,
      month_label: mov.monthLabel ?? null,
      income: mov.income,
      withdrawal: mov.withdrawal,
      balance: mov.balance,
      concept: mov.concept,
      note: mov.note ?? null,
      source_row: mov.sourceRow ?? null,
    },
    { onConflict: 'id' },
  )
  if (error) {
    enqueueOp({ type: 'upsert_savings', payload: mov })
    return false
  }
  return true
}

export async function remoteDeleteSavings(id: string): Promise<boolean> {
  if (!supabase || !navigator.onLine) {
    enqueueOp({ type: 'delete_savings', id })
    return false
  }
  const { error } = await supabase.from('savings_movements').delete().eq('id', id)
  if (error) {
    enqueueOp({ type: 'delete_savings', id })
    return false
  }
  return true
}

export function subscribeRealtime(onChange: () => void) {
  if (!supabase) return () => {}
  const channel = supabase
    .channel('cuentas-jm-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'savings_movements' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'loans' }, onChange)
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}
