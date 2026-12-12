import { notFound } from 'next/navigation'
import { toOfferView } from '@/components/membros/mini/mini-offer-card'
import { MiniOffers } from '@/components/membros/mini/mini-offers'
import { MiniShell, MiniTitle } from '@/components/membros/mini/mini-shell'
import { loadMiniPage, type MiniPage } from '@/lib/data/mini-page'
import { listAllOrderRefsByEmail } from '@/lib/data/orders'
import { isMiniApp } from '@/lib/membros/mini-app'
import { hasHighlight, highlightFor } from '@/lib/membros/store-highlight'

export const dynamic = 'force-dynamic'

/** Sem conseguir ler os pedidos, é melhor não oferecer do que vender de novo a quem já tem. */
async function loadHighlight({ store, customer }: MiniPage) {
  if (!hasHighlight(store.slug)) return null
  if (!customer) return highlightFor(store.slug, [])
  try {
    const orders = await listAllOrderRefsByEmail(customer.email)
    return highlightFor(store.slug, orders.filter((order) => order.status === 'pago').map((order) => order.productCode))
  } catch {
    console.error('mini_highlight_orders_unavailable')
    return null
  }
}

export default async function MaisPage({ params, searchParams }: PageProps<'/[loja]/mais'>) {
  const [{ loja }, query] = await Promise.all([params, searchParams])
  if (!isMiniApp(loja)) notFound()
  const page = await loadMiniPage(loja, query)
  const highlight = await loadHighlight(page)
  const offers = page.offers.map((offer) => toOfferView(offer, Boolean(page.preview)))
  const button = 'mini-botao mini-botao-compra mt-5 w-full'
  return (
    <MiniShell page={page} active="mais">
      <MiniTitle>Mais materiais</MiniTitle>
      {highlight && (
        <section data-mini-loja aria-labelledby="destaque-titulo" className="mini-loja mini-escuro mx-5 mt-4 p-6">
          <h2 id="destaque-titulo" className="mini-display text-3xl leading-none">{highlight.title}</h2>
          <p className="mt-2 max-w-xs leading-relaxed">{highlight.text}</p>
          {page.preview ? <span className={button}>{highlight.buttonText}</span> : <a href={highlight.checkoutUrl!} target="_blank" rel="noopener noreferrer" className={button}>{highlight.buttonText}</a>}
        </section>
      )}
      {offers.length > 0 && <MiniOffers key={String(query.comprar)} offers={offers} requested={typeof query.comprar === 'string' ? query.comprar : undefined} />}
      {offers.length === 0 && !highlight && <p className="mini-cartao mx-5 mt-5 p-6 text-center">Você já tem tudo desta loja.</p>}
    </MiniShell>
  )
}
