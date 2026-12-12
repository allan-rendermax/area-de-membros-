import { describe, expect, it } from 'vitest'
import type { ContextualInput } from '@/lib/access/contextual-complements'
import type { AccessLevel, ModuleWithItems, Product } from '@/lib/domain/types'
import { buildMiniFiles, buildMiniOffers, buildMiniOwned, matchesFile, pickMiniHero, resolveMiniRequest, shortTitle, type MiniFile } from '@/lib/membros/mini-library'
import { product, relation } from '../fixtures/contextual-products'

const buy = (id: string) => ({ checkoutUrl: `https://checkout.test/${id}?utm_source=area_de_membros` })
const atlas = product('atlas', { title: 'Atlas das Patologias', contentMode: 'versions', sortOrder: 1, complementaryProductId: 'protocolo', ...buy('atlas') })
const tropical = product('tropical', { title: 'Paisagismo Tropical', sortOrder: 2, ...buy('tropical') })
const protocolo = product('protocolo', { sortOrder: 3, role: 'upsell', ...buy('protocolo') })
const planta = product('planta', { catalogVisibility: 'contextual', role: 'orderbump', sortOrder: 0, ...buy('planta') })
const mestres = product('mestres', { catalogVisibility: 'contextual', role: 'orderbump', sortOrder: 5, ...buy('mestres') })
const products = [atlas, tropical, protocolo, planta, mestres]
const relations = [relation('tropical', 'planta', 0), relation('tropical', 'mestres', 1)]
const input = (granted: string[], patch: Partial<ContextualInput> = {}): ContextualInput => ({ storeId: 's1', products, relations, granted: new Set(granted), ...patch })
const ids = (list: readonly Product[]) => list.map((value) => value.id)
const offers = (value: ContextualInput) => buildMiniOffers(value).map((offer) => [offer.product.id, offer.fits])

describe('compras do mini app', () => {
  it('lista cada compra uma vez, com o principal antes do complemento', () => {
    expect(ids(buildMiniOwned(input(['planta', 'tropical', 'atlas'])))).toEqual(['atlas', 'tropical', 'planta'])
  })
  it('não perde compra quando as ligações não carregam', () => {
    expect(ids(buildMiniOwned(input(['planta', 'tropical', 'atlas'], { relations: [] }))).sort()).toEqual(['atlas', 'planta', 'tropical'])
  })
  it('mostra o complemento comprado sem o principal e ignora rascunho', () => {
    expect(ids(buildMiniOwned(input(['planta'])))).toEqual(['planta'])
    expect(buildMiniOwned(input(['atlas'], { products: [{ ...atlas, isPublished: false }] }))).toEqual([])
  })
})

describe('ofertas do mini app', () => {
  it('traz primeiro o que combina e depois o catálogo, sem repetir', () => {
    expect(offers(input(['tropical']))).toEqual([['planta', true], ['mestres', true], ['atlas', false], ['protocolo', false]])
  })
  it('conta o par antigo do cadastro como algo que combina', () => {
    expect(offers(input(['atlas']))).toEqual([['protocolo', true], ['tropical', false]])
  })
  it('deixa de fora o comprado, o rascunho e o checkout inválido', () => {
    const list = [{ ...atlas, isPublished: false }, tropical, { ...protocolo, checkoutUrl: null }, planta, { ...mestres, checkoutUrl: 'javascript:alert(1)' }]
    expect(offers(input(['tropical', 'planta'], { products: list }))).toEqual([])
  })
  it('não oferece complemento de um principal que a pessoa não tem', () => {
    expect(offers(input(['protocolo']))).toEqual([['atlas', false], ['tropical', false]])
  })
  it('prefere o link próprio do aluno', () => {
    expect(buildMiniOffers(input(['atlas'], { products: [atlas, { ...protocolo, studentCheckoutUrl: 'https://checkout.test/aluno' }] }))[0].checkoutUrl).toBe('https://checkout.test/aluno')
  })
})

const item = (id: string, patch: Partial<ModuleWithItems['items'][number]> = {}) => ({ id, moduleId: 'm', title: id, kind: 'arquivo' as const, url: `https://supabase.test/${id}/segredo.pdf`, coverUrl: null, sortOrder: 0, isPublished: true, ...patch })
const moduleRow = (id: string, requiredLevel: AccessLevel, items: ModuleWithItems['items'], patch: Partial<ModuleWithItems> = {}): ModuleWithItems => ({ id, productId: 'atlas', title: id, requiredLevel, sortOrder: 0, isPublished: true, items, ...patch })
const files = (level: AccessLevel | undefined, modules: ModuleWithItems[], preview: Parameters<typeof buildMiniFiles>[0]['preview'] = false) =>
  buildMiniFiles({ storeSlug: 'arquitetura', products: [atlas], modules: new Map([['atlas', modules]]), levelOf: () => level, preview })

describe('arquivos do mini app', () => {
  const versions = [moduleRow('b', 'basic', [item('basico')]), moduleRow('c', 'complete', [item('completo')])]
  it('mostra só a versão comprada', () => {
    expect(files('basic', versions).map((file) => file.id)).toEqual(['basico'])
    expect(files('complete', versions).map((file) => file.id)).toEqual(['completo'])
    expect(files(undefined, versions)).toEqual([])
  })
  it('troca título genérico pelo nome do produto e monta o link certo por tipo', () => {
    const list = files('basic', [moduleRow('b', 'basic', [
      item('a', { title: 'Clique Aqui' }), item('l', { kind: 'link', url: 'https://drive.test/x' }), item('v', { kind: 'video', url: 'https://www.youtube.com/watch?v=abcdefghijk' }),
    ])])
    expect(list.map((file) => [file.title, file.href, file.typeLabel])).toEqual([
      ['Atlas das Patologias', '/arquitetura/item/a/abrir', 'PDF'], ['l', '/arquitetura/item/l/abrir', 'Link externo'], ['v', '/arquitetura/item/v', 'Conteúdo'],
    ])
  })
  it('nunca leva o endereço do arquivo', () => {
    expect(JSON.stringify(files('basic', versions))).not.toMatch(/segredo|supabase/)
  })
  it('tira rascunho e endereço inválido, menos na prévia editorial, que mostra as duas versões', () => {
    const list = [moduleRow('b', 'basic', [item('ok'), item('rascunho', { isPublished: false }), item('ruim', { url: 'javascript:alert(1)' })]), moduleRow('c', 'complete', [item('oculto')], { isPublished: false })]
    expect(files('basic', list).map((file) => file.id)).toEqual(['ok'])
    expect(files('complete', list, 'editorial').map((file) => file.id)).toEqual(['ok', 'rascunho', 'oculto'])
    expect(files('complete', list, 'editorial')[0].href).toBe('/arquitetura/item/ok/abrir?previa=1')
  })
})

const file = (id: string, patch: Partial<MiniFile> = {}): MiniFile => ({ id, title: id, kind: 'arquivo', typeLabel: 'PDF', coverUrl: null, productId: 'atlas', productTitle: 'Atlas', track: 'Atlas Visuais', href: `/x/${id}`, ...patch })

describe('cartão principal', () => {
  const list = [file('a'), file('t', { productId: 'tropical' })]
  it('retoma a visita mais recente que ainda vale', () => {
    const hero = pickMiniHero([atlas, tropical], list, [{ itemId: 'removido' }, { itemId: 't' }, { itemId: 'a' }])
    expect([hero?.product.id, hero?.resume?.id]).toEqual(['tropical', 't'])
  })
  it('sem visita válida, sugere a primeira compra; sem compra, nada', () => {
    expect(pickMiniHero([atlas, tropical], list, [{ itemId: 'removido' }])).toEqual({ product: atlas, resume: null })
    expect(pickMiniHero([], [], [{ itemId: 'a' }])).toBeNull()
  })
})

describe('busca', () => {
  const laje = file('x', { title: 'Infiltração em laje', productTitle: 'Arquitetura Hospitalar' })
  it.each([['INFILTRACAO', true], ['hospitalar', true], ['  ', true], ['laje infiltração', true], ['escada', false]])('"%s" → %s', (query, found) => {
    expect(matchesFile(laje, query)).toBe(found)
  })
})

describe('título curto', () => {
  it.each([
    ['Atlas Visual das Patologias na Construção Civil', 'Patologias na Construção Civil'],
    ['Atlas Visual do Design Biofílico — Guia Técnico para Projetar com a Natureza', 'Design Biofílico'],
    ['Pack AutoCAD Pro', 'Pack AutoCAD Pro'], ['Atlas Visual de ', 'Atlas Visual de'],
  ])('%s → %s', (title, short) => { expect(shortTitle(title)).toBe(short) })
})

describe('link antigo com ?comprar=', () => {
  const request = (slug: string, granted: string[], patch: Partial<ContextualInput> = {}) => resolveMiniRequest(input(granted, patch), slug, 'arquitetura')
  it('leva ao que a pessoa tem, à oferta do principal ou à aba Mais', () => {
    expect(request('atlas', ['atlas'])).toBe('/arquitetura/produto/atlas')
    expect(request('planta', ['tropical', 'planta'])).toBe('/arquitetura/produto/planta')
    expect(request('planta', ['tropical'])).toBe('/arquitetura/produto/tropical?complemento=planta#complementos')
    expect(request('atlas', ['tropical'])).toBe('/arquitetura/mais?comprar=atlas')
  })
  it('avisa quando não há o que abrir nem comprar', () => {
    expect(request('nao-existe', ['atlas'])).toBeNull()
    expect(request('planta', ['atlas'])).toBeNull()
    expect(request('atlas', ['atlas'], { products: [{ ...atlas, isPublished: false }] })).toBeNull()
    expect(request('tropical', ['atlas'], { products: [atlas, { ...tropical, checkoutUrl: null }] })).toBeNull()
  })
})
