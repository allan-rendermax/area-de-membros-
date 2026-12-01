import type { Product } from '@/lib/domain/types'
import type { ContextualInput } from '@/lib/access/contextual-complements'
import { resolveProductComplement } from '@/lib/access/product-complement'
import { previewIncludesDrafts,type PreviewContext } from '@/lib/membros/preview-context'
import { contextualPreviewRights } from '@/lib/membros/contextual-preview'
import { resolveNichePreview } from '@/lib/membros/niche-preview'
import { listProducts } from './products'
import { listContextualRelations } from './contextual-complements'
export async function loadContextualInput(storeId:string,granted:ReadonlySet<string>,preview:PreviewContext,scenario?:string,contextualMains=false,selection?:{requested?:string;focusId:string}):Promise<ContextualInput> {
  const [products,result]=await Promise.all([listProducts(storeId),listContextualRelations(storeId)])
  const only=selection?resolveNichePreview(products,result.relations,preview,selection.requested,selection.focusId).only:null
  return {storeId,products,relations:result.relations,granted:preview?contextualPreviewRights(products,result.relations,preview,scenario,contextualMains,only):granted,includeDrafts:previewIncludesDrafts(preview),...(contextualMains?{contextualMains}:{})}
}
export function contextualLegacyComplement(input:ContextualInput,product:Product,storeSlug:string,preview:PreviewContext) {
  const target=input.products.find(p=>p.id===product.complementaryProductId)
  if(!target || target.catalogVisibility==='contextual' || input.relations.some(r=>r.parentProductId===product.id && r.complementProductId===target.id))return null
  return resolveProductComplement(product,[...input.products],new Set(input.granted),storeSlug,preview)
}
