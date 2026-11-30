import { redirect } from 'next/navigation'
import { listContextualRelations } from '@/lib/data/contextual-complements'
import type { CustomerRow, Product, Store } from '@/lib/domain/types'
import { buildAppOffers } from '@/lib/membros/app-library'
import { resolveContextualRequest } from '@/lib/membros/contextual-library'
import { contextualPreviewRights } from '@/lib/membros/contextual-preview'
import { withPreview } from '@/lib/membros/paths'
import { previewIncludesDrafts, type PreviewContext } from '@/lib/membros/preview-context'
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
  const { relations } = await listContextualRelations(store.id)
  const scenario = typeof query.complementos === 'string' ? query.complementos : undefined
  const owned = preview ? contextualPreviewRights(products, relations, preview, scenario, true) : granted
  const input = { storeId: store.id, products, relations, granted: owned, includeDrafts: previewIncludesDrafts(preview), contextualMains: true }

  const requestedSlug = typeof query.comprar === 'string' ? query.comprar : null
  const requested = requestedSlug ? resolveContextualRequest(input, requestedSlug, store.slug) : null
  if (requested?.kind === 'owned' || requested?.kind === 'offer') redirect(withPreview(requested.href, preview, scenario))
  const unavailable = requestedSlug !== null && !products.some((product) => product.slug === requestedSlug && owned.has(product.id))

  const supportUrl = supportHref(store, 'geral', customer?.email ?? null)
  return (
    <AppShell store={store} active="home" preview={preview} complementScenario={scenario} supportUrl={supportUrl}>
      <AppHome
        store={store}
        customerName={customer?.name ?? ''}
        offers={buildAppOffers(input)}
        preview={preview}
        complementScenario={scenario}
        supportUrl={supportUrl}
        unavailable={unavailable}
      />
    </AppShell>
  )
}
