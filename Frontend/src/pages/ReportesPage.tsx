import { useEffect, useMemo, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { BarChart } from '../components/ui/BarChart'
import type { ChartPoint } from '../components/ui/BarChart'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import type { Column } from '../components/ui/DataTable'
import { FilterableDataTable } from '../components/ui/FilterableDataTable'
import { EmptyState } from '../components/ui/EmptyState'
import { Input, Select } from '../components/ui/Field'
import { Loading } from '../components/ui/Loading'
import { mensajeDeError } from '../lib/api'
import { formatCurrency, formatNumber } from '../lib/format'
import { consultarVista, listarVistas } from '../lib/reportes-api'
import type { FilaVista, VistaResumen } from '../lib/reportes-api'

const LIMITES = [25, 50, 100, 200]

const CAMPOS_MONEDA = [
  'monto',
  'valor_',
  'precio',
  'saldo',
  'costo',
  'total_ventas',
  'total_vendido',
  'total_registrado',
  'total_pagado',
  'total_compra',
  'ticket_promedio',
  'valorizacion',
  'variacion',
]
const CAMPOS_FECHA = ['fecha']

const CAMPOS_METRICA_PREFERIDOS = [
  'monto_ventas_completadas',
  'total_vendido',
  'total_registrado',
  'saldo_pendiente',
  'valorizacion_estimada',
  'faltante',
  'cantidad_pendiente',
  'total_unidades_enviadas',
  'unidades_devueltas',
  'porcentaje_devolucion',
  'unidades_inventario',
  'valor_inventario',
  'existencia_actual',
  'pedidos_completados',
  'alertas_stock',
  'total_productos_activos',
  'ticket_promedio',
  'variacion_absoluta',
]

const CAMPOS_ETIQUETA_PREFERIDOS = [
  'periodo',
  'nombre_sede',
  'nombre_producto',
  'sku',
  'nombre_categoria',
  'nivel_alerta',
  'estado_stock',
  'proveedor',
  'cliente',
  'almacen_destino',
  'sede_destino',
  'almacen_origen',
  'sede_origen',
  'nombre_almacen',
  'fragmento_origen',
  'estado',
  'estado_pedido',
  'estado_orden',
]

const MAX_BARRAS = 12

function etiqueta(campo: string): string {
  return campo.replaceAll('_', ' ')
}

function etiquetaVisible(campo: string): string {
  return campo === '__fila' ? 'fila' : etiqueta(campo)
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es')
}

function esMoneda(campo: string): boolean {
  return CAMPOS_MONEDA.some((fragmento) => campo.includes(fragmento))
}

function esFecha(campo: string): boolean {
  return CAMPOS_FECHA.some((fragmento) => campo.includes(fragmento))
}

function formatearCelda(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '—'
  if (typeof valor === 'number') {
    return esMoneda(campo) ? formatCurrency(valor) : formatNumber(valor)
  }
  if (typeof valor === 'boolean') return valor ? 'SÍ' : 'NO'
  if (esFecha(campo) && typeof valor === 'string') {
    const fecha = new Date(valor)
    if (!Number.isNaN(fecha.getTime())) {
      return fecha.toLocaleDateString('es-CO')
    }
  }
  return String(valor)
}

function ordenarPorPreferencia(campos: string[], preferidos: string[]): string[] {
  return [...campos].sort((a, b) => {
    const posicionA = preferidos.indexOf(a)
    const posicionB = preferidos.indexOf(b)
    if (posicionA !== -1 || posicionB !== -1) {
      if (posicionA === -1) return 1
      if (posicionB === -1) return -1
      return posicionA - posicionB
    }
    return a.localeCompare(b, 'es')
  })
}

function camposNumericos(filas: FilaVista[]): string[] {
  if (filas.length === 0) return []
  return Object.keys(filas[0]).filter((campo) => {
    if (campo.startsWith('id_')) return false
    const tieneNumero = filas.some((fila) => typeof fila[campo] === 'number')
    const soloNumeros = filas.every((fila) => {
      const valor = fila[campo]
      return valor === null || valor === undefined || typeof valor === 'number'
    })
    return tieneNumero && soloNumeros
  })
}

function camposEtiqueta(filas: FilaVista[]): string[] {
  if (filas.length === 0) return []
  return Object.keys(filas[0]).filter((campo) => {
    if (campo.startsWith('id_') || esFecha(campo)) return false
    const valores = filas
      .map((fila) => fila[campo])
      .filter((valor) => valor !== null && valor !== undefined && valor !== '')
    if (valores.length === 0) return false
    const soloTexto = valores.every(
      (valor) => typeof valor === 'string' || typeof valor === 'boolean',
    )
    return soloTexto && new Set(valores.map(String)).size > 1
  })
}

function construirPuntos(
  filas: FilaVista[],
  etiquetaCampo: string,
  metrica: string,
): ChartPoint[] {
  if (!etiquetaCampo || !metrica) return []

  if (etiquetaCampo === '__fila') {
    return filas
      .map((fila, indice) => ({
        label: `Fila ${indice + 1}`,
        value: Number(fila[metrica]),
      }))
      .filter((punto) => Number.isFinite(punto.value))
      .slice(0, MAX_BARRAS)
  }

  const agrupado = new Map<string, number>()
  filas.forEach((fila) => {
    const clave = fila[etiquetaCampo]
    const valor = Number(fila[metrica])
    if (clave === null || clave === undefined || clave === '') return
    if (!Number.isFinite(valor)) return
    const texto = String(clave)
    agrupado.set(texto, (agrupado.get(texto) ?? 0) + valor)
  })

  const cronologico = /periodo|mes|fecha|anio|año/i.test(etiquetaCampo)
  const puntos = [...agrupado.entries()].map(([label, value]) => ({ label, value }))

  if (cronologico) {
    puntos.sort((a, b) => a.label.localeCompare(b.label, 'es', { numeric: true }))
    return puntos.slice(-MAX_BARRAS)
  }

  return puntos
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, MAX_BARRAS)
}

function construirColumnas(filas: FilaVista[]): Array<Column<FilaVista>> {
  if (filas.length === 0) return []
  return Object.keys(filas[0]).map((campo) => ({
    key: campo,
    header: etiqueta(campo),
    align: typeof filas[0][campo] === 'number' ? 'right' : 'left',
    render: (fila) => formatearCelda(campo, fila[campo]),
  }))
}

export function ReportesPage() {
  const [vistas, setVistas] = useState<VistaResumen[]>([])
  const [seleccionada, setSeleccionada] = useState('vista_reporte_corporativo')
  const [limite, setLimite] = useState(50)
  const [filas, setFilas] = useState<FilaVista[]>([])
  const [cargandoVistas, setCargandoVistas] = useState(true)
  const [cargandoDatos, setCargandoDatos] = useState(true)
  const [recarga, setRecarga] = useState(0)
  const [busquedaVista, setBusquedaVista] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [metrica, setMetrica] = useState('')
  const [etiquetaCampo, setEtiquetaCampo] = useState('')

  useEffect(() => {
    let activo = true
    listarVistas()
      .then((lista) => {
        if (!activo) return
        setVistas(lista)
        const existe = lista.some((v) => v.vista === seleccionada)
        if (!existe && lista.length > 0) setSeleccionada(lista[0].vista)
      })
      .catch((err) => {
        if (activo) setError(mensajeDeError(err))
      })
      .finally(() => {
        if (activo) setCargandoVistas(false)
      })
    return () => {
      activo = false
    }
    // Solo se listan las vistas una vez al entrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!seleccionada) return
    let activo = true
    consultarVista(seleccionada, limite)
      .then((datos) => {
        if (activo) setFilas(datos)
      })
      .catch((err) => {
        if (activo) {
          setFilas([])
          setError(mensajeDeError(err))
        }
      })
      .finally(() => {
        if (activo) setCargandoDatos(false)
      })
    return () => {
      activo = false
    }
  }, [seleccionada, limite, recarga])

  const columnas = useMemo(() => construirColumnas(filas), [filas])
  const metricas = useMemo(
    () => ordenarPorPreferencia(camposNumericos(filas), CAMPOS_METRICA_PREFERIDOS),
    [filas],
  )
  const etiquetas = useMemo(() => {
    const campos = ordenarPorPreferencia(camposEtiqueta(filas), CAMPOS_ETIQUETA_PREFERIDOS)
    return campos.length > 0 ? campos : filas.length > 0 ? ['__fila'] : []
  }, [filas])
  const metricaActiva = metricas.includes(metrica) ? metrica : (metricas[0] ?? '')
  const etiquetaActiva = etiquetas.includes(etiquetaCampo)
    ? etiquetaCampo
    : (etiquetas[0] ?? '')
  const puntos = useMemo(
    () => construirPuntos(filas, etiquetaActiva, metricaActiva),
    [filas, etiquetaActiva, metricaActiva],
  )
  const totalGraficado = puntos.reduce((suma, punto) => suma + punto.value, 0)
  const formatearValor = metricaActiva && esMoneda(metricaActiva)
    ? formatCurrency
    : formatNumber
  const vistasFiltradas = useMemo(() => {
    const query = normalizar(busquedaVista.trim())
    if (!query) return vistas
    return vistas.filter((vista) =>
      normalizar(`${vista.esquema} ${vista.vista} ${etiqueta(vista.vista)}`).includes(query),
    )
  }, [busquedaVista, vistas])

  return (
    <div className="page">
      <header className="page__header">
        <div>
          <span className="page__eyebrow">Reportes · postgres_fdw</span>
          <h1 className="page__title">Vistas consolidadas</h1>
          <p className="page__subtitle">
            Doce vistas de solo lectura que unen los fragmentos de las seis bases.
          </p>
        </div>
        <div className="page__actions">
          <Badge tone="info">[::] {vistas.length} vistas</Badge>
          <Badge tone="ok">[■] solo lectura</Badge>
        </div>
      </header>

      {error && (
        <Card title="Error al consultar reportes" meta="servicio de reportes">
          <div className="stack">
            <p className="field__error">[!] {error}</p>
            <p className="muted">
              Revisa que reportes-service tenga acceso a la base con las vistas
              creadas y que el límite solicitado sea válido.
            </p>
            <div className="row">
              <Button
                variant="accent"
                size="sm"
                onClick={() => {
                  setCargandoDatos(true)
                  setError(null)
                  setFilas([])
                  setRecarga((actual) => actual + 1)
                }}
              >
                [R] Reintentar
              </Button>
            </div>
          </div>
        </Card>
      )}

      <div className="reportes-layout">
        <Card title="Catálogo de vistas" meta={`${vistas.length} disponibles`}>
          {cargandoVistas ? (
            <Loading text="Leyendo information_schema…" />
          ) : (
            <div className="vista-catalog">
              <Input
                label="Buscar una vista"
                type="search"
                value={busquedaVista}
                onChange={(event) => setBusquedaVista(event.target.value)}
                placeholder="Ej.: alertas, ventas, pendientes"
              />
              <div className="vista-count" aria-live="polite">
                {vistasFiltradas.length} de {vistas.length} vistas
              </div>
              <nav className="vista-list" aria-label="Vistas de reportes">
                {vistasFiltradas.length ? vistasFiltradas.map((vista) => (
                  <button
                    key={`${vista.esquema}.${vista.vista}`}
                    type="button"
                    className={
                      vista.vista === seleccionada
                        ? 'vista-link vista-link--active'
                        : 'vista-link'
                    }
                    onClick={() => {
                      setCargandoDatos(true)
                      setError(null)
                      setFilas([])
                      setSeleccionada(vista.vista)
                    }}
                  >
                    <span className="vista-link__schema">{vista.esquema}</span>
                    <span className="vista-link__name">{etiqueta(vista.vista)}</span>
                  </button>
                )) : (
                  <EmptyState
                    title="No hay vistas con ese nombre"
                    message="Prueba otra palabra o borra la búsqueda."
                  />
                )}
              </nav>
            </div>
          )}
        </Card>

        <div className="stack">
          <Card
            title={etiqueta(seleccionada)}
            meta={`reportes.${seleccionada}`}
            footer={
              <div className="row row--between">
                <span className="muted">
                  {filas.length} fila{filas.length === 1 ? '' : 's'} mostradas
                </span>
                <Select
                  label="Límite"
                  value={limite}
                  onChange={(event) => {
                    setCargandoDatos(true)
                    setError(null)
                    setFilas([])
                    setLimite(Number(event.target.value))
                  }}
                >
                  {LIMITES.map((valor) => (
                    <option key={valor} value={valor}>
                      {valor} filas
                    </option>
                  ))}
                </Select>
              </div>
            }
          >
            {cargandoDatos ? (
              <Loading text="Consultando la vista…" />
            ) : columnas.length === 0 ? (
              <EmptyState
                title="Vista vacía"
                message="La consulta no devolvió filas para el límite seleccionado."
              />
            ) : (
              <FilterableDataTable
                label="filas"
                empty="La vista no devolvió filas."
                columns={columnas}
                rows={filas}
                rowKey={(_fila, indice) => String(indice)}
              />
            )}
          </Card>

          <Card
            title="Gráfica de la vista"
            meta={
              metricaActiva
                ? `${etiqueta(metricaActiva)} por ${etiquetaVisible(etiquetaActiva)}`
                : 'sin columnas numéricas'
            }
            footer={
              puntos.length > 0 ? (
                <div className="row row--between">
                  <span className="muted">
                    {puntos.length} grupo{puntos.length === 1 ? '' : 's'} ·{' '}
                    {filas.length} fila{filas.length === 1 ? '' : 's'} analizadas
                  </span>
                  <span className="chart__total">
                    Total: <strong>{formatearValor(totalGraficado)}</strong>
                  </span>
                </div>
              ) : undefined
            }
          >
            {cargandoDatos ? (
              <Loading text="Preparando la gráfica…" />
            ) : metricas.length === 0 || etiquetas.length === 0 || puntos.length === 0 ? (
              <EmptyState
                title="Sin datos para graficar"
                message="Esta vista no tiene columnas numéricas y de texto suficientes para construir una gráfica."
              />
            ) : (
              <div className="stack">
                <div className="chart-toolbar">
                  <Select
                    label="Métrica"
                    value={metricaActiva}
                    onChange={(event) => setMetrica(event.target.value)}
                  >
                    {metricas.map((campo) => (
                      <option key={campo} value={campo}>
                        {etiqueta(campo)}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Agrupar por"
                    value={etiquetaActiva}
                    onChange={(event) => setEtiquetaCampo(event.target.value)}
                  >
                    {etiquetas.map((campo) => (
                      <option key={campo} value={campo}>
                        {etiquetaVisible(campo)}
                      </option>
                    ))}
                  </Select>
                </div>
                <BarChart
                  points={puntos}
                  formatValue={formatearValor}
                  ariaLabel={`${etiqueta(metricaActiva)} agrupado por ${etiquetaVisible(etiquetaActiva)}`}
                />
              </div>
            )}
          </Card>

          <Card title="Nota de arquitectura" meta="seis bases">
            <p className="muted">
              Las vistas viven en la base <code>reportes</code> y leen fragmentos
              remotos mediante <code>postgres_fdw</code>. El usuario de la
              aplicación solo tiene permisos de lectura; el frontend nunca
              escribe en estas vistas.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
