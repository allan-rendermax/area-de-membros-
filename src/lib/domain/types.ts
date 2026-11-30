export type OrderStatus = 'pendente' | 'pago' | 'cancelado' | 'reembolsado' | 'chargeback'

export const STATUS_RANK: Record<OrderStatus, number> = {
  pendente: 0,
  pago: 1,
  cancelado: 2,
  reembolsado: 2,
  chargeback: 2,
}

export type Store = {
  memberLibraryMode?: 'legacy' | 'grouped'
  id: string
  slug: string
  name: string
  logoUrl: string | null
  supportUrl: string | null
  communityWhatsappUrl?: string | null
  supportWhatsapp: string | null
  loginImageUrl: string | null
}

export type StoreRef = Pick<Store, 'id' | 'slug' | 'name' | 'communityWhatsappUrl'>

export type CustomerRow = {
  id: string
  email: string
  name: string
  blockedAt: string | null
}

export type OfferMatchType = 'product' | 'checkout' | 'upsell'
export type OrderRef = { productCode: string; offerId?: string | null; status: OrderStatus }

export type ItemKind = 'arquivo' | 'video' | 'link'
export type ContentMode = 'versions' | 'sections'

export type ProductRole = 'front' | 'orderbump' | 'upsell'
export type AccessLevel = 'basic' | 'complete'

export type Product = {
  catalogVisibility?: 'catalog' | 'contextual'
  editorialRevision?: number
  id: string
  storeId: string
  slug: string
  title: string
  track: string
  description: string
  coverUrl: string | null
  bannerUrl: string | null
  checkoutUrl: string | null
  upgradeCheckoutUrl?: string | null
  contentMode?: ContentMode
  upgradeImageUrl?: string | null
  upgradeButtonText?: string | null
  purchaseTitle?: string | null
  purchaseDescription?: string | null
  purchaseImageUrl?: string | null
  purchaseButtonText?: string | null
  role: ProductRole
  studentCheckoutUrl?: string | null
  complementaryProductId?: string | null
  isFeatured: boolean
  sortOrder: number
  isPublished: boolean
}

export type CatalogVisibility = 'catalog' | 'contextual'
export type MemberLibraryMode = 'legacy' | 'grouped'
export type ContextualRelation = { storeId: string; parentProductId: string; complementProductId: string; sortOrder: number }

export type Module = {
  id: string
  productId: string
  title: string
  sortOrder: number
  isPublished: boolean
  requiredLevel?: AccessLevel
}

export type Item = {
  id: string
  moduleId: string
  title: string
  kind: ItemKind
  url: string
  coverUrl: string | null
  sortOrder: number
  isPublished: boolean
}

export type ModuleWithItems = Module & { items: Item[] }

export type ProductLink = { productCode: string; offerId?: string; matchType?: OfferMatchType; productId: string; grantLevel?: AccessLevel }

export type EmailKind = 'acesso_novo' | 'produto_novo' | 'reenvio'

export type NoticeProduct = { id: string; title: string; role?: ProductRole }

export type AccessNotice = {
  customerId: string
  to: string
  customerName: string
  store: StoreRef
  products: NoticeProduct[]
  kind: EmailKind
  /** Vai ver a última oportunidade no 1º clique: o e-mail avisa. */
  lastChance?: boolean
}

export type NoticeResult = { ok: true } | { ok: false; error: string }
