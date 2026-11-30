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

export const STORAGE_KEY = 'pixecodex.session'
const LEGACY_STORAGE_KEY = 'codice.session'

export const AuthContext = createContext<AuthValue | null>(null)

export function leerSesion(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return null
    localStorage.setItem(STORAGE_KEY, raw)
    localStorage.removeItem(LEGACY_STORAGE_KEY)
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}
