import type { ContextualInput } from '@/lib/access/contextual-complements'
import type { AccessLevel, CustomerRow, ModuleWithItems, Product, Store } from '@/lib/domain/types'
import { contextualPreviewLevel, contextualPreviewRights } from '@/lib/membros/contextual-preview'
import { buildMiniFiles, buildMiniOffers, buildMiniOwned, pickMiniHero, type MiniFile, type MiniHero, type MiniOffer } from '@/lib/membros/mini-library'
import { requireStorePreview } from '@/lib/membros/preview'
import { previewContext, previewIncludesDrafts, type PreviewContext } from '@/lib/membros/preview-context'
import { requireStoreSession } from '@/lib/membros/session'
import { withMemberArtwork } from '@/lib/membros/theme'
import { supportHref } from '@/lib/support/whatsapp'
import { loadStoreAccess } from './access'
import { listContextualRelations } from './contextual-complements'
import { listRecentProductVisits } from './item-access'
import { listModulesForProducts, listProducts } from './products'

/** Só no servidor: modules traz o endereço dos arquivos. Para o navegador vão files e offers. */
export type MiniPage = {
  store: Store
  customer: CustomerRow | null
  preview: PreviewContext
  scenario?: string
  input: ContextualInput
  owned: Product[]
  offers: MiniOffer[]
  modules: ReadonlyMap<string, ModuleWithItems[]>
  files: MiniFile[]
  hero: MiniHero | null
  supportUrl: string | null
  levelOf: (product: Product) => AccessLevel | undefined
}

export async function loadMiniPage(loja: string, query: Record<string, string | string[] | undefined>): Promise<MiniPage> {
  const preview = previewContext(query)
  // Confere a sessão (ou a permissão de prévia) antes de ler qualquer dado.
  const { store, customer } = await (preview ? requireStorePreview(loja) : requireStoreSession(loja))
  const scenario = typeof query.complementos === 'string' ? query.complementos : undefined
  const [access, { relations }, visits] = await Promise.all([
    customer ? loadStoreAccess(store.id, customer) : listProducts(store.id).then((products) => ({ products, granted: new Set<string>(), levels: new Map<string, AccessLevel>() })),
    listContextualRelations(store.id),
    customer ? listRecentProductVisits(customer.id, store.id).catch(() => []) : Promise.resolve([]),
  ])
  const products = access.products.map((product) => withMemberArtwork(product, store.slug))
  const input: ContextualInput = {
    storeId: store.id, products, relations,
    granted: preview ? contextualPreviewRights(products, relations, preview, scenario) : access.granted,
    includeDrafts: previewIncludesDrafts(preview),
  }
  const levelOf = (product: Product) => preview ? contextualPreviewLevel(product, preview, input) : access.levels.get(product.id)
  const owned = buildMiniOwned(input)
  const modules = await listModulesForProducts(owned.map((product) => product.id), { publishedOnly: !previewIncludesDrafts(preview) })
  const files = buildMiniFiles({ storeSlug: store.slug, products: owned, modules, levelOf, preview, scenario })
  return {
    store, customer, preview, scenario, input, owned, modules, files, levelOf,
    offers: buildMiniOffers(input),
    hero: pickMiniHero(owned, files, visits),
    supportUrl: supportHref(store, 'geral', customer?.email ?? null),
  }
}
