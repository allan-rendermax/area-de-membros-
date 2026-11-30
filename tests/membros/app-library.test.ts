import { describe, expect, it, vi } from 'vitest'
import type { ContextualInput } from '@/lib/access/contextual-complements'
import { loadContextualInput } from '@/lib/data/contextual-page'
import { buildAppOffers } from '@/lib/membros/app-library'
import { contextualPreviewLevel, contextualPreviewRights } from '@/lib/membros/contextual-preview'
import { product, relation } from '../fixtures/contextual-products'

const contextual = { catalogVisibility: 'contextual' as const }
const kit = product('kit', { ...contextual, sortOrder: 0 })
const bumps = ['metar', 'e6b', 'simulados'].map((id, index) => product(id, {
  ...contextual, role: 'orderbump', contentMode: 'sections', sortOrder: index + 1, checkoutUrl: `https://payt.site/${id}`,
}))
const other = product('outro-kit', { ...contextual, sortOrder: 10, checkoutUrl: 'https://payt.site/outro' })
const otherBump = product('outro-bump', { ...contextual, role: 'orderbump', sortOrder: 11, checkoutUrl: 'https://payt.site/outro-bump' })
const catalog = product('produto-de-catalogo', { catalogVisibility: 'catalog', sortOrder: 20, checkoutUrl: 'https://payt.site/catalogo' })
const relations = [...bumps.map((bump, index) => relation('kit', bump.id, index)), relation('outro-kit', 'outro-bump')]

function input(granted: string[], patch: Partial<ContextualInput> = {}): ContextualInput {
  return { storeId: 's1', products: [kit, ...bumps, other, otherBump, catalog], relations, granted: new Set(granted), ...patch }
}
const summary = (value: ContextualInput) => buildAppOffers(value).map((offer) => ({
  main: offer.main.id, extras: offer.extras.map((item) => item.id), available: offer.available.map((item) => item.product.id),
}))

describe('ofertas do layout app', () => {
  it.each([
    ['só o kit', ['kit'], [], ['metar', 'e6b', 'simulados']],
    ['kit com 1 bump', ['kit', 'e6b'], ['e6b'], ['metar', 'simulados']],
    ['kit com 3 bumps', ['kit', 'metar', 'e6b', 'simulados'], ['metar', 'e6b', 'simulados'], []],
  ])('mostra %s sem nada de outra oferta', (_case, granted, extras, available) => {
    expect(summary(input(granted))).toEqual([{ main: 'kit', extras, available }])
  })

  it('trata um bump comprado sem o kit como material próprio', () => {
    expect(summary(input(['metar']))).toEqual([{ main: 'metar', extras: [], available: [] }])
  })

  it('separa duas ofertas compradas em dois blocos', () => {
    expect(summary(input(['kit', 'metar', 'outro-kit']))).toEqual([
      { main: 'kit', extras: ['metar'], available: ['e6b', 'simulados'] },
      { main: 'outro-kit', extras: [], available: ['outro-bump'] },
    ])
  })

  it('devolve uma lista vazia quando nada foi comprado', () => {
    expect(summary(input([]))).toEqual([])
  })

  it.each([['comprado', ['kit', 'outro-kit', 'metar']], ['disponível', ['kit', 'outro-kit']]])('mostra um bump compartilhado e %s uma vez só', (_case, granted) => {
    const offers = summary(input(granted, { relations: [...relations, relation('outro-kit', 'metar', 5)] }))
    const shown = offers.flatMap((offer) => [offer.main, ...offer.extras, ...offer.available])
    expect(shown.filter((id) => id === 'metar')).toHaveLength(1)
  })

  it('oculta produto à venda com checkout ausente ou inválido e prefere o link do aluno', () => {
    const products = [
      kit,
      { ...bumps[0], checkoutUrl: null },
      { ...bumps[1], checkoutUrl: 'javascript:alert(1)' },
      { ...bumps[2], studentCheckoutUrl: 'https://payt.site/aluno' },
    ]
    expect(buildAppOffers(input(['kit'], { products }))[0].available).toEqual([
      { product: products[3], checkoutUrl: 'https://payt.site/aluno' },
    ])
  })

  it('não mostra rascunho nem relação de outra loja', () => {
    const products = [kit, { ...bumps[0], isPublished: false }, bumps[1]]
    const foreign = [{ ...relation('kit', 'e6b'), storeId: 'outra' }, relation('kit', 'metar')]
    expect(summary(input(['kit'], { products, relations: foreign }))).toEqual([{ main: 'kit', extras: [], available: [] }])
  })
})

describe('prévia do admin com produto principal contextual', () => {
  const products = [kit, ...bumps]
  const rights = (scenario: string, contextualMains?: boolean) =>
    [...contextualPreviewRights(products, relations, 'complete', scenario, contextualMains)]

  it.each([
    ['none', ['kit']], ['one', ['kit', 'metar']],
    ['all', ['kit', 'metar', 'e6b', 'simulados']], ['solo', ['metar', 'e6b', 'simulados']],
  ])('simula %s com o kit como principal', (scenario, expected) => {
    expect(rights(scenario, true)).toEqual(expected)
  })

  it.each([
    ['none', []], ['one', []],
    ['all', ['kit', 'metar', 'e6b', 'simulados']], ['solo', ['kit', 'metar', 'e6b', 'simulados']],
  ])('mantém o resultado atual de %s nas outras lojas', (scenario, expected) => {
    expect(rights(scenario)).toEqual(expected)
  })

  it('mantém o nível Básico do kit e o acesso completo do bump avulso', () => {
    const sections = { ...kit, contentMode: 'sections' as const }
    const base = input(['kit', 'metar'], { products: [sections, ...bumps] })
    expect(contextualPreviewLevel(sections, 'basic', { ...base, contextualMains: true })).toBe('basic')
    expect(contextualPreviewLevel(bumps[0], 'basic', { ...base, contextualMains: true })).toBe('complete')
    expect(contextualPreviewLevel(sections, 'basic', base)).toBe('complete')
  })
})

const data = vi.hoisted(() => ({ products: [] as unknown[], relations: [] as unknown[] }))
vi.mock('@/lib/data/products', () => ({ listProducts: async () => data.products }))
vi.mock('@/lib/data/contextual-complements', () => ({ listContextualRelations: async () => ({ relations: data.relations }) }))

it('a carga da página repassa a regra da prévia e não muda quem está sem prévia', async () => {
  data.products = [kit, ...bumps]
  data.relations = relations
  const preview = await loadContextualInput('s1', new Set(), 'complete', 'none', true)
  expect([...preview.granted]).toEqual(['kit'])
  expect(preview.contextualMains).toBe(true)

  const current = await loadContextualInput('s1', new Set(), 'complete', 'none')
  expect([...current.granted]).toEqual([])
  expect(current.contextualMains).toBeFalsy()

  const granted = new Set(['e6b'])
  expect((await loadContextualInput('s1', granted, false, undefined, true)).granted).toBe(granted)
})
