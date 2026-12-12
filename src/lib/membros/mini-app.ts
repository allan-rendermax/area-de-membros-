import { getMemberTheme, type MemberThemeName } from './theme'

// Chave do mini app: lista de lojas separadas por vírgula. Vazia, tudo fica no layout antigo.
// Só no servidor. No painel e nos e-mails vale getMemberTheme, que não depende da chave.
export function isMiniApp(slug: string): boolean {
  return slug !== '' && (process.env.MINI_APP_STORES ?? '').split(',').some((entry) => entry.trim() === slug)
}

export function resolveMemberTheme(slug: string): MemberThemeName {
  return isMiniApp(slug) ? 'mini' : getMemberTheme(slug)
}
