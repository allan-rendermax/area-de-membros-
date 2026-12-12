import Link from 'next/link'
import { getCommunityWhatsappUrl } from '@/lib/community/whatsapp'
import type { MiniPage } from '@/lib/data/mini-page'
import { SEARCH_MIN_FILES, lockedMiniModules, shortTitle, type MiniHero } from '@/lib/membros/mini-library'
import { withPreview } from '@/lib/membros/paths'
import { SUPPORT_EMAIL } from '@/lib/support/contact'
import { AppCover } from '../app/app-cover'
import { AppSupportLink } from '../app/app-sections'
import { MiniFileLink, MiniFileRow } from './mini-file-row'
import { MiniIcon, type MiniIconName } from './mini-icons'
import { MiniMark } from './mini-mark'
import { MiniSection } from './mini-shell'
import { MiniUpgrade } from './mini-upgrade'

type Href = (path: string) => string

function Highlight({ hero: { product, resume }, href }: { hero: MiniHero; href: Href }) {
  const button = 'mini-botao mt-auto'
  const sameTitle = !resume || resume.title === product.title
  return (
    <section data-mini-destaque aria-label="Seu material" className="mini-destaque mini-navy mini-escuro">
      {product.coverUrl && (
        <>
          <div className="mini-destaque-foto" aria-hidden><AppCover title="" imageUrl={product.coverUrl} fit="cover" eager sizes="(min-width: 576px) 290px, 50vw" className="h-full w-full" /></div>
          <div className="mini-destaque-corte" aria-hidden />
        </>
      )}
      <div className="mini-destaque-texto">
        <h2 className="mini-display line-clamp-3 text-[1.8rem] leading-none">{shortTitle(product.title)}</h2>
        <p className="mini-suave mt-2 mb-4 line-clamp-2 max-w-[9.5rem] text-[13px] leading-snug">{resume ? (sameTitle ? 'Você parou aqui' : `Você parou em ${resume.title}`) : 'Pronto para abrir'}</p>
        {resume
          ? <MiniFileLink file={resume} className={button}>Continuar</MiniFileLink>
          : <Link href={href(`/produto/${product.slug}`)} className={button}>Abrir material</Link>}
      </div>
    </section>
  )
}

function Shortcuts({ page, href }: { page: MiniPage; href: Href }) {
  const group = getCommunityWhatsappUrl(page.store.communityWhatsappUrl)
  const help = page.supportUrl ?? `mailto:${SUPPORT_EMAIL}`
  const items: { icon: MiniIconName; label: string; color: string; url: string; external?: boolean }[] = [
    ...(page.files.length >= SEARCH_MIN_FILES ? [{ icon: 'buscar' as const, label: 'Buscar', color: 'mini-cor-navy', url: href('/acervo#buscar') }] : []),
    ...(group ? [{ icon: 'grupo' as const, label: 'Grupo', color: 'mini-cor-laranja', url: group, external: true }] : []),
    { icon: 'instalar', label: 'Instalar', color: 'mini-cor-amarelo', url: href('/conta#instalar') },
    { icon: 'ajuda', label: 'Ajuda', color: 'mini-cor-branco', url: help, external: true },
  ]
  return (
    <div data-mini-atalhos className="mx-auto flex max-w-md justify-center px-5 pt-5">
      {items.map(({ icon, label, color, url, external }) => {
        const body = <><span className={color}><MiniIcon name={icon} /></span><span>{label}</span></>
        return external
          ? <a key={label} href={url} target={url.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer" className="mini-atalho max-w-24">{body}</a>
          : <Link key={label} href={url} className="mini-atalho max-w-24">{body}</Link>
      })}
    </div>
  )
}

export function MiniHome({ page, unavailable }: { page: MiniPage; unavailable: boolean }) {
  const { store, customer, owned, files, offers, hero, supportUrl } = page
  const href: Href = (path) => withPreview(`/${store.slug}${path}`, page.preview, page.scenario)
  const firstName = customer?.name.trim().split(/\s+/)[0]
  const suggestion = offers.find((offer) => offer.fits)
  // Com um material só, "Continuar" pula a tela do produto: o que ela oferece precisa aparecer aqui.
  const only = owned.length === 1 ? owned[0] : null
  const lockedModules = only ? lockedMiniModules(only, page.levelOf(only), page.modules.get(only.id) ?? [], page.preview) : []
  const link = '-my-2.5 inline-flex min-h-11 items-center text-sm font-semibold text-destaque'
  return (
    <>
      <header className="flex items-center gap-3 px-5 pt-6 pb-4">
        <MiniMark store={store} size={46} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] leading-tight font-bold tracking-tight">{firstName ? `Olá, ${firstName}` : 'Olá'}</h1>
          <p className="truncate text-[13px] text-texto-suave">{store.name}</p>
        </div>
        {files.length >= SEARCH_MIN_FILES && <Link href={href('/acervo#buscar')} aria-label="Buscar no acervo" className="mini-redondo"><MiniIcon name="buscar" /></Link>}
      </header>

      {unavailable && <p role="status" className="mini-cartao mx-5 mb-4 p-4 leading-relaxed">Este material não está liberado no seu acesso. Confira sua compra ou fale com o suporte.</p>}

      {hero ? <div className="px-5"><Highlight hero={hero} href={href} /></div> : (
        <section className="mini-cartao mx-5 p-6 text-center">
          <h2 className="mini-titulo">Nenhum material liberado ainda</h2>
          <p className="mt-2 leading-relaxed text-texto-suave">Seus materiais aparecem aqui assim que o pagamento for confirmado. Se você já pagou e nada apareceu, fale com a gente.</p>
          <AppSupportLink href={supportUrl} className="mt-3" />
        </section>
      )}

      <Shortcuts page={page} href={href} />

      {only && (
        <MiniSection id="arquivos" title="Seus arquivos" data-mini-arquivos action={<Link href={href(`/produto/${only.slug}`)} className={link}>Ver detalhes</Link>}>
          {files.length > 0
            ? <ul className="space-y-2.5">{files.map((file) => <MiniFileRow key={file.id} file={file} />)}</ul>
            : <p className="mini-cartao p-4 text-texto-suave">Nenhum arquivo disponível no momento. <AppSupportLink href={supportUrl} /></p>}
        </MiniSection>
      )}

      {only && lockedModules.length > 0 && <MiniUpgrade page={page} product={only} lockedModules={lockedModules} />}

      {owned.length > 1 && (
        <MiniSection id="materiais" title="Meus materiais">
          <ul data-mini-grade className="grid grid-cols-3 items-start gap-x-3 gap-y-4 sm:grid-cols-4">
            {owned.map((product) => (
              <li key={product.id} className="min-w-0">
                <Link href={href(`/produto/${product.slug}`)} aria-label={product.title} className="block">
                  <div className="mini-quadro"><AppCover title={shortTitle(product.title)} imageUrl={product.coverUrl} fit="cover" sizes="(min-width: 576px) 130px, 30vw" className="h-full w-full" /></div>
                  <span className="mt-2 line-clamp-2 text-center text-[13px] leading-tight font-semibold">{shortTitle(product.title)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </MiniSection>
      )}

      {suggestion && (
        <MiniSection id="sugestao" title="Combina com o que você tem" data-mini-sugestao action={<Link href={href('/mais')} className={link}>Ver mais</Link>}>
          <Link href={href(`/mais?comprar=${suggestion.product.slug}`)} className="mini-cartao flex min-h-17 items-center gap-3 p-3">
            <AppCover title="" imageUrl={suggestion.product.coverUrl} fit="cover" sizes="48px" className="aspect-[2/3] w-12 shrink-0 rounded-lg" />
            <span className="min-w-0 flex-1 text-[15px] leading-snug font-semibold">{suggestion.product.title}</span>
            <MiniIcon name="seta" className="h-5 w-5 shrink-0 text-texto-suave" />
          </Link>
        </MiniSection>
      )}
    </>
  )
}
