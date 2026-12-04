import Link from 'next/link'
import type { Product } from '@/lib/domain/types'
import type { AppOffer } from '@/lib/membros/app-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { SUPPORT_EMAIL } from '@/lib/support/contact'
import { isWhatsappHref } from '@/lib/support/whatsapp'
import { LockIcon } from '../icons'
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

export function AppExtras({ products, storeSlug, preview, complementScenario, niche }: PreviewProps & { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <Link
            href={withPreview(`/${storeSlug}/produto/${product.slug}`, preview, complementScenario, niche)}
            className="flex h-full flex-col overflow-hidden rounded-2xl border border-borda bg-superficie transition-colors hover:border-destaque"
          >
            <AppCover title={product.title} imageUrl={product.coverUrl} autoRatio sizes="(min-width: 576px) 266px, 50vw" className="aspect-[2/3]" />
            <span className="p-3 text-sm leading-snug font-medium text-balance break-words">{product.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function AppAvailable({ available, preview }: { available: AppOffer['available']; preview: PreviewContext }) {
  const action = 'inline-flex min-h-11 shrink-0 items-center rounded-xl bg-(--app-compra) px-3 text-sm font-semibold text-(--app-compra-texto) hover:bg-(--app-compra-hover)'
  return (
    <ul className="space-y-3">
      {available.map(({ product, checkoutUrl }) => (
        <li key={product.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-texto-suave/50 bg-superficie p-3">
          <AppCover title={product.title.charAt(0)} imageUrl={product.coverUrl} muted sizes="56px" className="h-20 w-14 shrink-0 rounded-lg" />
          <span className="min-w-0 flex-1 text-sm leading-snug font-medium break-words">
            <LockIcon className="mr-1.5 inline h-4 w-4 align-[-3px] text-texto-suave" />
            {product.title}
          </span>
          {preview ? (
            <span className={`${action} opacity-(--app-compra-preview)`}>Desbloquear</span>
          ) : (
            <a href={checkoutUrl} target="_blank" rel="noopener noreferrer" aria-label={`Desbloquear ${product.title} (abre em nova aba)`} className={action}>
              Desbloquear
            </a>
          )}
        </li>
      ))}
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
