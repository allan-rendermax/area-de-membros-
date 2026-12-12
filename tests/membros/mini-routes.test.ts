import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Window } from 'happy-dom'
import type { AccessLevel, Item, ModuleWithItems, Product } from '@/lib/domain/types'
import { product, relation } from '../fixtures/contextual-products'

const buy = (id: string) => ({ checkoutUrl: `https://checkout.test/${id}?utm_source=area_de_membros` })
const products: Product[] = [
  product('atlas', { title: 'Atlas Visual das Patologias', contentMode: 'versions', sortOrder: 1, ...buy('atlas') }),
  product('tropical', { title: 'Atlas Visual de Paisagismo', contentMode: 'versions', sortOrder: 2, ...buy('tropical') }),
  product('pack', { title: 'Pack AutoCAD', track: 'Softwares e IA', contentMode: 'sections', sortOrder: 3, ...buy('pack') }),
  product('planta', { title: 'Guia da Planta Certa', catalogVisibility: 'contextual', role: 'orderbump', contentMode: 'sections', sortOrder: 4, ...buy('planta') }),
]
const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`
const ITEMS = { basico: uuid(1), completo: uuid(2), extra: uuid(3), pack: uuid(4), planta: uuid(5) }
const item = (id: string, title: string, patch: Partial<Item> = {}): Item => ({ id, moduleId: 'm', title, kind: 'arquivo', url: `https://supabase.example/${id}/segredo.pdf`, coverUrl: null, sortOrder: 0, isPublished: true, ...patch })
const row = (productId: string, requiredLevel: AccessLevel, items: Item[]): ModuleWithItems => ({ id: `${productId}-${requiredLevel}`, productId, title: 'Material', requiredLevel, sortOrder: 0, isPublished: true, items })
const state = vi.hoisted(() => ({
  granted: {} as Record<string, 'basic' | 'complete'>, group: null as string | null, kind: 'arquivo' as 'arquivo' | 'link' | 'video', available: true, upgrade: null as string | null, orders: [] as unknown[], black: null as string | null, pathology: false,
  session: vi.fn(), preview: vi.fn(), visits: vi.fn(), access: vi.fn(), listOrders: vi.fn(),
}))
const modules = () => [
  row('atlas', 'basic', [item(ITEMS.basico, 'Clique Aqui')]),
  row('atlas', 'complete', [item(ITEMS.completo, 'Atlas completo + 3 bônus', { kind: state.kind === 'video' ? 'video' : 'link', url: state.kind === 'video' ? 'https://www.youtube.com/watch?v=abcdefghijk' : 'https://drive.example/segredo' }), item(ITEMS.extra, 'Modelo editável')]),
  row('pack', 'basic', [item(ITEMS.pack, 'Acessar Pack')]),
  row('planta', 'complete', [item(ITEMS.planta, 'Guia')]),
]
const store = () => ({ id: 's1', slug: 'arquitetura', name: 'Arquitetura na Prática', memberLibraryMode: 'grouped' as const, logoUrl: null, supportUrl: null, supportWhatsapp: null, loginImageUrl: null, communityWhatsappUrl: state.group })
const customer = { id: 'c', email: 'aluno@example.test', name: 'Ana Souza', blockedAt: null }
const pathology = [
  product('pat', { slug: 'atlas-visual-das-patologias-na-construcao-civil-completo', complementaryProductId: 'protocolo', sortOrder: 8, ...buy('pat') }),
  product('protocolo', { slug: 'protocolo-anti-retrabalho', title: 'Protocolo Anti-Retrabalho', role: 'upsell', sortOrder: 9, ...buy('protocolo') }),
]
const all = () => [...products.map((value) => value.id === 'atlas' ? { ...value, upgradeCheckoutUrl: state.upgrade } : value), ...(state.pathology ? pathology : [])]

vi.mock('server-only', () => ({}))
vi.mock('next/navigation', () => ({
  usePathname: () => '/arquitetura', useSearchParams: () => new URLSearchParams(), useRouter: () => ({ refresh: () => {}, replace: () => {} }),
  redirect: (target: string) => { throw new Error(`redirect:${target}`) }, notFound: () => { throw new Error('notFound') },
}))
vi.mock('@/lib/membros/session', () => ({ getStore: async () => store(), requireStoreSession: state.session }))
vi.mock('@/lib/membros/preview', () => ({ requireStorePreview: state.preview }))
vi.mock('@/lib/data/access', () => ({ loadStoreAccess: state.access, loadGrantedProductLevels: async () => new Map(Object.entries(state.granted)) }))
vi.mock('@/lib/data/orders', () => ({ listAllOrderRefsByEmail: state.listOrders }))
vi.mock('@/lib/data/products', () => ({
  listProducts: async () => all(),
  getProductBySlug: async (_store: string, slug: string) => all().find((value) => value.slug === slug) ?? null,
  listModulesWithItems: async (id: string) => modules().filter((value) => value.productId === id),
  listModulesForProducts: async (ids: string[]) => new Map(ids.map((id) => [id, modules().filter((value) => value.productId === id)])),
  getItemWithContext: async (id: string) => {
    const owner = modules().find((value) => value.items.some((child) => child.id === id))!
    return { item: owner.items.find((child) => child.id === id)!, module: owner, product: all().find((value) => value.id === owner.productId)! }
  },
}))
vi.mock('@/lib/data/contextual-complements', () => ({ listContextualRelations: async () => state.available ? { relations: [relation('tropical', 'planta')], available: true } : { relations: [], available: false } }))
vi.mock('@/lib/membros/store-highlight', async (original) => {
  const real = await original<typeof import('@/lib/membros/store-highlight')>()
  const highlights = () => ({ arquitetura: { ...real.STORE_HIGHLIGHTS.arquitetura, checkoutUrl: state.black } })
  return { ...real, hasHighlight: (slug: string) => real.hasHighlight(slug, highlights()), highlightFor: (slug: string, codes: string[]) => real.highlightFor(slug, codes, highlights()) }
})
vi.mock('@/lib/data/item-access', () => ({ listRecentProductVisits: state.visits, recordItemAccessSafely: vi.fn() }))
vi.mock('@/lib/data/member-progress', () => ({ listCompletedItemIds: async () => [] }))
vi.mock('@/app/[loja]/progresso/actions', () => ({ saveCompletion: vi.fn() }))
vi.mock('@/app/[loja]/historico/actions', () => ({ recordVisit: vi.fn() }))

const { default: HomePage } = await import('@/app/[loja]/page')
const { default: ProductPage } = await import('@/app/[loja]/produto/[slug]/page')
const { default: ItemPage } = await import('@/app/[loja]/item/[id]/page')
const { default: AcervoPage } = await import('@/app/[loja]/acervo/page')
const { default: MaisPage } = await import('@/app/[loja]/mais/page')
const { default: ContaPage } = await import('@/app/[loja]/conta/page')
const { PathologyUpsell } = await import('@/components/membros/pathology-upsell')

beforeEach(() => {
  vi.stubEnv('MINI_APP_STORES', 'arquitetura')
  Object.assign(state, { granted: { atlas: 'complete', tropical: 'basic' }, group: null, kind: 'arquivo', available: true, upgrade: null, orders: [], black: null, pathology: false })
  state.session.mockReset().mockImplementation(async () => ({ store: store(), customer }))
  state.preview.mockReset().mockImplementation(async () => ({ store: store(), customer: null }))
  state.visits.mockReset().mockResolvedValue([])
  state.listOrders.mockReset().mockImplementation(async () => state.orders)
  state.access.mockReset().mockImplementation(async () => ({ customer, products: all(), levels: new Map(Object.entries(state.granted)), granted: new Set(Object.keys(state.granted)) }))
})
afterEach(() => { vi.unstubAllEnvs() })

const args = (params: object = {}, query: object = {}) => ({ params: Promise.resolve({ loja: 'arquitetura', ...params }), searchParams: Promise.resolve(query) }) as never
async function page(result: Promise<unknown>) {
  const html = renderToStaticMarkup(await result as never)
  const doc = new Window().document
  doc.body.innerHTML = html
  return { html, doc, text: doc.body.textContent ?? '' }
}
const visit = (itemId: string) => ({ productId: 'atlas', itemId, accessedAt: '2026-12-10T10:00Z', availableItem: { requiredLevel: 'complete' } })

describe('início do mini app', () => {
  it('mostra o cartão, os materiais comprados e uma sugestão que combina', async () => {
    const { doc, html, text } = await page(HomePage(args()))
    expect(text).toContain('Olá, Ana')
    expect([...doc.querySelectorAll('[data-mini-grade] a')].map((link) => link.getAttribute('href'))).toEqual(['/arquitetura/produto/atlas', '/arquitetura/produto/tropical'])
    expect(doc.querySelector('[data-mini-sugestao] a[href="/arquitetura/mais?comprar=planta"]')).not.toBeNull()
    expect(html).not.toContain('MEUS MATERIAIS')
    expect(html).not.toContain('Tudo pronto para você criar')
    expect(html).not.toMatch(/segredo|checkout\.test/)
    expect([...doc.querySelectorAll('nav[aria-label="Navegação principal"] a')].map((link) => [link.getAttribute('href'), link.getAttribute('aria-current')])).toEqual([
      ['/arquitetura', 'page'], ['/arquitetura/acervo', null], ['/arquitetura/mais', null], ['/arquitetura/conta', null],
    ])
  })

  it('com um material só, mostra os arquivos dele no lugar da grade', async () => {
    state.granted = { atlas: 'complete' }
    const { doc, text } = await page(HomePage(args()))
    expect(text).toContain('Seus arquivos')
    expect(doc.querySelector('[data-mini-grade]')).toBeNull()
    const link = doc.querySelector(`[data-mini-arquivos] a[href="/arquitetura/item/${ITEMS.completo}/abrir"]`)
    expect([link?.getAttribute('target'), link?.getAttribute('rel')]).toEqual(['_blank', 'noopener noreferrer'])
    expect(doc.querySelector(`a[href="/arquitetura/item/${ITEMS.basico}/abrir"]`)).toBeNull()
  })

  it('com um material só, na versão básica e já aberto, ainda mostra a versão completa e o caminho do produto', async () => {
    Object.assign(state, { granted: { atlas: 'basic' }, upgrade: 'https://checkout.test/upgrade?utm_source=area_de_membros' })
    state.visits.mockResolvedValue([visit(ITEMS.basico)])
    const { doc, html } = await page(HomePage(args()))
    expect(doc.querySelector('[data-mini-destaque] a')?.textContent).toBe('Continuar')
    expect(doc.querySelector('[data-mini-upgrade] a')?.getAttribute('href')).toBe(state.upgrade)
    expect(doc.querySelector('[data-mini-arquivos] a[href="/arquitetura/produto/atlas"]')?.textContent).toBe('Ver detalhes')
    expect(html).not.toContain(ITEMS.completo)
    state.granted = { atlas: 'complete' }
    expect((await page(HomePage(args()))).doc.querySelector('[data-mini-upgrade]')).toBeNull()
  })

  it('continua do último arquivo aberto e, sem histórico, abre o produto', async () => {
    state.visits.mockResolvedValue([visit('removido'), visit(ITEMS.completo)])
    const resumed = (await page(HomePage(args()))).doc.querySelector('[data-mini-destaque] a')
    expect([resumed?.textContent, resumed?.getAttribute('href')]).toEqual(['Continuar', `/arquitetura/item/${ITEMS.completo}/abrir`])
    state.visits.mockRejectedValue(new Error('histórico fora'))
    const fresh = (await page(HomePage(args()))).doc.querySelector('[data-mini-destaque] a')
    expect([fresh?.textContent, fresh?.getAttribute('href')]).toEqual(['Abrir material', '/arquitetura/produto/atlas'])
  })

  it('sem compra liberada, explica e mostra o suporte, sem cartão', async () => {
    state.granted = {}
    const { doc, text } = await page(HomePage(args()))
    expect(text).toContain('Nenhum material liberado ainda')
    expect(doc.querySelector('a[href^="mailto:"]')).not.toBeNull()
    expect(doc.querySelector('[data-mini-destaque]')).toBeNull()
  })

  it('mantém as compras quando as ligações não carregam', async () => {
    Object.assign(state, { available: false, granted: { tropical: 'basic', planta: 'complete' } })
    expect((await page(HomePage(args()))).doc.querySelectorAll('[data-mini-grade] a')).toHaveLength(2)
  })

  it('resolve links antigos de compra sem ciclo', async () => {
    await expect(HomePage(args({}, { comprar: 'atlas' }))).rejects.toThrow(/^redirect:\/arquitetura\/produto\/atlas$/)
    await expect(HomePage(args({}, { comprar: 'pack' }))).rejects.toThrow(/^redirect:\/arquitetura\/mais\?comprar=pack$/)
    await expect(HomePage(args({}, { comprar: 'planta' }))).rejects.toThrow('redirect:/arquitetura/produto/tropical?complemento=planta#complementos')
    expect((await page(HomePage(args({}, { comprar: 'nao-existe' })))).text).toContain('Este material não está liberado no seu acesso.')
  })

  it('mostra só os atalhos que funcionam', async () => {
    const labels = async () => [...(await page(HomePage(args()))).doc.querySelectorAll('[data-mini-atalhos] a')].map((link) => link.textContent)
    expect(await labels()).toEqual(['Instalar', 'Ajuda'])
    state.group = 'https://chat.whatsapp.com/ABCDEFGHIJKLMNOPQRSTUV'
    expect(await labels()).toEqual(['Grupo', 'Instalar', 'Ajuda'])
    state.granted = { atlas: 'complete', tropical: 'basic', pack: 'complete', planta: 'complete' }
    expect(await labels()).toEqual(['Grupo', 'Instalar', 'Ajuda'])
  })

  it('confere a sessão antes de ler dados', async () => {
    state.session.mockRejectedValue(new Error('redirect:/arquitetura/entrar'))
    await expect(HomePage(args())).rejects.toThrow('redirect:/arquitetura/entrar')
    expect(state.access).not.toHaveBeenCalled()
  })

  it('na prévia do admin, mantém os controles e os parâmetros nos links', async () => {
    const { doc, text } = await page(HomePage(args({}, { previa: '1', simular: 'basic' })))
    expect(state.session).not.toHaveBeenCalled()
    expect(text).toContain('Voltar ao painel')
    expect(doc.querySelector('nav[aria-label="Navegação principal"] a')?.getAttribute('href')).toBe('/arquitetura?previa=1&simular=basic')
  })

  it('com a chave desligada, mantém a tela de hoje', async () => {
    vi.stubEnv('MINI_APP_STORES', '')
    const { html } = await page(HomePage(args()))
    expect(html).toContain('MEUS MATERIAIS')
    expect(html).not.toContain('data-mini-')
  })
})

describe('produto no mini app', () => {
  const open = (slug: string, query: object = {}) => page(ProductPage(args({ slug }, query)))
  const button = (doc: Document, label: string) => [...doc.querySelectorAll('a')].find((link) => link.textContent === label)

  it('com um arquivo, abre direto no botão, sem lista', async () => {
    const { doc, text } = await open('tropical')
    expect(doc.querySelector('[data-mini-arquivos]')).toBeNull()
    expect(text).toContain('Nenhum arquivo disponível no momento')
    state.granted = { pack: 'complete' }
    const pack = await open('pack')
    expect(button(pack.doc as never, 'Abrir material')?.getAttribute('href')).toBe(`/arquitetura/item/${ITEMS.pack}/abrir`)
    expect(pack.doc.querySelector('[data-mini-arquivos]')).toBeNull()
  })

  it('com vários arquivos, mostra a lista da versão comprada, sem botão e sem cara de curso', async () => {
    const { doc, html, text } = await open('atlas')
    expect([...doc.querySelectorAll('[data-mini-arquivos] a')].map((link) => link.getAttribute('href'))).toEqual([`/arquitetura/item/${ITEMS.completo}/abrir`, `/arquitetura/item/${ITEMS.extra}/abrir`])
    expect(button(doc as never, 'Abrir material')).toBeUndefined()
    expect(text).toContain('Versão completa')
    expect(text).not.toMatch(/Concluir|Próximo conteúdo|Conteúdo anterior|versão básica/)
    expect(html).not.toContain('segredo')
  })

  it('na versão básica, oferece a completa pelo checkout ou pelo suporte', async () => {
    state.granted = { atlas: 'basic' }
    const support = await open('atlas')
    expect(support.text).toContain('Você tem a versão básica')
    expect(support.text).toContain('Atlas completo + 3 bônus')
    expect(support.doc.querySelector('[data-mini-upgrade] a')?.getAttribute('href')).toBe('mailto:grupoelevamax@gmail.com')
    expect(support.html).not.toContain(ITEMS.completo)
    state.upgrade = 'https://checkout.test/upgrade?utm_source=area_de_membros'
    expect((await open('atlas')).doc.querySelector('[data-mini-upgrade] a')?.getAttribute('href')).toBe(state.upgrade)
    const preview = await open('atlas', { previa: '1', simular: 'basic' })
    expect(preview.text).toContain('Você tem a versão básica')
    expect(preview.html).not.toContain('checkout.test')
  })

  it('lista só os complementos daquele produto e destaca o pedido', async () => {
    expect((await open('atlas')).doc.querySelector('#complementos')).toBeNull()
    const { doc } = await open('tropical', { complemento: 'planta' })
    const offers = [...doc.querySelectorAll('#complementos a')].map((link) => link.getAttribute('href'))
    expect(offers).toEqual(['https://checkout.test/planta?utm_source=area_de_membros'])
    expect(doc.querySelectorAll('#complementos .mini-pedido')).toHaveLength(1)
    expect((await open('tropical')).doc.querySelector('.mini-pedido')).toBeNull()
  })

  it('manda quem não comprou para a oferta e avisa sobre conteúdo de outra versão', async () => {
    await expect(ProductPage(args({ slug: 'pack' }))).rejects.toThrow(/^redirect:\/arquitetura\?comprar=pack$/)
    await expect(ProductPage(args({ slug: 'nao-existe' }))).rejects.toThrow('notFound')
    expect((await open('atlas', { bloqueado: '1' })).text).toContain('Este conteúdo não faz parte da sua versão atual.')
  })

  it('item de arquivo volta para o produto; vídeo abre na própria tela', async () => {
    await expect(ItemPage(args({ id: ITEMS.completo }))).rejects.toThrow(/^redirect:\/arquitetura\/produto\/atlas$/)
    state.kind = 'video'
    expect((await page(ItemPage(args({ id: ITEMS.completo })))).html).toContain('youtube')
    state.kind = 'arquivo'
    vi.stubEnv('MINI_APP_STORES', '')
    await expect(page(ItemPage(args({ id: ITEMS.completo })))).resolves.toBeTruthy()
  })

  it('oferece o Protocolo uma vez só e para quem ainda não tem', async () => {
    Object.assign(state, { pathology: true, granted: { pat: 'complete' } })
    const { html, doc } = await open(pathology[0].slug)
    expect(html).toContain('f2b5337a076c0be3ccd09fdcfc651601')
    expect(doc.querySelector('#complementos')).toBeNull()
    state.granted = { pat: 'complete', protocolo: 'complete' }
    expect((await open(pathology[0].slug)).html).not.toContain('f2b5337a076c0be3ccd09fdcfc651601')
  })

  it('marca a origem no banner do Protocolo', () => {
    const html = renderToStaticMarkup(PathologyUpsell({ storeSlug: 'arquitetura', productSlug: 'atlas-visual-das-patologias-na-construcao-civil-completo' }) as never).replaceAll('&amp;', '&')
    expect(html).toContain('/f2b5337a076c0be3ccd09fdcfc651601?utm_source=area_de_membros&utm_medium=banner&utm_campaign=arquitetura&utm_content=protocolo-anti-retrabalho"')
  })
})

describe('acervo, mais e conta', () => {
  it('lista os arquivos comprados no acervo, sem o endereço do arquivo', async () => {
    const { doc, html } = await page(AcervoPage(args()))
    expect([...doc.querySelectorAll('main li a')].map((link) => link.getAttribute('href'))).toEqual([`/arquitetura/item/${ITEMS.completo}/abrir`, `/arquitetura/item/${ITEMS.extra}/abrir`])
    expect(doc.querySelector('nav [aria-current="page"]')?.textContent).toBe('Acervo')
    expect(html).not.toContain('segredo')
    state.granted = {}
    expect((await page(AcervoPage(args()))).text).toContain('Nenhum material liberado ainda')
  })

  it('mostra as ofertas e o pedido na aba Mais', async () => {
    const { doc } = await page(MaisPage(args({}, { comprar: 'pack' })))
    expect(doc.querySelector('.mini-pedido')?.getAttribute('href')).toBe('https://checkout.test/pack?utm_source=area_de_membros')
    expect(state.listOrders).not.toHaveBeenCalled()
    expect((await page(MaisPage(args({}, { previa: '1', simular: 'basic' })))).html).not.toContain('checkout.test')
  })

  it('mostra o Arq Black só para quem não tem, e abre mesmo se os pedidos falharem', async () => {
    state.black = 'https://checkout.test/black'
    const shown = async () => Boolean((await page(MaisPage(args()))).doc.querySelector('[data-mini-loja]'))
    expect(await shown()).toBe(true)
    state.orders = [{ productCode: '45E268', offerId: null, status: 'cancelado' }]
    expect(await shown()).toBe(true)
    state.orders = [{ productCode: '45E268', offerId: null, status: 'pago' }]
    expect(await shown()).toBe(false)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    state.listOrders.mockRejectedValue(new Error('fora'))
    const { doc, text } = await page(MaisPage(args()))
    expect(doc.querySelector('[data-mini-loja]')).toBeNull()
    expect(text).toContain('Guia da Planta Certa')
  })

  it('avisa quando a pessoa já tem tudo', async () => {
    state.granted = { atlas: 'complete', tropical: 'complete', pack: 'complete', planta: 'complete' }
    expect((await page(MaisPage(args()))).text).toContain('Você já tem tudo desta loja.')
  })

  it('mostra e-mail, compras, instalar, suporte e sair na conta', async () => {
    const { doc, text } = await page(ContaPage(args()))
    expect(text).toContain('aluno@example.test')
    expect([...doc.querySelectorAll('[data-mini-compras] a')].map((link) => link.textContent)).toEqual(['Atlas Visual das Patologias', 'Atlas Visual de Paisagismo'])
    expect(doc.querySelector('#instalar')).not.toBeNull()
    expect(doc.querySelector('a[href^="mailto:"]')).not.toBeNull()
    const form = doc.querySelector('form')
    expect([form?.getAttribute('method'), form?.getAttribute('action')]).toEqual(['post', '/sair?loja=arquitetura'])
    expect((await page(ContaPage(args({}, { previa: '1' })))).doc.querySelector('form')).toBeNull()
  })

  it('com a chave desligada, as três abas não existem na Arquitetura', async () => {
    vi.stubEnv('MINI_APP_STORES', '')
    for (const tab of [AcervoPage, MaisPage, ContaPage]) await expect(tab(args())).rejects.toThrow('notFound')
  })
})
