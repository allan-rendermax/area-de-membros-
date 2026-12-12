import type { Metadata, Viewport } from 'next'
import { getStore } from '@/lib/membros/session'
import { Barlow_Condensed } from 'next/font/google'
import { MemberTheme } from '@/components/membros/member-theme'
import { resolveMemberTheme } from '@/lib/membros/mini-app'
import { storeInstall } from '@/lib/membros/theme'
import './architecture.css'
import './app-theme.css'
import './mini-theme.css'

const display = Barlow_Condensed({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-arquitetura-display', display: 'swap' })

export async function generateMetadata({ params }: { params: Promise<{ loja: string }> }): Promise<Metadata> {
  const { loja } = await params
  const store = await getStore(loja)
  const theme = resolveMemberTheme(store.slug)
  return {
    title: store.name,
    robots: { index: false, follow: false },
    manifest: `/${store.slug}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: store.name, statusBarStyle: theme === 'app' || theme === 'mini' ? 'default' : 'black-translucent' },
    icons: { apple: storeInstall(store.slug, theme).icon('192') },
  }
}

// O resto do projeto é escuro. Só a loja genérica e o mini app avisam o navegador que são claros.
export async function generateViewport({ params }: { params: Promise<{ loja: string }> }): Promise<Viewport> {
  const { loja } = await params
  const theme = resolveMemberTheme(loja)
  if (theme !== 'app' && theme !== 'mini') return {}
  return { themeColor: storeInstall(loja, theme).themeColor, colorScheme: 'light', viewportFit: 'cover' }
}

export default async function LojaLayout({ children, params }: LayoutProps<'/[loja]'>) {
  const { loja } = await params
  const store = await getStore(loja)
  const theme = resolveMemberTheme(store.slug)
  const fontClass = theme === 'arquitetura' || theme === 'mini' ? display.variable : ''
  return (
    <MemberTheme theme={theme} className={`flex flex-col ${fontClass}`}>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="px-6 pt-4 pb-8 text-center text-[11px] leading-relaxed text-texto-suave/70">
        <p className="font-semibold">Grupo ElevaMAX</p>
        <p>Material de uso pessoal. Todos os direitos reservados</p>
      </footer>
      {/* Fica por último para não mudar os ids que o React gera nas outras lojas. */}
      {(theme === 'app' || theme === 'mini') && <style>{`:root{color-scheme:light;--member-fundo:${storeInstall(store.slug, theme).background}}`}</style>}
    </MemberTheme>
  )
}
