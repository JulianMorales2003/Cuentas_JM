import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout.tsx'
import { BankPage } from '../features/bank/BankPage.tsx'
import { CashPage } from '../features/cash/CashPage.tsx'
import { DataPage } from '../features/data/DataPage.tsx'
import { ExpensesPage } from '../features/expenses/ExpensesPage.tsx'
import { LoansPage } from '../features/loans/LoansPage.tsx'
import { ProfileSelect } from '../features/profiles/ProfileSelect.tsx'
import { SummaryPage } from '../features/summary/SummaryPage.tsx'
import { AppProvider, useApp } from './AppContext.tsx'

function AppRoutes() {
  const { profile, loading } = useApp()
  if (loading) return <p className="loading">Cargando…</p>
  if (!profile) return <ProfileSelect />
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<SummaryPage />} />
        <Route path="/gastos-casa" element={<ExpensesPage key="casa" scope="casa" />} />
        <Route path="/gastos-personales" element={<ExpensesPage key="personal" scope="personal" />} />
        <Route path="/efectivo" element={<CashPage />} />
        <Route path="/banco" element={<BankPage />} />
        <Route path="/prestamos" element={<LoansPage />} />
        <Route path="/datos" element={<DataPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <AppProvider>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </AppProvider>
  )
}
