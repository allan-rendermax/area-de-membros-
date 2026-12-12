import { isValidStoreSlug } from '@/lib/content/slug'
import { getStoreBySlug } from '@/lib/data/stores'
import { resolveMemberTheme } from '@/lib/membros/mini-app'
import { storeInstall } from '@/lib/membros/theme'

export async function GET(_request: Request, { params }: { params: Promise<{ loja: string }> }) {
  const { loja } = await params
  const store = isValidStoreSlug(loja) ? await getStoreBySlug(loja) : null
  if (!store) return new Response('Not found', { status: 404 })

  const install = storeInstall(store.slug, resolveMemberTheme(store.slug))
  const manifest = {
    id: `/${store.slug}`,
    name: store.name,
    short_name: store.name.slice(0, 12),
    start_url: `/${store.slug}`,
    scope: `/${store.slug}`,
    display: 'standalone',
    background_color: install.background,
    theme_color: install.themeColor,
    lang: 'pt-BR',
    icons: [
      { src: install.icon('192'), sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: install.icon('512'), sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: install.icon('maskable'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }

  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600' },
  })
}
