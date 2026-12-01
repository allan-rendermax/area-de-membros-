import { editorialOrder } from '@/lib/access/contextual-complements'
import type { ContextualRelation, Product } from '@/lib/domain/types'
import { nicheKey, nicheName } from './niches'
import { previewIncludesDrafts, type PreviewContext } from './preview-context'

export type NicheOption = { value: string; label: string }
/** only: produtos que a prévia pode simular como comprados. null não limita. */
export type NichePreview = { options: NicheOption[]; value?: string; only: ReadonlySet<string> | null }

/** Evita que a prévia mostre todos os nichos como se uma só pessoa tivesse comprado tudo. Não muda acessos reais. */
export function resolveNichePreview(
  products: readonly Product[],
  relations: readonly ContextualRelation[],
  preview: PreviewContext,
  requested?: string,
  focusId?: string,
): NichePreview {
  if (!preview || preview === 'locked') return { options: [], only: null }
  const editorial = previewIncludesDrafts(preview)
  const complements = new Set(relations.map((row) => row.complementProductId))
  const mains = products.filter((product) => (product.isPublished || editorial) && !complements.has(product.id)).sort(editorialOrder)
  if (mains.length < 2) return { options: [], only: null }

  const groups = new Map<string, Product[]>()
  for (const product of mains) {
    const key = nicheKey(product.track)
    groups.set(key, [...(groups.get(key) ?? []), product])
  }
  const bought = (chosen: Product[]) => {
    const ids = new Set(chosen.map((product) => product.id))
    return new Set([...ids, ...relations.filter((row) => ids.has(row.parentProductId)).map((row) => row.complementProductId)])
  }
  const choices: (NicheOption & { only: ReadonlySet<string> | null })[] = editorial ? [{ value: 'todos', label: 'Todos', only: null }] : []
  for (const [key, group] of groups) {
    const name = nicheName(group[0].track) || 'Sem nicho'
    if (group.length > 1) choices.push(...group.map((product) => ({ value: `p:${product.slug}`, label: `${name}: ${product.title}`, only: bought([product]) })))
    choices.push({ value: `n:${key}`, label: group.length > 1 ? `${name}: todos` : name, only: bought(group) })
  }

  // A opção de uma compra some quando o nicho fica com um só principal. Nesse caso, vale o nicho dela.
  const chosen = products.find((product) => `p:${product.slug}` === requested && !complements.has(product.id))
  const asked = choices.find((choice) => choice.value === requested)
    ?? choices.find((choice) => chosen && choice.value === `n:${nicheKey(chosen.track)}`)
  const keep = asked && (!focusId || !asked.only || asked.only.has(focusId))
  const focused = focusId ? choices.find((choice) => choice.only?.has(focusId)) : undefined
  const { value, only } = (keep ? asked : focused) ?? choices[0]
  return { options: choices.map((choice) => ({ value: choice.value, label: choice.label })), value, only }
}
