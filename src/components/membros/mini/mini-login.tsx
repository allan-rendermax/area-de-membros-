import { EntrarForm } from '@/app/[loja]/entrar/form'
import type { Store } from '@/lib/domain/types'
import { AppSupportLink } from '../app/app-sections'
import { InstallAppButton } from '../install-app-button'
import { MiniMark } from './mini-mark'

export function MiniLogin({ store, supportUrl, ...form }: {
  store: Pick<Store, 'slug' | 'name' | 'logoUrl'>
  supportUrl: string | null
} & React.ComponentProps<typeof EntrarForm>) {
  return (
    <main data-mini-login className="mini-login flex w-full flex-1 flex-col">
      <div className="mini-login-topo flex flex-col items-center px-5 pt-12 pb-24 text-center">
        <MiniMark store={store} size={84} />
        <h1 className="mini-display mt-5 text-4xl leading-none text-balance break-words">{store.name}</h1>
        <p className="mini-suave mt-3 max-w-xs leading-relaxed">Entre com o e-mail da sua compra para abrir seus materiais.</p>
      </div>
      <div className="mx-auto -mt-16 w-full max-w-md px-5">
        <div className="mini-cartao px-5 pt-1 pb-5">
          <EntrarForm {...form} />
          <p className="mt-4 text-center text-sm text-texto-suave">Sem senha. Use o mesmo e-mail da compra.</p>
        </div>
        <p className="mt-5 flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-texto-suave">
          Não consegue entrar? <AppSupportLink href={supportUrl} whatsappLabel="Fale no WhatsApp" />
        </p>
        <div className="mt-2 flex min-h-11 justify-center"><InstallAppButton className="min-h-11 rounded-full!" /></div>
      </div>
    </main>
  )
}
