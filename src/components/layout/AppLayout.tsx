import { NavLink, Outlet } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Registrar', icon: '➕', end: true },
  { to: '/resumen', label: 'General', icon: '📊', end: false },
  { to: '/movimientos', label: 'Movimientos', icon: '🧾', end: false },
  { to: '/ahorros', label: 'Ahorros', icon: '🏦', end: false },
  { to: '/mas', label: 'Más', icon: '☰', end: false },
]

export function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Menú principal">
        <div className="sidebar-brand">
          <strong>Cuentas JM</strong>
          <span>Wilo & Ingrid</span>
        </div>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </aside>

      <main className="app-main">
        <Outlet />
      </main>

      <nav className="bottom-nav" aria-label="Navegación inferior">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
