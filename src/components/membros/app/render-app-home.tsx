import { redirect } from 'next/navigation'
import { listContextualRelations } from '@/lib/data/contextual-complements'
import type { CustomerRow, Product, Store } from '@/lib/domain/types'
import { appLibraryTheme, buildAppNiches, resolveAppLibrary } from '@/lib/membros/app-library'
import { resolveContextualRequest } from '@/lib/membros/contextual-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { supportHref } from '@/lib/support/whatsapp'
import { AppHome } from './app-home'
import { AppShell } from './app-shell'

// A página já conferiu a sessão (ou a permissão de prévia) antes de chamar esta função.
export async function renderAppHome({ store, customer, products, granted, preview, query }: {
  store: Store
  customer: CustomerRow | null
  products: Product[]
  granted: Set<string>
  preview: PreviewContext
  query: Record<string, string | string[] | undefined>
}) {
  const { relations, available } = await listContextualRelations(store.id)
  const scenario = typeof query.complementos === 'string' ? query.complementos : undefined
  const requestedSlug = typeof query.comprar === 'string' ? query.comprar : null
  // Na prévia, um complemento pedido precisa da compra simulada do principal dele.
  const complement = products.find((product) => product.slug === requestedSlug && relations.some((row) => row.complementProductId === product.id))
  const requestedNiche = typeof query.nicho === 'string' ? query.nicho : undefined
  const { input, options, niche } = resolveAppLibrary({ storeId: store.id, products, relations, granted }, { preview, scenario, requestedNiche, focusId: complement?.id })

  const requested = requestedSlug ? resolveContextualRequest(input, requestedSlug, store.slug) : null
  if (requested?.kind === 'owned' || requested?.kind === 'offer') redirect(withPreview(requested.href, preview, scenario, niche))
  const unavailable = requestedSlug !== null && !products.some((product) => product.slug === requestedSlug && input.granted.has(product.id))

  const supportUrl = supportHref(store, 'geral', customer?.email ?? null)
  const niches = buildAppNiches(input, available)
  const theme = appLibraryTheme(niches)
  return (
    <AppShell store={store} active="home" preview={preview} complementScenario={scenario} nicheOptions={options} niche={niche} nicheTheme={theme} supportUrl={supportUrl}>
      <AppHome
        store={store}
        customerName={customer?.name ?? ''}
        niches={niches}
        pageTheme={theme}
        preview={preview}
        complementScenario={scenario}
        niche={niche}
        supportUrl={supportUrl}
        unavailable={unavailable}
      />
    </AppShell>
  )
}
