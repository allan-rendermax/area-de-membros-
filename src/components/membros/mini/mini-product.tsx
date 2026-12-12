import Link from 'next/link'
import { sectionTitle } from '@/lib/access/product-content'
import type { MiniPage } from '@/lib/data/mini-page'
import type { AccessLevel, ModuleWithItems, Product } from '@/lib/domain/types'
import { materialTitle } from '@/lib/content/material-title'
import { isHttpUrl } from '@/lib/content/url'
import { offersForProduct, type MiniFile } from '@/lib/membros/mini-library'
import { withPreview } from '@/lib/membros/paths'
import { SUPPORT_EMAIL } from '@/lib/support/contact'
import { AppCover } from '../app/app-cover'
import { MaterialHelp } from '../material-help'
import { PROTOCOLO_SLUG, PathologyUpsell, hasPathologyUpsell } from '../pathology-upsell'
import { MiniFileLink, MiniFileRow } from './mini-file-row'
import { MiniIcon } from './mini-icons'
import { MiniOfferCard, toOfferView } from './mini-offer-card'
import { MiniSection } from './mini-shell'

function Upgrade({ page, product, lockedModules }: { page: MiniPage; product: Product; lockedModules: ModuleWithItems[] }) {
  const titles = [...new Set(lockedModules.flatMap((module) => module.items.map((item) => materialTitle(item.title, product.title))))].filter((title) => title !== product.title)
  const checkout = product.upgradeCheckoutUrl && isHttpUrl(product.upgradeCheckoutUrl) ? product.upgradeCheckoutUrl : null
  const button = 'mini-botao mini-botao-compra mt-4 w-full'
  return (
    <section data-mini-upgrade aria-labelledby="versao-titulo" className="mini-loja mini-escuro mx-5 mt-7 p-5">
      <h2 id="versao-titulo" className="mini-display text-2xl leading-tight">Você tem a versão básica</h2>
      <p className="mini-suave mt-1.5 text-sm leading-relaxed">{titles.length > 0 ? `A versão completa traz: ${titles.join(', ')}.` : 'A versão completa traz mais conteúdo deste material.'}</p>
      {page.preview
        ? <span className={button}>Quero a versão completa</span>
        : checkout
          ? <a href={checkout} target="_blank" rel="noopener noreferrer" className={button}>{product.upgradeButtonText?.trim() || 'Quero a versão completa'}</a>
          : <a href={page.supportUrl ?? `mailto:${SUPPORT_EMAIL}`} className={button}>Pedir a versão completa ao suporte</a>}
    </section>
  )
}

export function MiniProduct({ page, product, level, files, lockedModules, blocked, requested }: {
  page: MiniPage
  product: Product
  level: AccessLevel
  files: MiniFile[]
  lockedModules: ModuleWithItems[]
  blocked: boolean
  requested?: string
}) {
  const { store, preview, scenario, supportUrl } = page
  const ownsProtocolo = page.owned.some((candidate) => candidate.slug === PROTOCOLO_SLUG)
  const banner = !preview && !ownsProtocolo && hasPathologyUpsell(store.slug, product.slug)
  // O banner já vende o Protocolo: não repete o mesmo material na lista.
  const offers = offersForProduct(page.input, page.offers, product).filter((offer) => !banner || offer.product.slug !== PROTOCOLO_SLUG)
  const only = files.length === 1 ? files[0] : null
  const groups = (page.modules.get(product.id) ?? [])
    .map((module) => ({ module, files: files.filter((file) => module.items.some((item) => item.id === file.id)) }))
    .filter((group) => group.files.length > 0)
  return (
    <>
      <div className="mini-produto mini-escuro px-5 pt-5 pb-14">
        <Link href={withPreview(`/${store.slug}`, preview, scenario)} aria-label="Voltar ao início" className="mini-redondo"><MiniIcon name="voltar" /></Link>
        <div className="mt-5 flex items-center gap-4">
          <AppCover title={product.title} imageUrl={product.coverUrl} fit="cover" eager sizes="132px" className="mini-capa aspect-[2/3] w-[31%] max-w-33 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="mini-display text-[1.75rem] leading-[1.05] [overflow-wrap:anywhere]">{product.title}</h1>
            {product.contentMode === 'versions' && <p className="mini-suave mt-2 text-sm font-semibold">{level === 'complete' ? 'Versão completa' : 'Versão básica'}</p>}
          </div>
        </div>
        {only && <MiniFileLink file={only} className="mini-botao mt-6 w-full">Abrir material</MiniFileLink>}
      </div>

      <div className="mini-folha pt-1">
        {blocked && <p role="status" className="mini-cartao mx-5 mt-5 p-4 leading-relaxed">Este conteúdo não faz parte da sua versão atual.</p>}

        {files.length === 0 && (
          <p className="mini-cartao mx-5 mt-5 p-4 leading-relaxed text-texto-suave">Nenhum arquivo disponível no momento. Se você acabou de comprar, fale com o suporte.</p>
        )}

        {files.length > 1 && groups.map(({ module, files: list }, index) => (
          <MiniSection key={module.id} id={`arquivos-${index + 1}`} title={groups.length === 1 ? 'Seus arquivos' : sectionTitle(module.title, module.requiredLevel, product.contentMode)} data-mini-arquivos>
            <ul className="space-y-2.5">{list.map((file) => <MiniFileRow key={file.id} file={file} />)}</ul>
          </MiniSection>
        ))}

        {product.description && (
          <MiniSection id="sobre" title="Sobre este material">
            <p className="leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line text-texto-suave">{product.description}</p>
          </MiniSection>
        )}

        {lockedModules.length > 0 && <Upgrade page={page} product={product} lockedModules={lockedModules} />}

        {banner && <div className="mini-banner px-5"><PathologyUpsell storeSlug={store.slug} productSlug={product.slug} /></div>}

        {offers.length > 0 && (
          <MiniSection id="complementos" title="Combina com este material">
            <ul className="space-y-3">{offers.map((offer) => <MiniOfferCard key={offer.product.id} offer={toOfferView(offer, Boolean(preview))} requested={offer.product.slug === requested} />)}</ul>
          </MiniSection>
        )}

        <div className="px-5 pt-7"><MaterialHelp href={supportUrl} /></div>
      </div>
    </>
  )
}
