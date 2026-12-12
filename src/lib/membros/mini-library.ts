import { projectContextualLibrary, projectProductComplements, visible, type ContextualInput } from '@/lib/access/contextual-complements'
import { preferredCheckoutUrl } from '@/lib/access/product-complement'
import { canAccessProductModule } from '@/lib/access/product-content'
import { materialTitle } from '@/lib/content/material-title'
import { resourceLabel } from '@/lib/content/resource-label'
import { isHttpUrl } from '@/lib/content/url'
import { toVideoEmbed } from '@/lib/content/video'
import type { AccessLevel, Item, ItemKind, ModuleWithItems, Product } from '@/lib/domain/types'
import { resolveContextualRequest } from './contextual-library'
import { withPreview } from './paths'
import { previewIncludesDrafts, type PreviewContext } from './preview-context'

/** Vai para o navegador: nunca inclui o endereço do arquivo. */
export type MiniFile = {
  id: string; title: string; kind: ItemKind; typeLabel: string; coverUrl: string | null
  productId: string; productTitle: string; track: string; href: string
}
/** fits: combina com algo que a pessoa já comprou. */
export type MiniOffer = { product: Product; checkoutUrl: string; fits: boolean }
export type MiniHero = { product: Product; resume: MiniFile | null }

export function buildMiniOwned(input: ContextualInput): Product[] {
  return [...new Set(projectContextualLibrary(input).owned.flatMap((group) => [group.product, ...group.complements]))]
}

export function buildMiniOffers(input: ContextualInput): MiniOffer[] {
  const products = visible(input)
  const offers = new Map<string, MiniOffer>()
  const add = (product: Product | undefined, fits: boolean) => {
    if (!product || input.granted.has(product.id) || offers.has(product.id)) return
    const checkoutUrl = preferredCheckoutUrl(product)
    if (checkoutUrl) offers.set(product.id, { product, checkoutUrl, fits })
  }
  const owned = buildMiniOwned(input)
  for (const product of owned) {
    for (const complement of projectProductComplements(input, product.id).optional) add(complement, true)
    add(products.find((candidate) => candidate.id === product.complementaryProductId), true)
  }
  for (const product of projectContextualLibrary(input).discovery) add(product, false)
  return [...offers.values()]
}

export function isUsableItem(item: Pick<Item, 'kind' | 'url'>): boolean {
  return item.kind === 'video' ? Boolean(toVideoEmbed(item.url)) : isHttpUrl(item.url)
}

export function buildMiniFiles({ storeSlug, products, modules, levelOf, preview, scenario }: {
  storeSlug: string
  products: readonly Product[]
  modules: ReadonlyMap<string, ModuleWithItems[]>
  levelOf: (product: Product) => AccessLevel | undefined
  preview: PreviewContext
  scenario?: string
}): MiniFile[] {
  const editorial = previewIncludesDrafts(preview)
  return products.flatMap((product) => {
    const level = levelOf(product)
    if (!level) return []
    return (modules.get(product.id) ?? [])
      .filter((module) => (editorial || module.isPublished) && canAccessProductModule(level, module.requiredLevel, product.contentMode, editorial))
      .flatMap((module) => module.items.filter((item) => (editorial || item.isPublished) && isUsableItem(item)))
      .map((item) => ({
        id: item.id,
        title: materialTitle(item.title, product.title),
        kind: item.kind,
        typeLabel: resourceLabel(item).typeLabel,
        coverUrl: item.coverUrl && isHttpUrl(item.coverUrl) ? item.coverUrl : null,
        productId: product.id,
        productTitle: product.title,
        track: product.track,
        href: withPreview(`/${storeSlug}/item/${item.id}${item.kind === 'video' ? '' : '/abrir'}`, preview, scenario),
      }))
  })
}

/** visits vem da mais recente para a mais antiga. */
export function pickMiniHero(owned: readonly Product[], files: readonly MiniFile[], visits: readonly { itemId: string }[]): MiniHero | null {
  const byId = new Map(files.map((file) => [file.id, file]))
  for (const { itemId } of visits) {
    const resume = byId.get(itemId)
    const product = resume && owned.find((candidate) => candidate.id === resume.productId)
    if (product) return { product, resume }
  }
  return owned.length > 0 ? { product: owned[0], resume: null } : null
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function matchesFile(file: Pick<MiniFile, 'title' | 'productTitle'>, query: string): boolean {
  const text = plain(`${file.title} ${file.productTitle}`)
  return plain(query).split(/\s+/).every((word) => text.includes(word))
}

/** Com poucos arquivos, a lista inteira cabe na tela e a busca só atrapalha. */
export const SEARCH_MIN_FILES = 5

/** "Atlas Visual das Patologias na Construção Civil" → "Patologias na Construção Civil". */
export function shortTitle(title: string): string {
  const full = title.trim()
  return full.replace(/\s+[—–]\s+.*$/, '').replace(/^Atlas Visual d(?:e|o|a|os|as)\s+/i, '') || full
}

/** Destino de um link antigo com ?comprar=slug. null: não há o que abrir nem comprar. */
export function resolveMiniRequest(input: ContextualInput, slug: string, storeSlug: string): string | null {
  const contextual = resolveContextualRequest(input, slug, storeSlug)
  if (contextual.kind === 'owned' || contextual.kind === 'offer') return contextual.href
  const product = visible(input).find((candidate) => candidate.slug === slug)
  if (!product) return null
  if (input.granted.has(product.id)) return `/${storeSlug}/produto/${product.slug}`
  return buildMiniOffers(input).some((offer) => offer.product.id === product.id) ? `/${storeSlug}/mais?comprar=${product.slug}` : null
}

/** Ofertas ligadas a um produto: complementos do cadastro e o par antigo. */
export function offersForProduct(input: ContextualInput, offers: readonly MiniOffer[], product: Product): MiniOffer[] {
  const ids = new Set([...projectProductComplements(input, product.id).optional.map((complement) => complement.id), product.complementaryProductId])
  return offers.filter((offer) => ids.has(offer.product.id))
}

/** O que a versão completa tem e a básica não abre. Vazio para quem já tem a completa e na prévia editorial. */
export function lockedMiniModules(product: Product, level: AccessLevel | undefined, modules: readonly ModuleWithItems[], preview: PreviewContext): ModuleWithItems[] {
  if (level !== 'basic' || previewIncludesDrafts(preview)) return []
  return modules
    .filter((module) => module.isPublished && !canAccessProductModule(level, module.requiredLevel, product.contentMode, false))
    .map((module) => ({ ...module, items: module.items.filter((item) => item.isPublished && isUsableItem(item)) }))
    .filter((module) => module.items.length > 0)
}
