// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MiniAcervo } from '@/components/membros/mini/mini-acervo'
import type { MiniFile } from '@/lib/membros/mini-library'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const file = (id: string, title: string, track = 'Atlas Visuais', productTitle = 'Atlas'): MiniFile => ({ id, title, kind: 'arquivo', typeLabel: 'PDF', coverUrl: null, productId: id, productTitle, track, href: `/arquitetura/item/${id}/abrir` })
const files = [file('1', 'Planilha de Orçamento'), file('2', 'Guia', 'Atlas Visuais', 'Orçamento de Obra'), file('3', 'Fachadas'), file('4', 'Blocos de orçamento', 'Softwares e IA'), file('5', 'Plugins', 'Softwares e IA')]

let host: HTMLElement
let root: ReturnType<typeof createRoot>
beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host) })
afterEach(() => { act(() => root.unmount()); host.remove(); window.location.hash = ''; vi.restoreAllMocks() })

const show = (list: MiniFile[]) => act(() => root.render(createElement(MiniAcervo, { files: list })))
const titles = () => [...host.querySelectorAll('li a')].map((link) => link.getAttribute('href')!.split('/')[3])
const search = () => host.querySelector<HTMLInputElement>('input[type="search"]')
const type = (value: string) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search(), value)
  search()!.dispatchEvent(new Event('input', { bubbles: true }))
})
const pick = (label: string) => act(() => [...host.querySelectorAll('button')].find((button) => button.textContent === label)!.click())

describe('acervo', () => {
  it('busca no título e no produto, sem acento', () => {
    show(files)
    expect(titles()).toEqual(['1', '2', '3', '4', '5'])
    type('orcamento')
    expect(titles()).toEqual(['1', '2', '4'])
  })

  it('junta busca e filtro e avisa quando não acha', () => {
    show(files)
    expect([...host.querySelectorAll('button')].map((button) => button.textContent)).toEqual(['Tudo', 'Atlas Visuais', 'Softwares e IA'])
    pick('Softwares e IA')
    expect(titles()).toEqual(['4', '5'])
    type('fachadas')
    expect(host.textContent).toContain('Nada encontrado')
    expect(host.textContent).toContain('Tente outra palavra ou escolha Tudo.')
    pick('Tudo')
    expect(titles()).toEqual(['3'])
  })

  it('destaca o nome do material quando ele tem um arquivo só, e o do arquivo quando tem vários', () => {
    const named = (id: string, title: string, productId: string, productTitle: string) => ({ ...file(id, title, 'Atlas Visuais', productTitle), productId })
    show([named('1', 'Atlas completo + 3 bônus', 'fun', 'Atlas Visual de Fundações'), named('2', 'Planilha', 'kit', 'Kit de Obras'), named('3', 'Checklist', 'kit', 'Kit de Obras')])
    const lines = [...host.querySelectorAll('li')].map((row) => [...row.querySelectorAll('[data-linha]')].map((line) => line.textContent))
    expect(lines).toEqual([['Atlas Visual de Fundações', 'Atlas completo + 3 bônus'], ['Planilha', 'Kit de Obras'], ['Checklist', 'Kit de Obras']])
  })

  it('some com o filtro quando há uma trilha só e com a busca quando há poucos arquivos', () => {
    show(files.slice(0, 3))
    expect(host.querySelectorAll('button')).toHaveLength(0)
    expect(search()).toBeNull()
    expect(titles()).toEqual(['1', '2', '3'])
  })

  it('põe o cursor na busca quando a pessoa chega pelo atalho', () => {
    show(files)
    expect(document.activeElement).not.toBe(search())
    act(() => root.unmount())
    root = createRoot(host)
    window.location.hash = '#buscar'
    show(files)
    expect(document.activeElement).toBe(search())
  })
})
