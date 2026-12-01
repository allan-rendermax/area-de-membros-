import { RESERVED_STORE_SLUGS } from '@/lib/content/slug'
import type { PreviewContext } from './preview-context'

export function withPreview(href: string, preview: PreviewContext = false, complementScenario?: string, niche?: string): string {
  if (!preview) return href
  const [path, hash] = href.split('#')
  const simulation = typeof preview === 'string' && preview !== 'editorial' ? `&simular=${preview}` : ''
  const complements = complementScenario && ['none','one','all','solo'].includes(complementScenario) ? `&complementos=${complementScenario}` : ''
  const selection = niche ? `&nicho=${encodeURIComponent(niche)}` : ''
  return `${path}${path.includes('?') ? '&' : '?'}previa=1${simulation}${complements}${selection}${hash === undefined ? '' : `#${hash}`}`
}

export function protectedStoreSlug(pathname: string): string | null {
  const [first, second] = pathname.split('/').filter(Boolean)
  if (!first || RESERVED_STORE_SLUGS.has(first)) return null
  if (second === 'entrar' || second === 'acesso' || second === 'manifest.webmanifest') return null
  return first
}
