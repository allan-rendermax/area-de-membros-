import { notFound } from 'next/navigation'
import { AppSupportLink } from '@/components/membros/app/app-sections'
import { MiniAcervo } from '@/components/membros/mini/mini-acervo'
import { MiniShell, MiniTitle } from '@/components/membros/mini/mini-shell'
import { loadMiniPage } from '@/lib/data/mini-page'
import { isMiniApp } from '@/lib/membros/mini-app'

export const dynamic = 'force-dynamic'

export default async function AcervoPage({ params, searchParams }: PageProps<'/[loja]/acervo'>) {
  const [{ loja }, query] = await Promise.all([params, searchParams])
  if (!isMiniApp(loja)) notFound()
  const page = await loadMiniPage(loja, query)
  return (
    <MiniShell page={page} active="acervo">
      <MiniTitle>Acervo</MiniTitle>
      {page.files.length > 0 ? <MiniAcervo files={page.files} /> : (
        <div className="mini-cartao mx-5 mt-5 p-6 text-center">
          <h2 className="mini-titulo">{page.owned.length > 0 ? 'Nenhum arquivo disponível no momento' : 'Nenhum material liberado ainda'}</h2>
          <AppSupportLink href={page.supportUrl} className="mt-2" />
        </div>
      )}
    </MiniShell>
  )
}
