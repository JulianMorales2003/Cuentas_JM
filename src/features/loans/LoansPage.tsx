import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AmountInput } from '../../components/ui/AmountInput.tsx'
import { EntryList } from '../../components/ui/EntryList.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { StatCard } from '../../components/ui/StatCard.tsx'
import { byDate, sum } from '../../domain/calculations.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { parseAmount } from '../../utils/money.ts'

export function LoansPage() {
  const { data, update } = useApp()
  const [date, setDate] = useState(todayIso)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<'prestamo' | 'abono'>('prestamo')
  const [text, setText] = useState('')
  const names = [...new Set(data.loans.map((l) => l.name))]

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseAmount(text)
    if (!value || !name.trim()) return
    const amount = kind === 'prestamo' ? -Math.abs(value) : Math.abs(value)
    update((d) => ({ ...d, loans: [...d.loans, { id: newId(), date, name: name.trim(), amount }] }))
    setText('')
  }

  return (
    <>
      <PageHeader title="Préstamos" />
      <form className="card form" onSubmit={submit}>
        <label>Fecha<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Persona<input required list="names" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <datalist id="names">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <label>Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="prestamo">Préstamo entregado</option>
            <option value="abono">Abono recibido</option>
          </select>
        </label>
        <label>Valor<AmountInput value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button type="submit">Guardar</button>
      </form>
      {!names.length && <p className="muted">No hay préstamos registrados.</p>}
      {names.map((n) => {
        const loans = data.loans.filter((l) => l.name === n).sort(byDate)
        return (
          <section key={n}>
            <h2>{n}</h2>
            <div className="stats"><StatCard label="Saldo pendiente" value={Math.max(0, -sum(loans))} /></div>
            <EntryList
              entries={loans.map((l) => ({ ...l, text: l.amount < 0 ? 'Préstamo' : 'Abono' }))}
              empty=""
              onDelete={(id) => update((d) => ({ ...d, loans: d.loans.filter((l) => l.id !== id) }))}
            />
          </section>
        )
      })}
    </>
  )
}
