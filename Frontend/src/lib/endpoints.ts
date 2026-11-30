export type Servicio =
  | 'catalogo'
  | 'compras'
  | 'inventarios'
  | 'ventas'
  | 'identidad'
  | 'reportes'

const env = import.meta.env

/**
 * URLs base de los seis microservicios.
 * Se configuran en `.env` con las variables VITE_*; en local apuntan a 8081–8086.
 */
export const SERVICE_URLS: Record<Servicio, string> = {
  catalogo: env.VITE_CATALOGO_URL ?? 'http://localhost:8081',
  compras: env.VITE_COMPRAS_URL ?? 'http://localhost:8082',
  inventarios: env.VITE_INVENTARIOS_URL ?? 'http://localhost:8083',
  ventas: env.VITE_VENTAS_URL ?? 'http://localhost:8084',
  identidad: env.VITE_IDENTIDAD_URL ?? 'http://localhost:8085',
  reportes: env.VITE_REPORTES_URL ?? 'http://localhost:8086',
}
