import { describe, expect, it, vi } from 'vitest'
import type { ContextualInput } from '@/lib/access/contextual-complements'
import { loadContextualInput } from '@/lib/data/contextual-page'
import { buildAppNiches, buildAppOffers } from '@/lib/membros/app-library'
import type { Product } from '@/lib/domain/types'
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

describe('blocos por nicho', () => {
  const main = (id: string, track: string, sortOrder: number, patch: Partial<Product> = {}) =>
    product(id, { ...contextual, track, sortOrder, checkoutUrl: `https://payt.site/${id}`, ...patch })
  const bump = (id: string, track: string, sortOrder: number) => main(id, track, sortOrder, { role: 'orderbump' })
  const aviacao = main('kit', 'Aviação', 0)
  const mecanico = main('mecanico', '  aviacao ', 2)
  const estoico = main('estoico', 'Estoicismo', 4)
  const solto = main('solto', ' ', 6)
  const products = [aviacao, bump('metar', 'Aviação', 1), mecanico, bump('mec-bump', 'Aviação', 3), estoico, bump('diario', 'Estoicismo', 5), solto, main('solto-2', '', 7)]
  const relations = [relation('kit', 'metar'), relation('mecanico', 'mec-bump'), relation('estoico', 'diario')]
  const niches = (granted: string[], patch: Partial<ContextualInput> = {}) =>
    buildAppNiches({ storeId: 's1', products, relations, granted: new Set(granted), ...patch })
  const blocks = (granted: string[], patch: Partial<ContextualInput> = {}) => niches(granted, patch).map((niche) => ({
    name: niche.name, mains: niche.offers.map((offer) => offer.main.id), more: niche.more.map((item) => item.product.id),
  }))

  it.each([
    ['só o kit', ['kit'], [{ name: 'Aviação', mains: ['kit'], more: ['mecanico'] }]],
    ['só o mecânico, com o nome do primeiro produto do nicho', ['mecanico'], [{ name: 'Aviação', mains: ['mecanico'], more: ['kit'] }]],
    ['os dois de Aviação em um bloco só', ['kit', 'mecanico'], [{ name: 'Aviação', mains: ['kit', 'mecanico'], more: [] }]],
    ['dois nichos, cada um no seu bloco', ['kit', 'estoico'], [
      { name: 'Aviação', mains: ['kit'], more: ['mecanico'] }, { name: 'Estoicismo', mains: ['estoico'], more: [] },
    ]],
    ['um bump sem o principal', ['metar'], [{ name: 'Aviação', mains: ['metar'], more: ['kit', 'mecanico'] }]],
    ['o produto sem trilha antes dos nichos', ['kit', 'solto'], [
      { name: null, mains: ['solto'], more: [] }, { name: 'Aviação', mains: ['kit'], more: ['mecanico'] },
    ]],
    ['um produto sem trilha, sem oferecer outro sem trilha', ['solto'], [{ name: null, mains: ['solto'], more: [] }]],
    ['nada sem compra', [], []],
  ])('mostra %s', (_case, granted, expected) => {
    expect(blocks(granted)).toEqual(expected)
  })

  it('mantém no nicho do principal um extra com outra trilha', () => {
    const linked = [...relations.filter((row) => row.complementProductId !== 'diario'), relation('kit', 'diario')]
    expect(blocks(['kit', 'diario'], { relations: linked })).toEqual([{ name: 'Aviação', mains: ['kit'], more: ['mecanico'] }])
    expect(niches(['kit', 'diario'], { relations: linked })[0].offers[0].extras.map((item) => item.id)).toEqual(['diario'])
  })

  it('sem conseguir ler as ligações, mostra as compras e não oferece nada', () => {
    const base = { storeId: 's1', products, relations: [] }
    const failed = (granted: string[]) => buildAppNiches({ ...base, granted: new Set(granted) }, false)
    expect(failed(['kit', 'diario']).map((block) => [block.name, block.offers.map((offer) => offer.main.id), block.more])).toEqual([[null, ['kit', 'diario'], []]])
    expect(failed([])).toEqual([])
  })

  it('tira o nicho quando a pessoa perde o acesso', () => {
    expect(blocks(['kit', 'estoico']).map((block) => block.name)).toEqual(['Aviação', 'Estoicismo'])
    expect(blocks(['estoico'])).toEqual([{ name: 'Estoicismo', mains: ['estoico'], more: [] }])
  })

  it.each<[string, Partial<Product>]>([
    ['sem link de compra', { checkoutUrl: null }],
    ['com link inválido', { checkoutUrl: 'javascript:alert(1)' }],
    ['em rascunho', { isPublished: false }],
    ['que é upsell', { role: 'upsell' }],
    ['que é bump', { role: 'orderbump' }],
    ['de outra loja', { storeId: 'outra' }],
    ['de outro nicho', { track: 'Estoicismo' }],
  ])('não oferece produto %s', (_case, patch) => {
    expect(blocks(['kit'], { products: products.map((item) => item.id === 'mecanico' ? { ...item, ...patch } : item) })[0].more).toEqual([])
  })

  it('não oferece complemento de um principal que a pessoa não comprou', () => {
    expect(blocks(['kit'], { relations: [...relations, relation('estoico', 'mecanico')] })[0].more).toEqual([])
    const foreign = { ...relation('estoico', 'mecanico'), storeId: 'outra' }
    expect(blocks(['kit'], { relations: [...relations, foreign] })[0].more).toEqual(['mecanico'])
  })

  it('segue a ordem cadastrada e prefere o link do aluno', () => {
    const first = main('primeiro', 'AVIAÇÃO', -1, { studentCheckoutUrl: 'https://payt.site/aluno' })
    const [niche] = niches(['kit'], { products: [...products, first] })
    expect(niche.name).toBe('AVIAÇÃO')
    expect(niche.more.map((item) => [item.product.id, item.checkoutUrl])).toEqual([
      ['primeiro', 'https://payt.site/aluno'], ['mecanico', 'https://payt.site/mecanico'],
    ])
  })

  it('tira espaços a mais do nome e não junta nomes diferentes', () => {
    const spaced = products.map((item) => item.id === 'kit' ? { ...item, track: '  Aviação   Civil ' } : item)
    expect(blocks(['kit'], { products: spaced })).toEqual([{ name: 'Aviação Civil', mains: ['kit'], more: [] }])
    const symbols = [main('cpp', 'C++', 0), main('csharp', 'C#', 1)]
    expect(blocks(['cpp'], { products: symbols, relations: [] })).toEqual([{ name: 'C++', mains: ['cpp'], more: [] }])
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
