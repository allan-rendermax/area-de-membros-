// @vitest-environment happy-dom
import { act, createElement, type ComponentType, type ReactElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppAccount } from '@/components/membros/app/app-account'
import { AppCover } from '@/components/membros/app/app-cover'
import { AppFiles } from '@/components/membros/app/app-files'
import { AppHome } from '@/components/membros/app/app-home'
import { AppLogin } from '@/components/membros/app/app-login'
import { AppProduct } from '@/components/membros/app/app-product'
import { AppShell } from '@/components/membros/app/app-shell'
import StoreLoading from '@/app/[loja]/loading'
import ItemLoading from '@/app/[loja]/item/[id]/loading'
import ProductLoading from '@/app/[loja]/produto/[slug]/loading'
import { EntrarForm } from '@/app/[loja]/entrar/form'
import { InstallAppButton } from '@/components/membros/install-app-button'
import { MemberTheme } from '@/components/membros/member-theme'
import { LessonSkeleton, ShelfSkeleton } from '@/components/membros/skeletons'
import { WhatsAppFloating } from '@/components/membros/whatsapp-button'
import type { ModuleWithItems } from '@/lib/domain/types'
import type { AppNiche, AppOffer } from '@/lib/membros/app-library'
import { product } from '../fixtures/contextual-products'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const route = vi.hoisted(() => ({ pathname: '/materiais', replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: route.replace }), usePathname: () => route.pathname }))

const store = { id: 's1', slug: 'materiais', name: 'Nexus Center', memberLibraryMode: 'grouped' as const, logoUrl: null, supportUrl: null, supportWhatsapp: null, loginImageUrl: null }
const support = 'https://wa.me/5564999999999?text=Ol%C3%A1'
const kit = product('kit', { title: 'Mapa da Aprovação', description: 'Mapas para revisar as matérias da prova.', coverUrl: 'https://img.example/kit.webp' })
const metar = product('metar', { title: 'Caderno de METAR', role: 'orderbump' })
const e6b = product('e6b', { title: 'Computador de Voo', role: 'orderbump' })
const other = product('outro', { title: 'Outro kit' })
const offer = { main: kit, extras: [metar], available: [{ product: e6b, checkoutUrl: 'https://payt.site/e6b' }] }
const mecanico = product('mecanico', { title: 'Mapas de mecânico' })
const untitled = (...offers: AppOffer[]): AppNiche => ({ key: '', name: null, offers, more: [] })
const aviacao: AppNiche = { key: 'aviacao', name: 'Aviação', offers: [offer], more: [{ product: mecanico, checkoutUrl: 'https://payt.site/mecanico' }] }

function parse(element: ReactElement) {
  const html = renderToStaticMarkup(element)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const headings = [...doc.querySelectorAll('h1, h2')].map((node) => node.textContent?.trim())
  const outline = [...doc.querySelectorAll('h1, h2, h3')].map((node) => [node.tagName, node.textContent?.trim()])
  return { html, doc, headings, outline, text: doc.body.textContent ?? '' }
}
function render<P extends object>(component: ComponentType<P>, props: P) {
  return parse(createElement(component, props))
}

let cleanup: (() => void) | undefined
afterEach(() => { cleanup?.(); cleanup = undefined; vi.restoreAllMocks() })

describe('início', () => {
  const props = { store, customerName: 'Maria Souza', niches: [untitled(offer)], preview: false as const, supportUrl: support, unavailable: false }

  it('mostra a saudação e as três seções na ordem aprovada', () => {
    const { headings, doc } = render(AppHome, props)
    expect(headings).toEqual(['Olá, Maria', 'Comece por aqui', 'Seus extras', 'Complete seu material'])
    expect(doc.querySelector('a[href="/materiais/produto/kit"]')?.textContent).toContain('Abrir')
    expect(doc.querySelector('a[href="/materiais/produto/metar"]')).not.toBeNull()
  })

  it('abre o checkout do material bloqueado em outra aba, sem link para o produto', () => {
    const { doc } = render(AppHome, props)
    const link = doc.querySelector('a[href="https://payt.site/e6b"]')
    expect(link?.getAttribute('target')).toBe('_blank')
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link?.getAttribute('aria-label')).toBe('Desbloquear Computador de Voo (abre em nova aba)')
    expect(doc.querySelector('a[href="/materiais/produto/e6b"]')).toBeNull()
  })

  it('oculta as seções vazias', () => {
    const { headings } = render(AppHome, { ...props, niches: [untitled({ main: kit, extras: [], available: [] })] })
    expect(headings).toEqual(['Olá, Maria', 'Comece por aqui'])
  })

  it('mostra cada oferta em um bloco', () => {
    const { headings } = render(AppHome, { ...props, niches: [untitled(offer, { main: other, extras: [], available: [] })] })
    expect(headings).toEqual(['Olá, Maria', 'Comece por aqui', 'Seus extras', 'Complete seu material', 'Também é seu'])
  })

  it('explica a falta de compra e oferece suporte', () => {
    const { headings, text, doc } = render(AppHome, { ...props, customerName: '', niches: [] })
    expect(headings).toEqual(['Olá', 'Nenhum material liberado ainda'])
    expect(text).toContain('assim que o pagamento for confirmado')
    expect(doc.querySelector(`a[href="${support}"]`)).not.toBeNull()
  })

  it('avisa sobre um material sem acesso com uma mensagem neutra', () => {
    const { doc } = render(AppHome, { ...props, unavailable: true })
    expect(doc.querySelector('[role="status"]')?.textContent).toContain('Este material não está liberado no seu acesso.')
  })

  it('mantém a prévia nos links e não abre o checkout durante a prévia', () => {
    const { doc, html } = render(AppHome, { ...props, preview: 'complete' as const, complementScenario: 'one' })
    expect(doc.querySelector('a[href="/materiais/produto/kit?previa=1&simular=complete&complementos=one"]')).not.toBeNull()
    expect(html).not.toContain('https://payt.site/e6b')
    expect(doc.body.textContent).toContain('Desbloquear')
  })
})

describe('início separado por nicho', () => {
  const props = { store, customerName: 'Maria Souza', niches: [aviacao], preview: false as const, supportUrl: support, unavailable: false }
  const estoicismo: AppNiche = { key: 'estoicismo', name: 'Estoicismo', offers: [{ main: other, extras: [metar], available: [] }], more: [] }

  it('mostra o nome do nicho acima das seções e termina com os outros produtos dele', () => {
    const { outline, doc } = render(AppHome, props)
    expect(outline).toEqual([
      ['H1', 'Olá, Maria'], ['H2', 'Aviação'], ['H3', 'Comece por aqui'], ['H3', 'Seus extras'], ['H3', 'Complete seu material'], ['H3', 'Mais de Aviação'],
    ])
    expect(doc.querySelector('#nicho-1-titulo')?.textContent).toBe('Aviação')
    expect(doc.querySelector('section[aria-labelledby="nicho-1-titulo"]')?.textContent).toContain('Mapas de mecânico')
  })

  it('leva o produto do mesmo nicho só para o checkout', () => {
    const { doc } = render(AppHome, props)
    const link = doc.querySelector('a[href="https://payt.site/mecanico"]')!
    expect([link.getAttribute('target'), link.getAttribute('rel'), link.getAttribute('aria-label')])
      .toEqual(['_blank', 'noopener noreferrer', 'Desbloquear Mapas de mecânico (abre em nova aba)'])
    expect(doc.querySelector('a[href="/materiais/produto/mecanico"]')).toBeNull()
    expect(render(AppHome, { ...props, preview: 'complete' as const }).html).not.toContain('https://payt.site/mecanico')
  })

  it('separa dois nichos, com um só começo e sem repetir ids', () => {
    const { outline, doc } = render(AppHome, { ...props, niches: [aviacao, estoicismo] })
    expect(outline.map(([, title]) => title)).toEqual([
      'Olá, Maria', 'Aviação', 'Comece por aqui', 'Seus extras', 'Complete seu material', 'Mais de Aviação', 'Estoicismo', 'Também é seu', 'Seus extras',
    ])
    const ids = [...doc.querySelectorAll('[id]')].map((node) => node.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const section of doc.querySelectorAll('section[aria-labelledby]')) expect(ids).toContain(section.getAttribute('aria-labelledby'))
  })

  it('mostra a compra sem trilha sem dar a ela o nome de outro nicho', () => {
    const { outline, doc } = render(AppHome, { ...props, niches: [untitled({ main: other, extras: [], available: [] }), aviacao] })
    expect(outline.slice(0, 4)).toEqual([['H1', 'Olá, Maria'], ['H2', 'Comece por aqui'], ['H2', 'Aviação'], ['H3', 'Também é seu']])
    expect(doc.querySelector('[aria-labelledby="nicho-1-titulo"]')).toBeNull()
  })
})

describe('produto', () => {
  const secret = 'https://supabase.example/storage/v1/object/authenticated/arquivos-restritos/kit/segredo.pdf'
  const file = (id: string, title: string, kind: 'arquivo' | 'link' | 'video' = 'arquivo', url = secret) =>
    ({ id, moduleId: 'm1', title, kind, url, coverUrl: null, sortOrder: 0, isPublished: true })
  const moduleRow = (items: ModuleWithItems['items'], patch: Partial<ModuleWithItems> = {}): ModuleWithItems =>
    ({ id: 'm1', productId: 'kit', title: 'Material', sortOrder: 0, isPublished: true, requiredLevel: 'basic', items, ...patch })
  const props = {
    store, product: kit, level: 'complete' as const, preview: false as const, blocked: false, supportUrl: support,
    modules: [moduleRow([file('i1', 'Mapa completo'), file('i2', 'Bônus 1')])], lockedModules: [] as ModuleWithItems[],
    extras: [metar], available: offer.available,
  }

  it('mostra capa, título, descrição e um download por arquivo', () => {
    const { doc, headings, text } = render(AppProduct, props)
    expect(headings[0]).toBe('Mapa da Aprovação')
    expect(text).toContain('Mapas para revisar as matérias da prova.')
    expect(doc.querySelector('img')?.getAttribute('src')).toContain('kit.webp')
    expect([...doc.querySelectorAll('a[href$="/abrir"]')].map((link) => link.getAttribute('href')))
      .toEqual(['/materiais/item/i1/abrir', '/materiais/item/i2/abrir'])
  })

  it('mostra um botão claro para baixar cada arquivo e outro para abrir link', () => {
    const items = [file('i1', 'Mapa completo'), file('l1', 'Planilha online', 'link', 'https://example.test/planilha')]
    const { doc, text } = render(AppProduct, { ...props, modules: [moduleRow(items)] })
    const links = [...doc.querySelectorAll('a[href$="/abrir"]')]
    expect(links.map((link) => link.querySelector('[data-file-action]')?.textContent?.trim())).toEqual(['Baixar', 'Abrir'])
    expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
      'Baixar: Mapa completo (abre em nova aba)', 'Abrir: Planilha online (abre em nova aba)',
    ])
    expect(links.map((link) => [link.getAttribute('target'), link.getAttribute('rel')])).toEqual([
      ['_blank', 'noopener noreferrer'], ['_blank', 'noopener noreferrer'],
    ])
    expect(text).not.toContain('Acesse seu conteúdo')
  })

  it('não lista rascunho nem endereço inválido, e mostra rascunho só na prévia editorial', () => {
    const items = [{ ...file('i1', 'Rascunho'), isPublished: false }, file('i2', 'Inválido', 'arquivo', 'javascript:alert(1)'), file('i3', 'Publicado')]
    const hrefs = (preview: false | 'editorial' | 'complete') => [...render(AppProduct, { ...props, preview, modules: [moduleRow(items)] }).doc
      .querySelectorAll('a[href*="/abrir"]')].map((link) => link.getAttribute('href')?.split('?')[0])
    expect(hrefs(false)).toEqual(['/materiais/item/i3/abrir'])
    expect(hrefs('complete')).toEqual(['/materiais/item/i3/abrir'])
    expect(hrefs('editorial')).toEqual(['/materiais/item/i1/abrir', '/materiais/item/i3/abrir'])
  })

  it('não expõe o endereço do arquivo', () => {
    const { html } = render(AppProduct, props)
    expect(html).not.toContain('supabase.example')
    expect(html).not.toContain('segredo.pdf')
  })

  it('abre vídeo na página atual e link em outra aba', () => {
    const items = [file('v1', 'Aula', 'video', 'https://www.youtube.com/watch?v=abcdefghijk'), file('l1', 'Planilha online', 'link', 'https://example.test/planilha')]
    const { doc, html } = render(AppProduct, { ...props, modules: [moduleRow(items)] })
    expect(doc.querySelector('a[href="/materiais/item/v1"]')?.textContent).toContain('Aula')
    expect(doc.querySelector('a[href="/materiais/item/l1/abrir"]')?.getAttribute('target')).toBe('_blank')
    expect(html).not.toContain('example.test/planilha')
  })

  it('mostra extras e complementos na área que recebe o link de compra', () => {
    const { doc, headings } = render(AppProduct, props)
    expect(headings).toContain('Seus extras')
    expect(doc.querySelector('#complementos')?.textContent).toContain('Computador de Voo')
  })

  it('mantém os módulos bloqueados e o upgrade para quem tem o Básico', () => {
    const locked = moduleRow([file('i9', 'Extra')], { id: 'm2', title: 'Extras do Completo', requiredLevel: 'complete' })
    const { text, html } = render(AppProduct, {
      ...props, level: 'basic' as const, lockedModules: [locked], product: { ...kit, upgradeCheckoutUrl: 'https://payt.site/upgrade' },
    })
    expect(text).toContain('Extras do Completo')
    expect(text).toContain('Conheça a versão completa')
    expect(html).not.toContain('/item/i9')
  })

  it('oferece suporte quando não há arquivos e avisa sobre conteúdo de outra versão', () => {
    const { text, doc } = render(AppProduct, { ...props, modules: [], blocked: true })
    expect(text).toContain('Nenhum arquivo disponível no momento.')
    expect(doc.querySelector(`a[href="${support}"]`)).not.toBeNull()
    expect(doc.querySelector('[role="status"]')?.textContent).toContain('não faz parte da sua versão atual')
  })
})

describe('miniaturas dos arquivos', () => {
  const coverUrl = 'https://img.example/arquivo.webp'
  const item = { id: 'i1', moduleId: 'm1', title: 'Mapa completo', kind: 'arquivo' as const, url: 'https://example.test/arquivo.pdf', sortOrder: 0, isPublished: true }
  const props = (url: string | null) => ({ items: [{ ...item, coverUrl: url }], storeSlug: 'materiais', preview: false as const })
  const fileIcon = 'a > span[aria-hidden="true"] > svg'

  it.each([coverUrl, 'http://img.example/arquivo.webp'])('mostra a capa decorativa de %s', (url) => {
    const { doc } = render(AppFiles, props(url))
    const image = doc.querySelector('a img[data-file-cover]')
    expect(image?.getAttribute('src')).toBe(url)
    expect(image?.getAttribute('alt')).toBe('')
    expect(doc.querySelector(fileIcon)).toBeNull()
  })

  it.each([null, 'javascript:alert(1)'])('continua mostrando o ícone quando a capa é %j', (url) => {
    const { doc } = render(AppFiles, props(url))
    expect(doc.querySelector('img')).toBeNull()
    expect(doc.querySelector(fileIcon)).not.toBeNull()
  })

  it('restaura o ícone quando a capa falha', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove() }
    act(() => root.render(createElement(AppFiles, props(coverUrl))))
    const image = container.querySelector('img[data-file-cover]')
    expect(image).not.toBeNull()
    act(() => { image?.dispatchEvent(new Event('error')) })
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector(fileIcon)).not.toBeNull()
  })
})

describe('estrutura, login e conta', () => {
  const shell = { store, active: 'home' as const, preview: false as const, supportUrl: support, children: 'conteúdo' }

  it('emoldura a página inteira quando a loja app usa o tema natal', () => {
    const { doc } = render(AppShell, { ...shell, nicheTheme: 'natal' })
    expect(doc.querySelector('header [data-natal-garland]')?.getAttribute('aria-hidden')).toBe('true')
    expect(doc.querySelector('main + [data-natal-village]')?.getAttribute('aria-hidden')).toBe('true')
    expect(doc.querySelectorAll('header [data-natal-snow] circle')).toHaveLength(12)
  })

  it.each([
    { ...shell },
    { ...shell, children: createElement('section', { 'data-niche-theme': 'natal' }, 'Infantil') },
    { ...shell, store: { ...store, slug: 'arquitetura' }, nicheTheme: 'natal' as const },
  ])('preserva a página sem moldura quando o tema natal não é da loja inteira', (props) => {
    const { doc } = render(AppShell, props)
    expect(doc.querySelector('[data-natal-garland], [data-natal-village], [data-natal-snow]')).toBeNull()
  })

  it('troca a marca do topo pela Saber Literário só quando a página toda é infantil', () => {
    const topo = (doc: Document) => [doc.querySelector('header img')?.getAttribute('src'), doc.querySelector('header .app-title')?.textContent]
    expect(topo(render(AppShell, { ...shell, nicheTheme: 'natal' }).doc)).toEqual(['/themes/infantil/saber-literario-natal.webp', 'Saber Literário'])
    expect(topo(render(AppShell, shell).doc)).toEqual(['/themes/materiais/simbolo.webp', store.name])
    const arquitetura = { ...shell, store: { ...store, slug: 'arquitetura' }, nicheTheme: 'natal' as const }
    expect(topo(render(AppShell, arquitetura).doc)[1]).toBe(store.name)
  })

  it('marca a página atual no menu e deixa o WhatsApp acima dele', () => {
    const { doc } = render(AppShell, shell)
    const nav = doc.querySelector('nav[aria-label="Navegação principal"]')!
    expect([...nav.querySelectorAll('a')].map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')]))
      .toEqual([['Início', '/materiais', 'page'], ['Conta', '/materiais/conta', null]])
    const whatsapp = doc.querySelector('a[aria-label="Falar com o suporte"]')!
    expect(whatsapp.className).toContain('bottom-[calc(5.5rem+env(safe-area-inset-bottom))]')
    expect(whatsapp.className).not.toMatch(/(^| )bottom-5( |$)/)
  })

  it('usa o símbolo no topo, a logo inteira no login e respeita uma logo enviada pelo painel', () => {
    const login = { supportUrl: null, action: async () => ({ error: null, email: '', supportHref: null }), initialEmail: '', stamp: 's', turnstileSiteKey: null }
    const logo = (doc: Document) => doc.querySelector('img')?.getAttribute('src')
    expect(logo(render(AppShell, shell).doc)).toBe('/themes/materiais/simbolo.webp')
    expect(logo(render(AppLogin, { store, ...login }).doc)).toBe('/themes/materiais/logo.webp')
    const custom = { ...store, logoUrl: 'https://img.example/logo.png' }
    expect(logo(render(AppShell, { ...shell, store: custom }).doc)).toBe('https://img.example/logo.png')
    expect(logo(render(AppLogin, { store: custom, ...login }).doc)).toBe('https://img.example/logo.png')
  })

  it.each([['app', 'light'], ['arquitetura', 'dark'], [undefined, 'dark']] as const)('mostra a verificação do login no tom certo no tema %s', (theme, tone) => {
    const form = createElement(EntrarForm, { action: async () => ({ error: null, email: '', supportHref: null }), initialEmail: '', stamp: 's', turnstileSiteKey: 'chave' })
    const { doc } = parse(createElement(MemberTheme, { theme }, form))
    expect(doc.querySelector('.cf-turnstile')?.getAttribute('data-theme')).toBe(tone)
  })

  it('reserva o laranja para comprar e o azul para abrir e baixar', () => {
    const { doc } = render(AppHome, { store, customerName: '', niches: [untitled(offer)], preview: false as const, supportUrl: null, unavailable: false })
    const buy = [...doc.querySelectorAll('a[href="https://payt.site/e6b"] span')].find((node) => node.textContent?.trim() === 'Desbloquear')
    expect(buy?.className).toContain('bg-(--app-compra)')
    for (const href of ['/materiais/produto/kit', '/materiais/produto/metar']) {
      const open = [...doc.querySelectorAll(`a[href="${href}"] span`)].find((node) => node.textContent?.trim() === 'Abrir')
      expect(open?.className).toContain('bg-destaque')
      expect(open?.className).not.toContain('--app-compra')
    }
  })

  it('não usa rótulo acima do título, seta digitada nem desfoque', () => {
    const login = render(AppLogin, {
      store, supportUrl: null, action: async () => ({ error: null, email: '', supportHref: null }), initialEmail: '', stamp: 's', turnstileSiteKey: null,
    }).doc
    expect(login.querySelector('h1')?.previousElementSibling?.textContent).toBe('')
    const back = [...render(AppProduct, {
      store, product: kit, level: 'complete' as const, preview: false as const, blocked: false, supportUrl: null, modules: [], lockedModules: [], extras: [], available: [],
    }).doc.querySelectorAll('a')].find((link) => link.textContent?.includes('Voltar ao início'))
    expect(back?.textContent?.trim()).toBe('Voltar ao início')
    expect(back?.querySelector('svg')).not.toBeNull()
    expect(render(AppShell, shell).html).not.toContain('backdrop-blur')
  })

  it('mostra um carregamento próprio na loja genérica e mantém o das outras', () => {
    const inTheme = (theme: 'app' | 'mini' | 'arquitetura' | undefined, Page: ComponentType) => parse(createElement(MemberTheme, { theme }, createElement(Page)))
    const plain = (Skeleton: ComponentType, theme: 'arquitetura' | undefined) => parse(createElement(MemberTheme, { theme }, createElement(Skeleton))).html
    for (const Page of [StoreLoading, ProductLoading, ItemLoading]) {
      const { doc, text } = inTheme('app', Page)
      expect(doc.querySelector('[data-app-loading][role="status"] .app-topo')).not.toBeNull()
      expect(text).toBe('Carregando…')
    }
    for (const Page of [StoreLoading, ProductLoading, ItemLoading]) {
      const { doc, text } = inTheme('mini', Page)
      expect(doc.querySelector('[data-app-loading][role="status"] .mini-navy')).not.toBeNull()
      expect(doc.querySelector('.app-topo')).toBeNull()
      expect(text).toBe('Carregando…')
    }
    for (const theme of ['arquitetura', undefined] as const) {
      expect(inTheme(theme, StoreLoading).html).toBe(plain(ShelfSkeleton, theme))
      expect(inTheme(theme, ProductLoading).html).toBe(plain(LessonSkeleton, theme))
      expect(inTheme(theme, ItemLoading).html).toBe(plain(LessonSkeleton, theme))
    }
    route.pathname = '/materiais/entrar'
    expect(inTheme('app', StoreLoading).doc.querySelector('.app-topo')).toBeNull()
    expect(inTheme('mini', StoreLoading).doc.querySelector('.mini-navy')).toBeNull()
    route.pathname = '/materiais'
  })

  it('mantém os controles da prévia e a volta ao painel', () => {
    const { doc } = render(AppShell, { ...shell, preview: 'basic' as const })
    expect(doc.querySelector('select[aria-label="Modo de visualização"]')).not.toBeNull()
    expect(doc.querySelector('select[aria-label="Simular compra de complementos"]')).not.toBeNull()
    expect(doc.querySelector('a[href="/admin/produtos"]')?.textContent).toBe('Voltar ao painel')
    expect(doc.querySelector('a[href="/materiais/conta?previa=1&simular=basic"]')).not.toBeNull()
  })

  const options = [{ value: 'p:kit', label: 'Aviação: Kit' }, { value: 'n:estoicismo', label: 'Estoicismo' }]
  const nicheSelect = 'select[aria-label="Simular nicho ou compra"]'

  it('mostra o seletor de nicho só na prévia e só com 2 ou mais opções', () => {
    const { doc } = render(AppShell, { ...shell, preview: 'complete' as const, nicheOptions: options, niche: 'n:estoicismo' })
    expect([...doc.querySelectorAll(`${nicheSelect} option`)].map((option) => option.textContent)).toEqual(['Aviação: Kit', 'Estoicismo'])
    expect(doc.querySelector(`${nicheSelect} option[selected]`)?.textContent).toBe('Estoicismo')
    for (const patch of [{ preview: false as const, nicheOptions: options }, { preview: 'complete' as const, nicheOptions: options.slice(1) }, { preview: 'complete' as const }]) {
      expect(render(AppShell, { ...shell, ...patch }).doc.querySelector(nicheSelect)).toBeNull()
    }
  })

  it('troca o nicho e apaga do endereço o pedido de compra anterior', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove(); window.history.replaceState(null, '', '/') }
    window.history.replaceState(null, '', '/materiais?previa=1&simular=complete&complementos=one&comprar=mecanico&complemento=metar')
    act(() => root.render(createElement(AppShell, { ...shell, preview: 'complete' as const, nicheOptions: options, niche: 'p:kit' })))
    const select = container.querySelector<HTMLSelectElement>(nicheSelect)!
    route.replace.mockClear()
    act(() => { select.value = 'n:estoicismo'; select.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(route.replace).toHaveBeenCalledWith('/materiais?previa=1&simular=complete&complementos=one&nicho=n%3Aestoicismo')
  })

  it.each([
    ['o modo', 'select[aria-label="Modo de visualização"]', 'basic', '/materiais?previa=1&simular=basic&nicho=n%3Aestoicismo'],
    ['os complementos', 'select[aria-label="Simular compra de complementos"]', 'one', '/materiais/produto/outro?previa=1&complementos=one&nicho=n%3Aestoicismo'],
  ])('ao trocar %s, mantém o nicho em uso mesmo quando ele não está no endereço', (_case, selector, value, expected) => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove(); window.history.replaceState(null, '', '/') }
    const change = (niche?: string) => {
      window.history.replaceState(null, '', '/materiais/produto/outro?previa=1')
      act(() => root.render(createElement(AppShell, { ...shell, preview: 'editorial' as const, niche, simulationHref: '/materiais' })))
      const select = container.querySelector<HTMLSelectElement>(selector)!
      route.replace.mockClear()
      act(() => { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })) })
      return route.replace.mock.calls[0][0]
    }
    expect(change('n:estoicismo')).toBe(expected)
    expect(change()).toBe(expected.replace('&nicho=n%3Aestoicismo', ''))
  })

  it('mantém o nicho da prévia nos links das telas e não o usa fora da prévia', () => {
    const query = '?previa=1&simular=complete&complementos=one&nicho=p%3Akit'
    const context = { preview: 'complete' as const, complementScenario: 'one', niche: 'p:kit' }
    const home = { store, customerName: '', niches: [aviacao], supportUrl: null, unavailable: false }
    const screen = { store, product: kit, level: 'complete' as const, blocked: false, supportUrl: null, modules: [], lockedModules: [], extras: [metar], available: [] }
    const hrefs = (doc: Document) => [...doc.querySelectorAll('a[href^="/materiais"]')].map((link) => link.getAttribute('href'))
    expect(hrefs(render(AppShell, { ...shell, ...context }).doc)).toEqual(expect.arrayContaining([`/materiais${query}`, `/materiais/conta${query}`]))
    expect(hrefs(render(AppHome, { ...home, ...context }).doc)).toEqual([`/materiais/produto/kit${query}`, `/materiais/produto/metar${query}`])
    expect(hrefs(render(AppProduct, { ...screen, ...context }).doc)).toEqual([`/materiais${query}`, `/materiais/produto/metar${query}`])
    for (const { html } of [
      render(AppShell, { ...shell, niche: 'p:kit' }),
      render(AppHome, { ...home, preview: false as const, niche: 'p:kit' }),
      render(AppProduct, { ...screen, preview: false as const, niche: 'p:kit' }),
    ]) expect(html).not.toContain('nicho=')
  })

  it('não muda o botão de WhatsApp das outras telas', () => {
    expect(render(WhatsAppFloating, { href: support }).html).toContain(
      'class="fixed right-5 bottom-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-texto shadow-lg hover:brightness-110"',
    )
  })

  it('usa o formulário de login atual com todas as proteções', () => {
    const { doc, text, headings } = render(AppLogin, {
      store, supportUrl: support, action: async () => ({ error: null, email: '', supportHref: null }),
      initialEmail: 'aluno@example.test', stamp: 'carimbo-teste', turnstileSiteKey: 'chave-publica',
    })
    expect(headings).toEqual(['Nexus Center'])
    expect(text).toContain('Área de membros')
    expect(text).toContain('Sem senha')
    expect((doc.querySelector('input[name="email"]') as HTMLInputElement).getAttribute('value')).toBe('aluno@example.test')
    expect(doc.querySelector('input[name="stamp"]')?.getAttribute('value')).toBe('carimbo-teste')
    expect(doc.querySelector('input[name="website"]')).not.toBeNull()
    expect(doc.querySelector('[data-sitekey="chave-publica"]')).not.toBeNull()
    expect(doc.querySelector(`a[href="${support}"]`)?.textContent).toBe('Fale no WhatsApp')
  })

  it('mostra o e-mail de suporte em todas as telas quando a loja não tem WhatsApp nem link', () => {
    const product = { store, product: kit, level: 'complete' as const, preview: false as const, blocked: false, supportUrl: null, modules: [], lockedModules: [], extras: [], available: [] }
    const login = { store, supportUrl: null, action: async () => ({ error: null, email: '', supportHref: null }), initialEmail: '', stamp: 's', turnstileSiteKey: null }
    for (const { doc } of [
      render(AppLogin, login),
      render(AppHome, { store, customerName: '', niches: [], preview: false as const, supportUrl: null, unavailable: false }),
      render(AppProduct, product),
      render(AppAccount, { store, email: 'a@example.test', preview: false as const, supportUrl: null }),
    ]) {
      const links = [...doc.querySelectorAll('a[href="mailto:grupoelevamax@gmail.com"]')]
      expect(links.map((link) => [link.textContent, link.getAttribute('target')])).toEqual([['Suporte: grupoelevamax@gmail.com', null]])
      expect(doc.querySelector('details')).toBeNull()
    }
    expect(render(AppShell, { ...shell, supportUrl: null }).doc.querySelector('a[aria-label="Falar com o suporte"]')).toBeNull()
  })

  it('não mostra o e-mail quando a loja tem outro canal de suporte', () => {
    for (const supportUrl of [support, 'https://example.test/ajuda']) {
      expect(render(AppAccount, { store, email: 'a@example.test', preview: false as const, supportUrl }).html).not.toContain('mailto:')
    }
  })

  it('não chama outro canal de suporte de WhatsApp', () => {
    const { doc } = render(AppAccount, { store, email: 'a@example.test', preview: false as const, supportUrl: 'https://example.test/ajuda' })
    expect(doc.querySelector('a[href="https://example.test/ajuda"]')?.textContent).toBe('Falar com o suporte')
  })

  it('mostra o e-mail, o WhatsApp e a saída na conta', () => {
    const { doc, text, headings } = render(AppAccount, { store, email: 'aluno@example.test', preview: false as const, supportUrl: support })
    expect(headings).toEqual(['Conta'])
    expect(text).toContain('aluno@example.test')
    expect(doc.querySelector(`a[href="${support}"]`)?.textContent).toBe('Falar no WhatsApp')
    const form = doc.querySelector('form')!
    expect([form.getAttribute('method'), form.getAttribute('action'), form.textContent]).toEqual(['post', '/sair?loja=materiais', 'Sair'])
  })

  it('guarda o convite de instalação do Início e mostra o botão na Conta', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove() }
    act(() => root.render(createElement(AppShell, shell)))
    expect(container.textContent).not.toContain('Instalar app')
    const invite = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) })
    act(() => { window.dispatchEvent(invite) })
    expect(invite.defaultPrevented).toBe(true)
    act(() => root.render(createElement(InstallAppButton)))
    expect(container.textContent).toContain('Instalar app')
  })

  it('não permite sair durante a prévia', () => {
    expect(render(AppAccount, { store, email: '', preview: 'complete' as const, supportUrl: support }).doc.querySelector('form')).toBeNull()
  })
})

describe('capa', () => {
  it('mostra o título quando não há imagem', () => {
    const { doc, text } = render(AppCover, { title: 'Mapa da Aprovação', imageUrl: null, sizes: '100vw' })
    expect(doc.querySelector('img')).toBeNull()
    expect(text).toBe('Mapa da Aprovação')
  })

  it.each([
    ['troca pelo título a imagem que já falhou antes de o React iniciar', true, 0, true],
    ['mantém a imagem que já carregou', true, 800, false],
    ['mantém a imagem que ainda vai carregar', false, 0, false],
  ])('%s', (_case, complete, naturalWidth, replaced) => {
    const element = createElement(AppCover, { title: 'Mapa da Aprovação', imageUrl: 'https://img.example/capa.webp', sizes: '100vw' })
    const container = document.createElement('div')
    container.append(...new DOMParser().parseFromString(renderToString(element), 'text/html').body.childNodes)
    document.body.append(container)
    const image = container.querySelector('img')!
    Object.defineProperty(image, 'complete', { value: complete })
    Object.defineProperty(image, 'naturalWidth', { value: naturalWidth })
    let root: ReturnType<typeof hydrateRoot>
    act(() => { root = hydrateRoot(container, element) })
    cleanup = () => { act(() => root.unmount()); container.remove() }
    expect(container.querySelector('img') === null).toBe(replaced)
    expect(container.textContent).toBe(replaced ? 'Mapa da Aprovação' : '')
  })

  it('troca a imagem quebrada pelo título', () => {
    // O happy-dom marca toda imagem como concluída; num navegador real, ela ainda está carregando.
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove() }
    act(() => root.render(createElement(AppCover, { title: 'Mapa da Aprovação', imageUrl: 'https://img.example/quebrada.webp', sizes: '100vw' })))
    const image = container.querySelector('img')!
    act(() => { image.dispatchEvent(new Event('error')) })
    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toBe('Mapa da Aprovação')
  })

  it.each([
    ['ajusta o quadro à capa quadrada', true, 1024, 1024, '1024 / 1024'],
    ['mantém o quadro vertical para capa vertical', true, 800, 1200, '800 / 1200'],
    ['não mexe no quadro sem o pedido', false, 1024, 1024, ''],
  ])('%s ao carregar a imagem', (_case, autoRatio, width, height, expected) => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false)
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    cleanup = () => { act(() => root.unmount()); container.remove() }
    act(() => root.render(createElement(AppCover, { title: 'Corpo Humano', imageUrl: 'https://img.example/capa.webp', sizes: '50vw', autoRatio, className: 'aspect-[2/3]' })))
    const image = container.querySelector('img')!
    Object.defineProperty(image, 'naturalWidth', { value: width })
    Object.defineProperty(image, 'naturalHeight', { value: height })
    act(() => { image.dispatchEvent(new Event('load')) })
    const frame = container.firstElementChild as HTMLElement
    expect(frame.style.aspectRatio).toBe(expected)
    expect(frame.className).toContain('aspect-[2/3]')
  })
})
