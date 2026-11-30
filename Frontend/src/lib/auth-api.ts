import { postJson } from './api'
import type { Session } from '../context/auth'

/** POST /api/auth/login — el backend valida contra PostgreSQL y audita el acceso. */
export function loginRequest(
  nombreUsuario: string,
  password: string,
): Promise<Session> {
  return postJson<Session>('identidad', '/api/auth/login', {
    nombreUsuario,
    password,
  })
}
