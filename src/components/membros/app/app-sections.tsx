import Link from 'next/link'
import type { Product } from '@/lib/domain/types'
import type { AppOffer } from '@/lib/membros/app-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { SUPPORT_EMAIL } from '@/lib/support/contact'
import { isWhatsappHref } from '@/lib/support/whatsapp'
import { ArrowRightIcon, LockIcon } from '../icons'
import { AppCover } from './app-cover'

type PreviewProps = { storeSlug: string; preview: PreviewContext; complementScenario?: string; niche?: string }

export function AppSection({ id, title, heading: Heading = 'h2', children }: { id: string; title: string; heading?: 'h2' | 'h3'; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-24 px-4 pt-8">
      <Heading id={`${id}-titulo`} className="app-title app-section-title mb-3 text-lg leading-tight font-bold">{title}</Heading>
      {children}
    </section>
  )
}

export function AppMainCover({ product }: { product: Product }) {
  return product.bannerUrl ? (
    <AppCover title={product.title} imageUrl={product.bannerUrl} fit="cover" eager sizes="(min-width: 576px) 544px, 100vw" className="app-main-cover aspect-video" />
  ) : (
    <AppCover title={product.title} imageUrl={product.coverUrl} eager sizes="(min-width: 576px) 360px, 70vw" className="app-main-cover aspect-[4/3]" />
  )
}

// Vitrine: a capa fica de pé num palco claro, com sombra e lombada, como um material de verdade.
function AppShowcase({ product }: { product: Product }) {
  return (
    <span className="app-vitrine relative flex items-end justify-center px-4 pt-5 pb-4">
      <AppCover
        title={product.title}
        imageUrl={product.coverUrl}
        autoRatio
        sizes="(min-width: 576px) 220px, 40vw"
        className="app-capa-objeto aspect-[2/3] w-full rounded-md"
      />
    </span>
  )
}

export function AppExtras({ products, storeSlug, preview, complementScenario, niche }: PreviewProps & { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link
            href={withPreview(`/${storeSlug}/produto/${product.slug}`, preview, complementScenario, niche)}
            className="app-vitrine-card group flex h-full flex-col overflow-hidden rounded-2xl border border-borda bg-superficie transition-colors hover:border-destaque"
          >
            <AppShowcase product={product} />
            <span className="flex flex-1 flex-col gap-3 p-3">
              <span className="app-title text-[0.95rem] leading-snug font-bold text-balance break-words">{product.title}</span>
              <span className="mt-auto flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-destaque text-sm font-semibold group-hover:bg-destaque-hover">
                Abrir <ArrowRightIcon className="h-4 w-4 shrink-0" />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function AppAvailable({ available, preview }: { available: AppOffer['available']; preview: PreviewContext }) {
  const card = 'app-vitrine-card group flex h-full flex-col overflow-hidden rounded-2xl border border-borda bg-superficie transition-colors hover:border-(--app-compra)'
  return (
    <ul className="grid grid-cols-2 gap-3">
      {available.map(({ product, checkoutUrl }) => {
        const body = (
          <>
            <span className="relative block">
              <AppShowcase product={product} />
              <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-superficie/90 px-2 py-1 text-[0.7rem] leading-none font-semibold text-texto-suave shadow-sm">
                <LockIcon className="h-3 w-3 shrink-0" /> Bloqueado
              </span>
            </span>
            <span className="flex flex-1 flex-col gap-1.5 p-3">
              <span className="app-title text-[0.95rem] leading-snug font-bold text-balance break-words">{product.title}</span>
              {product.description && <span className="line-clamp-2 text-xs leading-snug text-texto-suave">{product.description}</span>}
              <span className={`mt-auto flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-(--app-compra) text-sm font-semibold text-(--app-compra-texto) group-hover:bg-(--app-compra-hover)${preview ? ' opacity-(--app-compra-preview)' : ''}`}>
                <LockIcon className="h-4 w-4 shrink-0" /> Desbloquear
              </span>
            </span>
          </>
        )
        return (
          <li key={product.id} className="min-w-0">
            {preview ? (
              <div className={card}>{body}</div>
            ) : (
              <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" aria-label={`Desbloquear ${product.title} (abre em nova aba)`} className={card}>
                {body}
              </a>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// Sem WhatsApp nem link, mostra o e-mail escrito: dá para copiar se o celular não abrir um app de e-mail.
export function AppSupportLink({ href, whatsappLabel = 'Falar no WhatsApp', className = '' }: { href: string | null; whatsappLabel?: string; className?: string }) {
  const style = `inline-flex min-h-11 items-center font-semibold text-destaque underline underline-offset-4 ${className}`
  if (!href) return <a href={`mailto:${SUPPORT_EMAIL}`} className={`${style} [overflow-wrap:anywhere]`}>Suporte: {SUPPORT_EMAIL}</a>
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={style}>
      {isWhatsappHref(href) ? whatsappLabel : 'Falar com o suporte'}
    </a>
  )
}
