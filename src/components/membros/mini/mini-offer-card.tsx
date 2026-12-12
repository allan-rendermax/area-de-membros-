import type { MiniOffer } from '@/lib/membros/mini-library'
import { AppCover } from '../app/app-cover'

/** O que a vitrine precisa, sem levar o cadastro inteiro para o navegador. checkoutUrl nulo: prévia do painel. */
export type MiniOfferView = { id: string; slug: string; title: string; description: string; coverUrl: string | null; checkoutUrl: string | null; fits: boolean }

export function toOfferView({ product, checkoutUrl, fits }: MiniOffer, preview: boolean): MiniOfferView {
  const { id, slug, title, description, coverUrl } = product
  return { id, slug, title, description, coverUrl, checkoutUrl: preview ? null : checkoutUrl, fits }
}

export function MiniOfferCard({ offer, requested = false }: { offer: MiniOfferView; requested?: boolean }) {
  const className = `mini-cartao flex items-center gap-3.5 p-3 ${requested ? 'mini-pedido' : ''}`
  const body = (
    <>
      <AppCover title={offer.title} imageUrl={offer.coverUrl} fit="cover" sizes="84px" className="h-21 w-21 shrink-0 self-start rounded-2xl" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-bold [overflow-wrap:anywhere]">{offer.title}</span>
        {offer.description && <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-texto-suave">{offer.description}</span>}
        <span className="mini-botao mini-botao-compra mt-2.5 min-h-9! px-4! text-[13px]">Desbloquear</span>
      </span>
    </>
  )
  return (
    <li>
      {offer.checkoutUrl
        ? <a href={offer.checkoutUrl} target="_blank" rel="noopener noreferrer" aria-label={`Desbloquear ${offer.title} (abre em nova aba)`} className={className}>{body}</a>
        : <div className={className}>{body}</div>}
    </li>
  )
}
