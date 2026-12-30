import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '../../app/AppContext.tsx'

const LINKS = [
  ['/', 'Resumen'],
  ['/gastos-casa', 'Gastos casa'],
  ['/gastos-personales', 'Personales'],
  ['/efectivo', 'Efectivo'],
  ['/banco', 'Banco'],
  ['/prestamos', 'Préstamos'],
  ['/datos', 'Datos'],
]

export function AppLayout() {
  const { profile, setProfile } = useApp()
  return (
    <div className={`layout theme-${profile?.toLowerCase()}`}>
      <header className="topbar">
        <strong className="brand">Cuentas JM</strong>
        <nav>
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end>
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="profile-chip" onClick={() => setProfile(null)} title="Cambiar de perfil">
          {profile} ⇄
        </button>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
