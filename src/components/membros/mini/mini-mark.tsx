import type { Store } from '@/lib/domain/types'
import { storeInstall } from '@/lib/membros/theme'

export function MiniMark({ store, size }: { store: Pick<Store, 'slug' | 'logoUrl'>; size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={store.logoUrl ?? storeInstall(store.slug, 'mini').icon('192')} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  )
}
