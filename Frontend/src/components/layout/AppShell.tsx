import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { NAV_SECTIONS } from '../../lib/nav'
import { cn } from '../../lib/cn'
import { PixelSprite } from '../ui/PixelSprite'

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="app-shell">
      <aside className={cn('sidebar', menuOpen && 'sidebar--open')}>
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <PixelSprite name="book" size={28} />
          </div>
          <div>
            <div className="sidebar__title">Códice</div>
            <div className="sidebar__subtitle">Pixelado · BD</div>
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
          {NAV_SECTIONS.map((section) => (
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
                  <span className="nav-link__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <span className="badge badge--neutral">v0.1 · demo</span>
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
            <div className="topbar__title">Sistema de inventario, compras y ventas</div>
            <div className="topbar__meta">Códice Pixelado · avance de interfaz</div>
          </div>
          <div className="topbar__actions">
            <span className="badge badge--ok">[■] EN LÍNEA</span>
            <span className="topbar__user">sesión demo</span>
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
