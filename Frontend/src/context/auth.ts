import { createContext } from 'react'

export type Session = {
  idUsuario: number
  idEmpleado: number
  nombreUsuario: string
  nombreCompleto: string
  cargo: string
  rol: string
  idSede: number
}

export type AuthValue = {
  session: Session | null
  login: (session: Session) => void
  logout: () => void
}

export const STORAGE_KEY = 'codice.session'

export const AuthContext = createContext<AuthValue | null>(null)

export function leerSesion(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}
