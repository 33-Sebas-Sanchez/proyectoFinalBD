import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { navegacionPorRol } from '../../lib/nav'
import { cn } from '../../lib/cn'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { PixelSprite } from '../ui/PixelSprite'

export function AppShell() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const secciones = navegacionPorRol(session?.rol)

  function salir() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <aside className={cn('sidebar', menuOpen && 'sidebar--open')}>
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <PixelSprite name="book" size={40} />
          </div>
          <div>
            <div className="sidebar__title">Pixecodex</div>
            <div className="sidebar__subtitle">Inventario · ventas</div>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Cerrar menú"
          >
            [X]
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Navegación principal">
          {secciones.map((section) => (
            <div className="nav-section" key={section.label}>
              <span className="nav-section__label">{section.label}</span>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn('nav-link', isActive && 'nav-link--active')
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="nav-link__icon">
                    <PixelSprite name={item.icon} size={32} />
                  </span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__session">
            <span className="sidebar__session-name">
              {session?.nombreCompleto ?? 'Sesión'}
            </span>
            <span className="sidebar__meta">
              {session?.rol} · sede #{session?.idSede}
            </span>
          </div>
          <Button variant="ghost" size="sm" block onClick={salir}>
            [&lt;] Cerrar sesión
          </Button>
          <span className="sidebar__meta">PostgreSQL 18 · 2026</span>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <button
            type="button"
            className="btn btn--ghost btn--sm sidebar-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Abrir o cerrar menú"
            aria-expanded={menuOpen}
          >
            [=]
          </button>
          <div>
            <div className="topbar__title">
              Sistema de inventario, compras y ventas
            </div>
            <div className="topbar__meta">
              Pixecodex · {session?.rol ?? 'sin sesión'}
            </div>
          </div>
          <div className="topbar__actions">
            <Badge tone="ok">[■] SESIÓN ACTIVA</Badge>
            <span className="topbar__user">
              {session?.nombreUsuario} · {session?.cargo}
            </span>
          </div>
        </header>

        <main className="main">
          <Outlet />
        </main>

        <footer className="app-footer">
          Proyecto Final de Bases de Datos · Universidad Distrital · 2026
        </footer>
      </div>
    </div>
  )
}
