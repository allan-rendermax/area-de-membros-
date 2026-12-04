import { resourceLabel } from '@/lib/content/resource-label'
import { isHttpUrl } from '@/lib/content/url'
import type { Item } from '@/lib/domain/types'
import { withPreview } from '@/lib/membros/paths'
import { previewIncludesDrafts, type PreviewContext } from '@/lib/membros/preview-context'
import { DownloadIcon, FileIcon, LinkIcon } from '../icons'
import { FileThumb } from './file-thumb'

// Link comum, sem next/link: a pré-carga do Next chamaria a rota de download sozinha.
export function AppFiles({ items, storeSlug, preview, complementScenario }: {
  items: Item[]
  storeSlug: string
  preview: PreviewContext
  complementScenario?: string
}) {
  const files = items.filter((item) => (previewIncludesDrafts(preview) || item.isPublished) && item.kind !== 'video' && isHttpUrl(item.url))
  if (files.length === 0) return null
  return (
    <ul className="space-y-3" data-file-list>
      {files.map((item) => {
        const isLink = item.kind === 'link'
        const action = isLink ? 'Abrir' : 'Baixar'
        const Icon = isLink ? LinkIcon : FileIcon
        const icon = (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-superficie-2 text-texto-suave" aria-hidden>
            <Icon className="h-5 w-5" />
          </span>
        )
        return (
          <li key={item.id}>
            <a
              href={withPreview(`/${storeSlug}/item/${item.id}/abrir`, preview, complementScenario)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${action}: ${item.title} (abre em nova aba)`}
              className="group flex min-h-16 items-center gap-3 rounded-2xl border border-borda bg-superficie p-3 transition-colors hover:border-destaque"
            >
              {item.coverUrl && isHttpUrl(item.coverUrl) ? (
                <FileThumb key={item.coverUrl} url={item.coverUrl}>{icon}</FileThumb>
              ) : icon}
              <span className="min-w-0 flex-1">
                <span className="block text-sm leading-snug font-semibold [overflow-wrap:anywhere]">{item.title}</span>
                <span className="mt-0.5 block text-xs text-texto-suave">{resourceLabel(item).typeLabel}</span>
              </span>
              <span data-file-action className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-destaque px-3 text-sm font-semibold group-hover:bg-destaque-hover">
                {!isLink && <DownloadIcon />}
                {action}
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
