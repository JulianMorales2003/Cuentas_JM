import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '../../app/AppContext.tsx'

const NAV_ITEMS = [
  { to: '/', label: 'Registrar', icon: '➕', end: true },
  { to: '/resumen', label: 'Resumen', icon: '📊', end: false },
  { to: '/movimientos', label: 'Movimientos', icon: '🧾', end: false },
  { to: '/ahorros', label: 'Ahorros', icon: '🏦', end: false },
  { to: '/mas', label: 'Más', icon: '☰', end: false },
]

export function AppLayout() {
  const { theme, toggleTheme } = useApp()

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Menú principal">
        <div className="sidebar-brand">
          <div className="brand-badge">💰</div>
          <div>
            <strong>Cuentas JM</strong>
            <span>Wilo & Ingrid · 2027</span>
          </div>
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

        <div className="sidebar-footer">
          <div className="theme-switch" role="group" aria-label="Tema visual">
            <button
              type="button"
              className={`theme-btn${theme === 'light' ? ' active' : ''}`}
              onClick={() => theme !== 'light' && toggleTheme()}
            >
              ☀️ Claro
            </button>
            <button
              type="button"
              className={`theme-btn${theme === 'dark' ? ' active' : ''}`}
              onClick={() => theme !== 'dark' && toggleTheme()}
            >
              🌙 Noche
            </button>
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="mobile-top-bar">
          <div className="mobile-brand">
            <span className="brand-badge" style={{ width: 28, height: 28, fontSize: '0.85rem', borderRadius: 8 }}>
              💰
            </span>
            <strong>Cuentas JM</strong>
          </div>
          <button
            type="button"
            className="theme-pill-mobile"
            onClick={toggleTheme}
            aria-label="Cambiar tema claro u oscuro"
          >
            {theme === 'light' ? '🌙 Noche' : '☀️ Claro'}
          </button>
        </div>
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
