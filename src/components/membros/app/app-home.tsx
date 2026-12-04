import Link from 'next/link'
import { Fragment } from 'react'
import type { Store } from '@/lib/domain/types'
import type { AppNiche } from '@/lib/membros/app-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { NICHE_BRANDS, getMemberTheme, nicheTheme, type NicheThemeName } from '@/lib/membros/theme'
import { ArrowRightIcon } from '../icons'
import { AppAvailable, AppExtras, AppMainCover, AppSection, AppSupportLink } from './app-sections'

export function AppHome({
  store,
  customerName,
  niches,
  pageTheme,
  preview,
  complementScenario,
  niche,
  supportUrl,
  unavailable,
}: {
  store: Pick<Store, 'slug'>
  customerName: string
  niches: AppNiche[]
  pageTheme?: NicheThemeName
  preview: PreviewContext
  complementScenario?: string
  niche?: string
  supportUrl: string | null
  unavailable: boolean
}) {
  const firstName = customerName.trim().split(/\s+/)[0]
  const links = { storeSlug: store.slug, preview, complementScenario, niche }
  const offers = niches.flatMap((block) => block.offers)
  const scopedThemes = getMemberTheme(store.slug) === 'app' && !pageTheme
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

      {niches.map(({ key, name, offers: owned, more }, nicheIndex) => {
        const heading = name ? 'h3' : 'h2'
        const blocks = owned.map(({ main, extras, available }) => {
          const index = offers.findIndex((offer) => offer.main.id === main.id)
          return (
            <Fragment key={main.id}>
              <AppSection id={`oferta-${index + 1}`} title={index === 0 ? 'Comece por aqui' : 'Também é seu'} heading={heading}>
                <Link
                  href={withPreview(`/${store.slug}/produto/${main.slug}`, preview, complementScenario, niche)}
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
                <AppSection id={`extras-${index + 1}`} title="Seus extras" heading={heading}><AppExtras products={extras} {...links} /></AppSection>
              )}
              {available.length > 0 && (
                <AppSection id={`complete-${index + 1}`} title="Complete seu material" heading={heading}><AppAvailable available={available} preview={preview} /></AppSection>
              )}
            </Fragment>
          )
        })
        if (!name) return <Fragment key={key}>{blocks}</Fragment>
        const titleId = `nicho-${nicheIndex + 1}-titulo`
        const sectionTheme = scopedThemes ? nicheTheme(key) : undefined
        const brand = sectionTheme ? NICHE_BRANDS[sectionTheme] : undefined
        return (
          <section key={key} aria-labelledby={titleId} data-niche-theme={sectionTheme} className={nicheIndex > 0 ? 'mt-10 border-t border-borda' : undefined}>
            <h2 id={titleId} className="app-title flex items-center gap-3 px-4 pt-8 text-2xl leading-tight font-bold break-words">
              {brand && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.symbol} alt={brand.name} width={44} height={44} className="h-11 w-11 shrink-0 rounded-full object-cover" />
              )}
              <span className="min-w-0">{name}</span>
            </h2>
            {blocks}
            {more.length > 0 && (
              <AppSection id={`mais-${nicheIndex + 1}`} title={`Mais de ${name}`} heading="h3"><AppAvailable available={more} preview={preview} /></AppSection>
            )}
          </section>
        )
      })}
    </>
  )
}
