import { existsSync, readFileSync } from 'node:fs'
import { Window } from 'happy-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

const state = vi.hoisted(() => ({ turnstile: undefined as string | undefined }))
vi.mock('next/font/google', () => ({ Barlow_Condensed: () => ({ variable: 'barlow' }) }))
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('notFound') }, redirect: () => {} }))
vi.mock('@/lib/membros/session', () => ({ getStore: async (slug: string) => ({ id: 's', slug, name: 'Arquitetura na Prática', logoUrl: null, loginImageUrl: null, supportUrl: null, supportWhatsapp: null }) }))
vi.mock('@/lib/data/stores', () => ({ getStoreBySlug: async (slug: string) => ({ slug, name: 'Arquitetura na Prática' }) }))
vi.mock('@/app/[loja]/entrar/actions', () => ({ entrar: async () => ({ error: null, email: '', supportHref: null }) }))
vi.mock('@/lib/env', () => ({ env: { loginGuardSecret: 'segredo-de-teste', get turnstileSiteKey() { return state.turnstile }, get turnstileSecretKey() { return state.turnstile } } }))

const { resolveMemberTheme, isMiniApp } = await import('@/lib/membros/mini-app')
const { getMemberTheme, storeInstall } = await import('@/lib/membros/theme')
const { default: LojaLayout, generateMetadata, generateViewport } = await import('@/app/[loja]/layout')
const { GET: manifest } = await import('@/app/[loja]/manifest.webmanifest/route')
const { default: LoginPage } = await import('@/app/[loja]/entrar/page')

const on = () => vi.stubEnv('MINI_APP_STORES', 'arquitetura')
const params = { params: Promise.resolve({ loja: 'arquitetura' }) }
afterEach(() => { vi.unstubAllEnvs(); state.turnstile = undefined })

const cssPath = 'src/app/[loja]/mini-theme.css'
const css = (existsSync(cssPath) ? readFileSync(cssPath, 'utf8') : '').replace(/\/\*[\s\S]*?\*\//g, '')

describe('chave do mini app', () => {
  it('só liga nas lojas listadas e ignora espaços', () => {
    vi.stubEnv('MINI_APP_STORES', ' arquitetura , ')
    expect(resolveMemberTheme('arquitetura')).toBe('mini')
    expect(resolveMemberTheme('materiais')).toBe('app')
    expect(resolveMemberTheme('outra-loja')).toBeUndefined()
    expect(isMiniApp('')).toBe(false)
  })

  it.each(['', undefined])('desligada (%s), mantém o tema de hoje', (value) => {
    vi.stubEnv('MINI_APP_STORES', value)
    expect(resolveMemberTheme('arquitetura')).toBe('arquitetura')
    expect(isMiniApp('arquitetura')).toBe(false)
  })

  it('não muda o tema que o painel e os e-mails usam', () => {
    on()
    expect(getMemberTheme('arquitetura')).toBe('arquitetura')
  })
})

describe('instalação e layout do mini app', () => {
  it('usa ícone e cores do mini app só com o tema mini', () => {
    expect(storeInstall('arquitetura', 'mini')).toMatchObject({ background: '#f3f6fb', themeColor: '#0d2346' })
    expect(storeInstall('arquitetura', 'mini').icon('192')).toBe('/themes/arquitetura/icone-192.png')
    expect(storeInstall('arquitetura').icon('192')).toBe('/icons/arquitetura/192')
  })

  it.each([['192', 192], ['512', 512], ['maskable', 512]] as const)('tem o ícone %s sem transparência', (name, size) => {
    const png = readFileSync(`public${storeInstall('arquitetura', 'mini').icon(name)}`)
    expect([png.readUInt32BE(16), png.readUInt32BE(20), png[25]]).toEqual([size, size, 2])
  })

  it('leva as cores para o manifesto, o navegador e o fundo', async () => {
    on()
    const json = await (await manifest(new Request('https://app.test'), params)).json()
    expect([json.theme_color, json.background_color, json.icons[0].src]).toEqual(['#0d2346', '#f3f6fb', '/themes/arquitetura/icone-192.png'])
    expect(await generateViewport(params)).toEqual({ themeColor: '#0d2346', colorScheme: 'light', viewportFit: 'cover' })
    expect((await generateMetadata(params)).icons).toEqual({ apple: '/themes/arquitetura/icone-192.png' })
    const html = renderToStaticMarkup(await LojaLayout({ children: 'conteúdo', ...params }))
    expect(html).toContain('data-member-theme="mini"')
    expect(html).toContain('barlow')
    expect(html).toContain(':root{color-scheme:light;--member-fundo:#f3f6fb}')
  })

  it('mostra o login claro com a verificação no tom certo', async () => {
    on()
    state.turnstile = 'chave'
    const render = async () => {
      const page = await LoginPage({ ...params, searchParams: Promise.resolve({ email: 'ana@example.test' }) } as never)
      const doc = new Window().document
      doc.body.innerHTML = renderToStaticMarkup(await LojaLayout({ children: page, ...params }))
      return doc
    }
    const doc = await render()
    expect(doc.querySelector('[data-mini-login] h1')?.textContent).toBe('Arquitetura na Prática')
    expect(doc.querySelector('input[name="email"]')?.getAttribute('value')).toBe('ana@example.test')
    expect(doc.querySelector('.cf-turnstile')?.getAttribute('data-theme')).toBe('light')
    vi.unstubAllEnvs()
    expect((await render()).querySelector('[data-mini-login]')).toBeNull()
  })
})

describe('folha de estilo do mini app', () => {
  it('mantém toda regra dentro do tema mini', () => {
    const win = new Window()
    const sheet = new win.CSSStyleSheet()
    sheet.replaceSync(css)
    const rules = sheet.cssRules.flatMap((rule) => rule instanceof win.CSSMediaRule ? rule.cssRules : [rule]).filter((rule) => rule instanceof win.CSSStyleRule)
    expect(rules.length).toBeGreaterThan(20)
    for (const rule of rules) for (const part of rule.selectorText.split(/,(?![^(]*\))/)) expect(part.trim().startsWith('[data-member-theme="mini"]')).toBe(true)
  })

  it.each([
    ['texto no fundo', '--member-texto', '--member-fundo'], ['texto suave no fundo', '--member-texto-suave', '--member-fundo'],
    ['link no fundo', '--member-destaque', '--member-fundo'], ['navy sobre laranja', '--mini-navy-900', '--mini-laranja'],
    ['navy sobre amarelo', '--mini-navy-900', '--mini-amarelo'], ['texto claro sobre navy', '--mini-sobre-navy', '--mini-navy-600'],
  ])('mantém leitura fácil: %s', (_case, text, background) => {
    const luminance = (name: string) => {
      const hex = css.match(new RegExp(`${name}: #([0-9a-f]{6});`))![1]
      const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const [light, dark] = [luminance(text), luminance(background)].sort((a, b) => b - a)
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
})
