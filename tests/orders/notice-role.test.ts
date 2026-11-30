import { beforeEach, expect, it, vi } from 'vitest'
import { processPostback } from '@/lib/orders/process-postback'
import bumps from '../fixtures/payt-paid-bumps.json'
import { FakeNotifier, FakeRepo } from '../helpers/fakes'

const state = vi.hoisted(() => ({ select: '', data: null as unknown }))
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: () => {
      const query = {
        select: (columns: string) => { state.select = columns; return query },
        eq: () => query,
        maybeSingle: async () => ({ data: state.data, error: null }),
      }
      return query
    },
  }),
}))

beforeEach(() => { state.select = ''; state.data = null })

it('a consulta da compra lê o papel e mantém a ordem e o filtro de publicação', async () => {
  const { getProductsForOrder } = await import('@/lib/data/products')
  state.data = { offer_products: [
    { products: { id: 'b', title: 'Bump', role: 'orderbump', sort_order: 2, is_published: true } },
    { products: { id: 'x', title: 'Rascunho', role: 'front', sort_order: 0, is_published: false } },
    { products: { id: 'k', title: 'Kit', role: 'front', sort_order: 1, is_published: true } },
  ] }
  expect(await getProductsForOrder('PAYT1', null)).toEqual([
    { id: 'k', title: 'Kit', role: 'front' },
    { id: 'b', title: 'Bump', role: 'orderbump' },
  ])
  expect(state.select).toContain('products(id, title, role, sort_order, is_published)')
})

it('o processamento repassa o papel ao e-mail sem mudar os pedidos gravados', async () => {
  async function run(role?: 'front') {
    const repo = new FakeRepo()
    const notifier = new FakeNotifier()
    repo.productsByCode['ATLAS-COMPLETO'] = [{ id: 'p-atlas', title: 'Atlas Visual', ...(role ? { role } : {}) }]
    await processPostback(bumps, { repo, notify: (notice) => notifier.notify(notice), integrationKey: 'chave-de-teste' })
    return { orders: repo.orders, products: notifier.sent[0].products }
  }
  const withRole = await run('front')
  const without = await run()
  expect(withRole.products[0]).toEqual({ id: 'p-atlas', title: 'Atlas Visual', role: 'front' })
  expect(without.products[0]).toEqual({ id: 'p-atlas', title: 'Atlas Visual' })
  expect(withRole.orders).toEqual(without.orders)
})
