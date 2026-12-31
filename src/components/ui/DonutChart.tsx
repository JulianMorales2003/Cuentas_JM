import { useState } from 'react'
import { getCategoryIcon } from '../../config/categories.ts'
import type { SummaryRow } from '../../domain/calculations.ts'
import type { CustomCategory } from '../../domain/types.ts'
import { formatMoney } from '../../utils/money.ts'
import { AnimatedMoney } from './AnimatedMoney.tsx'

const PALETTE = [
  '#2563eb',
  '#0ea5e9',
  '#38bdf8',
  '#4f46e5',
  '#64748b',
  '#94a3b8',
]

interface Props {
  rows: SummaryRow[]
  total: number
  customCategories: CustomCategory[]
  onSelectCategory: (row: SummaryRow) => void
}

export function DonutChart({ rows, total, customCategories, onSelectCategory }: Props) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const topRows = rows.slice(0, 5)
  const restRows = rows.slice(5)
  const restTotal = restRows.reduce((s, r) => s + r.total, 0)

  const slices = [
    ...topRows.map((r, i) => ({
      label: r.category,
      icon: getCategoryIcon(r.category, customCategories),
      value: r.total,
      color: PALETTE[i % PALETTE.length],
      row: r,
    })),
    ...(restTotal > 0
      ? [
          {
            label: 'Otras',
            icon: '📦',
            value: restTotal,
            color: PALETTE[5],
            row: restRows[0],
          },
        ]
      : []),
  ]

  const radius = 56
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : null

  return (
    <div className="donut-layout">
      <div className="donut-wrap" aria-label="Gráfico de dona por categoría">
        <svg viewBox="0 0 148 148" className="donut-svg">
          <circle
            cx="74"
            cy="74"
            r={radius}
            fill="none"
            stroke="var(--border)"
            strokeWidth="18"
          />
          {total > 0 &&
            slices.map((s, idx) => {
              const frac = s.value / total
              const dash = Math.max(0, frac * circumference - 2)
              const offset = -cumulative * circumference
              cumulative += frac
              const isActive = hoveredIdx === idx
              return (
                <circle
                  key={s.label}
                  cx="74"
                  cy="74"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={isActive ? 22 : 18}
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  transform="rotate(-90 74 74)"
                  style={{ cursor: 'pointer', transition: 'stroke-width 0.15s ease, stroke-dasharray 0.35s ease' }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => onSelectCategory(s.row)}
                />
              )
            })}
        </svg>
        <div className="donut-center">
          <span className="donut-center-lbl">
            {activeSlice ? activeSlice.label : 'Total'}
          </span>
          <strong className="donut-center-val">
            <AnimatedMoney value={activeSlice ? activeSlice.value : total} />
          </strong>
        </div>
      </div>

      <div className="donut-legend">
        {slices.map((s, idx) => {
          const pct = total > 0 ? Math.round((s.value / total) * 100) : 0
          return (
            <button
              key={s.label}
              type="button"
              className={`legend-row${hoveredIdx === idx ? ' active' : ''}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectCategory(s.row)}
            >
              <span className="legend-dot" style={{ background: s.color }} />
              <span className="legend-name">
                {s.icon} {s.label}
              </span>
              <span className="legend-val">{formatMoney(s.value)}</span>
              <span className="legend-pct">{pct}%</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
