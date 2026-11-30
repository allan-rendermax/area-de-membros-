import { describe, expect, it } from 'vitest'
import type { AccessNotice } from '@/lib/domain/types'
import { accessNoticeEmail } from '@/lib/email/access-template'

const kit = { id: 'kit', title: 'Mapa da Aprovação do Piloto Privado', role: 'front' as const }
const metar = { id: 'metar', title: 'Caderno de METAR', role: 'orderbump' as const }
const e6b = { id: 'e6b', title: 'Computador de Voo', role: 'orderbump' as const }
const url = 'https://app.test/materiais/entrar?email=aluno%40example.test'
const notice: AccessNotice = {
  customerId: 'c1', to: 'aluno@example.test', customerName: 'Aluno Teste',
  store: { id: 's1', slug: 'materiais', name: 'Nexus Center' }, products: [kit], kind: 'acesso_novo',
}

describe('e-mail da loja materiais', () => {
  it.each(['acesso_novo', 'produto_novo', 'reenvio'] as const)('mostra o produto comprado no assunto de %s', (kind) => {
    const subject = (products: AccessNotice['products']) => accessNoticeEmail({ ...notice, kind, products }, url).subject
    expect(subject([kit])).toBe('Seu acesso: Mapa da Aprovação do Piloto Privado')
    expect(subject([kit, metar])).toBe('Seu acesso: Mapa da Aprovação do Piloto Privado e mais 1 material')
    expect(subject([kit, metar, e6b])).toBe('Seu acesso: Mapa da Aprovação do Piloto Privado e mais 2 materiais')
  })

  it('escolhe o produto principal mesmo quando ele é o último da lista', () => {
    expect(accessNoticeEmail({ ...notice, products: [metar, e6b, kit] }, url).subject)
      .toBe('Seu acesso: Mapa da Aprovação do Piloto Privado e mais 2 materiais')
  })

  it('usa o primeiro produto quando nenhum é principal ou quando falta o papel', () => {
    expect(accessNoticeEmail({ ...notice, products: [e6b, metar] }, url).subject).toBe('Seu acesso: Computador de Voo e mais 1 material')
    expect(accessNoticeEmail({ ...notice, products: [{ id: 'x', title: 'Sem papel' }] }, url).subject).toBe('Seu acesso: Sem papel')
  })

  it('remove quebras de linha e mantém um assunto útil sem produtos', () => {
    expect(accessNoticeEmail({ ...notice, products: [{ ...kit, title: 'Kit\r\nBcc: outro@example.test' }] }, url).subject)
      .toBe('Seu acesso: Kit Bcc: outro@example.test')
    expect(accessNoticeEmail({ ...notice, products: [] }, url).subject).toBe('Seus materiais estão liberados — Nexus Center')
  })

  it('usa a logo, o azul e o laranja e continua listando todos os produtos', () => {
    const { html } = accessNoticeEmail({ ...notice, products: [kit, metar] }, url)
    expect(html).toContain('background:#021537;color:#fff;border-bottom:4px solid #ff7703')
    expect(html).toContain('background:#0064d6;color:#ffffff')
    expect(html).toContain('<img src="https://app.test/themes/materiais/icone-192.png" width="40" height="40" alt=""')
    expect(html).toContain('>Nexus Center</span>')
    expect(html).not.toContain('align="right"') // No celular, a frase do lado encostava no nome.
    expect(html).not.toMatch(/#c8192b|#ffd53d|#ff5a16|#c9a961|#0a0a0a|#705718/)
    expect(html).toContain(kit.title)
    expect(html).toContain(metar.title)
  })

  it('monta o e-mail sem a logo quando o endereço não é completo', () => {
    const { html } = accessNoticeEmail(notice, '/materiais/entrar')
    expect(html).not.toContain('<img')
    expect(html).toContain('Acessar meus materiais')
  })

  it.each(['acesso_novo', 'produto_novo', 'reenvio'] as const)('não muda o e-mail de %s das outras lojas quando recebe o papel', (kind) => {
    for (const slug of ['arquitetura', 'outra-loja']) {
      const store = { id: 's2', slug, name: 'Outra' }
      const withRole = accessNoticeEmail({ ...notice, store, kind, products: [metar, kit] }, url)
      const without = accessNoticeEmail({ ...notice, store, kind, products: [metar, kit].map(({ id, title }) => ({ id, title })) }, url)
      expect(withRole).toEqual(without)
      expect(withRole.subject).not.toContain('e mais')
      expect(withRole.html).not.toMatch(/#0064d6|#021537|<img/)
      expect(withRole.html).toContain('<td align="right" style="font-size:12px;color:#d3d3d6">Área de membros</td>')
    }
  })
})
