import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Window } from 'happy-dom'
import type { Item, Product } from '@/lib/domain/types'
import { product, relation } from '../fixtures/contextual-products'

const contextual = { catalogVisibility: 'contextual' as const, contentMode: 'sections' as const }
const products: Product[] = [
  product('kit', { ...contextual, track: 'Aviação', title: 'Kit comprado' }),
  product('metar', { ...contextual, track: 'Aviação', title: 'Bump METAR', role: 'orderbump', checkoutUrl: 'https://payt.site/metar' }),
  product('mecanico', { ...contextual, track: 'aviacao', title: 'Mapas de mecânico', checkoutUrl: 'https://payt.site/mecanico' }),
  product('mec-bump', { ...contextual, track: 'Aviação', title: 'Bump do mecânico', role: 'orderbump', checkoutUrl: 'https://payt.site/mec-bump' }),
  product('outro', { track: 'Estoicismo', title: 'Oferta secreta de outro nicho', catalogVisibility: 'catalog', checkoutUrl: 'https://payt.site/outro' }),
  product('mundo', { ...contextual, track: 'Infantil', title: 'O Mundo em Detalhes', sortOrder: 20 }),
  product('bichos', { ...contextual, track: ' infantil ', title: 'Bichos em Detalhes', sortOrder: 21 }),
]
const state = vi.hoisted(() => ({
  slug: 'materiais', mode: 'legacy' as 'legacy' | 'grouped', available: true, granted: ['kit'], kind: 'arquivo' as 'arquivo' | 'link' | 'video', itemProduct: 'kit',
  session: vi.fn(), preview: vi.fn(), storeAccess: vi.fn(), visits: vi.fn(), destination: vi.fn(), record: vi.fn(),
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
  loadStoreAccess: state.storeAccess,
}))
vi.mock('@/lib/data/products', () => ({
  listProducts: async () => products,
  getProductBySlug: async (_store: string, slug: string) => products.find((value) => value.slug === slug) ?? null,
  listModulesWithItems: async () => [moduleRow()],
  getItemWithContext: async () => ({ item: item(), module: moduleRow(), product: products.find((value) => value.id === state.itemProduct)! }),
}))
vi.mock('@/lib/data/contextual-complements', () => ({ listContextualRelations: async () => ({ relations: state.available ? [relation('kit', 'metar'), relation('mecanico', 'mec-bump')] : [], available: state.available }) }))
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
  Object.assign(state, { slug: 'materiais', mode: 'legacy', available: true, granted: ['kit'], kind: 'arquivo', itemProduct: 'kit' })
  state.session.mockReset().mockImplementation(async () => ({ store: store(), customer }))
  state.preview.mockReset().mockImplementation(async () => ({ store: store(), customer: null }))
  state.storeAccess.mockReset().mockImplementation(async () => ({ products, granted: new Set(state.granted), levels: new Map(state.granted.map((value) => [value, 'complete'])) }))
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

  it('oferece só outro principal do mesmo nicho, mesmo quando a pessoa abre o link dele', async () => {
    for (const query of [{}, { comprar: 'mecanico' }]) {
      const { doc, html, text } = await page(HomePage(args({}, query)))
      expect(doc.querySelector('#mais-1')?.textContent).toContain('Mapas de mecânico')
      expect(doc.querySelector('a[href="https://payt.site/mecanico"]')).not.toBeNull()
      expect(text.includes('Este material não está liberado no seu acesso.')).toBe('comprar' in query)
      expect(html).not.toContain('Oferta secreta')
    }
    await expect(ProductPage(args({ slug: 'mecanico' }))).rejects.toThrow('redirect:/materiais?comprar=mecanico')
  })

  it('mantém as compras e tira as ofertas quando não consegue ler as ligações', async () => {
    Object.assign(state, { available: false, granted: ['kit', 'metar'] })
    const { doc, html, text } = await page(HomePage(args({})))
    expect(text).toContain('Kit comprado')
    expect(text).toContain('Bump METAR')
    expect(doc.querySelector('[id^="mais-"], [id^="nicho-"]')).toBeNull()
    expect(html).not.toMatch(/Mapas de mecânico|Oferta secreta|payt\.site/)
  })

  it('não oferece nada antes da primeira compra', async () => {
    state.granted = []
    const { html, text } = await page(HomePage(args({})))
    expect(text).toContain('Nenhum material liberado ainda')
    expect(html).not.toMatch(/Mapas de mecânico|Oferta secreta|payt\.site/)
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

  const nicheSelect = 'select[aria-label="Simular nicho ou compra"]'
  const simulation = { previa: '1', simular: 'complete', complementos: 'none' }

  it('simula uma compra por vez, mostra a oferta do mesmo nicho e não junta nichos', async () => {
    for (const nicho of [undefined, 'p:kit', 'n:inexistente']) {
      const { doc } = await page(HomePage(args({}, { ...simulation, ...(nicho && { nicho }) })))
      expect(doc.querySelector(`${nicheSelect} option[selected]`)?.textContent).toBe('Aviação: Kit comprado')
      expect(doc.querySelector('main')?.textContent).toContain('Kit comprado')
      expect(doc.querySelector('#mais-1')?.textContent).toContain('Mapas de mecânico')
      expect(doc.querySelector('main')?.innerHTML).not.toMatch(/Oferta secreta|payt\.site/)
    }
    const { doc } = await page(HomePage(args({}, { ...simulation, nicho: 'n:estoicismo' })))
    expect(doc.querySelector('main')?.textContent).toContain('Oferta secreta de outro nicho')
    expect(doc.querySelector('main')?.textContent).not.toMatch(/Kit comprado|Mapas de mecânico/)
  })

  it('mostra todos os nichos na prévia editorial', async () => {
    const { doc } = await page(HomePage(args({}, { previa: '1' })))
    expect(doc.querySelector(`${nicheSelect} option[selected]`)?.textContent).toBe('Todos')
    for (const title of ['Kit comprado', 'Mapas de mecânico', 'Oferta secreta de outro nicho']) expect(doc.querySelector('main')?.textContent).toContain(title)
  })

  it.each([
    ['kit', undefined, 'p%3Akit'], ['kit', 'n:aviacao', 'n%3Aaviacao'], ['outro', 'p:kit', 'n%3Aestoicismo'],
  ])('abre o produto %s na prévia e volta ao nicho certo', async (slug, nicho, expected) => {
    const { doc } = await page(ProductPage(args({ slug }, { ...simulation, ...(nicho && { nicho }) })))
    const back = [...doc.querySelectorAll('a')].find((link) => link.textContent?.trim() === 'Voltar ao início')
    const home = `/materiais?previa=1&simular=complete&complementos=none&nicho=${expected}`
    expect(back?.getAttribute('href')).toBe(home)
    expect(doc.querySelector('nav a')?.getAttribute('href')).toBe(home)
    expect(doc.querySelector(nicheSelect)).toBeNull()
  })

  it('mantém o nicho da prévia na Conta e ignora o parâmetro para o aluno', async () => {
    const preview = await page(AccountPage(args({}, { ...simulation, nicho: 'n:estoicismo' })))
    expect(preview.doc.querySelector('nav a')?.getAttribute('href')).toContain('&nicho=n%3Aestoicismo')
    for (const result of [AccountPage(args({}, { nicho: 'n:estoicismo' })), HomePage(args({}, { nicho: 'n:estoicismo' })), ProductPage(args({ slug: 'kit' }, { nicho: 'n:estoicismo' }))]) {
      const { html } = await page(result)
      expect(html).not.toContain('nicho=')
      expect(html).not.toContain('Oferta secreta')
    }
  })

  it.each([undefined, 'p:kit'])('leva o bump não comprado para o principal dele na prévia (%s)', async (nicho) => {
    const query = { ...simulation, ...(nicho && { nicho }) }
    await expect(ProductPage(args({ slug: 'mec-bump' }, query))).rejects.toThrow('redirect:/materiais?comprar=mec-bump&previa=1')
    await expect(HomePage(args({}, { ...query, comprar: 'mec-bump' }))).rejects.toThrow(
      'redirect:/materiais/produto/mecanico?complemento=mec-bump&previa=1&simular=complete&complementos=none&nicho=p%3Amecanico#complementos',
    )
  })

  it('volta ao Início no nicho do produto quando ele não está na compra simulada', async () => {
    const query = { previa: '1', simular: 'complete', complementos: 'solo' }
    await expect(ProductPage(args({ slug: 'outro' }, query)))
      .rejects.toThrow(/^redirect:\/materiais\?comprar=outro&previa=1&simular=complete&complementos=solo&nicho=n%3Aestoicismo$/)
    const { doc } = await page(HomePage(args({}, { ...query, comprar: 'outro', nicho: 'n:estoicismo' })))
    expect(doc.querySelector(`${nicheSelect} option[selected]`)?.textContent).toBe('Estoicismo')
  })

  it('na prévia, avisa quando a compra escolhida não inclui o principal pedido', async () => {
    const { text } = await page(HomePage(args({}, { ...simulation, nicho: 'p:kit', comprar: 'mecanico' })))
    expect(text).toContain('Este material não está liberado no seu acesso.')
  })

  it('não leva o seletor nem o parâmetro para a Arquitetura', async () => {
    Object.assign(state, { slug: 'arquitetura', mode: 'grouped' })
    for (const query of [simulation, { previa: '1' }]) {
      const plain = await page(HomePage(args({}, query)))
      const withNiche = await page(HomePage(args({}, { ...query, nicho: 'n:estoicismo' })))
      expect(withNiche.html).toBe(plain.html)
      expect(withNiche.doc.querySelector(nicheSelect)).toBeNull()
      expect(withNiche.html).not.toContain('nicho=')
      const product = async (nicho?: string) => (await page(ProductPage(args({ slug: 'mecanico' }, { previa: '1', simular: 'complete', complementos: 'all', ...(nicho && { nicho }) })))).html
      expect(await product('n:estoicismo')).toBe(await product())
      await expect(ProductPage(args({ slug: 'mecanico' }, { previa: '1', simular: 'locked', nicho: 'n:estoicismo' })))
        .rejects.toThrow(/^redirect:\/arquitetura\?comprar=mecanico&previa=1&simular=locked$/)
    }
  })

  it('abre a conta só na loja materiais', async () => {
    expect((await page(AccountPage(args({})))).text).toContain('aluno@example.test')
    state.slug = 'arquitetura'
    await expect(AccountPage(args({}))).rejects.toThrow('notFound')
  })

  const christmas = '[data-niche-theme="natal"]'

  it('tematiza a página inteira no Início quando todas as compras visíveis são do Infantil', async () => {
    state.granted = ['mundo', 'bichos']
    const { doc } = await page(HomePage(args({})))
    expect(doc.querySelectorAll(christmas)).toHaveLength(1)
    expect(doc.querySelector(`${christmas} header`)).not.toBeNull()
    expect(doc.querySelector(`${christmas} nav`)).not.toBeNull()
    expect(doc.querySelector(`${christmas} section[aria-labelledby^="nicho-"]`)?.textContent).toContain('O Mundo em Detalhes')
  })

  it('tematiza apenas a seção Infantil no Início de quem também tem outro nicho', async () => {
    state.granted = ['kit', 'mundo']
    const { doc } = await page(HomePage(args({})))
    expect(doc.querySelectorAll(christmas)).toHaveLength(1)
    expect(doc.querySelector(`section${christmas} h2`)?.textContent).toBe('Infantil')
    expect(doc.querySelector(`section${christmas} h2 img`)?.getAttribute('src')).toBe('/themes/infantil/saber-literario-natal.webp')
    expect(doc.querySelectorAll('img[src="/themes/infantil/saber-literario-natal.webp"]')).toHaveLength(1)
    expect(doc.querySelector('header .app-title')?.textContent).not.toBe('Saber Literário')
    expect(doc.querySelector(`section${christmas}`)?.textContent).not.toContain('Kit comprado')
  })

  it.each([
    { granted: ['mundo'], themed: true },
    { granted: ['kit', 'mundo'], themed: false },
    { granted: ['kit'], themed: false },
    { granted: [], themed: false },
  ])('usa as compras $granted para tematizar a Conta', async ({ granted, themed }) => {
    state.granted = granted
    const { doc } = await page(AccountPage(args({}, { nicho: 'n:infantil' })))
    expect(Boolean(doc.querySelector(`${christmas} header`))).toBe(themed)
  })

  it('mantém o e-mail e a saída da Conta disponíveis quando a leitura das compras falha', async () => {
    state.storeAccess.mockRejectedValueOnce(new Error('Falha ao carregar as compras'))
    const { doc, text } = await page(AccountPage(args({})))
    expect(text).toContain(customer.email)
    expect(doc.querySelector('form[action="/sair?loja=materiais"] button')?.textContent).toBe('Sair')
    expect(doc.querySelector(christmas)).toBeNull()
  })

  it('respeita o nicho escolhido na prévia do Início e da Conta', async () => {
    for (const route of [HomePage, AccountPage]) {
      const infantil = await page(route(args({}, { ...simulation, nicho: 'n:infantil' })))
      expect(infantil.doc.querySelector(`${christmas} header`)).not.toBeNull()
      expect(infantil.doc.querySelector('nav a')?.getAttribute('href')).toContain('nicho=n%3Ainfantil')
      const aviation = await page(route(args({}, { ...simulation, nicho: 'n:aviacao' })))
      expect(aviation.doc.querySelector(christmas)).toBeNull()
    }
  })

  it('tematiza o produto Infantil mesmo quando o acervo tem outros nichos', async () => {
    state.granted = ['kit', 'mundo']
    const { doc } = await page(ProductPage(args({ slug: 'mundo' })))
    expect(doc.querySelector(`${christmas} h1`)?.textContent).toBe('O Mundo em Detalhes')
    const other = await page(ProductPage(args({ slug: 'kit' }, { nicho: 'n:infantil' })))
    expect(other.doc.querySelector(christmas)).toBeNull()
  })

  it('mantém o login e a Arquitetura sem tema de nicho mesmo com produtos infantis', async () => {
    state.granted = ['mundo']
    const { doc } = await page(LoginPage(args({}, { nicho: 'n:infantil' })))
    expect(doc.querySelector(christmas)).toBeNull()
    Object.assign(state, { slug: 'arquitetura', mode: 'grouped' })
    for (const route of [HomePage, ProductPage]) {
      const { doc } = await page(route(args({ slug: 'mundo' }, { nicho: 'n:infantil' })))
      expect(doc.querySelector(christmas)).toBeNull()
    }
  })

  it('usa o login novo só na loja materiais', async () => {
    expect((await page(LoginPage(args({}, { email: 'aluno@example.test' })))).doc.querySelector('[data-app-login]')).not.toBeNull()
    state.slug = 'arquitetura'
    expect((await page(LoginPage(args({})))).doc.querySelector('[data-app-login]')).toBeNull()
  })
})
