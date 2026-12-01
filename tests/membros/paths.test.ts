import { describe, expect, it } from 'vitest'
import { protectedStoreSlug, withPreview } from '@/lib/membros/paths'

describe('protectedStoreSlug', () => {
  it('protege vitrine, produto e item da loja', () => {
    expect(protectedStoreSlug('/arquitetura')).toBe('arquitetura')
    expect(protectedStoreSlug('/arquitetura/produto/atlas')).toBe('arquitetura')
    expect(protectedStoreSlug('/arquitetura/item/0b7c9f0e-2d7a-4a53-9a57-1f6f3c1a2b3c')).toBe('arquitetura')
  })

  it('não protege login, manifesto, raiz nem rotas reservadas', () => {
    expect(protectedStoreSlug('/arquitetura/entrar')).toBeNull()
    expect(protectedStoreSlug('/arquitetura/manifest.webmanifest')).toBeNull()
    expect(protectedStoreSlug('/')).toBeNull()
    expect(protectedStoreSlug('/admin/pedidos')).toBeNull()
    expect(protectedStoreSlug('/entrar')).toBeNull()
    expect(protectedStoreSlug('/icons/arquitetura/192')).toBeNull()
  })
})

describe('endereço da prévia', () => {
  it('leva o nicho codificado só na prévia e mantém o resto do endereço', () => {
    expect(withPreview('/materiais', 'complete', 'one', 'p:kit')).toBe('/materiais?previa=1&simular=complete&complementos=one&nicho=p%3Akit')
    expect(withPreview('/materiais?comprar=kit#fim', 'editorial', undefined, 'n:a&b=1#x')).toBe('/materiais?comprar=kit&previa=1&nicho=n%3Aa%26b%3D1%23x#fim')
    expect(withPreview('/materiais', false, 'one', 'p:kit')).toBe('/materiais')
  })

  it('sem nicho, fica igual a antes', () => {
    expect(withPreview('/arquitetura', 'complete', 'one')).toBe('/arquitetura?previa=1&simular=complete&complementos=one')
    expect(withPreview('/arquitetura', 'complete', 'one', '')).toBe('/arquitetura?previa=1&simular=complete&complementos=one')
    expect(withPreview('/arquitetura', 'editorial')).toBe('/arquitetura?previa=1')
  })
})
