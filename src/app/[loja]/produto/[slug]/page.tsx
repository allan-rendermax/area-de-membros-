import { contextualPreviewLevel } from '@/lib/membros/contextual-preview'
import { previewContext, previewIncludesDrafts } from '@/lib/membros/preview-context'
import { renderItemContent } from '@/components/membros/item-content'
import { CommunityWhatsapp } from '@/components/membros/community-whatsapp'
import { InstallAppButton } from '@/components/membros/install-app-button'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ProductUpgrade } from '@/components/membros/product-upgrade'
import { LockedModules } from '@/components/membros/locked-modules'
import { StoreHeader } from '@/components/membros/store-header'
import { WhatsAppFloating } from '@/components/membros/whatsapp-button'
import { canAccessProductModule } from '@/lib/access/product-content'
import { loadGrantedProductLevels } from '@/lib/data/access'
import { getProductBySlug, listModulesWithItems } from '@/lib/data/products'
import { requireStoreSession } from '@/lib/membros/session'
import { supportHref } from '@/lib/support/whatsapp'
import { isHttpUrl } from '@/lib/content/url'
import { toVideoEmbed } from '@/lib/content/video'
import { requireStorePreview } from '@/lib/membros/preview'
import { withPreview } from '@/lib/membros/paths'
import { loadContextualInput } from '@/lib/data/contextual-page'
import { resolveNichePreview } from '@/lib/membros/niche-preview'
import { projectProductComplements } from '@/lib/access/contextual-complements'
import { ContextualComplementShelves } from '@/components/membros/contextual-complement-shelves'
import { ComplementPurchasePrompt } from '@/components/membros/product-complement'
import { AppProduct } from '@/components/membros/app/app-product'
import { AppShell } from '@/components/membros/app/app-shell'
import { buildAppOffers } from '@/lib/membros/app-library'
import { MiniProduct } from '@/components/membros/mini/mini-product'
import { MiniShell } from '@/components/membros/mini/mini-shell'
import { loadMiniPage } from '@/lib/data/mini-page'
import { isMiniApp } from '@/lib/membros/mini-app'
import { isUsableItem } from '@/lib/membros/mini-library'
import { getMemberTheme, nicheTheme, usesGroupedLibrary } from '@/lib/membros/theme'

export const dynamic = 'force-dynamic'

async function renderMiniProduct(loja: string, slug: string, query: Record<string, string | string[] | undefined>) {
  const page = await loadMiniPage(loja, query)
  const { store, preview, scenario } = page
  const editorial = previewIncludesDrafts(preview)
  const product = page.input.products.find((candidate) => candidate.slug === slug)
  if (!product || (!editorial && !product.isPublished)) notFound()
  const level = page.levelOf(product)
  if (!level) redirect(withPreview(`/${store.slug}?comprar=${product.slug}`, preview, scenario))
  const lockedModules = level !== 'basic' || editorial ? [] : (page.modules.get(product.id) ?? [])
    .filter((module) => module.isPublished && !canAccessProductModule(level, module.requiredLevel, product.contentMode, editorial))
    .map((module) => ({ ...module, items: module.items.filter((item) => item.isPublished && isUsableItem(item)) }))
    .filter((module) => module.items.length > 0)
  return (
    <MiniShell page={page} active={null} simulationHref={product.isPublished ? undefined : `/${store.slug}`}>
      <MiniProduct page={page} product={product} level={level} files={page.files.filter((file) => file.productId === product.id)} lockedModules={lockedModules}
        blocked={!editorial && query.bloqueado === '1'} requested={typeof query.complemento === 'string' ? query.complemento : undefined} />
    </MiniShell>
  )
}

export default async function ProdutoPage({ params, searchParams }: PageProps<'/[loja]/produto/[slug]'>) {
  const { loja, slug } = await params
  const query = await searchParams
  if (isMiniApp(loja)) return renderMiniProduct(loja, slug, query)
  const preview = previewContext(query)
  const editorial = previewIncludesDrafts(preview)
  const { store, customer } = await (preview ? requireStorePreview(loja) : requireStoreSession(loja))
  const [product, levels] = await Promise.all([
    getProductBySlug(store.id, slug),
    customer ? loadGrantedProductLevels(store.id, customer) : Promise.resolve(null),
  ])
  if (!product || (!editorial && !product.isPublished)) notFound()
  const complementScenario=typeof query.complementos==='string'?query.complementos:undefined
  const app=getMemberTheme(store.slug)==='app'
  const requestedNiche=app && typeof query.nicho==='string'?query.nicho:undefined
  const contextualInput=usesGroupedLibrary(store)?await loadContextualInput(store.id,new Set(levels?.keys()),preview,complementScenario,app,app?{requested:requestedNiche,focusId:product.id}:undefined):undefined
  const level = preview ? contextualPreviewLevel(product, preview, contextualInput) : levels?.get(product.id)
  const niche=app && contextualInput?resolveNichePreview(contextualInput.products,contextualInput.relations,preview,requestedNiche,product.id).value:undefined
  if (!level) redirect(withPreview(`/${store.slug}?comprar=${product.slug}`, preview,complementScenario,niche ?? requestedNiche))

  const publishedModules = (await listModulesWithItems(product.id, { publishedOnly: !editorial }))
    .filter((module) => editorial || module.isPublished)
    .map((module) => ({ ...module, items: module.items.filter((item) => (editorial || item.isPublished) && (item.kind === 'video' ? Boolean(toVideoEmbed(item.url)) : isHttpUrl(item.url))) }))
    .filter((module) => module.items.length > 0)
  const modules = publishedModules.filter((module) => canAccessProductModule(level, module.requiredLevel, product.contentMode, editorial))
  const lockedModules = publishedModules.filter((module) => !editorial && level === 'basic' && !canAccessProductModule(level, module.requiredLevel, product.contentMode, editorial))
  const productHref = withPreview(`/${store.slug}/produto/${product.slug}`, preview, complementScenario)
  const blocked = !editorial && query.bloqueado === '1'
  if (app && contextualInput) {
    const supportUrl = supportHref(store, 'geral', customer?.email ?? null)
    const offer = buildAppOffers(contextualInput).find((candidate) => candidate.main.id === product.id)
    return (
      <AppShell store={store} active={null} preview={preview} complementScenario={complementScenario} niche={niche} nicheTheme={nicheTheme(product.track)} simulationHref={product.isPublished ? undefined : `/${store.slug}`} supportUrl={supportUrl}>
        <AppProduct store={store} product={product} level={level} modules={modules} lockedModules={lockedModules} extras={offer?.extras ?? []} available={offer?.available ?? []} blocked={blocked} preview={preview} complementScenario={complementScenario} niche={niche} supportUrl={supportUrl} />
      </AppShell>
    )
  }
  const firstItem = modules[0]?.items[0]
  if (firstItem) {
    return renderItemContent({
      ctx: { item: firstItem, module: modules[0], product },
      store, customer, level, preview, blocked, productModules: publishedModules, contextualInput, complementScenario, requestedComplement:typeof query.complemento==='string'?query.complemento:undefined,
    })
  }
  const support = supportHref(store, 'geral', customer?.email ?? null)
  const complements = contextualInput ? projectProductComplements(contextualInput, product.id) : null
  const requestedOffer = typeof query.complemento === 'string' && contextualInput
    ? complements?.optional.find((candidate) => candidate.slug === query.complemento)
    : undefined

  return (
    <>
      <StoreHeader store={store} email={customer?.email ?? ''} preview={preview} complementScenario={complementScenario} simulationHref={product.isPublished ? undefined : `/${store.slug}`} actions={<InstallAppButton />} legacyHome />
      <main className="lesson-workspace mx-auto w-full max-w-[1440px] px-4 pt-7 pb-24 sm:px-8 sm:pt-10 lg:px-10">
        <div className="lesson-workspace-grid grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(290px,34%)] xl:gap-10">
          <div className="min-w-0">
            <header className="lesson-heading flex min-w-0 items-start gap-4">
              <Link href={withPreview(`/${store.slug}#materiais`, preview, complementScenario)} aria-label="Voltar ao acervo" className="lesson-back grid h-11 w-11 shrink-0 place-items-center rounded-full border border-borda bg-superficie text-xl text-texto hover:bg-superficie-2">←</Link>
              <div className="min-w-0 flex-1">
                <p className="lesson-eyebrow text-xs font-bold uppercase tracking-[.16em] text-texto-suave">Seu material</p>
                <h1 className="lesson-title mt-1 break-words [overflow-wrap:anywhere] text-3xl font-extrabold leading-tight sm:text-4xl">{product.title}</h1>
                {blocked && <p role="status" className="mt-3 rounded-xl border border-borda bg-superficie px-4 py-3 text-sm">Este conteúdo não faz parte da sua versão atual.</p>}
                {product.description && <p className="mt-3 max-w-2xl break-words text-sm leading-relaxed text-texto-suave sm:text-base">{product.description}</p>}
              </div>
            </header>

            <p className="mt-10 text-texto-suave">{lockedModules.length ? 'Nenhum conteúdo disponível no seu acesso atual.' : 'Nenhum conteúdo publicado ainda.'}</p>
            <LockedModules modules={lockedModules} />
            <ProductUpgrade level={level} lockedCount={lockedModules.length} checkoutUrl={product.upgradeCheckoutUrl} refreshHref={productHref} productTitle={product.title} imageUrl={product.upgradeImageUrl || product.coverUrl} buttonText={product.upgradeButtonText} supportUrl={support} />
            {complements && <ContextualComplementShelves anchorId={requestedOffer ? 'complementos-lista' : undefined} complements={complements} storeSlug={store.slug} preview={preview} complementScenario={complementScenario} />}
          </div>
        </div>
        {requestedOffer && <div id="complementos" className="mt-8 scroll-mt-28"><ComplementPurchasePrompt product={{ ...requestedOffer, unlocked: false }} dismissHref={productHref} /></div>}
      </main>
      <CommunityWhatsapp url={store.communityWhatsappUrl} />
      <WhatsAppFloating href={support} />
    </>
  )
}
