import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AnimatedMoney } from '../../components/ui/AnimatedMoney.tsx'
import { ExpenseEditSheet } from '../../components/ui/ExpenseEditSheet.tsx'
import {
  CREDIT_CARDS,
  getCategoryIcon,
  ICON_OPTIONS,
  METHOD_LABELS,
  QUICK_CATEGORIES,
} from '../../config/categories.ts'
import { sum } from '../../domain/calculations.ts'
import {
  METHODS,
  PEOPLE,
  type CustomCategory,
  type Expense,
  type Method,
  type Person,
  type Scope,
} from '../../domain/types.ts'
import {
  clearDraft,
  loadDraft,
  saveDraft,
} from '../../services/storage/localStorageRepository.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { formatMoney, formatNumber, parseAmount } from '../../utils/money.ts'

export function QuickRegisterPage() {
  const { data, prefs, updatePrefs, upsertExpense, deleteExpense, addCategory } = useApp()
  const initialDraft = useMemo(() => loadDraft(), [])

  const [scope, setScope] = useState<Scope>(initialDraft?.scope ?? 'casa')
  const [date, setDate] = useState<string>(initialDraft?.date || todayIso())
  const [rawAmount, setRawAmount] = useState(initialDraft?.rawAmount ?? '')
  const [category, setCategory] = useState<string>(
    initialDraft?.category || QUICK_CATEGORIES.casa[0].name,
  )
  const [person, setPerson] = useState<Person>(prefs.lastPerson)
  const [method, setMethod] = useState<Method>(prefs.lastMethod)
  const [cardLast4, setCardLast4] = useState<string>(prefs.lastCardLast4 || '2145')
  const [note, setNote] = useState(initialDraft?.note ?? '')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null)

  const [catModalOpen, setCatModalOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatIcon, setNewCatIcon] = useState('🏷️')
  const [newCatScope, setNewCatScope] = useState<Scope>('casa')

  const amountRef = useRef<HTMLInputElement>(null)

  const categories = useMemo(() => {
    const base = QUICK_CATEGORIES[scope]
    const custom = data.categories
      .filter((c) => c.scope === scope && !base.some((b) => b.name.toLowerCase() === c.name.toLowerCase()))
      .map((c) => ({ name: c.name, icon: c.icon }))
    return [...base, ...custom]
  }, [data.categories, scope])

  const parsedAmount = parseAmount(rawAmount)

  useEffect(() => {
    if (rawAmount || note) {
      saveDraft({ scope, date, rawAmount, category, note })
    } else {
      clearDraft()
    }
  }, [scope, date, rawAmount, category, note])

  const handleScopeChange = (nextScope: Scope) => {
    setScope(nextScope)
    const first = QUICK_CATEGORIES[nextScope][0]?.name ?? 'Varios'
    if (!QUICK_CATEGORIES[nextScope].some((c) => c.name === category)) {
      setCategory(first)
    }
  }

  const handleAmountChange = (val: string) => {
    const digits = val.replace(/\D/g, '')
    setRawAmount(digits ? formatNumber(Number(digits)) : '')
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!parsedAmount || parsedAmount <= 0) return

    const trimmedNote = note.trim()
    const entry: Expense = {
      id: newId(),
      date,
      person,
      scope,
      method,
      ...(method === 'credito' ? { cardLast4 } : {}),
      category,
      amount: parsedAmount,
      ...(trimmedNote ? { note: trimmedNote } : {}),
      source: 'manual',
    }

    updatePrefs({
      lastPerson: person,
      lastMethod: method,
      ...(method === 'credito' ? { lastCardLast4: cardLast4 } : {}),
    })

    upsertExpense(entry)
    setToast({
      text: `Guardado: ${entry.category} (${formatMoney(entry.amount)})`,
      undo: () => {
        deleteExpense(entry.id)
        setToast(null)
      },
    })

    setRawAmount('')
    setNote('')
    clearDraft()
    amountRef.current?.focus()
  }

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

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newCatName.trim()
    if (!clean) return
    const cat: CustomCategory = {
      id: `cat-${newCatScope}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      scope: newCatScope,
      name: clean,
      icon: newCatIcon,
    }
    addCategory(cat)
    setScope(newCatScope)
    setCategory(clean)
    setNewCatName('')
    setCatModalOpen(false)
  }

  const todayExpenses = data.expenses.filter((e) => e.date === date)
  const todayTotal = sum(todayExpenses)
  const todayWilo = sum(todayExpenses.filter((e) => e.person === 'WILO'))
  const todayIngrid = sum(todayExpenses.filter((e) => e.person === 'INGRID'))

  return (
    <div className="reg-shell">
      <div className="reg-col-form">
        <div className="card reg-card">
          <div className="reg-topbar">
            <div className="pill-tabs" role="tablist" aria-label="Tipo de gasto">
              <button
                type="button"
                className={`pill-tab${scope === 'casa' ? ' active' : ''}`}
                onClick={() => handleScopeChange('casa')}
              >
                🏠 Casa
              </button>
              <button
                type="button"
                className={`pill-tab${scope === 'personal' ? ' active' : ''}`}
                onClick={() => handleScopeChange('personal')}
              >
                👤 Personal
              </button>
            </div>

            <label className="date-chip" aria-label="Fecha del gasto">
              <span>📅</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          </div>

          {toast && (
            <div className="undo-toast" role="status">
              <span>✅ {toast.text}</span>
              <button type="button" className="undo-btn" onClick={toast.undo}>
                Deshacer
              </button>
            </div>
          )}

          <form onSubmit={handleSave} className="reg-page">
            <div className="amount-hero">
              <span className="currency">$</span>
              <input
                ref={amountRef}
                type="text"
                inputMode="numeric"
                placeholder="0"
                aria-label="Monto en pesos"
                value={rawAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                autoFocus
              />
            </div>

            <div>
              <div className="section-label">Categoría</div>
              <div className="cat-grid">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    className={`cat-btn${category === cat.name ? ' selected' : ''}`}
                    onClick={() => setCategory(cat.name)}
                  >
                    <span className="cat-ico">{cat.icon}</span>
                    <span className="cat-name">{cat.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className="cat-btn cat-btn-new"
                  onClick={() => {
                    setNewCatScope(scope)
                    setCatModalOpen(true)
                  }}
                >
                  <span className="cat-ico">➕</span>
                  <span className="cat-name">Nueva categoría</span>
                </button>
              </div>
            </div>

            <div>
              <div className="section-label">Quién pagó</div>
              <div className="seg-row seg-2">
                {PEOPLE.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`choice-btn ${p.toLowerCase()}${person === p ? ' active' : ''}`}
                    onClick={() => {
                      setPerson(p)
                      updatePrefs({ lastPerson: p })
                    }}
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
                    onClick={() => {
                      setMethod(m)
                      updatePrefs({ lastMethod: m })
                    }}
                  >
                    {m === 'efectivo' ? '💵 ' : m === 'debito' ? '💳 ' : '🏦 '}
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
                      onClick={() => {
                        setCardLast4(c4)
                        updatePrefs({ lastCardLast4: c4 })
                      }}
                    >
                      Tarjeta ••{c4}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <input
              type="text"
              className="note-input"
              placeholder="Nota opcional (ej. plaza, recibo, detalle)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <button type="submit" className="save-btn" disabled={!parsedAmount || parsedAmount <= 0}>
              Guardar gasto
            </button>
          </form>
        </div>
      </div>

      <div className="reg-col-list">
        <div className="hero-card">
          <div className="hero-kicker">
            {date === todayIso() ? 'Total registrado hoy' : `Total del ${date}`}
          </div>
          <div className="hero-amount">
            <AnimatedMoney value={todayTotal} />
          </div>
          <div className="hero-subrow">
            <span>Wilo: {formatMoney(todayWilo)}</span>
            <span>·</span>
            <span>Ingrid: {formatMoney(todayIngrid)}</span>
            <span>·</span>
            <span>{todayExpenses.length} mov.</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="reg-topbar">
            <div className="section-label" style={{ margin: 0 }}>
              {date === todayIso() ? 'Registrado hoy' : `Movimientos del ${date}`}
            </div>
            <span className="muted" style={{ fontSize: '0.76rem' }}>
              Toca uno para editar o borrar
            </span>
          </div>

          {todayExpenses.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--muted)', padding: '18px 8px', fontSize: '0.88rem' }}>
              No hay gastos anotados para esta fecha todavía.
            </div>
          ) : (
            <div className="today-list">
              {todayExpenses.map((item) => (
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
                    <span className="muted" style={{ fontSize: '0.72rem' }}>
                      Editar ›
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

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

      {catModalOpen && (
        <div className="sheet-backdrop" onClick={() => setCatModalOpen(false)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <strong>+ Nueva categoría</strong>
              <button type="button" className="mini-btn" onClick={() => setCatModalOpen(false)}>
                Cerrar
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="sheet-body" style={{ gap: 12 }}>
              <label className="field-label">
                Nombre
                <input
                  type="text"
                  className="note-input"
                  placeholder="Ej. Mascotas, Farmacia, Parqueadero"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  autoFocus
                  required
                />
              </label>

              <div>
                <div className="section-label">Tipo</div>
                <div className="seg-row seg-2">
                  <button
                    type="button"
                    className={`choice-btn${newCatScope === 'casa' ? ' active' : ''}`}
                    onClick={() => setNewCatScope('casa')}
                  >
                    🏠 Casa
                  </button>
                  <button
                    type="button"
                    className={`choice-btn${newCatScope === 'personal' ? ' active' : ''}`}
                    onClick={() => setNewCatScope('personal')}
                  >
                    👤 Personal
                  </button>
                </div>
              </div>

              <div>
                <div className="section-label">Icono</div>
                <div className="icon-picker">
                  {ICON_OPTIONS.map((ico) => (
                    <button
                      key={ico}
                      type="button"
                      className={`icon-choice${newCatIcon === ico ? ' active' : ''}`}
                      onClick={() => setNewCatIcon(ico)}
                    >
                      {ico}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="save-btn" disabled={!newCatName.trim()}>
                Guardar categoría
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
