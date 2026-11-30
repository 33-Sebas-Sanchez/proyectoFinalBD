import { getJson } from './api'

export type CorporativoSede = {
  id_sede: number
  nombre_sede: string
  tipo_sede: string
  estado_sede: string
  total_productos_activos: number
  productos_en_inventario: number
  unidades_inventario: number
  valor_inventario: number
  alertas_stock: number
  pedidos_completados: number
  pedidos_pendientes: number
  monto_ventas_completadas: number
  total_ordenes_compra: number
  ordenes_compra_pendientes: number
  transferencias_emitidas: number
  transferencias_en_transito: number
}

export type AlertaStock = {
  fragmento_origen: string
  id_sede: number
  nombre_sede: string
  id_almacen: number
  nombre_almacen: string
  id_producto: number
  sku: string
  nombre_producto: string
  nombre_categoria: string
  existencia_actual: number
  stock_minimo: number
  faltante: number
  nivel_alerta: string
  fecha_actualizacion: string
}

export type ResumenTablas = Record<string, Record<string, number>>

type RespuestaReporte<T> = {
  fuente: string
  datos: T[]
}

export type DashboardData = {
  fuente: string
  sedes: CorporativoSede[]
  alertas: AlertaStock[]
  resumen: ResumenTablas
  totales: {
    ventas: number
    unidades: number
    pedidosPendientes: number
    pedidosCompletados: number
    alertas: number
    valorInventario: number
  }
}

/** Carga el dashboard desde las vistas consolidadas del servicio de reportes. */
export async function cargarDashboard(): Promise<DashboardData> {
  const [corporativo, alertas, resumen] = await Promise.all([
    getJson<RespuestaReporte<CorporativoSede>>(
      'reportes',
      '/api/reportes/corporativo',
    ),
    getJson<RespuestaReporte<AlertaStock>>(
      'reportes',
      '/api/reportes/alertas?limite=5',
    ),
    getJson<ResumenTablas>('reportes', '/api/reportes/resumen'),
  ])

  const sedes = corporativo.datos ?? []
  const totales = sedes.reduce(
    (acc, sede) => ({
      ventas: acc.ventas + Number(sede.monto_ventas_completadas ?? 0),
      unidades: acc.unidades + Number(sede.unidades_inventario ?? 0),
      pedidosPendientes: acc.pedidosPendientes + Number(sede.pedidos_pendientes ?? 0),
      pedidosCompletados:
        acc.pedidosCompletados + Number(sede.pedidos_completados ?? 0),
      alertas: acc.alertas + Number(sede.alertas_stock ?? 0),
      valorInventario: acc.valorInventario + Number(sede.valor_inventario ?? 0),
    }),
    {
      ventas: 0,
      unidades: 0,
      pedidosPendientes: 0,
      pedidosCompletados: 0,
      alertas: 0,
      valorInventario: 0,
    },
  )

  return {
    fuente: corporativo.fuente,
    sedes,
    alertas: alertas.datos ?? [],
    resumen,
    totales,
  }
}
