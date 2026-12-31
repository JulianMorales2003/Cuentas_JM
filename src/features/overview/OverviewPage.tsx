import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AnimatedMoney } from '../../components/ui/AnimatedMoney.tsx'
import { DonutChart } from '../../components/ui/DonutChart.tsx'
import { ExpenseEditSheet } from '../../components/ui/ExpenseEditSheet.tsx'
import { MonthlyBarChart } from '../../components/ui/MonthlyBarChart.tsx'
import { getCategoryIcon, METHOD_LABELS } from '../../config/categories.ts'
import {
  cashBalance,
  creditCardMonthBalance,
  inMonth,
  inYear,
  monthlyTotalsForYear,
  savingsMonthBalance,
  settlement,
  sum,
  summarize,
  type SummaryRow,
} from '../../domain/calculations.ts'
import type { Expense, Scope } from '../../domain/types.ts'
import { formatMoney } from '../../utils/money.ts'

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const YEARS = ['2027', '2026']
type WhoFilter = 'GENERAL' | 'WILO' | 'INGRID'

export function OverviewPage() {
  const { data, month, setMonth, upsertExpense, deleteExpense } = useApp()
  const [who, setWho] = useState<WhoFilter>('GENERAL')
  const [viewMode, setViewMode] = useState<'month' | 'year'>('month')
  const [scope, setScope] = useState<Scope>('casa')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedCat, setSelectedCat] = useState<string | null>(null)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null)

  const selectedYear = YEARS.includes(month.slice(0, 4)) ? month.slice(0, 4) : '2027'
  const selectedMm = month.slice(5, 7)

  const monthAllExpenses = useMemo(
    () => inMonth(data.expenses, `${selectedYear}-${selectedMm}`),
    [data.expenses, selectedYear, selectedMm],
  )

  const daysWithActivity = useMemo(() => {
    const filtered = monthAllExpenses.filter(
      (e) => e.scope === scope && (who === 'GENERAL' || e.person === who),
    )
    return [...new Set(filtered.map((e) => e.date))].sort()
  }, [monthAllExpenses, scope, who])

  const activeExpenses = useMemo(() => {
    const byPeriod =
      viewMode === 'year'
        ? inYear(data.expenses, selectedYear)
        : selectedDay
          ? monthAllExpenses.filter((e) => e.date === selectedDay)
          : monthAllExpenses
    return who === 'GENERAL' ? byPeriod : byPeriod.filter((e) => e.person === who)
  }, [data.expenses, monthAllExpenses, selectedYear, selectedDay, viewMode, who])

  const scopedExpenses = useMemo(
    () => activeExpenses.filter((e) => e.scope === scope),
    [activeExpenses, scope],
  )

  const rows = useMemo(() => summarize(activeExpenses, scope), [activeExpenses, scope])
  const selectedRow: SummaryRow | null = useMemo(
    () => (selectedCat ? rows.find((r) => r.category === selectedCat) ?? null : null),
    [rows, selectedCat],
  )

  const totalWilo = useMemo(() => sum(scopedExpenses.filter((e) => e.person === 'WILO')), [scopedExpenses])
  const totalIngrid = useMemo(() => sum(scopedExpenses.filter((e) => e.person === 'INGRID')), [scopedExpenses])
  const totalAll = totalWilo + totalIngrid
  const houseSplit = useMemo(() => settlement(activeExpenses), [activeExpenses])

  const yearBase = useMemo(
    () => (who === 'GENERAL' ? data.expenses : data.expenses.filter((e) => e.person === who)),
    [data.expenses, who],
  )
  const yearMonths = useMemo(
    () => monthlyTotalsForYear(yearBase, selectedYear, scope),
    [yearBase, selectedYear, scope],
  )

  const monthKey = `${selectedYear}-${selectedMm}`
  const wiloCash = useMemo(() => cashBalance(data, 'WILO', monthKey), [data, monthKey])
  const ingridCash = useMemo(() => cashBalance(data, 'INGRID', monthKey), [data, monthKey])
  const savingsBal = useMemo(() => savingsMonthBalance(data.savings, monthKey), [data.savings, monthKey])
  const ingridCard = useMemo(
    () => creditCardMonthBalance(data.expenses, data.savings, monthKey, 'INGRID'),
    [data.expenses, data.savings, monthKey],
  )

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
      {/* Selector claro: General / Wilo / Ingrid */}
      <div className="who-bar" role="tablist" aria-label="Persona">
        <button
          type="button"
          className={`who-btn${who === 'GENERAL' ? ' active' : ''}`}
          onClick={() => {
            setWho('GENERAL')
            setSelectedDay(null)
          }}
        >
          👥 General
        </button>
        <button
          type="button"
          className={`who-btn wilo${who === 'WILO' ? ' active' : ''}`}
          onClick={() => {
            setWho('WILO')
            setSelectedDay(null)
          }}
        >
          👨 Wilo
        </button>
        <button
          type="button"
          className={`who-btn ingrid${who === 'INGRID' ? ' active' : ''}`}
          onClick={() => {
            setWho('INGRID')
            setSelectedDay(null)
          }}
        >
          👩 Ingrid
        </button>
      </div>

      {/* Controls row */}
      <div className="ov-header">
        <div className="ov-controls">
          <div className="pill-tabs" role="tablist" aria-label="Vista temporal">
            <button
              type="button"
              className={`pill-tab${viewMode === 'month' ? ' active' : ''}`}
              onClick={() => setViewMode('month')}
            >
              Mes
            </button>
            <button
              type="button"
              className={`pill-tab${viewMode === 'year' ? ' active' : ''}`}
              onClick={() => {
                setViewMode('year')
                setSelectedDay(null)
              }}
            >
              Año por meses
            </button>
          </div>

          <div className="pill-tabs" role="tablist" aria-label="Alcance">
            <button
              type="button"
              className={`pill-tab${scope === 'casa' ? ' active' : ''}`}
              onClick={() => {
                setScope('casa')
                setSelectedDay(null)
              }}
            >
              Casa
            </button>
            <button
              type="button"
              className={`pill-tab${scope === 'personal' ? ' active' : ''}`}
              onClick={() => {
                setScope('personal')
                setSelectedDay(null)
              }}
            >
              Personal
            </button>
          </div>
        </div>

        <div className="ov-controls">
          <select
            className="select-pill"
            aria-label="Año"
            value={selectedYear}
            onChange={(e) => {
              setMonth(`${e.target.value}-${selectedMm}`)
              setSelectedDay(null)
            }}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          {viewMode === 'month' && (
            <select
              className="select-pill"
              aria-label="Mes"
              value={selectedMm}
              onChange={(e) => {
                setMonth(`${selectedYear}-${e.target.value}`)
                setSelectedDay(null)
              }}
            >
              {MONTH_NAMES.map((label, idx) => {
                const mm = String(idx + 1).padStart(2, '0')
                return (
                  <option key={mm} value={mm}>
                    {label}
                  </option>
                )
              })}
            </select>
          )}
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

      {/* One-tap day filter chips */}
      {viewMode === 'month' && daysWithActivity.length > 0 && (
        <div className="day-chips" aria-label="Filtrar por día">
          <button
            type="button"
            className={`day-chip${selectedDay === null ? ' active' : ''}`}
            onClick={() => setSelectedDay(null)}
          >
            Todo el mes
          </button>
          {daysWithActivity.map((d) => (
            <button
              key={d}
              type="button"
              className={`day-chip${selectedDay === d ? ' active' : ''}`}
              onClick={() => setSelectedDay(selectedDay === d ? null : d)}
            >
              Día {Number(d.slice(8, 10))}
            </button>
          ))}
        </div>
      )}

      {/* Bento Row 1: Hero Card + Mini KPIs + Monthly Bar Chart */}
      <div className="bento-top">
        <div className="hero-card">
          <div className="hero-kicker">
            {who === 'GENERAL' ? 'Total' : who === 'WILO' ? 'Wilo' : 'Ingrid'} ·{' '}
            {scope === 'casa' ? 'Casa' : 'Personal'} ·{' '}
            {viewMode === 'year'
              ? `Año ${selectedYear}`
              : selectedDay
                ? `Día ${selectedDay}`
                : `${MONTH_NAMES[Number(selectedMm) - 1]} ${selectedYear}`}
          </div>
          <div className="hero-amount">
            <AnimatedMoney value={totalAll} />
          </div>
          <div className="hero-subrow">
            <span>{scopedExpenses.length} movimientos</span>
            {who === 'GENERAL' && scope === 'casa' && (
              <>
                <span>·</span>
                <span>
                  {houseSplit.debtor
                    ? `${houseSplit.debtor === 'WILO' ? 'Wilo' : 'Ingrid'} debe ${formatMoney(Math.round(houseSplit.difference))}`
                    : '50/50 al día'}
                </span>
              </>
            )}
          </div>
        </div>

        {who === 'GENERAL' ? (
          <div className="mini-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label" style={{ color: 'var(--wilo)' }}>Wilo</div>
              <div className="kpi-value"><AnimatedMoney value={totalWilo} /></div>
              <div className="kpi-sub">{totalAll > 0 ? Math.round((totalWilo / totalAll) * 100) : 0}% del total</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label" style={{ color: 'var(--ingrid)' }}>Ingrid</div>
              <div className="kpi-value"><AnimatedMoney value={totalIngrid} /></div>
              <div className="kpi-sub">{totalAll > 0 ? Math.round((totalIngrid / totalAll) * 100) : 0}% del total</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Mitad 50/50</div>
              <div className="kpi-value"><AnimatedMoney value={Math.round(houseSplit.half)} /></div>
              <div className="kpi-sub">{scope === 'casa' ? 'Reparto equitativo' : 'Solo casa'}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Categorías</div>
              <div className="kpi-value">{rows.length}</div>
              <div className="kpi-sub">Toca abajo para editar</div>
            </div>
          </div>
        ) : (
          <div className="mini-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Categorías activas</div>
              <div className="kpi-value">{rows.length}</div>
              <div className="kpi-sub">En este período</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Movimientos</div>
              <div className="kpi-value">{scopedExpenses.length}</div>
              <div className="kpi-sub">Toca cualquiera para editar</div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="section-label" style={{ margin: '0 0 8px' }}>
            Gastos por mes ({selectedYear})
          </div>
          <MonthlyBarChart
            months={yearMonths}
            activeMonth={`${selectedYear}-${selectedMm}`}
            onSelectMonth={(mKey) => {
              setMonth(mKey)
              setViewMode('month')
              setSelectedDay(null)
            }}
          />
        </div>
      </div>

      {/* Saldos del mes con arrastre automático */}
      {viewMode === 'month' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="reg-topbar">
            <div className="section-label" style={{ margin: 0 }}>
              Saldos del mes ({MONTH_NAMES[Number(selectedMm) - 1]} {selectedYear})
            </div>
            <span className="muted" style={{ fontSize: '0.75rem' }}>
              Arrastre automático mes a mes
            </span>
          </div>
          <div className="balances-grid">
            {(who === 'GENERAL' || who === 'WILO') && (
              <div className="balance-pill">
                <div className="kpi-label" style={{ color: 'var(--wilo)' }}>💵 Efectivo Wilo</div>
                <div className="balance-row">
                  <span>Saldo inicial: <strong>{formatMoney(wiloCash.previous)}</strong></span>
                  <span>Saldo final: <strong>{formatMoney(wiloCash.balance)}</strong></span>
                </div>
              </div>
            )}
            {(who === 'GENERAL' || who === 'INGRID') && (
              <div className="balance-pill">
                <div className="kpi-label" style={{ color: 'var(--ingrid)' }}>💵 Efectivo Ingrid</div>
                <div className="balance-row">
                  <span>Saldo inicial: <strong>{formatMoney(ingridCash.previous)}</strong></span>
                  <span>Saldo final: <strong>{formatMoney(ingridCash.balance)}</strong></span>
                </div>
              </div>
            )}
            <div className="balance-pill">
              <div className="kpi-label">🏦 Ahorros (Caja Social)</div>
              <div className="balance-row">
                <span>Saldo inicial: <strong>{formatMoney(Math.round(savingsBal.previous))}</strong></span>
                <span>Saldo final: <strong>{formatMoney(Math.round(savingsBal.balance))}</strong></span>
              </div>
            </div>
            {(who === 'GENERAL' || who === 'INGRID') && (
              <div className="balance-pill">
                <div className="kpi-label">💳 Tarjetas Ingrid (pendiente)</div>
                <div className="balance-row">
                  <span>Saldo inicial: <strong>{formatMoney(ingridCard.previous)}</strong></span>
                  <span>Saldo final: <strong>{formatMoney(ingridCard.balance)}</strong></span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bento Row 2: Donut Chart + Summary Table */}
      <div className="bento-bottom">
        <div className="card">
          <div className="section-label" style={{ margin: '0 0 10px' }}>
            Gastos por categoría
          </div>
          {rows.length === 0 ? (
            <div className="muted" style={{ textAlign: 'center', padding: 24 }}>
              Sin datos para graficar en este período.
            </div>
          ) : (
            <DonutChart
              rows={rows}
              total={totalAll}
              customCategories={data.categories}
              onSelectCategory={(row) => setSelectedCat(row.category)}
            />
          )}
        </div>

        <div className="summary-table-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th>Categoría</th>
                {who === 'GENERAL' && (
                  <>
                    <th>Wilo</th>
                    <th>Ingrid</th>
                  </>
                )}
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={who === 'GENERAL' ? 4 : 2} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                    Sin gastos en este período.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.category} onClick={() => setSelectedCat(row.category)}>
                    <td>
                      <div className="cat-cell">
                        <span>{getCategoryIcon(row.category, data.categories)}</span>
                        <span className="cat-cell-text">{row.category}</span>
                        {row.notesCount > 0 && <span className="note-dot">📝</span>}
                      </div>
                    </td>
                    {who === 'GENERAL' && (
                      <>
                        <td className="num">{formatMoney(row.values.WILO)}</td>
                        <td className="num">{formatMoney(row.values.INGRID)}</td>
                      </>
                    )}
                    <td className="num">
                      <strong>{formatMoney(row.total)}</strong>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr>
                  <td>TOTAL</td>
                  {who === 'GENERAL' && (
                    <>
                      <td className="num">{formatMoney(totalWilo)}</td>
                      <td className="num">{formatMoney(totalIngrid)}</td>
                    </>
                  )}
                  <td className="num">{formatMoney(totalAll)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Category Detail & Notes Sheet (with tap-to-edit on every movement) */}
      {selectedRow && (
        <div className="sheet-backdrop" onClick={() => setSelectedCat(null)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <strong style={{ fontSize: '1rem' }}>
                {getCategoryIcon(selectedRow.category, data.categories)} {selectedRow.category}
              </strong>
              <button type="button" className="mini-btn" onClick={() => setSelectedCat(null)}>
                Cerrar
              </button>
            </div>
            <div className="sheet-body">
              <div className="detail-formula-box">
                <strong>Cálculo:</strong> Wilo ({formatMoney(selectedRow.values.WILO)}) + Ingrid (
                {formatMoney(selectedRow.values.INGRID)}) = <strong>{formatMoney(selectedRow.total)}</strong> ·{' '}
                {selectedRow.entries.length} movimientos (toca uno para editar o borrar)
              </div>
              {selectedRow.entries
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className="detail-entry interactive-item"
                    style={{ textAlign: 'left', width: '100%' }}
                    onClick={() => setEditingExpense(entry)}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text)' }}>
                        {entry.date} · {entry.person}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                        {METHOD_LABELS[entry.method]}
                        {entry.cardLast4 ? ` ••${entry.cardLast4}` : ''}
                        {entry.cellRef ? ` · ${entry.cellRef}` : ''}
                      </div>
                      {entry.note && <div className="detail-note">📝 {entry.note}</div>}
                      {entry.warning && <div className="detail-warning">⚠️ {entry.warning}</div>}
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <strong style={{ fontSize: '0.9rem', whiteSpace: 'nowrap', color: 'var(--text)' }}>
                        {formatMoney(entry.amount)}
                      </strong>
                      <div className="muted" style={{ fontSize: '0.7rem' }}>Editar ›</div>
                    </div>
                  </button>
                ))}
            </div>
          </div>
        </div>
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
