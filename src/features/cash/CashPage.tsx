import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AmountInput } from '../../components/ui/AmountInput.tsx'
import { EntryList } from '../../components/ui/EntryList.tsx'
import { MonthPicker } from '../../components/ui/MonthPicker.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { StatCard } from '../../components/ui/StatCard.tsx'
import { byDate, cashBalance, inMonth } from '../../domain/calculations.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { parseAmount } from '../../utils/money.ts'

export function CashPage() {
  const { data, profile, month, setMonth, update } = useApp()
  const [chosenDate, setDate] = useState('')
  const [text, setText] = useState('')
  const date = chosenDate.startsWith(month) ? chosenDate : todayIso().startsWith(month) ? todayIso() : `${month}-01`
  const { previous, received, spent, balance } = cashBalance(data, profile!, month)
  const entries = inMonth(data.cashIns, month).filter((c) => c.person === profile).sort(byDate)

  function submit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(text)
    if (!amount) return
    update((d) => ({ ...d, cashIns: [...d.cashIns, { id: newId(), date, person: profile!, amount }] }))
    setText('')
  }

  return (
    <>
      <PageHeader title={`Efectivo de ${profile}`}>
        <MonthPicker />
      </PageHeader>
      <div className="stats">
        <StatCard label="Saldo anterior" value={previous} />
        <StatCard label="Retiros / recibido" value={received} />
        <StatCard label="Gastado en efectivo" value={spent} />
        <StatCard label="Saldo" value={balance} />
      </div>
      <form className="card form" onSubmit={submit}>
        <label>Fecha<input type="date" required value={date} onChange={(e) => { setDate(e.target.value); if (e.target.value) setMonth(e.target.value.slice(0, 7)) }} /></label>
        <label>Valor<AmountInput value={text} onChange={(e) => setText(e.target.value)} /></label>
        <button type="submit">Registrar efectivo</button>
      </form>
      <p className="muted">Un valor negativo sirve para corregir el saldo.</p>
      <EntryList
        entries={entries.map((c) => ({ ...c, text: c.amount < 0 ? 'Ajuste' : 'Retiro o dinero recibido' }))}
        empty="Sin entradas de efectivo este mes."
        onDelete={(id) => update((d) => ({ ...d, cashIns: d.cashIns.filter((c) => c.id !== id) }))}
      />
    </>
  )
}
