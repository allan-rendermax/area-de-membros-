import Link from 'next/link'
import { sectionTitle } from '@/lib/access/product-content'
import { materialTitle } from '@/lib/content/material-title'
import type { AccessLevel, ModuleWithItems, Product, Store } from '@/lib/domain/types'
import type { AppOffer } from '@/lib/membros/app-library'
import { withPreview } from '@/lib/membros/paths'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { ArrowRightIcon, PlayIcon } from '../icons'
import { LockedModules } from '../locked-modules'
import { ProductUpgrade } from '../product-upgrade'
import { AppFiles } from './app-files'
import { AppAvailable, AppExtras, AppMainCover, AppSection, AppSupportLink } from './app-sections'

export function AppProduct({
  store,
  product,
  level,
  modules,
  lockedModules,
  extras,
  available,
  blocked,
  preview,
  complementScenario,
  niche,
  supportUrl,
}: {
  store: Pick<Store, 'slug'>
  product: Product
  level: AccessLevel
  modules: ModuleWithItems[]
  lockedModules: ModuleWithItems[]
  extras: Product[]
  available: AppOffer['available']
  blocked: boolean
  preview: PreviewContext
  complementScenario?: string
  niche?: string
  supportUrl: string | null
}) {
  const href = (path: string) => withPreview(`/${store.slug}${path}`, preview, complementScenario, niche)
  return (
    <>
      <div className="px-4 pt-3">
        <Link href={href('')} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-destaque">
          <ArrowRightIcon className="h-4 w-4 shrink-0 rotate-180" /> Voltar ao início
        </Link>
        <div className="mt-1 overflow-hidden rounded-2xl border border-borda"><AppMainCover product={product} /></div>
        <h1 className="app-title mt-5 text-2xl leading-tight font-bold break-words">{product.title}</h1>
        {product.description && <p className="mt-2 leading-relaxed break-words whitespace-pre-line text-texto-suave">{product.description}</p>}
        {blocked && <p role="status" className="mt-4 rounded-2xl border border-borda bg-superficie p-4">Este conteúdo não faz parte da sua versão atual.</p>}
      </div>

      {modules.map((module, index) => {
        const items = module.items.map((item) => ({ ...item, title: materialTitle(item.title, product.title) }))
        const videos = items.filter((item) => item.kind === 'video')
        const title = modules.length === 1 ? 'Seus arquivos' : sectionTitle(module.title, module.requiredLevel, product.contentMode)
        return (
          <AppSection key={module.id} id={`arquivos-${index + 1}`} title={title}>
            <div className="space-y-3">
              {videos.length > 0 && (
                <ul className="space-y-3">
                  {videos.map((item) => (
                    <li key={item.id}>
                      <Link href={href(`/item/${item.id}`)} className="flex min-h-16 items-center gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm font-semibold hover:border-destaque">
                        <PlayIcon className="h-5 w-5 shrink-0 text-texto-suave" />
                        <span className="min-w-0 flex-1 break-words">{item.title}</span>
                        <span className="shrink-0 text-destaque">Assistir</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <AppFiles items={items} storeSlug={store.slug} preview={preview} complementScenario={complementScenario} />
            </div>
          </AppSection>
        )
      })}

      {modules.length === 0 && (
        <div className="mx-4 mt-6 rounded-2xl border border-borda bg-superficie p-5">
          <p>Nenhum arquivo disponível no momento.</p>
          <AppSupportLink href={supportUrl} className="mt-1" />
        </div>
      )}

      {lockedModules.length > 0 && (
        <div className="px-4">
          <LockedModules modules={lockedModules} />
          <ProductUpgrade
            level={level}
            lockedCount={lockedModules.length}
            checkoutUrl={product.upgradeCheckoutUrl}
            refreshHref={href(`/produto/${product.slug}`)}
            productTitle={product.title}
            imageUrl={product.upgradeImageUrl || product.coverUrl}
            buttonText={product.upgradeButtonText}
            supportUrl={supportUrl}
            previewOnly={Boolean(preview)}
          />
        </div>
      )}

      {extras.length > 0 && (
        <AppSection id="extras" title="Seus extras">
          <AppExtras products={extras} storeSlug={store.slug} preview={preview} complementScenario={complementScenario} niche={niche} />
        </AppSection>
      )}
      {available.length > 0 && (
        <AppSection id="complementos" title="Complete seu material"><AppAvailable available={available} preview={preview} /></AppSection>
      )}
    </>
  )
}
