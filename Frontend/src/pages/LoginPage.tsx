import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Field'
import { PixelDivider } from '../components/ui/PixelDivider'
import { PixelSprite } from '../components/ui/PixelSprite'
import { useAuth } from '../context/useAuth'
import { loginRequest } from '../lib/auth-api'
import { mensajeDeError } from '../lib/api'

const DEMO_USERS = [
  { usuario: 'user1', clave: 'pwd1', rol: 'Administrador' },
  { usuario: 'user2', clave: 'pwd2', rol: 'Gerencia' },
  { usuario: 'user4', clave: 'pwd4', rol: 'Inventario' },
  { usuario: 'user9', clave: 'pwd9', rol: 'Compras' },
  { usuario: 'user11', clave: 'pwd11', rol: 'Vendedor' },
  { usuario: 'user25', clave: 'pwd25', rol: 'Auditor' }
]

type LocationState = { from?: { pathname?: string } }

export function LoginPage() {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [usuario, setUsuario] = useState('user1')
  const [clave, setClave] = useState('pwd1')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (session) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setEnviando(true)
    try {
      const nuevaSesion = await loginRequest(usuario.trim(), clave)
      login(nuevaSesion)
      const destino =
        (location.state as LocationState | null)?.from?.pathname ?? '/'
      navigate(destino, { replace: true })
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login">
      <section className="login__brand">
        <div className="login__brand-top">
          <div className="sidebar__logo login__logo">
            <PixelSprite name="book" size={96} />
          </div>
          <div>
            <div className="login__wordmark">Pixecodex</div>
            <div className="login__wordmark-sub">Inventario · ventas</div>
          </div>
        </div>

        <div className="login__brand-copy">
          <span className="page__eyebrow">Proyecto Final · Bases de Datos</span>
          <h1 className="login__title">
            Inventario,
            <br />
            compras y ventas
          </h1>
        </div>

        <div className="login__brand-footer">
          <Badge tone="info">[::] 6 servicios configurados</Badge>
          <span className="login__meta">PostgreSQL 18 · postgres_fdw</span>
        </div>
      </section>

      <section className="login__panel">
        <div className="login__card card card--hero">
          <header className="card__header">
            <div>
              <h2 className="card__title">Iniciar sesión</h2>
              <span className="card__meta">acceso de personal autorizado</span>
            </div>
            <PixelSprite name="user" size={32} />
          </header>

          <form className="card__body stack" onSubmit={onSubmit}>
            <Input
              label="Usuario"
              name="usuario"
              autoComplete="username"
              value={usuario}
              onChange={(event) => setUsuario(event.target.value)}
              placeholder="user1"
              required
            />
            <Input
              label="Contraseña"
              name="password"
              type="password"
              autoComplete="current-password"
              value={clave}
              onChange={(event) => setClave(event.target.value)}
              placeholder="••••"
              required
            />

            {error && (
              <div className="login__error" role="alert">
                <strong>[!] No se pudo entrar</strong>
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" block disabled={enviando}>
              {enviando ? '[..] Validando…' : '[>] Entrar al sistema'}
            </Button>

            <p className="login__note">
              La sesión se guarda en este navegador. El control real de permisos
              vive en PostgreSQL (RBAC); el backend no emite token.
            </p>
          </form>

          <footer className="card__footer stack stack--tight">
            <PixelDivider label=":: DEMO ::" />
            <div className="row">
              {DEMO_USERS.map((demo) => (
                <Button
                  key={demo.usuario}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setUsuario(demo.usuario)
                    setClave(demo.clave)
                    setError(null)
                  }}
                >
                  {demo.rol}
                </Button>
              ))}
            </div>
            <span className="login__meta">
              Demo local: userN / pwdN · las cuentas se validan en identidad-service
            </span>
          </footer>
        </div>
      </section>
    </div>
  )
}
