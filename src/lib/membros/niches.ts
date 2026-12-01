/** Na loja genérica, a trilha do produto é o nicho. Tira só os espaços a mais. */
export function nicheName(track: string): string {
  return track.trim().replace(/\s+/g, ' ')
}

/** "Aviação", "aviacao" e " AVIAÇÃO " são o mesmo nicho. Símbolos contam: "C++" e "C#" são diferentes. */
export function nicheKey(track: string): string {
  return nicheName(track).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
