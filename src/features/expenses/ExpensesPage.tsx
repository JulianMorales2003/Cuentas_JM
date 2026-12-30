import { useApp } from '../../app/AppContext.tsx'
import { MonthPicker } from '../../components/ui/MonthPicker.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { inMonth, sum } from '../../domain/calculations.ts'
import type { Scope } from '../../domain/types.ts'
import { formatMoney } from '../../utils/money.ts'
import { ExpenseForm } from './ExpenseForm.tsx'
import { ExpenseGrid } from './ExpenseGrid.tsx'

export function ExpensesPage({ scope }: { scope: Scope }) {
  const { data, profile, month } = useApp()
  const expenses = inMonth(data.expenses, month).filter((e) => e.person === profile && e.scope === scope)
  return (
    <>
      <PageHeader title={scope === 'casa' ? 'Gastos de la casa' : 'Gastos personales'}>
        <MonthPicker />
      </PageHeader>
      <ExpenseForm scope={scope} />
      <p>Total de {profile} en el mes: <strong>{formatMoney(sum(expenses))}</strong></p>
      <ExpenseGrid scope={scope} expenses={expenses} />
      <p className="muted">También puedes escribir directo en una casilla, incluso sumas como 11900+5300.</p>
    </>
  )
}
