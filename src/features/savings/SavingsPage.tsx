import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AnimatedMoney } from '../../components/ui/AnimatedMoney.tsx'
import { savingsMonthBalance } from '../../domain/calculations.ts'
import type { SavingsMovement } from '../../domain/types.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { formatMoney, formatNumber, parseAmount } from '../../utils/money.ts'

export function SavingsPage() {
  const { data, month, addSavingsMovement, deleteSavingsMovement } = useApp()
  const [tab, setTab] = useState<'cuenta' | 'prestamos'>('cuenta')
  const [kind, setKind] = useState<'ingreso' | 'retiro'>('ingreso')
  const [rawAmount, setRawAmount] = useState('')
  const [concept, setConcept] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayIso)

  const [editing, setEditing] = useState<SavingsMovement | null>(null)
  const [editKind, setEditKind] = useState<'ingreso' | 'retiro'>('ingreso')
  const [editAmount, setEditAmount] = useState('')
  const [editConcept, setEditConcept] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editNote, setEditNote] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null)

  const sortedSavings = useMemo(
    () =>
      data.savings
        .slice()
        .sort((a, b) => (b.sourceRow ?? 999999) - (a.sourceRow ?? 999999) || (b.date ?? '').localeCompare(a.date ?? '')),
    [data.savings],
  )

  const currentBalance = useMemo(() => {
    const initial2026 = 16720106.62
    const delta = data.savings
      .filter((s) => s.sourceRow !== 4)
      .reduce((acc, s) => acc + s.income + s.withdrawal, 0)
    return initial2026 + delta
  }, [data.savings])

  const monthSavings = useMemo(
    () => savingsMonthBalance(data.savings, month),
    [data.savings, month],
  )

  const pendingCarryovers = useMemo(
    () => data.carryovers.filter((c) => c.section === 'pendiente'),
    [data.carryovers],
  )

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseAmount(rawAmount)
    if (!amt || amt <= 0 || !concept.trim()) return
    const income = kind === 'ingreso' ? amt : 0
    const withdrawal = kind === 'retiro' ? -amt : 0
    const mov: SavingsMovement = {
      id: newId(),
      accountName: 'Cuenta Caja Social',
      date,
      monthLabel: date.slice(0, 7),
      income,
      withdrawal,
      balance: currentBalance + income + withdrawal,
      concept: concept.trim(),
      ...(note.trim() ? { note: note.trim() } : {}),
    }
    addSavingsMovement(mov)
    setToast({
      text: `Guardado en ahorros: ${mov.concept}`,
      undo: () => {
        deleteSavingsMovement(mov.id)
        setToast(null)
      },
    })
    setRawAmount('')
    setConcept('')
    setNote('')
  }

  const openEdit = (s: SavingsMovement) => {
    setEditing(s)
    const isOut = s.withdrawal < 0 && s.income === 0
    setEditKind(isOut ? 'retiro' : 'ingreso')
    const absAmt = Math.round(Math.abs(isOut ? s.withdrawal : s.income))
    setEditAmount(absAmt > 0 ? formatNumber(absAmt) : '')
    setEditConcept(s.concept)
    setEditDate(s.date ?? todayIso())
    setEditNote(s.note ?? '')
    setConfirmDelete(false)
  }

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const amt = parseAmount(editAmount)
    if (!amt || amt <= 0 || !editConcept.trim()) return
    const prev = editing
    const updated: SavingsMovement = {
      ...editing,
      date: editDate,
      monthLabel: editDate.slice(0, 7),
      income: editKind === 'ingreso' ? amt : 0,
      withdrawal: editKind === 'retiro' ? -amt : 0,
      concept: editConcept.trim(),
      note: editNote.trim() || undefined,
    }
    addSavingsMovement(updated)
    setToast({
      text: `Actualizado: ${updated.concept}`,
      undo: () => {
        addSavingsMovement(prev)
        setToast(null)
      },
    })
    setEditing(null)
  }

  const handleDeleteEdit = () => {
    if (!editing) return
    const prev = editing
    deleteSavingsMovement(prev.id)
    setToast({
      text: `Borrado: ${prev.concept}`,
      undo: () => {
        addSavingsMovement(prev)
        setToast(null)
      },
    })
    setEditing(null)
  }

  return (
    <div className="ov-page">
      <div className="ov-header">
        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab${tab === 'cuenta' ? ' active' : ''}`}
            onClick={() => setTab('cuenta')}
          >
            🏦 Caja Social
          </button>
          <button
            type="button"
            className={`pill-tab${tab === 'prestamos' ? ' active' : ''}`}
            onClick={() => setTab('prestamos')}
          >
            🤝 Préstamos y Pendientes
          </button>
        </div>
      </div>

      <div className="hero-card">
        <div className="hero-kicker">Saldo Cuenta Caja Social (Juli 2026 → 2027)</div>
        <div className="hero-amount">
          <AnimatedMoney value={Math.round(currentBalance)} />
        </div>
        <div className="hero-subrow">
          <span>{month}: Saldo inicial {formatMoney(Math.round(monthSavings.previous))}</span>
          <span>·</span>
          <span>Saldo final {formatMoney(Math.round(monthSavings.balance))}</span>
          <span>·</span>
          <span>{data.savings.length} mov.</span>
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

      {tab === 'cuenta' ? (
        <div className="bento-bottom">
          <form onSubmit={handleAdd} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="section-label" style={{ margin: 0 }}>
              Nuevo movimiento 2027 (Caja Social)
            </div>
            <div className="seg-row seg-2">
              <button
                type="button"
                className={`choice-btn${kind === 'ingreso' ? ' active' : ''}`}
                onClick={() => setKind('ingreso')}
              >
                + Ingreso
              </button>
              <button
                type="button"
                className={`choice-btn${kind === 'retiro' ? ' active' : ''}`}
                onClick={() => setKind('retiro')}
              >
                - Retiro
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                inputMode="numeric"
                className="note-input"
                placeholder="Monto $"
                value={rawAmount}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '')
                  setRawAmount(digits ? formatNumber(Number(digits)) : '')
                }}
              />
              <input
                type="date"
                className="note-input"
                style={{ maxWidth: 148 }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <input
              type="text"
              className="note-input"
              placeholder="Concepto (ej. Pago arriendo, Mesada Juli, Intereses)"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
            />
            <input
              type="text"
              className="note-input"
              placeholder="Nota opcional..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button type="submit" className="save-btn" disabled={!parseAmount(rawAmount) || !concept.trim()}>
              Guardar en Ahorros
            </button>
          </form>

          <div className="today-list">
            {sortedSavings.map((s) => (
              <button
                key={s.id}
                type="button"
                className="today-item interactive-item"
                onClick={() => openEdit(s)}
              >
                <div className="today-item-main">
                  <span className="item-icon-pill">{s.income > 0 ? '📈' : s.withdrawal < 0 ? '📉' : '🏦'}</span>
                  <div className="today-item-info">
                    <div className="today-item-title">{s.concept}</div>
                    <div className="today-item-meta">
                      {s.date ?? s.monthLabel ?? ''} · Saldo:{' '}
                      {s.balance !== null ? formatMoney(Math.round(s.balance)) : '—'}
                    </div>
                    {s.note && <div className="today-item-note">📝 {s.note}</div>}
                  </div>
                </div>
                <div className="today-item-right">
                  {s.income > 0 && (
                    <span className="today-item-amt" style={{ color: 'var(--success)' }}>
                      +{formatMoney(Math.round(s.income))}
                    </span>
                  )}
                  {s.withdrawal < 0 && (
                    <span className="today-item-amt" style={{ color: 'var(--negative)' }}>
                      {formatMoney(Math.round(s.withdrawal))}
                    </span>
                  )}
                  <span className="muted" style={{ fontSize: '0.72rem' }}>Editar ›</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bento-bottom">
          <div className="today-list">
            {pendingCarryovers.map((c) => (
              <div key={c.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{c.label}</strong>
                  <strong>{c.amount !== null ? formatMoney(Math.round(c.amount)) : '—'}</strong>
                </div>
                {c.note && <div className="today-item-note">{c.note}</div>}
                {c.warning && <div className="detail-warning">⚠️ {c.warning}</div>}
              </div>
            ))}
          </div>

          <div className="today-list">
            {data.loans.map((l) => (
              <div key={l.id} className="today-item">
                <div className="today-item-main">
                  <span className="item-icon-pill">🤝</span>
                  <div className="today-item-info">
                    <div className="today-item-title">{l.concept}</div>
                    <div className="today-item-meta">{l.date ?? 'Sin fecha'}</div>
                    {l.note && <div className="today-item-note">📝 {l.note}</div>}
                    {l.warning && <div className="detail-warning">⚠️ {l.warning}</div>}
                  </div>
                </div>
                <strong
                  className="today-item-amt"
                  style={{ color: l.amount >= 0 ? 'var(--success)' : 'var(--negative)' }}
                >
                  {formatMoney(Math.round(l.amount))}
                </strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {editing && (
        <div className="sheet-backdrop" onClick={() => setEditing(null)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <strong>Editar movimiento de ahorros</strong>
              <button type="button" className="mini-btn" onClick={() => setEditing(null)}>
                Cerrar
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="sheet-body" style={{ gap: 12 }}>
              <div className="seg-row seg-2">
                <button
                  type="button"
                  className={`choice-btn${editKind === 'ingreso' ? ' active' : ''}`}
                  onClick={() => setEditKind('ingreso')}
                >
                  + Ingreso
                </button>
                <button
                  type="button"
                  className={`choice-btn${editKind === 'retiro' ? ' active' : ''}`}
                  onClick={() => setEditKind('retiro')}
                >
                  - Retiro
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  inputMode="numeric"
                  className="note-input"
                  value={editAmount}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '')
                    setEditAmount(digits ? formatNumber(Number(digits)) : '')
                  }}
                />
                <input
                  type="date"
                  className="note-input"
                  style={{ maxWidth: 150 }}
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                />
              </div>
              <input
                type="text"
                className="note-input"
                value={editConcept}
                onChange={(e) => setEditConcept(e.target.value)}
                required
              />
              <input
                type="text"
                className="note-input"
                placeholder="Nota opcional..."
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
              />
              <button type="submit" className="save-btn" disabled={!parseAmount(editAmount) || !editConcept.trim()}>
                Guardar cambios
              </button>

              {!confirmDelete ? (
                <button type="button" className="choice-btn danger-outline" onClick={() => setConfirmDelete(true)}>
                  🗑️ Borrar este movimiento
                </button>
              ) : (
                <div className="confirm-box">
                  <span>¿Borrar <strong>{editing.concept}</strong>?</span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="mini-btn" onClick={() => setConfirmDelete(false)}>Cancelar</button>
                    <button type="button" className="mini-btn danger" onClick={handleDeleteEdit}>Sí, borrar</button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
