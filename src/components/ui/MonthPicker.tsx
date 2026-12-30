import { useApp } from '../../app/AppContext.tsx'
import { monthLabel, shiftMonth } from '../../utils/dates.ts'

export function MonthPicker() {
  const { month, setMonth } = useApp()
  return (
    <div className="month-picker">
      <button aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
      <label>
        <span>{monthLabel(month)}</span>
        <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
      </label>
      <button aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
    </div>
  )
}
