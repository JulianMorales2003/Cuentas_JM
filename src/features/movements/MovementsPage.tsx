import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AnimatedMoney } from '../../components/ui/AnimatedMoney.tsx'
import { ExpenseEditSheet } from '../../components/ui/ExpenseEditSheet.tsx'
import { getCategoryIcon, METHOD_LABELS } from '../../config/categories.ts'
import { sum } from '../../domain/calculations.ts'
import type { Expense, Method, Person, Scope } from '../../domain/types.ts'
import { formatMoney } from '../../utils/money.ts'

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

export function MovementsPage() {
  const { data, upsertExpense, deleteExpense } = useApp()
  const [search, setSearch] = useState('')
  const [year, setYear] = useState<'ALL' | '2027' | '2026'>('ALL')
  const [month, setMonth] = useState<string>('ALL')
  const [person, setPerson] = useState<'ALL' | Person>('ALL')
  const [scope, setScope] = useState<'ALL' | Scope>('ALL')
  const [method, setMethod] = useState<'ALL' | Method>('ALL')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.expenses
      .filter((e) => {
        if (year !== 'ALL' && !e.date.startsWith(`${year}-`)) return false
        if (month !== 'ALL' && e.date.slice(5, 7) !== month) return false
        if (person !== 'ALL' && e.person !== person) return false
        if (scope !== 'ALL' && e.scope !== scope) return false
        if (method !== 'ALL' && e.method !== method) return false
        if (q) {
          const hay = `${e.category} ${e.note ?? ''} ${e.person} ${e.amount}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [data.expenses, year, month, person, scope, method, search])

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>()
    for (const item of filtered.slice(0, 300)) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return [...map.entries()]
  }, [filtered])

  const totalFiltered = useMemo(() => sum(filtered), [filtered])

  const handleDeleteWithUndo = (target: Expense) => {
    deleteExpense(target.id)
    setToast({
      text: `Borrado: ${target.category} (${formatMoney(target.amount)})`,
      undo: () => {
        upsertExpense(target)
        setToast(null)
      },
    })
  }

  return (
    <div className="ov-page">
      <div className="hero-card">
        <div className="hero-kicker">Movimientos filtrados</div>
        <div className="hero-amount">
          <AnimatedMoney value={totalFiltered} />
        </div>
        <div className="hero-subrow">
          <span>{filtered.length} movimientos</span>
          <span>·</span>
          <span>Toca cualquiera para editar o borrar</span>
        </div>
      </div>

      {toast && (
        <div className="undo-toast" role="status">
          <span>✅ {toast.text}</span>
          <button type="button" className="undo-btn" onClick={toast.undo}>
            Deshacer
          </button>
        </div>
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <input
          type="search"
          className="note-input"
          placeholder="Buscar por categoría, nota, persona o monto..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="ov-controls">
          <select className="select-pill" aria-label="Año" value={year} onChange={(e) => setYear(e.target.value as 'ALL' | '2027' | '2026')}>
            <option value="ALL">Todos los años</option>
            <option value="2027">2027</option>
            <option value="2026">2026</option>
          </select>

          <select className="select-pill" aria-label="Mes" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="ALL">Todos los meses</option>
            {MONTH_NAMES.map((label, idx) => {
              const mm = String(idx + 1).padStart(2, '0')
              return (
                <option key={mm} value={mm}>
                  {label}
                </option>
              )
            })}
          </select>

          <select className="select-pill" aria-label="Persona" value={person} onChange={(e) => setPerson(e.target.value as 'ALL' | Person)}>
            <option value="ALL">Wilo + Ingrid</option>
            <option value="WILO">Solo Wilo</option>
            <option value="INGRID">Solo Ingrid</option>
          </select>

          <select className="select-pill" aria-label="Tipo" value={scope} onChange={(e) => setScope(e.target.value as 'ALL' | Scope)}>
            <option value="ALL">Casa + Personal</option>
            <option value="casa">Casa</option>
            <option value="personal">Personal</option>
          </select>

          <select className="select-pill" aria-label="Medio" value={method} onChange={(e) => setMethod(e.target.value as 'ALL' | Method)}>
            <option value="ALL">Todos los medios</option>
            <option value="efectivo">Efectivo</option>
            <option value="debito">Débito</option>
            <option value="credito">Crédito</option>
          </select>
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--muted)' }}>
          No hay movimientos que coincidan con los filtros.
        </div>
      ) : (
        grouped.map(([date, items]) => (
          <section key={date}>
            <div className="reg-topbar" style={{ marginBottom: 6 }}>
              <span className="section-label" style={{ margin: 0 }}>
                {date}
              </span>
              <strong style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                {formatMoney(sum(items))}
              </strong>
            </div>
            <div className="today-list">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="today-item interactive-item"
                  onClick={() => setEditingExpense(item)}
                >
                  <div className="today-item-main">
                    <span className="item-icon-pill">{getCategoryIcon(item.category, data.categories)}</span>
                    <div className="today-item-info">
                      <div className="today-item-title">{item.category}</div>
                      <div className="today-item-meta">
                        {item.person} · {METHOD_LABELS[item.method]}
                        {item.cardLast4 ? ` ••${item.cardLast4}` : ''} ·{' '}
                        {item.scope === 'casa' ? 'Casa' : 'Personal'}
                      </div>
                      {item.note && <div className="today-item-note">📝 {item.note}</div>}
                    </div>
                  </div>
                  <div className="today-item-right">
                    <span className="today-item-amt">{formatMoney(item.amount)}</span>
                    <span className="muted" style={{ fontSize: '0.72rem' }}>Editar ›</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))
      )}

      {filtered.length > 300 && (
        <p className="muted" style={{ textAlign: 'center' }}>
          Mostrando los primeros 300 de {filtered.length} movimientos. Usa el buscador o filtros para acotar.
        </p>
      )}

      {editingExpense && (
        <ExpenseEditSheet
          expense={editingExpense}
          customCategories={data.categories}
          onSave={(updated) => {
            upsertExpense(updated)
            setToast({
              text: `Actualizado: ${updated.category} (${formatMoney(updated.amount)})`,
              undo: () => {
                upsertExpense(editingExpense)
                setToast(null)
              },
            })
          }}
          onDelete={handleDeleteWithUndo}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  )
}
