import { notFound } from 'next/navigation'
import { AppAccount } from '@/components/membros/app/app-account'
import { AppShell } from '@/components/membros/app/app-shell'
import { requireStorePreview } from '@/lib/membros/preview'
import { previewContext } from '@/lib/membros/preview-context'
import { requireStoreSession } from '@/lib/membros/session'
import { getMemberTheme } from '@/lib/membros/theme'
import { supportHref } from '@/lib/support/whatsapp'

export const dynamic = 'force-dynamic'

export default async function ContaPage({ params, searchParams }: PageProps<'/[loja]/conta'>) {
  const [{ loja }, query] = await Promise.all([params, searchParams])
  const preview = previewContext(query)
  const { store, customer } = await (preview ? requireStorePreview(loja) : requireStoreSession(loja))
  if (getMemberTheme(store.slug) !== 'app') notFound()

  const supportUrl = supportHref(store, 'geral', customer?.email ?? null)
  const complementScenario = typeof query.complementos === 'string' ? query.complementos : undefined
  const niche = typeof query.nicho === 'string' ? query.nicho : undefined
  return (
    <AppShell store={store} active="account" preview={preview} complementScenario={complementScenario} niche={niche} supportUrl={supportUrl}>
      <AppAccount store={store} email={customer?.email ?? ''} preview={preview} supportUrl={supportUrl} />
    </AppShell>
  )
}
