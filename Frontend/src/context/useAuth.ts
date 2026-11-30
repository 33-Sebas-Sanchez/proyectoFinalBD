import { useContext } from 'react'
import { AuthContext } from './auth'
import type { AuthValue } from './auth'

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider')
  }
  return ctx
}
