import { Link } from 'react-router-dom'
import { useApp } from '../../app/AppContext.tsx'
import { MonthPicker } from '../../components/ui/MonthPicker.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import { StatCard } from '../../components/ui/StatCard.tsx'
import { cashBalance, inMonth, settlement, sum, summarize } from '../../domain/calculations.ts'
import { PEOPLE } from '../../domain/types.ts'
import { backupDate } from '../../services/storage/localStorageRepository.ts'
import { currentMonth } from '../../utils/dates.ts'
import { formatMoney } from '../../utils/money.ts'
import { SummaryTable } from './SummaryTable.tsx'

export function SummaryPage() {
  const { data, profile, month } = useApp()
  const expenses = inMonth(data.expenses, month)
  const house = settlement(expenses)
  const mine = expenses.filter((e) => e.person === profile)
  const creditor = PEOPLE.find((p) => p !== house.debtor)

  return (
    <>
      <PageHeader title="Resumen">
        <MonthPicker />
      </PageHeader>
      {!data.expenses.length && (
        <p className="card">
          Aún no hay datos. <Link to="/datos">Importa tu Excel</Link> o empieza a registrar gastos.
        </p>
      )}
      {data.expenses.length > 0 && !backupDate.get()?.startsWith(currentMonth()) && (
        <p className="card">
          No has guardado respaldo este mes. <Link to="/datos">Descargarlo ahora</Link>
        </p>
      )}
      <div className="stats">
        <StatCard label="Gastos de la casa" value={house.half * 2} hint={`Mitad: ${formatMoney(house.half)}`} />
        <StatCard label={`Mis gastos (${profile})`} value={sum(mine)} hint="Casa + personales" />
        <StatCard label="Mi efectivo" value={cashBalance(data, profile!, month).balance} hint="Saldo al cierre del mes" />
      </div>
      <p className="card">
        {house.debtor
          ? <>Para quedar 50/50, <strong>{house.debtor}</strong> le debe <strong>{formatMoney(house.difference)}</strong> a <strong>{creditor}</strong>.</>
          : 'Los gastos de la casa están a mano este mes.'}
      </p>
      <h2>Casa</h2>
      <SummaryTable rows={summarize(expenses, 'casa')} />
      <h2>Personales</h2>
      <SummaryTable rows={summarize(expenses, 'personal')} />
    </>
  )
}
