import { projectContextualLibrary, projectProductComplements, visible, type ContextualInput } from '@/lib/access/contextual-complements'
import { preferredCheckoutUrl } from '@/lib/access/product-complement'
import type { Product } from '@/lib/domain/types'
import { contextualPreviewRights } from './contextual-preview'
import { resolveNichePreview } from './niche-preview'
import { nicheKey, nicheName } from './niches'
import { previewIncludesDrafts, type PreviewContext } from './preview-context'
import { nicheTheme } from './theme'

export type AppOffer = { main: Product; extras: Product[]; available: { product: Product; checkoutUrl: string }[] }
/** name null: compras sem trilha. more: outros principais do mesmo nicho, à venda. */
export type AppNiche = { key: string; name: string | null; offers: AppOffer[]; more: AppOffer['available'] }

export function appLibraryTheme(niches: readonly AppNiche[]) {
  const theme = nicheTheme(niches[0]?.key)
  return theme && niches.every(({ key }) => nicheTheme(key) === theme) ? theme : undefined
}

export function resolveAppLibrary(
  input: Pick<ContextualInput, 'storeId' | 'products' | 'relations' | 'granted'>,
  { preview, scenario, requestedNiche, focusId }: { preview: PreviewContext; scenario?: string; requestedNiche?: string; focusId?: string },
) {
  const { products, relations } = input
  const { options, value: niche, only } = resolveNichePreview(products, relations, preview, requestedNiche, focusId)
  const library: ContextualInput = {
    ...input,
    granted: preview ? contextualPreviewRights(products, relations, preview, scenario, true, only) : input.granted,
    includeDrafts: previewIncludesDrafts(preview),
    contextualMains: true,
  }
  return { input: library, options, niche }
}

/** Só o que a pessoa comprou e os complementos dessas ofertas. Nunca inclui o restante do catálogo. */
export function buildAppOffers(input: ContextualInput): AppOffer[] {
  const offered = new Set<string>()
  return projectContextualLibrary(input).owned.map(({ product: main, complements: extras }) => ({
    main,
    extras,
    available: projectProductComplements(input, main.id).optional.flatMap((product) => {
      const checkoutUrl = preferredCheckoutUrl(product)
      if (!checkoutUrl || offered.has(product.id)) return []
      offered.add(product.id)
      return [{ product, checkoutUrl }]
    }),
  }))
}

/** Separa as compras por nicho. Só oferece outros principais dos nichos em que a pessoa já comprou. */
export function buildAppNiches(input: ContextualInput, relationsAvailable = true): AppNiche[] {
  const purchases = buildAppOffers(input)
  // Sem as ligações, um complemento pareceria principal. Mostra só as compras, sem nicho nem oferta.
  if (!relationsAvailable) return purchases.length > 0 ? [{ key: '', name: null, offers: purchases, more: [] }] : []
  const products = visible(input)
  const complements = new Set(input.relations.filter((row) => row.storeId === input.storeId).map((row) => row.complementProductId))
  const groups = new Map<string, AppOffer[]>()
  for (const offer of purchases) {
    const key = nicheKey(offer.main.track)
    groups.set(key, [...(groups.get(key) ?? []), offer])
  }
  return [...groups]
    // Sem título, o bloco vem primeiro para não parecer parte de outro nicho.
    .sort(([a], [b]) => Number(a !== '') - Number(b !== ''))
    .map(([key, offers]) => {
      if (!key) return { key, name: null, offers, more: [] }
      const related = products.filter((product) => nicheKey(product.track) === key)
      return {
        key,
        name: nicheName(related[0].track),
        offers,
        more: related.flatMap((product) => {
          if (product.role !== 'front' || complements.has(product.id) || input.granted.has(product.id)) return []
          const checkoutUrl = preferredCheckoutUrl(product)
          return checkoutUrl ? [{ product, checkoutUrl }] : []
        }),
      }
    })
}
