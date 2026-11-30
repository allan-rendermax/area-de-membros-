import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Window } from 'happy-dom'
import type { Item, Product } from '@/lib/domain/types'
import { product, relation } from '../fixtures/contextual-products'

const contextual = { catalogVisibility: 'contextual' as const, contentMode: 'sections' as const }
const products: Product[] = [
  product('kit', { ...contextual, title: 'Kit comprado' }),
  product('metar', { ...contextual, title: 'Bump METAR', role: 'orderbump', checkoutUrl: 'https://payt.site/metar' }),
  product('outro', { title: 'Oferta secreta de outro nicho', catalogVisibility: 'catalog', checkoutUrl: 'https://payt.site/outro' }),
]
const state = vi.hoisted(() => ({
  slug: 'materiais', mode: 'legacy' as 'legacy' | 'grouped', granted: ['kit'], kind: 'arquivo' as 'arquivo' | 'link' | 'video', itemProduct: 'kit',
  session: vi.fn(), preview: vi.fn(), visits: vi.fn(), destination: vi.fn(), record: vi.fn(),
}))
const id = '00000000-0000-4000-8000-000000000101'
const fileUrl = 'https://supabase.example/storage/v1/object/authenticated/arquivos-restritos/kit/segredo.pdf'
const url = () => state.kind === 'video' ? 'https://www.youtube.com/watch?v=abcdefghijk' : state.kind === 'link' ? 'https://example.test/planilha' : fileUrl
const item = (): Item => ({ id, moduleId: 'm', title: 'Mapa completo', kind: state.kind, url: url(), coverUrl: null, isPublished: true, sortOrder: 0 })
const moduleRow = () => ({ id: 'm', productId: 'kit', title: 'Material', sortOrder: 0, isPublished: true, requiredLevel: 'basic' as const, items: [item()] })
const store = () => ({ id: 's1', slug: state.slug, name: 'Nexus Center', memberLibraryMode: state.mode, logoUrl: null, supportUrl: null, supportWhatsapp: '5564999999999', loginImageUrl: null })
const customer = { id: 'c', email: 'aluno@example.test', name: 'Aluno Teste', blockedAt: null }

vi.mock('server-only', () => ({}))
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), after: (task: () => unknown) => { void task() } }))
vi.mock('next/navigation', () => ({
  usePathname: () => `/${state.slug}`, useSearchParams: () => new URLSearchParams(), useRouter: () => ({ refresh: () => {}, replace: () => {} }),
  redirect: (target: string) => { throw new Error(`redirect:${target}`) },
  notFound: () => { throw new Error('notFound') },
}))
vi.mock('@/lib/membros/session', () => ({ getStore: async () => store(), requireStoreSession: state.session }))
vi.mock('@/lib/membros/preview', () => ({ requireStorePreview: state.preview }))
vi.mock('@/lib/data/access', () => ({
  loadGrantedProductLevels: async () => new Map(state.granted.map((value) => [value, 'complete'])),
  loadStoreAccess: async () => ({ products, granted: new Set(state.granted), levels: new Map(state.granted.map((value) => [value, 'complete'])) }),
}))
vi.mock('@/lib/data/products', () => ({
  listProducts: async () => products,
  getProductBySlug: async (_store: string, slug: string) => products.find((value) => value.slug === slug) ?? null,
  listModulesWithItems: async () => [moduleRow()],
  getItemWithContext: async () => ({ item: item(), module: moduleRow(), product: products.find((value) => value.id === state.itemProduct)! }),
}))
vi.mock('@/lib/data/contextual-complements', () => ({ listContextualRelations: async () => ({ relations: [relation('kit', 'metar')] }) }))
vi.mock('@/lib/data/item-access', () => ({ listRecentProductVisits: state.visits, recordItemAccessSafely: state.record }))
vi.mock('@/lib/data/resource-download', () => ({ resolveResourceDestination: state.destination }))
vi.mock('@/lib/data/member-progress', () => ({ listCompletedItemIds: async () => [] }))
vi.mock('@/app/[loja]/progresso/actions', () => ({ saveCompletion: vi.fn() }))
vi.mock('@/app/[loja]/historico/actions', () => ({ recordVisit: vi.fn() }))
vi.mock('@/app/[loja]/entrar/actions', () => ({ entrar: async () => ({ error: null, email: '', supportHref: null }) }))
vi.mock('@/lib/env', () => ({ env: { supabaseUrl: 'https://supabase.example', loginGuardSecret: 'segredo-de-teste', turnstileSiteKey: undefined, turnstileSecretKey: undefined } }))

const { default: HomePage } = await import('@/app/[loja]/page')
const { default: ProductPage } = await import('@/app/[loja]/produto/[slug]/page')
const { default: ItemPage } = await import('@/app/[loja]/item/[id]/page')
const { default: AccountPage } = await import('@/app/[loja]/conta/page')
const { default: LoginPage } = await import('@/app/[loja]/entrar/page')
const { GET: openItem } = await import('@/app/[loja]/item/[id]/abrir/route')

beforeEach(() => {
  Object.assign(state, { slug: 'materiais', mode: 'legacy', granted: ['kit'], kind: 'arquivo', itemProduct: 'kit' })
  state.session.mockReset().mockImplementation(async () => ({ store: store(), customer }))
  state.preview.mockReset().mockImplementation(async () => ({ store: store(), customer: null }))
  state.visits.mockReset().mockResolvedValue([])
  state.destination.mockReset().mockResolvedValue('https://signed.example/arquivo.pdf')
  state.record.mockReset().mockResolvedValue(undefined)
})

const args = (params: object, query: object = {}) => ({ params: Promise.resolve({ loja: state.slug, ...params }), searchParams: Promise.resolve(query) }) as never
async function page(result: Promise<unknown>) {
  const html = renderToStaticMarkup(await result as never)
  const doc = new Window().document
  doc.body.innerHTML = html
  return { html, doc, text: doc.body.textContent ?? '' }
}

describe('rotas da loja materiais', () => {
  it('usa a tela nova mesmo no modo antigo e não mostra outro nicho', async () => {
    const { html, text } = await page(HomePage(args({})))
    expect(text).toContain('Comece por aqui')
    expect(text).toContain('Kit comprado')
    expect(text).toContain('Bump METAR')
    expect(html).not.toContain('Oferta secreta de outro nicho')
    expect(html).not.toContain('payt.site/outro')
    expect(state.visits).not.toHaveBeenCalled()
  })

  it('mantém a tela atual da Arquitetura', async () => {
    Object.assign(state, { slug: 'arquitetura', mode: 'grouped' })
    const { html, text } = await page(HomePage(args({})))
    expect(html).toContain('MEUS MATERIAIS')
    expect(text).not.toContain('Comece por aqui')
  })

  it('volta ao início sem revelar o produto que a pessoa não comprou', async () => {
    await expect(ProductPage(args({ slug: 'outro' }))).rejects.toThrow('redirect:/materiais?comprar=outro')
    const { html, text } = await page(HomePage(args({}, { comprar: 'outro' })))
    expect(text).toContain('Este material não está liberado no seu acesso.')
    expect(html).not.toContain('Oferta secreta')
    expect(html).not.toContain('payt.site/outro')
  })

  it('não mostra aviso nem entra em ciclo quando o produto pedido já foi comprado', async () => {
    await expect(HomePage(args({}, { comprar: 'kit' }))).rejects.toThrow('redirect:/materiais/produto/kit')
    state.granted = ['kit', 'outro']
    const { text } = await page(HomePage(args({}, { comprar: 'outro' })))
    expect(text).not.toContain('Este material não está liberado')
  })

  it('leva um complemento bloqueado para a oferta dentro do kit', async () => {
    await expect(HomePage(args({}, { comprar: 'metar' }))).rejects.toThrow('redirect:/materiais/produto/kit?complemento=metar#complementos')
  })

  it('mostra o produto novo mesmo no modo antigo, com complementos e sem o endereço do arquivo', async () => {
    const { html, doc } = await page(ProductPage(args({ slug: 'kit' })))
    expect(doc.querySelector('h1')?.textContent).toBe('Kit comprado')
    expect(doc.querySelector(`a[href="/materiais/item/${id}/abrir"]`)).not.toBeNull()
    expect(doc.querySelector('#complementos')?.textContent).toContain('Bump METAR')
    expect(html).not.toContain('segredo.pdf')
  })

  it.each(['arquivo', 'link'] as const)('leva a página de um item do tipo %s para o produto e mantém a prévia', async (kind) => {
    state.kind = kind
    await expect(ItemPage(args({ id }))).rejects.toThrow(/^redirect:\/materiais\/produto\/kit$/)
    await expect(ItemPage(args({ id }, { previa: '1', simular: 'complete', complementos: 'one' })))
      .rejects.toThrow('redirect:/materiais/produto/kit?previa=1&simular=complete&complementos=one')
  })

  it('mantém a página atual para vídeo', async () => {
    state.kind = 'video'
    const { doc } = await page(ItemPage(args({ id })))
    expect(doc.querySelector('iframe')?.getAttribute('src')).toContain('youtube')
  })

  it('confere o acesso antes de escolher o layout', async () => {
    state.granted = []
    await expect(ProductPage(args({ slug: 'kit' }))).rejects.toThrow('redirect:/materiais?comprar=kit')
    await expect(ItemPage(args({ id }))).rejects.toThrow('redirect:/materiais?comprar=kit')
    state.session.mockRejectedValue(new Error('redirect:/materiais/entrar'))
    await expect(HomePage(args({}))).rejects.toThrow('redirect:/materiais/entrar')
    await expect(AccountPage(args({}))).rejects.toThrow('redirect:/materiais/entrar')
  })

  it('só baixa o arquivo depois de conferir o acesso', async () => {
    const request = (query = '') => openItem(new Request(`https://app.test/materiais/item/${id}/abrir${query}`), { params: Promise.resolve({ loja: 'materiais', id }) })
    const response = await request()
    expect([response.status, response.headers.get('Location')]).toEqual([307, 'https://signed.example/arquivo.pdf'])
    expect(state.destination).toHaveBeenCalledTimes(1)
    state.granted = []
    await expect(request()).rejects.toThrow('redirect:/materiais?comprar=kit')
    expect(state.destination).toHaveBeenCalledTimes(1)
  })

  it('simula "Nenhum adquirido" com o kit e bloqueia o download do bump, mesmo no modo antigo', async () => {
    const { text, doc } = await page(HomePage(args({}, { previa: '1', simular: 'complete', complementos: 'none' })))
    expect(state.preview).toHaveBeenCalledWith('materiais')
    expect(state.session).not.toHaveBeenCalled()
    expect(text).toContain('Kit comprado')
    expect(doc.querySelector('select[aria-label="Simular compra de complementos"]')).not.toBeNull()
    const open = () => openItem(new Request(`https://app.test/materiais/item/${id}/abrir?previa=1&simular=complete&complementos=none`), { params: Promise.resolve({ loja: 'materiais', id }) })
    expect((await open()).status).toBe(307)
    expect(state.destination).toHaveBeenCalledTimes(1)
    state.itemProduct = 'metar'
    await expect(open()).rejects.toThrow(/^redirect:\/materiais\?comprar=metar&previa=1&simular=complete&complementos=none$/)
    expect(state.destination).toHaveBeenCalledTimes(1)
  })

  it('abre a conta só na loja materiais', async () => {
    expect((await page(AccountPage(args({})))).text).toContain('aluno@example.test')
    state.slug = 'arquitetura'
    await expect(AccountPage(args({}))).rejects.toThrow('notFound')
  })

  it('usa o login novo só na loja materiais', async () => {
    expect((await page(LoginPage(args({}, { email: 'aluno@example.test' })))).doc.querySelector('[data-app-login]')).not.toBeNull()
    state.slug = 'arquitetura'
    expect((await page(LoginPage(args({})))).doc.querySelector('[data-app-login]')).toBeNull()
  })
})
