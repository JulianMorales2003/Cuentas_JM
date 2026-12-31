import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { formatMoney, formatNumber, parseAmount } from '../../utils/money.ts'

export function SavingsPage() {
  const { data, addSavingsMovement } = useApp()
  const [tab, setTab] = useState<'cuenta' | 'prestamos'>('cuenta')
  const [kind, setKind] = useState<'ingreso' | 'retiro'>('ingreso')
  const [rawAmount, setRawAmount] = useState('')
  const [concept, setConcept] = useState('')
  const [date, setDate] = useState(todayIso)

  const sortedSavings = useMemo(
    () =>
      data.savings
        .slice()
        .sort((a, b) => (b.sourceRow ?? 999999) - (a.sourceRow ?? 999999) || (b.date ?? '').localeCompare(a.date ?? '')),
    [data.savings],
  )

  const currentBalance = useMemo(() => {
    const base = data.carryovers.find((c) => c.id === 'carry-2027-savings-cajasocial')?.amount ?? 9338952.98
    const extra2027 = data.savings
      .filter((s) => !s.id.startsWith('xl-'))
      .reduce((acc, s) => acc + s.income + s.withdrawal, 0)
    return base + extra2027
  }, [data.carryovers, data.savings])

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
    addSavingsMovement({
      id: newId(),
      accountName: 'Cuenta Caja Social',
      date,
      monthLabel: date.slice(0, 7),
      income,
      withdrawal,
      balance: currentBalance + income + withdrawal,
      concept: concept.trim(),
    })
    setRawAmount('')
    setConcept('')
  }

  return (
    <div className="ov-page">
      <div className="ov-header">
        <h1 style={{ fontSize: '1.2rem' }}>Ahorros (Juli 2026 → 2027)</h1>
        <div className="pill-tabs">
          <button
            type="button"
            className={`pill-tab${tab === 'cuenta' ? ' active' : ''}`}
            onClick={() => setTab('cuenta')}
          >
            Caja Social
          </button>
          <button
            type="button"
            className={`pill-tab${tab === 'prestamos' ? ' active' : ''}`}
            onClick={() => setTab('prestamos')}
          >
            Préstamos
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Saldo Cuenta Caja Social</div>
          <div className="kpi-value">{formatMoney(Math.round(currentBalance))}</div>
          <div className="kpi-sub">Cierre 2026 ($ 9.338.953) + 2027</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Movimientos Juli</div>
          <div className="kpi-value">{data.savings.length}</div>
          <div className="kpi-sub">Hoja Juli 2026 y 2027</div>
        </div>
      </div>

      {tab === 'cuenta' ? (
        <>
          <form onSubmit={handleAdd} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
            <button type="submit" className="save-btn" disabled={!parseAmount(rawAmount) || !concept.trim()}>
              Guardar en Ahorros
            </button>
          </form>

          <div className="today-list">
            {sortedSavings.map((s) => (
              <div key={s.id} className="today-item">
                <div className="today-item-info" style={{ flex: 1 }}>
                  <div className="today-item-title">{s.concept}</div>
                  <div className="today-item-meta">
                    {s.date ?? s.monthLabel ?? ''} · Saldo:{' '}
                    {s.balance !== null ? formatMoney(Math.round(s.balance)) : '—'}
                  </div>
                  {s.note && <div className="today-item-note">📝 {s.note}</div>}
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
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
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

          <div className="section-label">Detalle Préstamos Juanda (Juli 2026)</div>
          <div className="today-list">
            {data.loans.map((l) => (
              <div key={l.id} className="today-item">
                <div className="today-item-info" style={{ flex: 1 }}>
                  <div className="today-item-title">{l.concept}</div>
                  <div className="today-item-meta">{l.date ?? 'Sin fecha'}</div>
                  {l.note && <div className="today-item-note">📝 {l.note}</div>}
                  {l.warning && <div className="detail-warning">⚠️ {l.warning}</div>}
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
        </>
      )}
    </div>
  )
}
