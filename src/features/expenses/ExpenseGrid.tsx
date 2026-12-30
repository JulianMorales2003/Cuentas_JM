import { useApp } from '../../app/AppContext.tsx'
import { METHOD_LABELS } from '../../config/categories.ts'
import { sum } from '../../domain/calculations.ts'
import { categoriesFor } from '../../domain/categories.ts'
import { METHODS, type Expense, type Method, type Scope } from '../../domain/types.ts'
import { daysInMonth, isoDate } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { formatNumber, parseAmount } from '../../utils/money.ts'

/** Planilla concepto × día, igual que la hoja del Excel. */
export function ExpenseGrid({ scope, expenses }: { scope: Scope; expenses: Expense[] }) {
  const { data, profile, month, update } = useApp()
  const [year, monthNumber] = month.split('-').map(Number)
  const days = Array.from({ length: daysInMonth(year, monthNumber) }, (_, i) => isoDate(year, monthNumber, i + 1))

  function setCell(date: string, method: Method, category: string, input: HTMLInputElement, current: number) {
    const amount = input.value.trim() === '' ? 0 : parseAmount(input.value)
    if (amount === null) {
      input.value = current ? formatNumber(current) : ''
      return
    }
    input.value = amount ? formatNumber(amount) : ''
    if (amount === current) return
    update((d) => {
      const others = d.expenses.filter(
        (e) => !(e.person === profile && e.scope === scope && e.date === date && e.method === method && e.category === category),
      )
      return { ...d, expenses: amount ? [...others, { id: newId(), date, person: profile!, scope, method, category, amount }] : others }
    })
  }

  return (
    <div className="grid-wrapper">
      <table className="table grid">
        <thead>
          <tr>
            <th className="sticky">Concepto</th>
            {days.map((d) => <th key={d}>{Number(d.slice(8))}</th>)}
            <th>Total</th>
          </tr>
        </thead>
        {METHODS.map((method) => {
          const rows = expenses.filter((e) => e.method === method)
          const categories = [...new Set([...categoriesFor(data, scope, method), ...rows.map((e) => e.category)])]
          return (
            <tbody key={method}>
              <tr className="group"><th className="sticky">{METHOD_LABELS[method]}</th><td colSpan={days.length + 1} /></tr>
              {categories.map((category) => {
                const inRow = rows.filter((e) => e.category === category)
                return (
                  <tr key={category}>
                    <th className="sticky">{category}</th>
                    {days.map((date) => {
                      const value = sum(inRow.filter((e) => e.date === date))
                      return (
                        <td key={date}>
                          <input
                            key={`${date}-${value}`}
                            aria-label={`${category}, ${METHOD_LABELS[method]}, ${date}`}
                            defaultValue={value ? formatNumber(value) : ''}
                            onBlur={(e) => setCell(date, method, category, e.target, value)}
                            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                          />
                        </td>
                      )
                    })}
                    <td className="num total">{formatNumber(sum(inRow))}</td>
                  </tr>
                )
              })}
              <tr className="subtotal">
                <th className="sticky">Total {METHOD_LABELS[method].toLowerCase()}</th>
                {days.map((date) => <td key={date} className="num">{formatNumber(sum(rows.filter((e) => e.date === date))) }</td>)}
                <td className="num total">{formatNumber(sum(rows))}</td>
              </tr>
            </tbody>
          )
        })}
      </table>
    </div>
  )
}
