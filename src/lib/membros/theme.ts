import type { Product, Store } from '@/lib/domain/types'
import { nicheKey } from './niches'

export type MemberThemeName = 'arquitetura' | 'app' | 'mini' | undefined
export type NicheThemeName = 'natal'
export const ARCHITECTURE_HERO = '/themes/arquitetura/hero.webp'
export const APP_LOGO = '/themes/materiais/logo.webp'
export const APP_SYMBOL = '/themes/materiais/simbolo.webp'

export function getMemberTheme(slug: string): MemberThemeName {
  if (slug === 'arquitetura') return 'arquitetura'
  return slug === 'materiais' ? 'app' : undefined
}

const nicheThemes = new Map<string, NicheThemeName>([['infantil', 'natal']])

// Marca que aparece no lugar da Nexus enquanto o tema do nicho estiver ligado.
// A logo de Natal da Saber Literário só vale na trilha Infantil e sai junto com o tema.
export const NICHE_BRANDS: Record<NicheThemeName, { name: string; symbol: string }> = {
  natal: { name: 'Saber Literário', symbol: '/themes/infantil/saber-literario-natal.webp' },
}

export function nicheTheme(track: string | null | undefined): NicheThemeName | undefined {
  return track == null ? undefined : nicheThemes.get(nicheKey(track))
}

// O layout app nunca usa o catálogo antigo, que mostraria produtos de outras ofertas.
export function usesGroupedLibrary(store: Pick<Store, 'slug' | 'memberLibraryMode'>): boolean {
  return store.memberLibraryMode === 'grouped' || getMemberTheme(store.slug) === 'app'
}

// Cores e ícones que o celular usa para abrir e instalar a loja.
export function storeInstall(slug: string, theme: MemberThemeName = getMemberTheme(slug)) {
  if (theme === 'mini') return { background: '#f3f6fb', themeColor: '#0d2346', icon: (name: '192' | '512' | 'maskable') => `/themes/arquitetura/icone-${name}.png` }
  const app = theme === 'app'
  return {
    background: app ? '#f4f7fc' : '#0b0b0c',
    themeColor: app ? '#021537' : '#0b0b0c',
    icon: (name: '192' | '512' | 'maskable') => (app ? `/themes/materiais/icone-${name}.png` : `/icons/${slug}/${name}`),
  }
}

const covers = new Map([
  ['atlas-visual-das-patologias', '/themes/arquitetura/atlas.webp'],
  ['bonus-atlas-patologias', '/themes/arquitetura/bonus.webp'],
])

export function withMemberArtwork<T extends Product>(product: T, storeSlug: string): T {
  if (getMemberTheme(storeSlug) !== 'arquitetura') return product
  return {
    ...product,
    coverUrl: product.coverUrl ?? covers.get(product.slug) ?? null,
    bannerUrl: product.bannerUrl ?? product.coverUrl ?? ARCHITECTURE_HERO,
  }
}
