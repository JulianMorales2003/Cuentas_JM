import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AmountInput } from '../../components/ui/AmountInput.tsx'
import { EntryList } from '../../components/ui/EntryList.tsx'
import { MonthPicker } from '../../components/ui/MonthPicker.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { StatCard } from '../../components/ui/StatCard.tsx'
import { byDate, inMonth, sum } from '../../domain/calculations.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { parseAmount } from '../../utils/money.ts'

export function BankPage() {
  const { data, month, setMonth, update } = useApp()
  const [chosenDate, setDate] = useState('')
  const [kind, setKind] = useState<'ingreso' | 'retiro'>('retiro')
  const [concept, setConcept] = useState('')
  const [text, setText] = useState('')
  const date = chosenDate.startsWith(month) ? chosenDate : todayIso().startsWith(month) ? todayIso() : `${month}-01`
  const movements = inMonth(data.bank, month).sort(byDate)
  const balance = sum(data.bank.filter((m) => m.date.slice(0, 7) <= month))

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = parseAmount(text)
    if (!value) return
    const amount = kind === 'retiro' ? -Math.abs(value) : Math.abs(value)
    update((d) => ({ ...d, bank: [...d.bank, { id: newId(), date, amount, concept: concept.trim() }] }))
    setText('')
    setConcept('')
  }

  return (
    <>
      <PageHeader title="Cuenta Caja Social">
        <MonthPicker />
      </PageHeader>
      <div className="stats">
        <StatCard label="Ingresos del mes" value={sum(movements.filter((m) => m.amount > 0))} />
        <StatCard label="Retiros del mes" value={sum(movements.filter((m) => m.amount < 0))} />
        <StatCard label="Saldo al cierre del mes" value={balance} />
      </div>
      <form className="card form" onSubmit={submit}>
        <label>Fecha<input type="date" required value={date} onChange={(e) => { setDate(e.target.value); if (e.target.value) setMonth(e.target.value.slice(0, 7)) }} /></label>
        <label>Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="retiro">Retiro</option>
            <option value="ingreso">Ingreso</option>
          </select>
        </label>
        <label>Objeto<input required value={concept} onChange={(e) => setConcept(e.target.value)} /></label>
        <label>Valor<AmountInput value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button type="submit">Agregar movimiento</button>
      </form>
      <EntryList
        entries={movements.map((m) => ({ ...m, text: m.concept }))}
        empty="Sin movimientos este mes."
        onDelete={(id) => update((d) => ({ ...d, bank: d.bank.filter((m) => m.id !== id) }))}
      />
    </>
  )
}
