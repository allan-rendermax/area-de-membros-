import type { Store } from '@/lib/domain/types'
import type { PreviewContext } from '@/lib/membros/preview-context'
import { InstallAppButton } from '../install-app-button'
import { AppSupportLink } from './app-sections'

export function AppAccount({ store, email, preview, supportUrl }: {
  store: Pick<Store, 'slug'>
  email: string
  preview: PreviewContext
  supportUrl: string | null
}) {
  return (
    <div className="px-4 pt-6">
      <h1 className="app-title text-2xl leading-tight font-bold">Conta</h1>
      <div className="mt-5 rounded-2xl border border-borda bg-superficie p-5">
        <p className="text-sm text-texto-suave">E-mail de acesso</p>
        <p className="mt-1 font-medium [overflow-wrap:anywhere]">{email || 'Prévia sem cliente'}</p>
      </div>
      <div className="mt-4 flex flex-col items-start gap-3">
        <InstallAppButton className="min-h-11 rounded-xl!" />
        <AppSupportLink href={supportUrl} />
      </div>
      {!preview && (
        <form action={`/sair?loja=${store.slug}`} method="post" className="mt-6">
          <button type="submit" className="min-h-12 w-full rounded-xl border border-borda bg-superficie-2 px-4 font-semibold hover:border-destaque">Sair</button>
        </form>
      )}
    </div>
  )
}
