'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useMemberTheme } from '../member-theme'

/** Na loja genérica, imita a tela que vai abrir. As outras lojas mantêm o próprio carregamento. */
export function AppLoading({ children }: { children: ReactNode }) {
  const theme = useMemberTheme()
  const login = usePathname()?.endsWith('/entrar')
  if (theme !== 'app') return children
  return (
    <div data-app-loading role="status" className="flex w-full flex-1 flex-col">
      <span className="sr-only">Carregando…</span>
      {!login && (
        <>
          <div className="app-topo h-[67px]" />
          <div aria-hidden className="mx-auto w-full max-w-xl px-4 pt-6 motion-safe:animate-pulse">
            <div className="h-7 w-40 rounded-xl bg-superficie-2" />
            <div className="mt-10 h-5 w-32 rounded-xl bg-superficie-2" />
            <div className="mt-3 overflow-hidden rounded-2xl border border-borda bg-superficie">
              <div className="aspect-[4/3] bg-superficie-2" />
              <div className="p-4">
                <div className="h-6 w-3/4 rounded-xl bg-superficie-2" />
                <div className="mt-4 h-12 rounded-xl bg-superficie-2" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
