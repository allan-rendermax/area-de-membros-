import Link from 'next/link'
import type { MiniPage } from '@/lib/data/mini-page'
import { withPreview } from '@/lib/membros/paths'
import { InstallPromptCapture } from '../install-app-button'
import { PreviewControls } from '../preview-controls'
import { MiniIcon } from './mini-icons'

export type MiniTab = 'inicio' | 'acervo' | 'mais' | 'conta'
const tabs = [
  { key: 'inicio', label: 'Início', path: '' },
  { key: 'acervo', label: 'Acervo', path: '/acervo' },
  { key: 'mais', label: 'Mais', path: '/mais' },
  { key: 'conta', label: 'Conta', path: '/conta' },
] as const

export function MiniShell({ page, active, simulationHref, children }: {
  page: Pick<MiniPage, 'store' | 'preview' | 'scenario'>
  active: MiniTab | null
  simulationHref?: string
  children: React.ReactNode
}) {
  const { store, preview, scenario } = page
  return (
    <div className="flex w-full flex-1 flex-col">
      <InstallPromptCapture />
      {preview && (
        <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-superficie px-5 py-2 text-xs">
          <PreviewControls preview={preview} simulationHref={simulationHref} contextual complementScenario={scenario} />
          <Link href="/admin/produtos" className="inline-flex min-h-9 items-center font-semibold text-destaque underline underline-offset-4">Voltar ao painel</Link>
        </div>
      )}
      <main className="mx-auto w-full max-w-xl flex-1 pb-6">{children}</main>
      <nav aria-label="Navegação principal" className="mini-abas fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-xl px-4 pt-2.5">
        <ul className="flex justify-around">
          {tabs.map(({ key, label, path }) => (
            <li key={key}>
              <Link href={withPreview(`/${store.slug}${path}`, preview, scenario)} aria-current={active === key ? 'page' : undefined} className="mini-aba">
                <span><MiniIcon name={key} /></span>{label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export function MiniSection({ id, title, action, children, ...data }: { id: string; title: string; action?: React.ReactNode; children: React.ReactNode } & Record<`data-${string}`, string | boolean>) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-6 px-5 pt-7" {...data}>
      <div className="mb-3 flex min-h-6 items-center justify-between gap-3">
        <h2 id={`${id}-titulo`} className="mini-titulo">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function MiniTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="px-5 pt-7 text-2xl font-bold tracking-tight">{children}</h1>
}
