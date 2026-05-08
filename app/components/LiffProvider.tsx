import { createContext, useContext, type ReactNode } from 'react'

interface LiffConfig {
  liffId: string
  redirectUrl: string
}

const LiffConfigContext = createContext<LiffConfig | null>(null)

interface LiffProviderProps extends LiffConfig {
  children: ReactNode
}

export function LiffProvider({ children, liffId, redirectUrl }: LiffProviderProps) {
  return (
    <LiffConfigContext.Provider value={{ liffId, redirectUrl }}>
      {children}
    </LiffConfigContext.Provider>
  )
}

export function useLiffConfig(): LiffConfig {
  const ctx = useContext(LiffConfigContext)
  if (!ctx) throw new Error('useLiffConfig must be used within LiffProvider')
  return ctx
}
