import { useState } from 'react'
import { formatMoney } from '../../utils/money.ts'

interface MonthBar {
  month: string
  wilo: number
  ingrid: number
  total: number
}

const SHORT_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export function MonthlyBarChart({
  months,
  activeMonth,
  onSelectMonth,
}: {
  months: MonthBar[]
  activeMonth: string
  onSelectMonth: (monthKey: string) => void
}) {
  const [focused, setFocused] = useState<string | null>(null)
  const maxTotal = Math.max(1, ...months.map((m) => m.total))
  const highlighted = months.find((m) => m.month === (focused ?? activeMonth)) ?? months[0]

  return (
    <div>
      {highlighted && (
        <div className="bar-tooltip-pill">
          <span>{highlighted.month}:</span>
          <strong>{formatMoney(highlighted.total)}</strong>
        </div>
      )}
      <div className="vbars-grid" role="list" aria-label="Gastos por mes">
        {months.map((m, idx) => {
          const pct = Math.max(4, Math.round((m.total / maxTotal) * 100))
          const isSelected = m.month === activeMonth
          const isHovered = m.month === focused
          return (
            <button
              key={m.month}
              type="button"
              className={`vbar-col${isSelected || isHovered ? ' active' : ''}`}
              onMouseEnter={() => setFocused(m.month)}
              onMouseLeave={() => setFocused(null)}
              onClick={() => onSelectMonth(m.month)}
              title={`${SHORT_MONTHS[idx]}: ${formatMoney(m.total)}`}
            >
              <div className="vbar-track">
                <div
                  className="vbar-fill"
                  style={{ height: `${m.total > 0 ? pct : 3}%` }}
                />
              </div>
              <span className="vbar-label">{SHORT_MONTHS[idx]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
