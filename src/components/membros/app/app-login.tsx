import { EntrarForm } from '@/app/[loja]/entrar/form'
import type { Store } from '@/lib/domain/types'
import { InstallAppButton } from '../install-app-button'
import { MaterialHelp } from '../material-help'
import { AppSupportLink } from './app-sections'
import { AppMark } from './app-shell'

export function AppLogin({
  store,
  supportUrl,
  action,
  initialEmail,
  stamp,
  turnstileSiteKey,
}: {
  store: Pick<Store, 'name' | 'logoUrl'>
  supportUrl: string | null
} & React.ComponentProps<typeof EntrarForm>) {
  return (
    <main data-app-login className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center px-4 pt-8 pb-6 text-center">
      <div className="min-h-11"><InstallAppButton className="min-h-11 rounded-xl!" /></div>
      <div className="mt-6"><AppMark store={store} large /></div>
      <h1 className="app-title mt-5 text-2xl leading-tight font-bold break-words">{store.name}</h1>
      <p className="mt-1 text-sm text-texto-suave">Área de membros</p>
      <p className="mt-3 max-w-xs leading-relaxed text-texto-suave">Entre com o e-mail da sua compra para acessar seus materiais.</p>

      <div className="mt-7 w-full max-w-sm rounded-2xl border border-borda bg-superficie px-5 pt-1 pb-5 text-left">
        <EntrarForm action={action} initialEmail={initialEmail} stamp={stamp} turnstileSiteKey={turnstileSiteKey} />
        <p className="mt-4 text-center text-sm text-texto-suave">Sem senha. Use o mesmo e-mail da compra.</p>
      </div>

      <div className="mt-5 w-full max-w-sm">
        {supportUrl ? (
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-texto-suave">
            Não consegue entrar? <AppSupportLink href={supportUrl} whatsappLabel="Fale no WhatsApp" />
          </p>
        ) : (
          <div className="text-left"><MaterialHelp href={null} context="login" /></div>
        )}
      </div>
    </main>
  )
}
