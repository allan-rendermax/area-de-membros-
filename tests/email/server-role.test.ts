import { expect, it, vi } from 'vitest'
import { buildResendNotice } from '@/lib/email/server'

vi.mock('@/lib/data/stores', () => ({ getStoreById: async () => ({ id: 's', slug: 'materiais', name: 'Nexus Center' }) }))
vi.mock('@/lib/data/customers', () => ({ getCustomer: async () => ({ id: 'c', email: 'aluno@example.test', name: 'Aluno', blockedAt: null }) }))
vi.mock('@/lib/data/access', () => ({
  loadStoreAccess: async () => ({
    products: [
      { id: 'kit', title: 'Kit', role: 'front', isPublished: true, sortOrder: 2 },
      { id: 'bump', title: 'Bump', role: 'orderbump', isPublished: true, sortOrder: 1 },
    ],
    granted: new Set(['kit', 'bump']),
  }),
}))
vi.mock('@/lib/data/email-log', () => ({ countEmailsUsedToday: async () => 0, createEmailLogRepo: () => ({}), getEmailLogEntry: vi.fn(), listUnresolvedFailed: vi.fn(), markEmailsResolved: vi.fn() }))
vi.mock('@/lib/email/resend-transport', () => ({ createResendTransport: () => ({}) }))
vi.mock('@/lib/env', () => ({ env: { appUrl: 'https://members.example.test', emailFrom: 'test@example.test', emailDailyLimit: 100 } }))

it('o reenvio leva o papel de cada produto', async () => {
  expect((await buildResendNotice({ customerId: 'c', storeId: 's' }))?.products).toEqual([
    { id: 'bump', title: 'Bump', role: 'orderbump' },
    { id: 'kit', title: 'Kit', role: 'front' },
  ])
})
