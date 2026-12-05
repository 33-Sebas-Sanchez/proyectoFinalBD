import { useCallback, useEffect, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Loading } from '../components/ui/Loading'
import { PixelSprite } from '../components/ui/PixelSprite'
import { StatCard } from '../components/ui/StatCard'
import { useAuth } from '../context/useAuth'
import { SERVICE_URLS } from '../lib/endpoints'
import type { Servicio } from '../lib/endpoints'

type HealthResponse = {
  status?: string
  service?: string
  database?: {
    status?: string
    version?: string
    error?: string
  }
}

type EstadoServicio = 'operando' | 'degradado' | 'caido'

type ServicioStatus = {
  id: Servicio
  nombre: string
  descripcion: string
  url: string
  estado: EstadoServicio
  baseActiva: boolean
  latenciaMs: number | null
  detalle: string
}

const CATALOGO_SERVICIOS: Array<{
  id: Servicio
  nombre: string
  descripcion: string
}> = [
  {
    id: 'catalogo',
    nombre: 'Catálogo y terceros',
    descripcion: 'Sedes, almacenes, productos, proveedores y clientes',
  },
  {
    id: 'compras',
    nombre: 'Compras y abastecimiento',
    descripcion: 'Órdenes de compra y recepciones de mercancía',
  },
  {
    id: 'inventarios',
    nombre: 'Inventarios y transferencias',
    descripcion: 'Existencias por sede y traslados entre bodegas',
  },
  {
    id: 'ventas',
    nombre: 'Ventas y pagos',
    descripcion: 'Pedidos, abonos y devoluciones',
  },
  {
    id: 'identidad',
    nombre: 'Identidad y accesos',
    descripcion: 'Autenticación, personal y auditoría de accesos',
  },
  {
    id: 'reportes',
    nombre: 'Reportes consolidados',
    descripcion: 'Vistas ejecutivas y consolidado por sede',
  },
]

const HEALTH_TIMEOUT_MS = 5000

async function consultarServicio(item: {
  id: Servicio
  nombre: string
  descripcion: string
}): Promise<ServicioStatus> {
  const baseUrl = SERVICE_URLS[item.id]
  const inicio = performance.now()
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    const latenciaMs = Math.round(performance.now() - inicio)

    if (!res.ok) {
      return {
        ...item,
        url: baseUrl,
        estado: 'caido',
        baseActiva: false,
        latenciaMs,
        detalle: `Respuesta HTTP ${res.status}`,
      }
    }

    const body = (await res.json()) as HealthResponse
    const baseActiva = body.database?.status === 'up'

    if (!baseActiva) {
      return {
        ...item,
        url: baseUrl,
        estado: 'degradado',
        baseActiva: false,
        latenciaMs,
        detalle: body.database?.error ?? 'Sin conexión a la base de datos',
      }
    }

    return {
      ...item,
      url: baseUrl,
      estado: 'operando',
      baseActiva: true,
      latenciaMs,
      detalle: 'Servicio y base de datos en línea',
    }
  } catch (err) {
    const esTimeout = err instanceof Error && err.name === 'AbortError'
    return {
      ...item,
      url: baseUrl,
      estado: 'caido',
      baseActiva: false,
      latenciaMs: null,
      detalle: esTimeout
        ? 'Tiempo de espera agotado (5 s)'
        : 'Sin conexión con el servicio',
    }
  } finally {
    window.clearTimeout(timer)
  }
}

function horaActual(): string {
  return new Date().toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function EstadoServiciosPage() {
  const { session } = useAuth()
  const esAdmin = session?.rol === 'Administrador'

  const [items, setItems] = useState<ServicioStatus[]>([])
  const [cargando, setCargando] = useState(esAdmin)
  const [ultimaRevision, setUltimaRevision] = useState<string | null>(null)

  const verificarTodos = useCallback(async () => {
    setCargando(true)
    const resultados = await Promise.all(CATALOGO_SERVICIOS.map(consultarServicio))
    setItems(resultados)
    setUltimaRevision(horaActual())
    setCargando(false)
  }, [])

  useEffect(() => {
    if (!esAdmin) return
    let activo = true
    Promise.all(CATALOGO_SERVICIOS.map(consultarServicio)).then((resultados) => {
      if (!activo) return
      setItems(resultados)
      setUltimaRevision(horaActual())
      setCargando(false)
    })
    return () => {
      activo = false
    }
  }, [esAdmin])

  if (!esAdmin) {
    return (
      <div className="page">
        <header className="page__header">
          <div>
            <span className="page__eyebrow">Sistema · acceso restringido</span>
            <h1 className="page__title">Estado de servicios</h1>
          </div>
        </header>
        <Card title="Acceso denegado" meta={session?.rol ?? 'sin rol'}>
          <p className="muted">
            Solo el perfil Administrador puede consultar el estado técnico de
            los servicios.
          </p>
        </Card>
      </div>
    )
  }

  const operando = items.filter((s) => s.estado === 'operando').length
  const basesActivas = items.filter((s) => s.baseActiva).length
  const latencias = items
    .map((s) => s.latenciaMs)
    .filter((ms): ms is number => ms !== null)
  const latenciaPromedio =
    latencias.length > 0
      ? Math.round(latencias.reduce((acc, ms) => acc + ms, 0) / latencias.length)
      : null

  const todoOk = items.length > 0 && operando === items.length
  const bannerTitulo = cargando
    ? 'Verificando estado de los servicios…'
    : todoOk
      ? 'Todos nuestros servicios están funcionando'
      : operando > 0
        ? 'Algunos servicios presentan intermitencias'
        : 'Servicios fuera de línea'

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Sistema · monitoreo</span>
          <h1 className="page__title">Estado de servicios</h1>
          <p className="page__subtitle">
            Disponibilidad en tiempo real de cada módulo y su conexión a datos.
          </p>
        </div>
        <div className="page__actions">
          <Button
            variant="accent"
            size="sm"
            disabled={cargando}
            onClick={() => void verificarTodos()}
          >
            {cargando ? '[..] Verificando…' : '[R] Verificar ahora'}
          </Button>
        </div>
      </header>

      <section className="hero-banner">
        <PixelSprite name={todoOk || cargando ? 'spark' : 'alert'} size={56} />
        <div className="hero-banner__content">
          <div className="row">
            {!cargando && (
              <Badge tone={todoOk ? 'ok' : 'warn'}>
                {todoOk ? '[■] OPERATIVO' : '[!] CON NOVEDADES'}
              </Badge>
            )}
            {ultimaRevision && (
              <span className="card__meta">Última revisión: {ultimaRevision}</span>
            )}
          </div>
          <h2 className="hero-banner__title">{bannerTitulo}</h2>
          <p className="hero-banner__text">
            {cargando
              ? 'Consultando /api/health en los seis módulos…'
              : `${operando} de ${items.length} módulos operando con normalidad.`}
          </p>
        </div>
      </section>

      {cargando && items.length === 0 ? (
        <Loading text="Consultando disponibilidad de los servicios…" />
      ) : (
        <>
          <section className="grid grid--3">
            <StatCard
              label="Módulos operando"
              value={`${operando} / ${items.length}`}
              hint={todoOk ? 'Sin interrupciones' : 'Revisa los módulos marcados'}
              tone={todoOk ? 'primary' : 'accent'}
            />
            <StatCard
              label="Bases conectadas"
              value={`${basesActivas} / ${items.length}`}
              hint="Conexión verificada en vivo"
              tone="border"
            />
            <StatCard
              label="Latencia promedio"
              value={latenciaPromedio !== null ? `${latenciaPromedio} ms` : '—'}
              hint="Tiempo de respuesta HTTP"
              tone="border"
            />
          </section>

          <Card
            title="Detalle por servicio"
            meta="actualización bajo demanda"
            footer={
              <div className="row">
                <Badge tone="ok">[■] Operando</Badge>
                <Badge tone="warn">[!] Base caída</Badge>
                <Badge tone="info">[X] Fuera de línea</Badge>
              </div>
            }
          >
            <div className="status-list">
              {items.map((svc) => (
                <div className="status-row" key={svc.id}>
                  <div className="status-row__info">
                    <div className="status-row__title">{svc.nombre}</div>
                    <div className="status-row__desc">{svc.descripcion}</div>
                    <div className="status-row__meta">
                      {svc.url} · {svc.detalle}
                    </div>
                  </div>
                  <div className="status-row__right">
                    <span className="status-row__latency">
                      {svc.latenciaMs !== null ? `${svc.latenciaMs} ms` : '—'}
                    </span>
                    {svc.estado === 'operando' ? (
                      <Badge tone="ok">[■] Operando</Badge>
                    ) : svc.estado === 'degradado' ? (
                      <Badge tone="warn">[!] Base caída</Badge>
                    ) : (
                      <Badge tone="info">[X] Fuera de línea</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
