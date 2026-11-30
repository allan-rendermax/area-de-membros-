import { projectContextualLibrary, projectProductComplements, type ContextualInput } from '@/lib/access/contextual-complements'
import { preferredCheckoutUrl } from '@/lib/access/product-complement'
import type { Product } from '@/lib/domain/types'

export type AppOffer = { main: Product; extras: Product[]; available: { product: Product; checkoutUrl: string }[] }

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
