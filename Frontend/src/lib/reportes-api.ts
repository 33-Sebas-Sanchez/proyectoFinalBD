import { getJson } from './api'

export type VistaResumen = {
  esquema: string
  vista: string
}

export type FilaVista = Record<string, unknown>

export function listarVistas(): Promise<VistaResumen[]> {
  return getJson<VistaResumen[]>('reportes', '/api/reportes/vistas')
}

export function consultarVista(
  vista: string,
  limite: number,
): Promise<FilaVista[]> {
  return getJson<FilaVista[]>(
    'reportes',
    `/api/reportes/vistas/${encodeURIComponent(vista)}?limite=${limite}`,
  )
}
