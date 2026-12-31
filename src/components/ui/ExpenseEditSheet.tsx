import { useState } from 'react'
import {
  CREDIT_CARDS,
  ICON_OPTIONS,
  METHOD_LABELS,
  QUICK_CATEGORIES,
} from '../../config/categories.ts'
import {
  METHODS,
  PEOPLE,
  type CustomCategory,
  type Expense,
  type Method,
  type Person,
  type Scope,
} from '../../domain/types.ts'
import { formatMoney, formatNumber, parseAmount } from '../../utils/money.ts'

interface Props {
  expense: Expense
  customCategories: CustomCategory[]
  onSave: (updated: Expense) => void
  onDelete: (expense: Expense) => void
  onClose: () => void
}

export function ExpenseEditSheet({ expense, customCategories, onSave, onDelete, onClose }: Props) {
  const [scope, setScope] = useState<Scope>(expense.scope)
  const [date, setDate] = useState(expense.date)
  const [rawAmount, setRawAmount] = useState(formatNumber(expense.amount))
  const [category, setCategory] = useState(expense.category)
  const [person, setPerson] = useState<Person>(expense.person)
  const [method, setMethod] = useState<Method>(expense.method)
  const [cardLast4, setCardLast4] = useState(expense.cardLast4 ?? '2145')
  const [note, setNote] = useState(expense.note ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const parsedAmount = parseAmount(rawAmount)

  const allCategories = [
    ...QUICK_CATEGORIES[scope],
    ...customCategories
      .filter((c) => c.scope === scope && !QUICK_CATEGORIES[scope].some((b) => b.name === c.name))
      .map((c) => ({ name: c.name, icon: c.icon })),
  ]
  if (!allCategories.some((c) => c.name === category)) {
    allCategories.unshift({ name: category, icon: ICON_OPTIONS[0] })
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!parsedAmount || parsedAmount <= 0) return
    const trimmedNote = note.trim()
    onSave({
      ...expense,
      scope,
      date,
      amount: parsedAmount,
      category,
      person,
      method,
      cardLast4: method === 'credito' ? cardLast4 : undefined,
      note: trimmedNote || undefined,
    })
    onClose()
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <strong style={{ fontSize: '1rem' }}>Editar movimiento</strong>
          <button type="button" className="mini-btn" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <form onSubmit={handleSave} className="sheet-body" style={{ gap: 12 }}>
          <div className="reg-topbar">
            <div className="pill-tabs">
              <button
                type="button"
                className={`pill-tab${scope === 'casa' ? ' active' : ''}`}
                onClick={() => setScope('casa')}
              >
                🏠 Casa
              </button>
              <button
                type="button"
                className={`pill-tab${scope === 'personal' ? ' active' : ''}`}
                onClick={() => setScope('personal')}
              >
                👤 Personal
              </button>
            </div>

            <label className="date-chip">
              <span>📅</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>

          <div className="amount-hero" style={{ padding: '8px 14px' }}>
            <span className="currency" style={{ fontSize: '1.35rem' }}>$</span>
            <input
              type="text"
              inputMode="numeric"
              style={{ fontSize: '1.65rem' }}
              value={rawAmount}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '')
                setRawAmount(digits ? formatNumber(Number(digits)) : '')
              }}
              aria-label="Monto"
            />
          </div>

          <label className="field-label">
            Categoría
            <select
              className="note-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {allCategories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </label>

          <div>
            <div className="section-label">Persona</div>
            <div className="seg-row seg-2">
              {PEOPLE.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`choice-btn ${p.toLowerCase()}${person === p ? ' active' : ''}`}
                  onClick={() => setPerson(p)}
                >
                  {p === 'WILO' ? '👨 Wilo' : '👩 Ingrid'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="section-label">Medio de pago</div>
            <div className="seg-row seg-3">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`choice-btn${method === m ? ' active' : ''}`}
                  onClick={() => setMethod(m)}
                >
                  {METHOD_LABELS[m]}
                </button>
              ))}
            </div>
            {method === 'credito' && (
              <div className="seg-row seg-2" style={{ marginTop: 8 }}>
                {CREDIT_CARDS.map((c4) => (
                  <button
                    key={c4}
                    type="button"
                    className={`choice-btn${cardLast4 === c4 ? ' active' : ''}`}
                    onClick={() => setCardLast4(c4)}
                  >
                    Tarjeta ••{c4}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="field-label">
            Nota
            <input
              type="text"
              className="note-input"
              placeholder="Nota opcional..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          {expense.cellRef && (
            <div className="muted" style={{ fontSize: '0.75rem' }}>
              Origen: {expense.cellRef}
              {expense.formula ? ` · Fórmula: ${expense.formula}` : ''}
            </div>
          )}

          <button type="submit" className="save-btn" disabled={!parsedAmount || parsedAmount <= 0}>
            Guardar cambios
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              className="choice-btn danger-outline"
              onClick={() => setConfirmDelete(true)}
            >
              🗑️ Borrar este gasto
            </button>
          ) : (
            <div className="confirm-box">
              <span>
                ¿Borrar <strong>{expense.category}</strong> ({formatMoney(expense.amount)})?
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="mini-btn danger"
                  onClick={() => {
                    onDelete(expense)
                    onClose()
                  }}
                >
                  Sí, borrar
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
