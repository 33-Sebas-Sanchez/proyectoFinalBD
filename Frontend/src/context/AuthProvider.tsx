import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { AuthContext, STORAGE_KEY, leerSesion } from './auth'
import type { AuthValue, Session } from './auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(leerSesion)

  const value = useMemo<AuthValue>(
    () => ({
      session,
      login: (nueva) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nueva))
        setSession(nueva)
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY)
        setSession(null)
      },
    }),
    [session],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
