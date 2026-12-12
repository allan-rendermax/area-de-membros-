import Link from 'next/link'
import type { MiniFile } from '@/lib/membros/mini-library'
import { MiniIcon } from './mini-icons'

const look = {
  arquivo: { color: 'mini-cor-navy', icon: 'arquivo', action: 'instalar', verb: 'Baixar' },
  link: { color: 'mini-cor-laranja', icon: 'link', action: 'seta', verb: 'Abrir' },
  video: { color: 'mini-cor-amarelo', icon: 'video', action: 'seta', verb: 'Assistir' },
} as const

export function MiniFileLink({ file, className, label, children }: { file: MiniFile; className: string; label?: string; children: React.ReactNode }) {
  if (file.kind === 'video') return <Link href={file.href} aria-label={label} className={className}>{children}</Link>
  // Link comum, sem next/link: a pré-carga do Next chamaria a rota de download sozinha.
  return <a href={file.href} target="_blank" rel="noopener noreferrer" aria-label={label} className={className}>{children}</a>
}

/** lead: 'produto' põe o nome do material em cima; 'arquivo', o do arquivo. Sem lead, a linha de baixo é o tipo. */
export function MiniFileRow({ file, lead }: { file: MiniFile; lead?: 'produto' | 'arquivo' }) {
  const { color, icon, action, verb } = look[file.kind]
  const type = file.kind === 'link' ? 'Abre no navegador' : file.kind === 'video' ? 'Vídeo' : file.typeLabel
  const lines = !lead || file.productTitle === file.title ? [file.title, type] : lead === 'produto' ? [file.productTitle, file.title] : [file.title, file.productTitle]
  return (
    <li className="mini-cartao">
      <MiniFileLink file={file} label={`${verb}: ${lead ? lines.join(', ') : file.title}${file.kind === 'video' ? '' : ' (abre em nova aba)'}`} className="flex min-h-17 items-center gap-3 rounded-[inherit] p-3">
        <span className={`mini-icone ${color}`}><MiniIcon name={icon} /></span>
        <span className="min-w-0 flex-1">
          <span data-linha className="block text-[15px] leading-snug font-semibold [overflow-wrap:anywhere]">{lines[0]}</span>
          <span data-linha className="mt-0.5 block text-[13px] leading-snug text-texto-suave">{lines[1]}</span>
        </span>
        <MiniIcon name={action} className="mr-1 h-5 w-5 shrink-0 text-texto-suave" />
      </MiniFileLink>
    </li>
  )
}
