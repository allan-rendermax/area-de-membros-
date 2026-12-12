import { notFound } from 'next/navigation'
import { AppAccount } from '@/components/membros/app/app-account'
import { AppShell } from '@/components/membros/app/app-shell'
import { MiniAccount } from '@/components/membros/mini/mini-account'
import { MiniShell } from '@/components/membros/mini/mini-shell'
import { loadMiniPage } from '@/lib/data/mini-page'
import { isMiniApp } from '@/lib/membros/mini-app'
import { loadStoreAccess } from '@/lib/data/access'
import { listContextualRelations } from '@/lib/data/contextual-complements'
import { listProducts } from '@/lib/data/products'
import { appLibraryTheme, buildAppNiches, resolveAppLibrary } from '@/lib/membros/app-library'
import { requireStorePreview } from '@/lib/membros/preview'
import { previewContext } from '@/lib/membros/preview-context'
import { requireStoreSession } from '@/lib/membros/session'
import { getMemberTheme } from '@/lib/membros/theme'
import { supportHref } from '@/lib/support/whatsapp'

export const dynamic = 'force-dynamic'

export default async function ContaPage({ params, searchParams }: PageProps<'/[loja]/conta'>) {
  const [{ loja }, query] = await Promise.all([params, searchParams])
  if (isMiniApp(loja)) {
    const page = await loadMiniPage(loja, query)
    return <MiniShell page={page} active="conta"><MiniAccount page={page} /></MiniShell>
  }
  const preview = previewContext(query)
  const { store, customer } = await (preview ? requireStorePreview(loja) : requireStoreSession(loja))
  if (getMemberTheme(store.slug) !== 'app') notFound()

  const supportUrl = supportHref(store, 'geral', customer?.email ?? null)
  const complementScenario = typeof query.complementos === 'string' ? query.complementos : undefined
  const requestedNiche = typeof query.nicho === 'string' ? query.nicho : undefined
  const library = await Promise.all([
    customer ? loadStoreAccess(store.id, customer) : listProducts(store.id).then((products) => ({ products, granted: new Set<string>() })),
    listContextualRelations(store.id),
  ]).then(([{ products, granted }, { relations, available }]) => {
    const { input, niche } = resolveAppLibrary({ storeId: store.id, products, relations, granted }, { preview, scenario: complementScenario, requestedNiche })
    return { niche, theme: appLibraryTheme(buildAppNiches(input, available)) }
  }, () => {
    console.error('app_account_theme_unavailable')
    return null
  })
  return (
    <AppShell store={store} active="account" preview={preview} complementScenario={complementScenario} niche={library?.niche ?? requestedNiche} nicheTheme={library?.theme} supportUrl={supportUrl}>
      <AppAccount store={store} email={customer?.email ?? ''} preview={preview} supportUrl={supportUrl} />
    </AppShell>
  )
}
