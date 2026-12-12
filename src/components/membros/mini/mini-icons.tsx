const paths = {
  inicio: <path d="M4 11.2 12 4l8 7.2V20h-5.2v-5.6H9.2V20H4z" />,
  acervo: <><rect x="4" y="4" width="6.6" height="16" rx="1.8" /><path d="m14.2 5.2 3.4-.8L21 18.6l-3.6.9z" /></>,
  mais: <><circle cx="12" cy="12" r="8.2" /><path d="M12 8.4v7.2M8.4 12h7.2" /></>,
  conta: <><circle cx="12" cy="8.2" r="3.9" /><path d="M4.6 20c1.2-3.8 4-5.6 7.4-5.6s6.2 1.8 7.4 5.6" /></>,
  buscar: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  grupo: <><circle cx="9" cy="8.5" r="3.3" /><path d="M3.2 19c.8-3.200 3.100-4.700 5.800-4.700s5 1.500 5.800 4.700M15.500 5.600a3.300 3.300 0 0 1 0 5.800M17.300 14.700c1.800.6 3 2 3.500 4.300" /></>,
  instalar: <path d="M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14" />,
  ajuda: <><path d="m4 20 1.300-4.200A8 8 0 1 1 8.400 19z" /><path d="M9 12h.01M12 12h.01M15 12h.01" /></>,
  voltar: <path d="M19 12H5m6-6-6 6 6 6" />,
  arquivo: <><path d="M13.500 4H7a1.800 1.800 0 0 0-1.800 1.800v12.400A1.800 1.800 0 0 0 7 20h10a1.800 1.800 0 0 0 1.800-1.800V9.300z" /><path d="M13.500 4v5.300h5.300" /></>,
  link: <path d="M14 5h5v5M19 5l-8 8M10 6H6.800A1.800 1.800 0 0 0 5 7.800v9.400A1.800 1.800 0 0 0 6.800 19h9.400a1.800 1.800 0 0 0 1.800-1.800V14" />,
  video: <path d="M8 5.500v13l10.500-6.500z" />,
  cadeado: <><rect x="5.500" y="10.500" width="13" height="9.500" rx="2.400" /><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" /></>,
  seta: <path d="m9.500 6 6 6-6 6" />,
}
export type MiniIconName = keyof typeof paths

export function MiniIcon({ name, className = 'h-[22px] w-[22px] shrink-0' }: { name: MiniIconName; className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{paths[name]}</svg>
}
