import Link from 'next/link'
import type { Store } from '@/lib/domain/types'
import type { NicheOption } from '@/lib/membros/niche-preview'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { APP_LOGO, APP_SYMBOL, NICHE_BRANDS, getMemberTheme, type NicheThemeName } from '@/lib/membros/theme'
import { InstallPromptCapture } from '../install-app-button'
import { MemberNicheTheme } from '../member-theme'
import { PreviewControls } from '../preview-controls'
import { WhatsAppFloating } from '../whatsapp-button'
import { NatalGarland, NatalSnow, NatalVillage } from './natal-frame'

const icon = 'h-5 w-5 shrink-0'

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={icon} aria-hidden>
      <path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  )
}

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={icon} aria-hidden>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}

export function AppMark({ store, large = false, src }: { store: Pick<Store, 'logoUrl'>; large?: boolean; src?: string }) {
  const size = large ? 128 : 40
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src ?? store.logoUrl ?? (large ? APP_LOGO : APP_SYMBOL)}
      alt=""
      width={size}
      height={size}
      className={`${large ? 'h-32 w-32' : 'h-10 w-10'} shrink-0 rounded-full object-contain`}
    />
  )
}

export function AppShell({
  store,
  children,
  active,
  preview,
  complementScenario,
  nicheOptions,
  niche,
  nicheTheme,
  simulationHref,
  supportUrl,
}: {
  store: Pick<Store, 'slug' | 'name' | 'logoUrl'>
  children: React.ReactNode
  active: 'home' | 'account' | null
  preview: PreviewContext
  complementScenario?: string
  nicheOptions?: NicheOption[]
  niche?: string
  nicheTheme?: NicheThemeName
  simulationHref?: string
  supportUrl: string | null
}) {
  const theme = getMemberTheme(store.slug) === 'app' ? nicheTheme : undefined
  const natal = theme === 'natal'
  const brand = theme ? NICHE_BRANDS[theme] : undefined
  const homeHref = withPreview(`/${store.slug}`, preview, complementScenario, niche)
  const accountHref = withPreview(`/${store.slug}/conta`, preview, complementScenario, niche)
  const tabs = [
    { key: 'home', label: 'Início', href: homeHref, Icon: HomeIcon },
    { key: 'account', label: 'Conta', href: accountHref, Icon: AccountIcon },
  ] as const

  return (
    <div className="flex w-full flex-1 flex-col" data-niche-theme={theme}>
      <InstallPromptCapture />
      {preview && (
        <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-superficie px-4 py-2 text-xs">
          <PreviewControls preview={preview} simulationHref={simulationHref} contextual complementScenario={complementScenario} nicheOptions={nicheOptions} niche={niche} />
          <Link href="/admin/produtos" className="inline-flex min-h-9 items-center font-semibold text-destaque underline underline-offset-4">Voltar ao painel</Link>
        </div>
      )}

      <header className={natal ? 'natal-header relative z-30' : 'app-topo sticky top-0 z-30'}>
        {natal && <NatalSnow />}
        <div className={`mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 py-2.5${natal ? ' app-topo' : ''}`}>
          <Link href={homeHref} className="flex min-h-11 min-w-0 items-center gap-2.5">
            <AppMark store={store} src={brand?.symbol} />
            <span className="app-title truncate text-lg font-semibold">{brand?.name ?? store.name}</span>
          </Link>
          <Link href={accountHref} aria-label="Abrir conta" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/40 hover:bg-white/15">
            <AccountIcon />
          </Link>
        </div>
        {natal && <NatalGarland />}
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 pb-6">
        <MemberNicheTheme value={theme}>{children}</MemberNicheTheme>
      </main>

      {natal && <NatalVillage />}

      <WhatsAppFloating href={supportUrl} className="right-[max(1rem,calc(50vw-17rem))] bottom-[calc(5.5rem+env(safe-area-inset-bottom))]" />

      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-2">
          {tabs.map(({ key, label, href, Icon }) => (
            <li key={key}>
              <Link
                href={href}
                aria-current={active === key ? 'page' : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs ${active === key ? 'font-semibold text-destaque' : 'text-texto-suave hover:text-texto'}`}
              >
                <Icon />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
