import { SERVICE_URLS } from './endpoints'
import type { Servicio } from './endpoints'

type ErrorPayload = {
  status?: number
  error?: string
  mensaje?: string
  detalle?: string
}

export class ApiError extends Error {
  readonly status: number
  readonly detalle?: string

  constructor(message: string, status: number, detalle?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detalle = detalle
  }
}

function parsePayload(text: string): unknown {
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/**
 * Llama a un microservicio y normaliza los errores del backend
 * (`{status, error, mensaje, detalle}`) en una ApiError legible.
 */
export async function apiFetch<T>(
  servicio: Servicio,
  ruta: string,
  init?: RequestInit,
): Promise<T> {
  const url = `${SERVICE_URLS[servicio]}${ruta}`
  let response: Response

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(
      `No se pudo conectar con el servicio de ${servicio}. Verifica que esté en línea.`,
      0,
    )
  }

  const payload = parsePayload(await response.text())

  if (!response.ok) {
    const body = (payload ?? {}) as ErrorPayload
    throw new ApiError(
      body.mensaje ?? body.error ?? `Error ${response.status} en ${servicio}`,
      body.status ?? response.status,
      body.detalle,
    )
  }

  return payload as T
}

export function getJson<T>(servicio: Servicio, ruta: string): Promise<T> {
  return apiFetch<T>(servicio, ruta)
}

export function postJson<T>(
  servicio: Servicio,
  ruta: string,
  body: unknown,
): Promise<T> {
  return apiFetch<T>(servicio, ruta, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function patchJson<T>(
  servicio: Servicio,
  ruta: string,
  body: unknown,
): Promise<T> {
  return apiFetch<T>(servicio, ruta, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function putJson<T>(
  servicio: Servicio,
  ruta: string,
  body: unknown,
): Promise<T> {
  return apiFetch<T>(servicio, ruta, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'La sesión no fue aceptada (401). Inicia sesión de nuevo y vuelve a intentar.'
    }
    if (error.status === 403) {
      return 'El servidor denegó el acceso (403). Tu usuario no tiene permiso para esta consulta; contacta al administrador.'
    }
    if (error.status === 404) {
      return 'El servicio no encontró esta consulta (404). Comprueba que la ruta o vista exista.'
    }
    if (error.status === 502 || error.status === 503) {
      const detalle = error.detalle ? ` Detalle técnico: ${error.detalle}` : ''
      return `El servicio respondió, pero no pudo consultar su base de datos (${error.status}).${detalle}`
    }
    return error.detalle ? `${error.message} · ${error.detalle}` : error.message
  }
  if (error instanceof Error) return error.message
  return 'Ocurrió un error inesperado. Intenta de nuevo y, si persiste, informa al administrador.'
}
