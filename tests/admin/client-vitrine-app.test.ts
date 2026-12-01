import { Window } from 'happy-dom'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product } from '@/lib/domain/types'
import { product, relation } from '../fixtures/contextual-products'

const id = '00000000-0000-4000-8000-000000000001'
const contextual = { catalogVisibility: 'contextual' as const }
const products: Product[] = [
  product('kit', { ...contextual, track: 'Aviação', title: 'Kit comprado' }),
  product('metar', { ...contextual, track: 'Aviação', title: 'Bump METAR', role: 'orderbump', checkoutUrl: 'https://payt.site/metar' }),
  product('mecanico', { ...contextual, track: 'aviacao', title: 'Mapas de mecânico', checkoutUrl: 'https://payt.site/mecanico' }),
  product('outro', { track: 'Estoicismo', title: 'Oferta secreta de outro nicho', checkoutUrl: 'https://payt.site/outro' }),
]
const state = vi.hoisted(() => ({ granted: [] as string[], blockedAt: null as string | null, access: vi.fn(), relations: vi.fn(), admin: vi.fn(), customer: vi.fn(), recent: vi.fn() }))

vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('notFound') } }))
vi.mock('@/lib/auth/require-admin', () => ({ requireAdmin: state.admin }))
vi.mock('@/lib/admin/current-store', () => ({ getAdminStore: async () => ({
  id: 's1', slug: 'materiais', name: 'Nexus Center', memberLibraryMode: 'grouped', logoUrl: null, supportUrl: null, supportWhatsapp: null, loginImageUrl: null,
}) }))
vi.mock('@/lib/data/customers', () => ({ getCustomer: state.customer }))
vi.mock('@/lib/data/item-access', () => ({ listRecentProductIds: state.recent }))
vi.mock('@/lib/data/access', () => ({ loadStoreAccess: state.access }))
vi.mock('@/lib/data/contextual-complements', () => ({ listContextualRelations: state.relations }))

const { default: ClienteVitrinePage } = await import('@/app/admin/(painel)/clientes/[id]/vitrine/page')

async function open() {
  const page = await ClienteVitrinePage({ params: Promise.resolve({ id }) } as never)
  const doc = new Window().document
  doc.body.innerHTML = renderToStaticMarkup(page as ReactNode)
  return { doc, area: doc.querySelector('[data-member-theme="app"] [inert]') }
}

beforeEach(() => {
  Object.assign(state, { granted: ['kit', 'metar'], blockedAt: null })
  state.customer.mockReset().mockImplementation(async () => ({ id, email: 'aluno@example.test', name: 'Maria Souza', blockedAt: state.blockedAt }))
  state.recent.mockReset().mockResolvedValue([])
  state.admin.mockReset().mockResolvedValue({ email: 'admin@example.test' })
  state.access.mockReset().mockImplementation(async () => ({ products, granted: new Set(state.granted) }))
  state.relations.mockReset().mockResolvedValue({ relations: [relation('kit', 'metar')], available: true })
})

describe('"Ver como aluno" na ficha do cliente da loja materiais', () => {
  it('mostra o visual e as compras reais do cliente, sem outro nicho', async () => {
    const { doc, area } = await open()
    expect([...area!.querySelectorAll('h1, h2, h3')].map((node) => node.textContent))
      .toEqual(['Olá, Maria', 'Aviação', 'Comece por aqui', 'Seus extras', 'Mais de Aviação'])
    expect(area!.textContent).toContain('Kit comprado')
    expect(area!.textContent).toContain('Bump METAR')
    expect(area!.textContent).toContain('Mapas de mecânico')
    expect(doc.body.innerHTML).not.toContain('Oferta secreta')
    expect(state.access).toHaveBeenCalledWith('s1', 'aluno@example.test')
    expect(state.relations).toHaveBeenCalledWith('s1')
  })

  it('serve só para olhar: fora da área bloqueada, só há a volta para a ficha', async () => {
    const { doc } = await open()
    expect(doc.body.textContent).toContain('Prévia do que aluno@example.test vê na loja Nexus Center. Somente leitura.')
    const active = [...doc.querySelectorAll('a, button, select, input')].filter((node) => !node.closest('[inert]'))
    expect(active.map((node) => [node.textContent, node.getAttribute('href')])).toEqual([['Voltar para a ficha', `/admin/clientes/${id}`]])
  })

  it('mostra a mesma tela vazia de um aluno sem acesso', async () => {
    state.granted = []
    const { area } = await open()
    expect(area!.textContent).toContain('Nenhum material liberado ainda')
    expect(area!.innerHTML).not.toMatch(/Kit comprado|Mapas de mecânico|payt\.site/)
  })

  it('avisa que o cliente bloqueado não entra, em vez de mostrar uma tela que ele não vê', async () => {
    Object.assign(state, { granted: [], blockedAt: '2026-11-30T12:00:00.000Z' })
    const { doc, area } = await open()
    expect(doc.querySelector('[role="status"]')?.textContent).toBe('Este cliente está bloqueado e não consegue entrar na loja.')
    expect(area).toBeNull()
    expect(doc.body.textContent).not.toMatch(/Olá|Nenhum material liberado ainda|pagamento/)
    expect(doc.querySelector('a')?.getAttribute('href')).toBe(`/admin/clientes/${id}`)
  })

  it('mantém as compras e tira as ofertas quando não consegue ler as ligações', async () => {
    state.relations.mockResolvedValue({ relations: [], available: false })
    const { area } = await open()
    expect([...area!.querySelectorAll('h1, h2, h3')].map((node) => node.textContent)).toEqual(['Olá, Maria', 'Comece por aqui', 'Também é seu'])
    expect(area!.innerHTML).not.toMatch(/Mapas de mecânico|Oferta secreta|payt\.site/)
  })

  it('não depende do histórico recente, que esta loja não mostra', async () => {
    state.recent.mockRejectedValue(new Error('histórico indisponível'))
    expect((await open()).area!.textContent).toContain('Kit comprado')
    expect(state.recent).not.toHaveBeenCalled()
  })

  it('confere o admin antes de ler os dados do cliente', async () => {
    state.admin.mockRejectedValue(new Error('redirect:/admin/entrar'))
    await expect(open()).rejects.toThrow('redirect:/admin/entrar')
    expect(state.customer).not.toHaveBeenCalled()
    expect(state.access).not.toHaveBeenCalled()
  })
})
