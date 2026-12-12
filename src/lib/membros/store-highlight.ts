import { isHttpUrl } from '@/lib/content/url'
import { ARQ_BLACK_CODES } from './last-chance'

export type StoreHighlight = {
  title: string
  text: string
  buttonText: string
  /** null: o destaque não aparece. */
  checkoutUrl: string | null
  /** Códigos Payt de quem já tem o que o destaque vende. */
  skipCodes: readonly string[]
}
type Highlights = Readonly<Record<string, StoreHighlight>>

// Um destaque por loja, no topo da aba Mais. Para ligar, basta preencher o link do checkout.
export const STORE_HIGHLIGHTS: Highlights = {
  arquitetura: {
    title: 'Arq Black Vitalícia',
    text: 'Todos os Atlas em um acesso só, por R$ 97.',
    buttonText: 'Liberar todos os Atlas',
    checkoutUrl: null,
    skipCodes: ARQ_BLACK_CODES,
  },
}

/** Evita ler os pedidos quando a loja não tem destaque ligado. */
export function hasHighlight(slug: string, highlights: Highlights = STORE_HIGHLIGHTS): boolean {
  const url = highlights[slug]?.checkoutUrl
  return Boolean(url && isHttpUrl(url))
}

export function highlightFor(slug: string, paidCodes: readonly string[], highlights: Highlights = STORE_HIGHLIGHTS): StoreHighlight | null {
  if (!hasHighlight(slug, highlights)) return null
  const highlight = highlights[slug]
  return highlight.skipCodes.some((code) => paidCodes.includes(code)) ? null : highlight
}
