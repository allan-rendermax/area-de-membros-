import Link from 'next/link'
import { Fragment } from 'react'
import type { Store } from '@/lib/domain/types'
import type { AppOffer } from '@/lib/membros/app-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { ArrowRightIcon } from '../icons'
import { AppAvailable, AppExtras, AppMainCover, AppSection, AppSupportLink } from './app-sections'

export function AppHome({
  store,
  customerName,
  offers,
  preview,
  complementScenario,
  supportUrl,
  unavailable,
}: {
  store: Pick<Store, 'slug'>
  customerName: string
  offers: AppOffer[]
  preview: PreviewContext
  complementScenario?: string
  supportUrl: string | null
  unavailable: boolean
}) {
  const firstName = customerName.trim().split(/\s+/)[0]
  const links = { storeSlug: store.slug, preview, complementScenario }
  return (
    <>
      <div className="px-4 pt-6">
        <h1 className="app-title text-2xl leading-tight font-bold break-words">{firstName ? `Olá, ${firstName}` : 'Olá'}</h1>
        {offers.length > 0 && <p className="mt-1 text-texto-suave">Tudo o que você comprou está aqui.</p>}
      </div>

      {unavailable && (
        <p role="status" className="mx-4 mt-5 rounded-2xl border border-borda bg-superficie p-4 leading-relaxed">
          Este material não está liberado no seu acesso. Confira sua compra ou fale com o suporte.
        </p>
      )}

      {offers.length === 0 && (
        <section className="mx-4 mt-6 rounded-2xl border border-borda bg-superficie p-6 text-center">
          <h2 className="app-title text-lg font-bold">Nenhum material liberado ainda</h2>
          <p className="mt-2 leading-relaxed text-texto-suave">
            Seus materiais aparecem aqui assim que o pagamento for confirmado. Se você já pagou e nada apareceu, fale com a gente.
          </p>
          <AppSupportLink href={supportUrl} className="mt-3" />
        </section>
      )}

      {offers.map(({ main, extras, available }, index) => (
        <Fragment key={main.id}>
          <AppSection id={`oferta-${index + 1}`} title={index === 0 ? 'Comece por aqui' : 'Também é seu'}>
            <Link
              href={withPreview(`/${store.slug}/produto/${main.slug}`, preview, complementScenario)}
              className="group block overflow-hidden rounded-2xl border border-borda bg-superficie transition-colors hover:border-destaque"
            >
              <AppMainCover product={main} />
              <span className="block p-4">
                <span className="app-title block text-xl leading-tight font-bold break-words">{main.title}</span>
                <span className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-destaque font-semibold group-hover:bg-destaque-hover">
                  Abrir <ArrowRightIcon />
                </span>
              </span>
            </Link>
          </AppSection>
          {extras.length > 0 && (
            <AppSection id={`extras-${index + 1}`} title="Seus extras"><AppExtras products={extras} {...links} /></AppSection>
          )}
          {available.length > 0 && (
            <AppSection id={`complete-${index + 1}`} title="Complete seu material"><AppAvailable available={available} preview={preview} /></AppSection>
          )}
        </Fragment>
      ))}
    </>
  )
}
