// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { MiniOfferView } from '@/components/membros/mini/mini-offer-card'
import { MiniOffers } from '@/components/membros/mini/mini-offers'
import { ARQ_BLACK_CODES } from '@/lib/membros/last-chance'
import { STORE_HIGHLIGHTS, highlightFor } from '@/lib/membros/store-highlight'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const url = (id: string) => `https://checkout.test/${id}?utm_source=area_de_membros&utm_medium=vitrine`
const offer = (id: string, fits: boolean, checkoutUrl: string | null = url(id)): MiniOfferView => ({ id, slug: id, title: id, description: '', coverUrl: null, checkoutUrl, fits })
const offers = [offer('planta', true), offer('atlas', false), offer('pack', false)]

describe('destaque da loja', () => {
  const withLink = (checkoutUrl: string | null) => ({ arquitetura: { ...STORE_HIGHLIGHTS.arquitetura, checkoutUrl } })
  const open = withLink('https://checkout.test/black')

  it('aparece para quem não tem o Arq Black', () => {
    expect(highlightFor('arquitetura', ['LGADK6'], open)).toMatchObject({ title: 'Arq Black Vitalícia', text: 'Todos os Atlas em um acesso só, por R$ 97.', buttonText: 'Liberar todos os Atlas' })
  })
  it('não aparece para quem já tem, em nenhum dos códigos', () => {
    expect(ARQ_BLACK_CODES).toHaveLength(7)
    for (const code of ARQ_BLACK_CODES) expect(highlightFor('arquitetura', ['LGADK6', code], open)).toBeNull()
  })
  it('fica escondido sem link válido e em outra loja', () => {
    for (const link of [null, '', 'javascript:alert(1)']) expect(highlightFor('arquitetura', [], withLink(link))).toBeNull()
    expect(highlightFor('materiais', [], open)).toBeNull()
    expect(STORE_HIGHLIGHTS.arquitetura.checkoutUrl).toBeNull()
  })
})

describe('ofertas', () => {
  let host: HTMLElement
  let root: ReturnType<typeof createRoot>
  beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host) })
  afterEach(() => { act(() => root.unmount()); host.remove() })
  const show = (props: Parameters<typeof MiniOffers>[0]) => act(() => root.render(createElement(MiniOffers, props)))
  const links = () => [...host.querySelectorAll('li a')].map((link) => link.getAttribute('href'))
  const pick = (label: string) => act(() => [...host.querySelectorAll('button')].find((button) => button.textContent === label)!.click())

  it('abre no que combina e mostra tudo em Todos, com o link intacto', () => {
    show({ offers })
    expect(links()).toEqual([url('planta')])
    pick('Todos')
    expect(links()).toEqual([url('planta'), url('atlas'), url('pack')])
  })
  it('sem nada que combine, ou com tudo combinando, não mostra seletor', () => {
    show({ offers: offers.slice(1) })
    expect([links().length, host.querySelectorAll('button').length]).toEqual([2, 0])
    show({ offers: offers.slice(0, 1) })
    expect([links().length, host.querySelectorAll('button').length]).toEqual([1, 0])
  })
  it('põe o pedido em primeiro, destacado, mesmo fora do filtro', () => {
    show({ offers, requested: 'pack' })
    expect(links()).toEqual([url('pack'), url('planta')])
    expect([...host.querySelectorAll('.mini-pedido')].map((node) => node.getAttribute('href'))).toEqual([url('pack')])
    show({ offers, requested: 'nao-existe' })
    expect(host.querySelectorAll('.mini-pedido')).toHaveLength(0)
  })
  it('na prévia, mostra a oferta sem link', () => {
    show({ offers: [offer('planta', true, null)] })
    expect(host.querySelectorAll('li')).toHaveLength(1)
    expect(links()).toEqual([])
  })
})
