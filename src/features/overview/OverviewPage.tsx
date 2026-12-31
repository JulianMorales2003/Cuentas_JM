import { useMemo, useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { getCategoryIcon, METHOD_LABELS } from '../../config/categories.ts'
import {
  inMonth,
  inYear,
  monthlyTotalsForYear,
  settlement,
  sum,
  summarize,
  type SummaryRow,
} from '../../domain/calculations.ts'
import type { Scope } from '../../domain/types.ts'
import { formatMoney } from '../../utils/money.ts'

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

const YEARS = ['2027', '2026']

type WhoFilter = 'GENERAL' | 'WILO' | 'INGRID'

export function OverviewPage() {
  const { data, month, setMonth } = useApp()
  const [who, setWho] = useState<WhoFilter>('GENERAL')
  const [viewMode, setViewMode] = useState<'month' | 'year'>('month')
  const [scope, setScope] = useState<Scope>('casa')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedRow, setSelectedRow] = useState<SummaryRow | null>(null)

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
    const set = new Set(filtered.map((e) => e.date))
    return [...set].sort()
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
  const maxMonthTotal = Math.max(1, ...yearMonths.map((m) => m.total))
  const maxCatTotal = Math.max(1, ...rows.map((r) => r.total))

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

      <div className="ov-header">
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

      {/* Filtro rápido de un día con un toque */}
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

      {/* KPIs */}
      {who === 'GENERAL' ? (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Total {scope === 'casa' ? 'Casa' : 'Personal'}</div>
            <div className="kpi-value">{formatMoney(totalAll)}</div>
            <div className="kpi-sub">
              {selectedDay ? `Día ${selectedDay}` : `${scopedExpenses.length} movimientos`}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label" style={{ color: 'var(--wilo)' }}>
              Wilo
            </div>
            <div className="kpi-value">{formatMoney(totalWilo)}</div>
            <div className="kpi-sub">{totalAll > 0 ? Math.round((totalWilo / totalAll) * 100) : 0}% del total</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label" style={{ color: 'var(--ingrid)' }}>
              Ingrid
            </div>
            <div className="kpi-value">{formatMoney(totalIngrid)}</div>
            <div className="kpi-sub">{totalAll > 0 ? Math.round((totalIngrid / totalAll) * 100) : 0}% del total</div>
          </div>
          {scope === 'casa' && (
            <div className="kpi-card">
              <div className="kpi-label">Mitad 50/50</div>
              <div className="kpi-value">{formatMoney(Math.round(houseSplit.half))}</div>
              <div className="kpi-sub">
                {houseSplit.debtor
                  ? `${houseSplit.debtor === 'WILO' ? 'Wilo' : 'Ingrid'} debe ${formatMoney(Math.round(houseSplit.difference))}`
                  : 'Al día'}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label" style={{ color: who === 'WILO' ? 'var(--wilo)' : 'var(--ingrid)' }}>
              Total {who === 'WILO' ? 'Wilo' : 'Ingrid'} ({scope === 'casa' ? 'Casa' : 'Personal'})
            </div>
            <div className="kpi-value">{formatMoney(totalAll)}</div>
            <div className="kpi-sub">
              {selectedDay ? `Día ${selectedDay}` : `${scopedExpenses.length} movimientos`}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Categorías activas</div>
            <div className="kpi-value">{rows.length}</div>
            <div className="kpi-sub">Toca una fila para ver movimientos</div>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="chart-card">
        <div className="section-label" style={{ margin: 0 }}>
          {viewMode === 'month'
            ? 'Principales categorías (toca para ver detalle)'
            : `Gastos por mes en ${selectedYear}`}
        </div>
        <div className="chart-bars">
          {viewMode === 'month'
            ? rows.slice(0, 6).map((row) => (
                <button
                  key={row.category}
                  type="button"
                  className="chart-bar-row"
                  onClick={() => setSelectedRow(row)}
                >
                  <span className="chart-bar-label">
                    {getCategoryIcon(row.category, data.categories)} {row.category}
                  </span>
                  <div className="chart-bar-track">
                    <div
                      className="chart-bar-wilo"
                      style={{ width: `${(row.values.WILO / maxCatTotal) * 100}%` }}
                    />
                    <div
                      className="chart-bar-ingrid"
                      style={{ width: `${(row.values.INGRID / maxCatTotal) * 100}%` }}
                    />
                  </div>
                  <span className="chart-bar-val">{formatMoney(row.total)}</span>
                </button>
              ))
            : yearMonths.map((m, idx) => (
                <button
                  key={m.month}
                  type="button"
                  className="chart-bar-row"
                  onClick={() => {
                    setMonth(m.month)
                    setViewMode('month')
                    setSelectedDay(null)
                  }}
                >
                  <span className="chart-bar-label">{MONTH_NAMES[idx].slice(0, 3)}</span>
                  <div className="chart-bar-track">
                    <div
                      className="chart-bar-wilo"
                      style={{ width: `${(m.wilo / maxMonthTotal) * 100}%` }}
                    />
                    <div
                      className="chart-bar-ingrid"
                      style={{ width: `${(m.ingrid / maxMonthTotal) * 100}%` }}
                    />
                  </div>
                  <span className="chart-bar-val">{formatMoney(m.total)}</span>
                </button>
              ))}
        </div>
      </div>

      {/* Year-by-month table */}
      {viewMode === 'year' && (
        <div className="summary-table-wrap">
          <table className="summary-table">
            <thead>
              <tr>
                <th>Mes</th>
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
              {yearMonths.map((m, idx) => (
                <tr
                  key={m.month}
                  onClick={() => {
                    setMonth(m.month)
                    setViewMode('month')
                    setSelectedDay(null)
                  }}
                >
                  <td>
                    <span className="cat-cell-text">{MONTH_NAMES[idx]}</span>
                  </td>
                  {who === 'GENERAL' && (
                    <>
                      <td className="num">{formatMoney(m.wilo)}</td>
                      <td className="num">{formatMoney(m.ingrid)}</td>
                    </>
                  )}
                  <td className="num">
                    <strong>{formatMoney(m.total)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>TOTAL {selectedYear}</td>
                {who === 'GENERAL' && (
                  <>
                    <td className="num">{formatMoney(totalWilo)}</td>
                    <td className="num">{formatMoney(totalIngrid)}</td>
                  </>
                )}
                <td className="num">{formatMoney(totalAll)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Clean category summary table */}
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
                <tr key={row.category} onClick={() => setSelectedRow(row)}>
                  <td>
                    <div className="cat-cell">
                      <span>{getCategoryIcon(row.category, data.categories)}</span>
                      <span className="cat-cell-text">{row.category}</span>
                      {row.notesCount > 0 && (
                        <span className="note-dot" title={`${row.notesCount} notas`}>
                          📝
                        </span>
                      )}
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

      {/* Individual movements list when Wilo or Ingrid is selected */}
      {who !== 'GENERAL' && scopedExpenses.length > 0 && (
        <section>
          <div className="section-label">
            Movimientos de {who === 'WILO' ? 'Wilo' : 'Ingrid'} ({scopedExpenses.length})
          </div>
          <div className="today-list">
            {scopedExpenses
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 60)
              .map((entry) => (
                <div key={entry.id} className="today-item">
                  <div className="today-item-main">
                    <span className="today-item-ico">{getCategoryIcon(entry.category, data.categories)}</span>
                    <div className="today-item-info">
                      <div className="today-item-title">{entry.category}</div>
                      <div className="today-item-meta">
                        {entry.date} · {METHOD_LABELS[entry.method]}
                        {entry.cardLast4 ? ` ••${entry.cardLast4}` : ''}
                      </div>
                      {entry.note && <div className="today-item-note">📝 {entry.note}</div>}
                    </div>
                  </div>
                  <strong className="today-item-amt">{formatMoney(entry.amount)}</strong>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Category Detail & Notes Sheet */}
      {selectedRow && (
        <div className="sheet-backdrop" onClick={() => setSelectedRow(null)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-header">
              <strong style={{ fontSize: '1rem' }}>
                {getCategoryIcon(selectedRow.category, data.categories)} {selectedRow.category}
              </strong>
              <button type="button" className="mini-btn" onClick={() => setSelectedRow(null)}>
                Cerrar
              </button>
            </div>
            <div className="sheet-body">
              <div className="detail-formula-box">
                <strong>Cálculo:</strong> Wilo ({formatMoney(selectedRow.values.WILO)}) + Ingrid (
                {formatMoney(selectedRow.values.INGRID)}) = <strong>{formatMoney(selectedRow.total)}</strong> ·{' '}
                {selectedRow.entries.length} movimientos
              </div>
              {selectedRow.entries
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((entry) => (
                  <div key={entry.id} className="detail-entry">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700 }}>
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
                    <strong style={{ fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
                      {formatMoney(entry.amount)}
                    </strong>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
