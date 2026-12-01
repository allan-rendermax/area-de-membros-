import { describe, expect, it } from 'vitest'
import type { ContextualRelation, Product } from '@/lib/domain/types'
import { buildAppNiches } from '@/lib/membros/app-library'
import { contextualPreviewRights } from '@/lib/membros/contextual-preview'
import { resolveNichePreview } from '@/lib/membros/niche-preview'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { product, relation } from '../fixtures/contextual-products'

const main = (id: string, track: string, sortOrder: number, patch: Partial<Product> = {}) =>
  product(id, { catalogVisibility: 'contextual', track, sortOrder, checkoutUrl: `https://payt.site/${id}`, ...patch })
const products = [
  main('kit', 'Aviação', 0), main('metar', 'Aviação', 1, { role: 'orderbump' }),
  main('mecanico', ' aviacao ', 2), main('mec-bump', 'Aviação', 3, { role: 'orderbump' }),
  main('estoico', 'Estoicismo', 4), main('diario', 'Estoicismo', 5, { role: 'orderbump' }),
  main('solto', '', 6),
]
const relations = [relation('kit', 'metar'), relation('mecanico', 'mec-bump'), relation('estoico', 'diario')]
const resolve = (preview: PreviewContext, requested?: string, focus?: string, links: ContextualRelation[] = relations) =>
  resolveNichePreview(products, links, preview, requested, focus)
const picked = (...args: Parameters<typeof resolve>) => {
  const { value, only } = resolve(...args)
  return [value, only && [...only]]
}

describe('seleção de nicho na prévia', () => {
  const choices = [
    { value: 'p:kit', label: 'Aviação: kit' }, { value: 'p:mecanico', label: 'Aviação: mecanico' }, { value: 'n:aviacao', label: 'Aviação: todos' },
    { value: 'n:estoicismo', label: 'Estoicismo' }, { value: 'n:', label: 'Sem nicho' },
  ]

  it.each(['basic', 'complete'] as const)('começa pela primeira compra e não tem "Todos" na simulação %s', (preview) => {
    expect(resolve(preview).options).toEqual(choices)
    expect(picked(preview)).toEqual(['p:kit', ['kit', 'metar']])
  })

  it.each([true, 'editorial'] as const)('começa em "Todos" na prévia editorial (%s)', (preview) => {
    expect(resolve(preview).options).toEqual([{ value: 'todos', label: 'Todos' }, ...choices])
    expect(picked(preview)).toEqual(['todos', null])
  })

  it.each([
    ['p:mecanico', ['mecanico', 'mec-bump']],
    ['n:aviacao', ['kit', 'metar', 'mecanico', 'mec-bump']],
    ['n:estoicismo', ['estoico', 'diario']],
    ['n:', ['solto']],
  ])('usa %s com os complementos ligados', (requested, expected) => {
    const [value, only] = picked('complete', requested) as [string, string[]]
    expect(value).toBe(requested)
    expect([...only].sort()).toEqual([...expected].sort())
  })

  it.each(['', 'todos', 'n:direito', 'p:metar', 'p:inexistente', 'constructor'])('volta ao começo com o valor inválido "%s"', (requested) => {
    expect(picked('complete', requested)).toEqual(['p:kit', ['kit', 'metar']])
  })

  it.each([false, 'locked'] as const)('não muda nada em %s', (preview) => {
    expect(resolve(preview, 'p:kit')).toEqual({ options: [], only: null })
  })

  it('não mostra o seletor com um só principal publicado, mas conta o rascunho na prévia editorial', () => {
    const draft = [products[0], products[1], { ...products[2], isPublished: false }]
    expect(resolveNichePreview(draft, relations, 'complete')).toEqual({ options: [], only: null })
    expect(resolveNichePreview(draft, relations, 'editorial').options.map((option) => option.value)).toEqual(['todos', 'p:kit', 'p:mecanico', 'n:aviacao'])
  })

  it.each(['p:kit', 'p:mecanico'])('mantém o nicho de %s quando a opção da compra some na simulação', (requested) => {
    const draft = products.map((item) => item.id === 'mecanico' ? { ...item, isPublished: false } : item.id === 'estoico' ? { ...item, sortOrder: -1 } : item)
    expect(resolveNichePreview(draft, relations, 'editorial', requested).value).toBe(requested)
    const simulated = resolveNichePreview(draft, relations, 'complete', requested)
    expect(simulated.options[0].value).toBe('n:estoicismo')
    expect(simulated.value).toBe('n:aviacao')
    expect([...simulated.only!].sort()).toEqual(['kit', 'metar'])
  })

  it('segue a ordem cadastrada, mesmo com a lista fora de ordem', () => {
    expect(resolveNichePreview([...products].reverse(), relations, 'complete').options).toEqual(choices)
  })
})

describe('seleção ao abrir um produto', () => {
  it.each([
    ['usa a compra do próprio produto', undefined, 'mecanico', 'p:mecanico'],
    ['troca o nicho que não inclui o produto', 'n:aviacao', 'estoico', 'n:estoicismo'],
    ['mantém o nicho que inclui o produto', 'n:aviacao', 'kit', 'n:aviacao'],
    ['leva o complemento para a compra do principal', undefined, 'metar', 'p:kit'],
    ['usa o começo quando o produto não existe', undefined, 'inexistente', 'p:kit'],
  ])('%s', (_case, requested, focus, expected) => {
    expect(resolve('complete', requested, focus).value).toBe(expected)
  })

  it('mantém "Todos" na prévia editorial e escolhe a compra quando nada foi pedido', () => {
    expect(resolve('editorial', 'todos', 'mecanico').value).toBe('todos')
    expect(resolve('editorial', undefined, 'mecanico').value).toBe('p:mecanico')
  })

  it('respeita o nicho pedido quando o complemento serve a dois nichos', () => {
    const shared = [...relations, relation('estoico', 'metar')]
    expect(resolve('complete', 'n:estoicismo', 'metar', shared).value).toBe('n:estoicismo')
    expect(resolve('complete', undefined, 'metar', shared).value).toBe('p:kit')
  })
})

describe('compras simuladas com a seleção', () => {
  const rights = (scenario: string, requested = 'p:kit') =>
    [...contextualPreviewRights(products, relations, 'complete', scenario, true, resolve('complete', requested).only)]

  it.each([
    ['none', ['kit']], ['one', ['kit', 'metar']], ['all', ['kit', 'metar']], ['solo', ['metar']],
  ])('limita o cenário %s à compra escolhida', (scenario, expected) => {
    expect(rights(scenario)).toEqual(expected)
  })

  it('não junta nichos e permite ver a oferta do mesmo nicho', () => {
    const niches = (requested: string) => buildAppNiches({
      storeId: 's1', products, relations, granted: new Set(rights('none', requested)), contextualMains: true,
    }).map((niche) => [niche.name, niche.offers.map((offer) => offer.main.id), niche.more.map((item) => item.product.id)])
    expect(niches('p:kit')).toEqual([['Aviação', ['kit'], ['mecanico']]])
    expect(niches('n:aviacao')).toEqual([['Aviação', ['kit', 'mecanico'], []]])
    expect(niches('n:estoicismo')).toEqual([['Estoicismo', ['estoico'], []]])
  })

  it('sem seleção, mantém o resultado atual', () => {
    const all = [...contextualPreviewRights(products, relations, 'complete', 'none', true)]
    expect(all).toEqual(['kit', 'mecanico', 'estoico', 'solto'])
    expect([...contextualPreviewRights(products, relations, 'complete', 'none', true, null)]).toEqual(all)
  })
})
