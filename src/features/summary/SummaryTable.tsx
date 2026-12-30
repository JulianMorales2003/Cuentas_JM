import type { SummaryRow } from '../../domain/calculations.ts'
import { PEOPLE } from '../../domain/types.ts'
import { formatNumber } from '../../utils/money.ts'

export function SummaryTable({ rows }: { rows: SummaryRow[] }) {
  if (!rows.length) return <p className="muted">Sin gastos este mes.</p>
  const total = (pick: (r: SummaryRow) => number) => formatNumber(rows.reduce((acc, r) => acc + pick(r), 0))
  return (
    <div className="scroll">
      <table className="table">
        <thead>
          <tr>
            <th>Concepto</th>
            {PEOPLE.map((p) => <th key={p} className="num">{p}</th>)}
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.category}>
              <td>{r.category}</td>
              {PEOPLE.map((p) => <td key={p} className="num">{formatNumber(r.values[p])}</td>)}
              <td className="num">{formatNumber(r.total)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>Total</th>
            {PEOPLE.map((p) => <th key={p} className="num">{total((r) => r.values[p])}</th>)}
            <th className="num">{total((r) => r.total)}</th>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
