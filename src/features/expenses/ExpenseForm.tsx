import { useState, type FormEvent } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { AmountInput } from '../../components/ui/AmountInput.tsx'
import { CATEGORIES, METHOD_LABELS } from '../../config/categories.ts'
import { METHODS, type Method, type Scope } from '../../domain/types.ts'
import { todayIso } from '../../utils/dates.ts'
import { newId } from '../../utils/id.ts'
import { parseAmount } from '../../utils/money.ts'

export function ExpenseForm({ scope }: { scope: Scope }) {
  const { profile, month, setMonth, update } = useApp()
  const defaultDate = () => (todayIso().startsWith(month) ? todayIso() : `${month}-01`)
  const [chosenDate, setDate] = useState('')
  const [method, setMethod] = useState<Method>('efectivo')
  const [category, setCategory] = useState(CATEGORIES[scope].efectivo[0])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const date = chosenDate.startsWith(month) ? chosenDate : defaultDate()

  function submit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(text)
    if (!amount) return setError('Escribe un valor válido, por ejemplo 11900+5300')
    update((d) => ({ ...d, expenses: [...d.expenses, { id: newId(), date, person: profile!, scope, method, category, amount }] }))
    setText('')
    setError('')
  }

  return (
    <form className="card form" onSubmit={submit}>
      <label>
        Fecha
        <input type="date" required value={date} onChange={(e) => { setDate(e.target.value); if (e.target.value) setMonth(e.target.value.slice(0, 7)) }} />
      </label>
      <label>
        Medio de pago
        <select value={method} onChange={(e) => { const m = e.target.value as Method; setMethod(m); setCategory(CATEGORIES[scope][m][0]) }}>
          {METHODS.map((m) => <option key={m} value={m}>{METHOD_LABELS[m]}</option>)}
        </select>
      </label>
      <label>
        Concepto
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES[scope][method].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>
        Valor
        <AmountInput value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="submit">Agregar gasto</button>
      {error && <p className="error">{error}</p>}
    </form>
  )
}
