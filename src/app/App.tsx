import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './AppContext.tsx'
import { AppLayout } from '../components/layout/AppLayout.tsx'
import { LoginPage } from '../features/auth/LoginPage.tsx'
import { QuickRegisterPage } from '../features/register/QuickRegisterPage.tsx'
import { OverviewPage } from '../features/overview/OverviewPage.tsx'
import { MovementsPage } from '../features/movements/MovementsPage.tsx'
import { SavingsPage } from '../features/savings/SavingsPage.tsx'
import { MorePage } from '../features/more/MorePage.tsx'

function AppRoutes() {
  const { authLoading, loading, session } = useApp()
  if (authLoading) return <div className="loading">Verificando sesión...</div>
  if (!session) return <LoginPage />
  if (loading) return <div className="loading">Cargando cuentas desde Supabase...</div>

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<QuickRegisterPage />} />
        <Route path="/resumen" element={<OverviewPage />} />
        <Route path="/movimientos" element={<MovementsPage />} />
        <Route path="/ahorros" element={<SavingsPage />} />
        <Route path="/mas" element={<MorePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export function App() {
  return (
    <HashRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </HashRouter>
  )
}
