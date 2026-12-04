import { readFileSync } from 'node:fs'
import { Window } from 'happy-dom'
import { describe, expect, it } from 'vitest'
import { nicheTheme } from '@/lib/membros/theme'

describe('tema de nicho', () => {
  it.each(['Infantil', ' infantil ', 'INFANTIL'])('reconhece a trilha %j', (track) => {
    expect(nicheTheme(track)).toBe('natal')
  })

  it.each(['Aviação', '', null, undefined])('deixa a trilha %j sem tema', (track) => {
    expect(nicheTheme(track)).toBeUndefined()
  })
})

describe('contraste do tema natal', () => {
  const css = readFileSync('src/app/[loja]/app-theme.css', 'utf8')
  const palette = css.match(/section\[data-niche-theme="natal"\]\s*\{([^}]+)\}/)?.[1] ?? ''

  function luminance(token: string) {
    const source = token === 'app-sobre-azul' ? css : palette
    const value = source.match(new RegExp(`--${token}: #([0-9a-f]{6});`))?.[1]
    if (!value) throw new Error(`Cor ausente: ${token}`)
    const [r, g, b] = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255)
      .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }

  it.each([
    ['member-texto', 'member-fundo', 4.5],
    ['member-texto-suave', 'member-superficie-2', 4.5],
    ['member-destaque', 'member-superficie-2', 4.5],
    ['member-texto', 'app-selecao', 4.5],
    ['app-sobre-azul', 'member-destaque', 4.5],
    ['app-sobre-azul', 'member-destaque-hover', 4.5],
    ['app-compra-texto', 'app-compra', 4.5],
    ['app-compra-texto', 'app-compra-hover', 4.5],
    ['app-sobre-azul', 'app-topo', 4.5],
    ['member-focus', 'member-fundo', 3],
    ['app-borda-controle', 'member-superficie-2', 3],
    ['app-topo-borda', 'app-topo', 3],
  ] as const)('%s sobre %s tem contraste de pelo menos %s:1', (foreground, background, minimum) => {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(minimum)
  })
})

it.each([
  { scoped: 'div', pageBackground: '#fdf6ec', footerText: '#6b4a44' },
  { scoped: 'section', pageBackground: '#f4f7fc', footerText: '#4a5a78' },
])('limita a paleta ao escopo marcado em <$scoped>', ({ scoped, pageBackground, footerText }) => {
  const window = new Window()
  const { document } = window
  const style = document.createElement('style')
  style.textContent = readFileSync('src/app/[loja]/app-theme.css', 'utf8')
  document.head.append(style)
  document.body.innerHTML = `<div data-member-theme="app"><div><${scoped} data-niche-theme="natal" style="color: var(--member-destaque)"></${scoped}></div><footer></footer></div>`
  const computed = (selector: string) => window.getComputedStyle(document.querySelector(selector)!)
  expect(computed('[data-member-theme]').getPropertyValue('--member-fundo')).toBe(pageBackground)
  expect(computed('footer').color).toBe(footerText)
  expect(computed('[data-niche-theme]').color).toBe('#c8102e')
})

it.each(['no-preference', 'reduce'])('respeita a preferência de movimento %s na moldura', (prefersReducedMotion) => {
  const window = new Window({ settings: { device: { prefersReducedMotion } } })
  const { document } = window
  const style = document.createElement('style')
  style.textContent = readFileSync('src/app/[loja]/app-theme.css', 'utf8')
  document.head.append(style)
  document.body.innerHTML = `
    <div data-member-theme="app">
      <div data-niche-theme="natal">
        <svg data-natal-snow></svg>
        <svg><ellipse class="natal-bulb"></ellipse></svg>
        <ul data-file-list><li><a href="#"><img data-file-cover alt=""></a></li></ul>
      </div>
    </div>`
  const computed = (selector: string) => window.getComputedStyle(document.querySelector(selector)!)
  if (prefersReducedMotion === 'reduce') {
    expect(computed('[data-natal-snow]').display).toBe('none')
    expect(computed('.natal-bulb').animation).not.toContain('natal-twinkle')
    expect(computed('li').animation).not.toContain('natal-hang')
    expect(computed('img').transition).not.toMatch(/rotate|translate/)
  } else {
    expect(computed('[data-natal-snow]').display).not.toBe('none')
    expect(computed('.natal-bulb').animation).toContain('natal-twinkle')
    expect(computed('li').animation).toContain('natal-hang')
    expect(computed('img').transition).toMatch(/rotate.*translate/)
  }
})
