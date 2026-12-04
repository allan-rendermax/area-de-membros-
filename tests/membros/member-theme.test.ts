// @vitest-environment happy-dom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it } from 'vitest'
import { MemberNicheTheme, MemberTheme } from '@/components/membros/member-theme'
import { Modal } from '@/components/membros/modal'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
let cleanup: (() => void) | undefined
afterEach(() => cleanup?.())

it('leva o tema até o portal e o remove ao navegar para outra loja, sem alterar body', () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = () => { act(() => root.unmount()); container.remove() }
  const render = (theme: 'arquitetura' | undefined) => act(() => root.render(
    createElement(MemberTheme, { theme },
      createElement(Modal, { open: true, onClose: () => {}, labelledBy: 'test-title' },
        createElement('h2', { id: 'test-title' }, 'Oferta'),
        createElement('button', null, 'Fechar'),
      ),
    ),
  ))
  render('arquitetura')
  expect(container.querySelector('[data-member-theme="arquitetura"]')).not.toBeNull()
  const panel = document.querySelector('[role="dialog"]')!
  expect(panel.parentElement?.dataset.memberTheme).toBe('arquitetura')
  expect(document.body.dataset.memberTheme).toBeUndefined()
  expect(panel.closest('body')).toBe(document.body)
  render(undefined)
  expect(document.querySelector('[data-member-theme="arquitetura"]')).toBeNull()
  expect(document.querySelector('[role="dialog"]')).not.toBeNull()
})

it('leva o tema natal até o portal de uma página da loja app', () => {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  cleanup = () => { act(() => root.unmount()); container.remove() }
  act(() => root.render(createElement(MemberTheme, { theme: 'app' },
    createElement(MemberNicheTheme, { value: 'natal' },
      createElement(Modal, { open: true, onClose: () => {}, labelledBy: 'natal-title' },
        createElement('h2', { id: 'natal-title' }, 'Oferta'),
      ),
    ),
  )))
  expect(document.querySelector('[role="dialog"]')?.parentElement?.dataset.nicheTheme).toBe('natal')
})
