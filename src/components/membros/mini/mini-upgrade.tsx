import { materialTitle } from '@/lib/content/material-title'
import { isHttpUrl } from '@/lib/content/url'
import type { MiniPage } from '@/lib/data/mini-page'
import type { ModuleWithItems, Product } from '@/lib/domain/types'
import { SUPPORT_EMAIL } from '@/lib/support/contact'

export function MiniUpgrade({ page, product, lockedModules }: { page: Pick<MiniPage, 'preview' | 'supportUrl'>; product: Product; lockedModules: ModuleWithItems[] }) {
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
