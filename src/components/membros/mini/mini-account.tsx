import Link from 'next/link'
import type { MiniPage } from '@/lib/data/mini-page'
import { withPreview } from '@/lib/membros/paths'
import { AppSupportLink } from '../app/app-sections'
import { InstallAppButton } from '../install-app-button'
import { MiniIcon } from './mini-icons'
import { MiniMark } from './mini-mark'
import { MiniSection, MiniTitle } from './mini-shell'

export function MiniAccount({ page: { store, customer, owned, preview, scenario, supportUrl } }: { page: MiniPage }) {
  return (
    <>
      <MiniTitle>Conta</MiniTitle>
      <div className="mini-navy mini-escuro mx-5 mt-4 flex items-center gap-3.5 rounded-3xl p-5">
        <MiniMark store={store} size={52} />
        <div className="min-w-0">
          <p className="font-bold [overflow-wrap:anywhere]">{customer?.name.trim() || 'Seu acesso'}</p>
          <p className="mini-suave mt-0.5 text-sm [overflow-wrap:anywhere]">{customer?.email ?? 'Prévia sem cliente'}</p>
        </div>
      </div>

      {owned.length > 0 && (
        <MiniSection id="compras" title="Minhas compras" data-mini-compras>
          <ul className="mini-cartao divide-y divide-borda">
            {owned.map((product) => (
              <li key={product.id}>
                <Link href={withPreview(`/${store.slug}/produto/${product.slug}`, preview, scenario)} className="flex min-h-13 items-center gap-3 px-4 py-3 text-[15px] leading-snug font-semibold">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{product.title}</span>
                  <MiniIcon name="seta" className="h-5 w-5 shrink-0 text-texto-suave" />
                </Link>
              </li>
            ))}
          </ul>
        </MiniSection>
      )}

      <MiniSection id="instalar" title="Instalar no celular">
        <div className="mini-cartao p-4">
          <p className="text-[15px] leading-relaxed text-texto-suave"><strong className="text-texto">iPhone:</strong> no Safari, toque em Compartilhar e em Adicionar à Tela de Início.</p>
          <p className="mt-2 text-[15px] leading-relaxed text-texto-suave"><strong className="text-texto">Android:</strong> no Chrome, toque nos três pontos e em Adicionar à tela inicial.</p>
          <InstallAppButton className="mt-3 min-h-11 rounded-full! px-5" />
        </div>
      </MiniSection>

      <MiniSection id="ajuda" title="Ajuda">
        <div className="mini-cartao px-4 py-1.5"><AppSupportLink href={supportUrl} /></div>
      </MiniSection>

      {!preview && (
        <form action={`/sair?loja=${store.slug}`} method="post" className="px-5 pt-7">
          <button type="submit" className="min-h-12 w-full border border-borda bg-superficie font-semibold">Sair</button>
        </form>
      )}
    </>
  )
}
