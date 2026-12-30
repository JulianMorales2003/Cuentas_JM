import { formatMoney } from '../../utils/money.ts'

export interface Entry {
  id: string
  date: string
  text: string
  amount: number
}

export function EntryList({ entries, onDelete, empty }: { entries: Entry[]; onDelete: (id: string) => void; empty: string }) {
  if (!entries.length) return <p className="muted">{empty}</p>
  return (
    <table className="table">
      <tbody>
        {entries.map((e) => (
          <tr key={e.id}>
            <td className="nowrap">{e.date}</td>
            <td>{e.text}</td>
            <td className={`num ${e.amount < 0 ? 'negative' : ''}`}>{formatMoney(e.amount)}</td>
            <td className="num">
              <button
                className="icon"
                aria-label="Eliminar"
                onClick={() => confirm(`¿Eliminar ${formatMoney(e.amount)} del ${e.date}?`) && onDelete(e.id)}
              >
                ✕
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
