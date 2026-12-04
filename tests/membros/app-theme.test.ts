import { existsSync, readFileSync } from 'node:fs'
import { Window } from 'happy-dom'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import LojaLayout, { generateMetadata, generateViewport } from '@/app/[loja]/layout'
import { GET as manifest } from '@/app/[loja]/manifest.webmanifest/route'
import { APP_LOGO, APP_SYMBOL, getMemberTheme, storeInstall, usesGroupedLibrary, withMemberArtwork } from '@/lib/membros/theme'
import type { Product } from '@/lib/domain/types'

vi.mock('next/font/google', () => ({ Barlow_Condensed: () => ({ variable: 'barlow' }) }))
vi.mock('@/lib/membros/session', () => ({ getStore: async (slug: string) => ({ slug, name: 'Loja' }) }))
vi.mock('@/lib/data/stores', () => ({ getStoreBySlug: async (slug: string) => ({ slug, name: 'Loja' }) }))

const product: Product = { id: 'p', storeId: 's', slug: 'atlas-visual-das-patologias', title: 'Atlas', track: '', description: '', coverUrl: null, bannerUrl: null, checkoutUrl: null, role: 'front', isFeatured: true, sortOrder: 0, isPublished: true }
const cssPath = 'src/app/[loja]/app-theme.css'
const css = (existsSync(cssPath) ? readFileSync(cssPath, 'utf8') : '').replace(/\/\*[\s\S]*?\*\//g, '')
const cssWindow = new Window()
const stylesheet = new cssWindow.CSSStyleSheet()
stylesheet.replaceSync(css)
const appRules = stylesheet.cssRules.flatMap((rule) => rule instanceof cssWindow.CSSMediaRule ? rule.cssRules : [rule])
  .filter((rule) => rule instanceof cssWindow.CSSStyleRule)

describe('tema app da loja materiais', () => {
  it('ativa apenas o slug exato', () => {
    expect(getMemberTheme('materiais')).toBe('app')
    expect(getMemberTheme('arquitetura')).toBe('arquitetura')
    for (const slug of ['materiais-2', 'Materiais', 'outra-loja', '']) expect(getMemberTheme(slug)).toBeUndefined()
  })

  it('não aplica artes da Arquitetura em produtos da loja materiais', () => {
    expect(withMemberArtwork(product, 'materiais')).toBe(product)
  })

  it('usa sempre a biblioteca agrupada na loja materiais, mesmo se ela for salva no modo antigo', () => {
    expect(usesGroupedLibrary({ slug: 'materiais', memberLibraryMode: 'legacy' })).toBe(true)
    expect(usesGroupedLibrary({ slug: 'materiais' })).toBe(true)
    expect(usesGroupedLibrary({ slug: 'arquitetura', memberLibraryMode: 'grouped' })).toBe(true)
    expect(usesGroupedLibrary({ slug: 'arquitetura', memberLibraryMode: 'legacy' })).toBe(false)
    expect(usesGroupedLibrary({ slug: 'outra-loja' })).toBe(false)
  })

  it.each([['192', 192], ['512', 512], ['maskable', 512]] as const)('usa a logo no ícone %s só na loja materiais', (name, size) => {
    const path = storeInstall('materiais').icon(name)
    expect(path).toBe(`/themes/materiais/icone-${name}.png`)
    const png = readFileSync(`public${path}`)
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])
    expect(png[25]).toBe(2) // PNG sem transparência: no iPhone, o fundo transparente vira preto.
    for (const slug of ['arquitetura', 'outra-loja']) expect(storeInstall(slug).icon(name)).toBe(`/icons/${slug}/${name}`)
  })

  it('tem os arquivos da logo, todos leves', () => {
    for (const path of [APP_LOGO, APP_SYMBOL]) expect(readFileSync(`public${path}`).byteLength).toBeLessThan(40_000)
  })

  it('instala a loja materiais com a logo e as cores claras, sem mudar as outras', async () => {
    const read = async (loja: string) => (await manifest(new Request('https://app.test'), { params: Promise.resolve({ loja }) })).json()
    const app = await read('materiais')
    expect([app.background_color, app.theme_color]).toEqual(['#f4f7fc', '#021537'])
    expect(app.icons.map((icon: { src: string }) => icon.src)).toEqual([
      '/themes/materiais/icone-192.png', '/themes/materiais/icone-512.png', '/themes/materiais/icone-maskable.png',
    ])
    const other = await read('arquitetura')
    expect([other.background_color, other.theme_color]).toEqual(['#0b0b0c', '#0b0b0c'])
    expect(other.icons.map((icon: { src: string }) => icon.src)).toEqual(['/icons/arquitetura/192', '/icons/arquitetura/512', '/icons/arquitetura/maskable'])
  })

  it('avisa o navegador que só a loja materiais é clara', async () => {
    const read = async (loja: string) => {
      const props = { params: Promise.resolve({ loja }) }
      return { viewport: await generateViewport(props), metadata: await generateMetadata(props) }
    }
    const app = await read('materiais')
    expect(app.viewport).toEqual({ themeColor: '#021537', colorScheme: 'light', viewportFit: 'cover' })
    expect(app.metadata.icons).toEqual({ apple: '/themes/materiais/icone-192.png' })
    expect(app.metadata.appleWebApp).toMatchObject({ statusBarStyle: 'default' })
    for (const slug of ['arquitetura', 'outra-loja']) {
      const other = await read(slug)
      expect(other.viewport).toEqual({})
      expect(other.metadata.icons).toEqual({ apple: `/icons/${slug}/192` })
      expect(other.metadata.appleWebApp).toMatchObject({ statusBarStyle: 'black-translucent' })
    }
  })

  it('clareia o fundo só na loja materiais, sem mudar a ordem dos elementos das outras', async () => {
    const read = async (loja: string) => renderToStaticMarkup(await LojaLayout({ children: 'conteúdo', params: Promise.resolve({ loja }) }))
    expect(await read('materiais')).toContain('</footer><style>:root{color-scheme:light;--member-fundo:#f4f7fc}</style>')
    for (const slug of ['arquitetura', 'outra-loja']) expect(await read(slug)).not.toContain('<style')
  })

  it('esconde o rodapé enquanto a página carrega, para a tela não pular', () => {
    expect(css).toContain('[data-member-theme="app"]:has([data-app-loading]) > footer { display: none; }')
  })

  it('carrega o tema também na prévia do painel', () => {
    expect(readFileSync('src/app/admin/(painel)/produtos/locked-product-fields.tsx', 'utf8')).toContain("import '@/app/[loja]/app-theme.css'")
  })

  it('mantém toda regra de estilo dentro do tema app', () => {
    expect(appRules.length).toBeGreaterThan(0)
    for (const rule of appRules) expect(rule.selectorText.startsWith('[data-member-theme="app"]')).toBe(true)
  })

  it.each([
    ['member-fundo', '#f4f7fc'], ['member-superficie', '#ffffff'], ['member-superficie-2', '#e8f0fb'], ['member-borda', '#cfd9e8'],
    ['member-texto', '#021537'], ['member-texto-suave', '#4a5a78'], ['member-destaque', '#0064d6'], ['member-destaque-hover', '#0052b0'],
    ['app-topo', '#021537'], ['app-compra', '#ff7703'], ['app-compra-hover', '#ff9238'],
  ])('usa a cor da marca em %s', (name, color) => {
    expect(css).toContain(`--${name}: ${color};`)
  })

  it('usa o texto escuro também nas janelas, que abrem fora da página, e quebra palavras enormes', () => {
    const root = css.match(/\[data-member-theme="app"\] \{([^}]*)\}/)![1]
    expect(root).toMatch(/[;\s]color: var\(--member-texto\);/)
    expect(root).toContain('overflow-wrap: break-word;')
  })

  it('não cancela o corte com reticências ao equilibrar as linhas', () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((match) => match[2].includes('text-wrap'))
    expect(rules.length).toBeGreaterThan(0)
    for (const rule of rules) expect(rule[1]).toContain(':not(.truncate)')
  })

  it('não guarda nada do visual preto e dourado', () => {
    expect(css).not.toMatch(/#c9a961|#d8bd7e|#0a0a0a|Cormorant/i)
    for (const rule of appRules.filter((rule) => !rule.selectorText.includes('[data-niche-theme="natal"]'))) {
      expect(rule.style.fontFamily).not.toMatch(/\bserif\b/i)
    }
  })

  it.each([
    ['texto no fundo', '--member-texto', '--member-fundo'], ['texto suave no fundo', '--member-texto-suave', '--member-fundo'],
    ['texto suave no bloco azul-claro', '--member-texto-suave', '--member-superficie-2'],
    ['link no fundo', '--member-destaque', '--member-fundo'], ['link no bloco azul-claro', '--member-destaque', '--member-superficie-2'],
    ['botão azul', '--app-sobre-azul', '--member-destaque'], ['botão azul com o mouse em cima', '--app-sobre-azul', '--member-destaque-hover'],
    ['botão laranja', '--app-topo', '--app-compra'], ['botão laranja com o mouse em cima', '--app-topo', '--app-compra-hover'],
    ['nome no topo', '--app-sobre-azul', '--app-topo'],
  ])('mantém leitura fácil: %s', (_case, text, background) => {
    const luminance = (name: string) => {
      const hex = css.match(new RegExp(`${name}: #([0-9a-f]{6});`))![1]
      const [r, g, b] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
        .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const [light, dark] = [luminance(text), luminance(background)].sort((a, b) => b - a)
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5)
  })
})
