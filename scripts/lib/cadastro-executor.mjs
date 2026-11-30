import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { assessProductReadiness } from '../../src/lib/access/product-readiness-core.mjs'
import { normalizarOferta, validarOfertas } from './cadastro-identidade.mjs'
import { LOJAS_SO_PRIVADAS } from './cadastro-plano.mjs'

const BUCKET = 'arquivos'
const PRIVATE_BUCKET = 'arquivos-restritos'
const effectiveOffers = plano => (plano.ofertas ?? [{ codigo: plano.ficha.id, nivel: 'complete', nome: plano.ficha.nome }]).map(normalizarOferta)

function resolveMode(ficha, product) {
  return !ficha.organizacao || ficha.organizacao === 'auto'
    ? product?.content_mode ?? (ficha.tag === 'front' ? 'versions' : 'sections')
    : ficha.organizacao
}

function storedModules(modules, items) {
  return modules.map(module => ({
    requiredLevel: module.required_level ?? 'basic', isPublished: module.is_published === true,
    items: items.filter(item => item.module_id === module.id).map(item => ({ kind: item.kind, url: item.url, isPublished: item.is_published === true })),
  }))
}

function projectedModules(plano, modules = [], items = []) {
  const retained = modules.filter(module => !plano.modulos.some(incoming => incoming.title === module.title))
  return [...storedModules(retained, items), ...plano.modulos.map(module => {
    const current = modules.find(row => row.title === module.title)
    const extras = items.filter(item => item.module_id === current?.id && !module.itens.some(incoming => incoming.title === item.title))
    return {
      requiredLevel: module.requiredLevel ?? 'basic', isPublished: true,
      items: [
        ...extras.map(item => ({ kind: item.kind, url: item.url, isPublished: item.is_published === true })),
        // File readability and complete-level privacy are checked before any upload.
        ...module.itens.map(item => ({ kind: item.kind, isPublished: true, url: item.arquivo ? 'https://pending.invalid/material' : item.url })),
      ],
    }
  })]
}

export function avaliarPlanoLocal(plano) {
  const mode = resolveMode(plano.ficha, null)
  return { mode, ...assessProductReadiness({ mode, modules: projectedModules(plano), offeredLevels: effectiveOffers(plano).map(offer => offer.nivel) }) }
}

function readinessPreflight(plano, product, offers, links, modules, items) {
  const mode = resolveMode(plano.ficha, product)
  const storedLinks = links.filter(link => link.product_id === product?.id)
  const retainedLinks = storedLinks.filter(link => !offers.some(offer => offer.existing?.id === link.offer_id))
  const offeredLevels = [...new Set([...offers.map(offer => offer.spec.nivel), ...retainedLinks.map(link => link.grant_level ?? 'complete')])]
  const readiness = assessProductReadiness({ mode, modules: projectedModules(plano, modules, items), offeredLevels })
  const before = assessProductReadiness({ mode: product?.content_mode ?? 'sections', modules: storedModules(modules, items), offeredLevels })
  const blockedLevels = readiness.emptyLevels.filter(level => {
    const newGrant = offers.some(({ spec, existing }) => spec.nivel === level && !storedLinks.some(link => link.offer_id === existing?.id && (link.grant_level ?? 'complete') === level))
    return !product?.is_published || mode !== product.content_mode || newGrant || before.itemCounts[level] > 0
  })
  const levelNames = levels => levels.map(level => level === 'basic' ? 'Básico' : 'Completo').join(', ')
  const warnings = readiness.emptyLevels.filter(level => !blockedLevels.includes(level)).map(level => `Aviso: ${levelNames([level])} sem material publicado utilizável em configuração legada. Confira o conteúdo; os acessos existentes serão preservados.`)
  return {
    mode, readiness, warnings,
    preservedMode: Boolean(product && (!plano.ficha.organizacao || plano.ficha.organizacao === 'auto')),
    error: blockedLevels.length ? `${plano.ficha.nome}: ${levelNames(blockedLevels)} precisa de material publicado utilizável antes de publicar ou vincular a oferta.` : null,
  }
}

function ownFileUnder(prefix, url, supabaseUrl) {
  if (typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    if (parsed.origin !== new URL(supabaseUrl).origin) return false
    if (parsed.pathname.startsWith(prefix)) return true
    return decodeURIComponent(parsed.pathname).startsWith(prefix)
  } catch {
    return false
  }
}

const ownPublicFile = (url, supabaseUrl) => ownFileUnder(`/storage/v1/object/public/${BUCKET}/`, url, supabaseUrl)
const ownPrivateFile = (url, supabaseUrl) => ownFileUnder(`/storage/v1/object/authenticated/${PRIVATE_BUCKET}/`, url, supabaseUrl)

function preflightCompleteFiles(db, plano, currentModules, currentItems) {
  function checkItem(item) {
    if (item.arquivo ? (item.arquivo.bucket ?? BUCKET) === BUCKET : ownPublicFile(item.url, db.supabaseUrl)) {
      throw new Error(`Item ${item.title} usa arquivo público próprio em módulo Completo; reenvie para o bucket privado antes de cadastrar.`)
    }
  }
  for (const modulo of plano.modulos) {
    if (modulo.requiredLevel !== 'complete') continue
    const existing = currentModules.find(row => row.title === modulo.title)
    for (const item of modulo.itens) checkItem(item)
    for (const item of currentItems.filter(row => row.module_id === existing?.id && !modulo.itens.some(incoming => incoming.title === row.title))) checkItem(item)
  }
  for (const modulo of currentModules.filter(row => row.required_level === 'complete' && !plano.modulos.some(incoming => incoming.title === row.title))) {
    for (const item of currentItems.filter(row => row.module_id === modulo.id)) checkItem(item)
  }
}

// Produto só com arquivos privados: compara o produto inteiro, para um nome novo não burlar a trava.
// Produto misto: protege o item privado que seria substituído (mesmo módulo e título).
function preflightPrivacyChange(db, plano, currentModules, currentItems) {
  const { nome, loja, arquivosPrivados } = plano.ficha
  const isPublic = item => ownPublicFile(item.url, db.supabaseUrl)
  const becomesPublic = item => item.arquivo ? (item.arquivo.bucket ?? BUCKET) === BUCKET : isPublic(item)
  const privateItems = currentItems.filter(item => ownPrivateFile(item.url, db.supabaseUrl))
  const hasPublic = currentItems.some(isPublic)
  const sendsPublic = plano.arquivos.some(file => file.relativePath.startsWith('entregaveis/') && (file.bucket ?? BUCKET) === BUCKET)
  const replacesPrivate = plano.modulos.some(modulo => {
    const current = currentModules.find(row => row.title === modulo.title)
    return modulo.itens.some(item => becomesPublic(item) && privateItems.some(row => row.module_id === current?.id && row.title === item.title))
  })
  if (replacesPrivate || (sendsPublic && privateItems.length > 0 && !hasPublic)) {
    throw new Error(`${nome}: um arquivo privado deste produto passaria a ser público. Use arquivos: privados ou a ficha com planos. Nada foi enviado.`)
  }
  if (!arquivosPrivados && !LOJAS_SO_PRIVADAS.has(loja)) return
  if (plano.modulos.some(modulo => modulo.itens.some(item => !item.arquivo && isPublic(item)))) {
    throw new Error(`${nome}: um link aponta para o bucket público, mas a ficha pede arquivos privados. Coloque o arquivo em entregaveis. Nada foi enviado.`)
  }
  if (hasPublic) {
    throw new Error(`${nome}: este produto já tem arquivo público e a ficha pede arquivos privados. Com autorização, apague o arquivo no Storage do Supabase antes de excluir o item no admin: excluir só o item mantém o link antigo aberto. Nada foi enviado.`)
  }
}

async function rows(db, table, columns = '*', filters = {}) {
  const all = []
  const pageSize = 1000
  for (let start = 0; ;) {
    let query = db.from(table).select(columns)
    for (const [field, value] of Object.entries(filters)) query = query.eq(field, value)
    const orderColumns = table === 'product_complements'
      ? ['store_id', 'parent_product_id', 'complement_product_id']
      : table === 'offer_products' ? ['offer_id', 'product_id'] : ['id']
    for (const column of orderColumns) query = query.order(column)
    const { data, error } = await query.range(start, start + pageSize - 1)
    if (error) throw new Error(`Falha na consulta de ${table}. Confira o esquema, as permissões e a conexão.`)
    if (!Array.isArray(data)) throw new Error(`Resposta inválida na consulta de ${table}.`)
    all.push(...data)
    if (!data.length) return all
    start += data.length
  }
}

async function write(query, label, returning = false) {
  const result = returning ? await query.select('id').single() : await query
  if (result.error) throw new Error(`Falha ao gravar ${label}. Corrija a causa e reexecute o cadastro para retomar.`)
  if (returning && !result.data?.id) throw new Error(`Resposta inválida ao gravar ${label}.`)
  return result.data
}

export function validarLote(planos) {
  if (!Array.isArray(planos) || !planos.length) throw new Error('Nenhum plano de produto para cadastrar.')
  const keys = new Set(), codes = new Set(), slugs = new Map()
  for (const plano of planos) {
    const ficha = plano?.ficha
    if (!ficha?.loja || !ficha.slug || !Array.isArray(plano.arquivos) || !Array.isArray(plano.modulos)) throw new Error('Plano de produto inválido.')
    if (ficha.organizacao !== undefined && !['auto', 'versions', 'sections'].includes(ficha.organizacao)) throw new Error('Organização do produto inválida.')
    if(ficha.complementos!==undefined && (!Array.isArray(ficha.complementos) || ficha.complementos.some(value=>typeof value!=='string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value===ficha.slug || value==='nenhum') || new Set(ficha.complementos).size!==ficha.complementos.length))throw new Error('Lista de complementos inválida.')
    if(ficha.visibilidadeCatalogo!==undefined && !['catalog','contextual'].includes(ficha.visibilidadeCatalogo))throw new Error('Visibilidade inválida.')
    const offers = effectiveOffers(plano)
    validarOfertas(offers)
    const references = offers.filter(offer => offer.checkoutCode).map(offer => JSON.stringify([offer.codigo, offer.matchType, offer.checkoutCode]))
    if (new Set(references).size !== references.length) throw new Error('Referência de checkout repetida na ficha; use uma por plano.')
    if (!Array.isArray(offers) || !offers.length || offers.some(offer => !offer?.codigo || !['basic', 'complete'].includes(offer.nivel) || !offer.nome)) throw new Error('Ofertas do plano inválidas.')
    if (plano.modulos.some(modulo => modulo.requiredLevel && !['basic', 'complete'].includes(modulo.requiredLevel))) throw new Error('Nível de módulo inválido.')
    for (const file of plano.arquivos) {
      const bucket = file.bucket ?? BUCKET
      if (![BUCKET, PRIVATE_BUCKET].includes(bucket)) throw new Error(`Bucket inválido para ${file.relativePath}.`)
      const privateOnly = ficha.modoNiveis || ficha.arquivosPrivados || LOJAS_SO_PRIVADAS.has(ficha.loja)
      if (privateOnly && file.relativePath.startsWith('entregaveis/') && bucket !== PRIVATE_BUCKET) throw new Error(`Entregável ${file.relativePath} deve usar bucket privado.`)
    }
    const key = `${ficha.loja}/${ficha.slug}`
    if (keys.has(key)) throw new Error(`Produto repetido no lote: ${key}.`)
    for (const code of new Set(offers.map(offer => offer.codigo))) {
      if (codes.has(code)) throw new Error(`Código Payt repetido no lote: ${code}.`)
      codes.add(code)
    }
    if (slugs.has(ficha.slug) && slugs.get(ficha.slug) !== ficha.loja) throw new Error(`Slug ${ficha.slug} usado por lojas diferentes no lote; storage compartilhado.`)
    keys.add(key); slugs.set(ficha.slug, ficha.loja)
  }
}

async function preflight(db, planos, { allowIncomplete = false } = {}) {
  validarLote(planos)
  const prepared = []
  const contextualGraphs = new Map()
  for (const plano of planos) {
    const { ficha } = plano
    // Consultas filtradas evitam o limite padrão de linhas do PostgREST.
    // Consultar role detecta migration ausente mesmo quando o slug não existe.
    const [stores, sameSlug, ...offerRows] = await Promise.all([
      rows(db, 'stores', 'id,slug', { slug: ficha.loja }),
      rows(db, 'products', 'id,store_id,slug,role,upgrade_checkout_url,content_mode,is_published,editorial_revision', { slug: ficha.slug }),
      ...effectiveOffers(plano).map(offer => rows(db, 'offers', 'id,store_id,group_id,payt_product_code,match_type,checkout_code,match_values', { payt_product_code: offer.codigo })),
    ])
    const store = stores.find(row => row.slug === ficha.loja)
    if (!store) throw new Error(`Loja não encontrada: ${ficha.loja}.`)
    if (sameSlug.some(row => row.store_id !== store.id)) throw new Error(`Slug ${ficha.slug} já pertence a outra loja; o storage seria compartilhado.`)
    const product = sameSlug.find(row => row.store_id === store.id) ?? null
    let contextualComplementIds
    if(ficha.complementos!==undefined){
      if(!contextualGraphs.has(store.id))contextualGraphs.set(store.id,await rows(db,'product_complements','store_id,parent_product_id,complement_product_id,sort_order',{store_id:store.id}))
      contextualComplementIds=[]
      for(const slug of ficha.complementos){
        const candidates=await rows(db,'products','id,store_id,slug',{slug,store_id:store.id})
        const target=candidates.find(row=>row.store_id===store.id && row.slug===slug)
        if(!target)throw new Error(`Complemento não encontrado nesta loja: ${slug}. Cadastre os alvos primeiro.`)
        contextualComplementIds.push(target.id)
      }
      const parentId=product?.id ?? `new:${ficha.slug}`
      const graph=contextualGraphs.get(store.id).filter(row=>row.parent_product_id!==parentId)
      contextualGraphs.set(store.id,[...graph,...contextualComplementIds.map(id=>({parent_product_id:parentId,complement_product_id:id}))])
    }
    let complementaryProductId
    if (ficha.complemento !== undefined) {
      if (ficha.complemento === 'nenhum') complementaryProductId = null
      else {
        if (ficha.complemento === ficha.slug) throw new Error('Produto não pode ser complemento de si mesmo.')
        const candidates = await rows(db, 'products', 'id,store_id,slug', { slug: ficha.complemento })
        const target = candidates.find(row => row.store_id === store.id)
        if (!target) throw new Error(`Produto complementar não encontrado nesta loja: ${ficha.complemento}.`)
        complementaryProductId = target.id
      }
    }
    const offers = effectiveOffers(plano).map((spec, index) => {
      const candidates = offerRows[index]
      if (candidates.some(row => row.store_id !== store.id)) throw new Error(`Código Payt ${spec.codigo} já pertence a outra loja.`)
      const normalized = candidates.map(row => ({ row, spec: normalizarOferta({ codigo: row.payt_product_code, matchType: row.match_type, checkoutCode: row.checkout_code, matchValues: row.match_values }) }))
      const exact = normalized.filter(candidate => candidate.spec.matchType === spec.matchType && candidate.spec.checkoutCode === spec.checkoutCode)
      if (exact.length > 1) throw new Error(`Identidade ambígua para ${spec.codigo}; revise as referências no admin.`)
      const existing = exact[0]?.row ?? null
      if (existing && (existing.match_values ?? []).some(value => !spec.matchValues.includes(value))) throw new Error(`Aliases existentes de ${spec.codigo} devem ser preservados.`)
      // Exclude only the selected identity: all sibling rules must remain disjoint.
      validarOfertas([...normalized.filter(candidate => candidate.row.id !== existing?.id).map(candidate => candidate.spec), spec])
      return { spec, existing }
    })
    // Every existing plan for these codes must belong to this product, even when
    // the incoming alias describes a new sibling plan.
    const allExisting = [...new Map(offerRows.flat().map(row => [row.id, row])).values()]
    const allLinks = (await Promise.all(allExisting.map(offer => rows(db, 'offer_products', 'offer_id,product_id,grant_level', { offer_id: offer.id })))).flat()
    if (allLinks.some(link => link.product_id !== product?.id)) throw new Error('Oferta Payt já libera outro produto; vínculo preservado.')
    const sharedGroups = new Set(allExisting.filter(row => row.match_type && row.match_type !== 'product').map(row => row.group_id))
    if (sharedGroups.size > 1) throw new Error('Identidade compartilhada em grupos diferentes; revise no admin.')
    const links = (await Promise.all(offers.map(({ existing }) => rows(db, 'offer_products', 'offer_id,product_id,grant_level', { offer_id: existing?.id ?? '00000000-0000-0000-0000-000000000000' })))).flat()
    if (product) {
      const otherLinks = await rows(db, 'offer_products', 'offer_id,product_id,grant_level', { product_id: product.id })
      for (const link of otherLinks) if (!links.some(existing => existing.offer_id === link.offer_id && existing.product_id === link.product_id)) links.push(link)
    }
    const modules = await rows(db, 'modules', 'id,product_id,title,sort_order,is_published,required_level', { product_id: product?.id ?? '00000000-0000-0000-0000-000000000000' })
    const items = []
    for (const entry of modules.length ? modules : [{ id: '00000000-0000-0000-0000-000000000000' }]) {
      items.push(...await rows(db, 'items', 'id,module_id,title,kind,url,sort_order,is_published', { module_id: entry.id }))
    }
    if (product) {
      for (const modulo of plano.modulos) {
        const matching = modules.filter(row => row.product_id === product.id && row.title === modulo.title)
        if (matching.length > 1) throw new Error(`Módulo duplicado no banco: ${modulo.title}. Corrija antes de cadastrar.`)
        if (matching.length) for (const item of modulo.itens) {
          if (items.filter(row => row.module_id === matching[0].id && row.title === item.title).length > 1) {
            throw new Error(`Item duplicado no banco: ${item.title}. Corrija antes de cadastrar.`)
          }
        }
      }
    }
    preflightCompleteFiles(db, plano, modules, items)
    preflightPrivacyChange(db, plano, modules, items)
    for (const { spec, existing } of offers) {
      if (existing && existing.store_id !== store.id) throw new Error(`Código Payt ${spec.codigo} já pertence a outra loja.`)
      if (existing && links.some(row => row.offer_id === existing.id && row.product_id !== product?.id)) {
        throw new Error(`Oferta Payt ${spec.codigo} já libera outro produto; vínculo preservado.`)
      }
    }
    const readiness = readinessPreflight(plano, product, offers, links, modules, items)
    if (readiness.error && !allowIncomplete) throw new Error(readiness.error)
    prepared.push({ plano, store, product, complementaryProductId, contextualComplementIds, offers, modules, items, links, groupId: allExisting.find(row => row.group_id)?.group_id ?? null, ...readiness, bytes: new Map() })
  }
  for(const graph of contextualGraphs.values()){
    const parents=new Set(graph.map(row=>row.parent_product_id))
    if(graph.some(row=>parents.has(row.complement_product_id)))throw new Error('Complementos não podem formar cadeias ou ciclos.')
  }
  // Ler todo o lote antes da primeira mutação: uma falha na segunda pasta não envia a primeira.
  for (const entry of prepared) {
    for (const file of entry.plano.arquivos) {
      let bytes
      try { bytes = await readFile(file.absolutePath) } catch { throw new Error(`Falha de leitura do arquivo ${file.relativePath}. Nenhum produto foi enviado.`) }
      if (bytes.length !== file.size) throw new Error(`Arquivo ${file.relativePath} mudou de tamanho. Leia a pasta novamente.`)
      entry.bytes.set(file, bytes)
    }
  }
  return prepared
}

function publicUrl(db, file) {
  const url = db.storage.from(BUCKET).getPublicUrl(file.storagePath)?.data?.publicUrl
  if (!url) throw new Error(`Falha ao obter URL pública de ${file.relativePath}.`)
  const resolved = new URL(url)
  resolved.searchParams.set('download', file.downloadName)
  return resolved.toString()
}

function privateUrl(db, file) {
  const origin = new URL(db.supabaseUrl)
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password || origin.pathname !== '/') throw new Error('Origem Supabase inválida para arquivo privado.')
  const path = file.storagePath.split('/').map(encodeURIComponent).join('/')
  const url = new URL(`/storage/v1/object/authenticated/${PRIVATE_BUCKET}/${path}`, origin)
  return url.toString()
}

async function upload(db, entry) {
  const urls = new Map()
  // A failed/stale atomic save must never replace bytes referenced by the saved product.
  // Keep staged paths unique across attempts; only successful persistence attaches them.
  const version = entry.contextualComplementIds !== undefined || entry.plano.ficha.visibilidadeCatalogo !== undefined ? randomUUID() : null
  for (const file of entry.plano.arquivos) {
    const bucket = file.bucket ?? BUCKET
    if (![BUCKET, PRIVATE_BUCKET].includes(bucket)) throw new Error(`Bucket inválido para ${file.relativePath}.`)
    const staged = version ? { ...file, storagePath: `${entry.plano.ficha.slug}/revisions/${version}/${file.storagePath.slice(file.storagePath.indexOf('/') + 1)}` } : file
    const { error } = await db.storage.from(bucket).upload(staged.storagePath, entry.bytes.get(file), { upsert: !version, contentType: file.contentType })
    if (error) throw new Error(`Falha no upload de ${file.relativePath}. Reexecute para retomar.`)
    urls.set(file, bucket === PRIVATE_BUCKET ? privateUrl(db, staged) : publicUrl(db, staged))
  }
  return urls
}

async function content(db, productId, plano, urls, currentModules, currentItems, log) {
  for (const modulo of plano.modulos) {
    const data = { product_id: productId, title: modulo.title, sort_order: modulo.sortOrder, required_level: modulo.requiredLevel ?? 'basic', is_published: true }
    const found = currentModules.find(row => row.product_id === productId && row.title === modulo.title)
    const moduleId = found
      ? (await write(db.from('modules').update(data).eq('id', found.id), `módulo ${modulo.title}`), found.id)
      : (await write(db.from('modules').insert(data), `módulo ${modulo.title}`, true)).id
    for (const item of modulo.itens) {
      const itemUrl = item.arquivo ? urls.get(item.arquivo) : item.url
      if (!itemUrl) throw new Error(`URL ausente para o item ${item.title}.`)
      const itemData = { module_id: moduleId, title: item.title, kind: item.kind, url: itemUrl, sort_order: item.sortOrder, is_published: true }
      const existing = currentItems.find(row => row.module_id === moduleId && row.title === item.title)
      if (existing) await write(db.from('items').update(itemData).eq('id', existing.id), `item ${item.title}`)
      else await write(db.from('items').insert(itemData), `item ${item.title}`)
    }
    for (const extra of currentItems.filter(row => row.module_id === moduleId && !modulo.itens.some(item => item.title === row.title))) log(`Item extra preservado: ${extra.title}`)
  }
  for (const extra of currentModules.filter(row => row.product_id === productId && !plano.modulos.some(module => module.title === row.title))) {
    log(`Módulo extra preservado: ${extra.title}`)
    for (const child of currentItems.filter(row => row.module_id === extra.id)) log(`Item extra preservado em ${extra.title}: ${child.title}`)
  }
}

export async function executarPlanos(db, planos, { log = console.log } = {}) {
  const entries = await preflight(db, planos)
  const results = []
  for (const entry of entries) {
    const { plano, store, product, offers } = entry
    log(`Organização: ${entry.mode}${entry.preservedMode ? ' (modo salvo preservado)' : ''}; materiais utilizáveis: Básico ${entry.readiness.itemCounts.basic}, Completo ${entry.readiness.itemCounts.complete}.`)
    for (const warning of entry.warnings) log(warning)
    const urls = await upload(db, entry)
    const { ficha } = plano
    const data = {
      store_id: store.id, slug: ficha.slug, title: ficha.nome, description: ficha.descricao,
      track: ficha.trilha, checkout_url: ficha.checkout, upgrade_checkout_url: ficha.checkoutUpgrade ?? null, role: ficha.tag, content_mode: entry.mode,
      is_featured: ficha.destaque, sort_order: ficha.ordem, is_published: true,
      cover_url: plano.imagens.capa ? urls.get(plano.imagens.capa) : null,
      banner_url: plano.imagens.banner ? urls.get(plano.imagens.banner) : null,
      ...(entry.complementaryProductId !== undefined ? { complementary_product_id: entry.complementaryProductId } : {}),
      ...(ficha.visibilidadeCatalogo!==undefined?{catalog_visibility:ficha.visibilidadeCatalogo}:{}),
    }
    let productId
    if(entry.contextualComplementIds!==undefined || ficha.visibilidadeCatalogo!==undefined){
      const patch={...data};delete patch.store_id
      if(product && !plano.imagens.capa)delete patch.cover_url
      if(product && !plano.imagens.banner)delete patch.banner_url
      const {data:saved,error}=await db.rpc('save_contextual_product',{
        p_store_id:store.id,p_product_id:product?.id ?? null,p_expected_revision:product?product.editorial_revision:null,
        p_patch:patch,p_complement_ids:entry.contextualComplementIds ?? null,
      })
      if(error || !saved?.[0]?.id)throw new Error(`Falha ao salvar produto e complementos. ${error?.code==='40001'?'Recarregue o cadastro.':error?.message ?? 'Confira o cadastro e tente novamente.'}`)
      productId=saved[0].id
    }else{
      productId=product
        ? (await write(db.from('products').update(data).eq('id', product.id), `produto ${ficha.nome}`), product.id)
        : (await write(db.from('products').insert(data), `produto ${ficha.nome}`, true)).id
    }
    log(`Produto ${product ? 'atualizado' : 'criado'}: ${ficha.nome}`)
    await content(db, productId, plano, urls, entry.modules, entry.items, log)
    let groupId = entry.groupId
    if (!groupId && (offers.length > 1 || offers.some(({ spec }) => spec.matchType !== 'product'))) {
      groupId = (await write(db.from('offer_groups').insert({ store_id: store.id, name: ficha.nome }), `grupo ${ficha.nome}`, true)).id
    }
    const offerIds = []
    for (const { spec, existing } of offers) {
      const identity = { match_type: spec.matchType, checkout_code: spec.checkoutCode, match_values: spec.matchValues }
      const offerId = existing
        ? (await write(db.from('offers').update({ name: spec.nome, ...identity }).eq('id', existing.id), `oferta ${spec.codigo}`), existing.id)
        : (await write(db.from('offers').insert({ store_id: store.id, name: spec.nome, payt_product_code: spec.codigo, ...identity, ...(groupId ? { group_id: groupId } : {}) }), `oferta ${spec.codigo}`, true)).id
      const link = entry.links.find(row => row.offer_id === offerId && row.product_id === productId)
      if (link) await write(db.from('offer_products').update({ grant_level: spec.nivel }).eq('offer_id', offerId).eq('product_id', productId), `vínculo da oferta ${spec.codigo}`)
      else await write(db.from('offer_products').insert({ offer_id: offerId, product_id: productId, grant_level: spec.nivel }), `vínculo da oferta ${spec.codigo}`)
      log(`Oferta Payt ${spec.codigo} (${spec.nivel}) vinculada; link: /${ficha.loja}/produto/${ficha.slug}`)
      offerIds.push(offerId)
    }
    results.push({ productId, offerId: offerIds[0], offerIds, status: product ? 'atualizado' : 'criado' })
  }
  return results
}

export async function simularPlanos(db, planos) {
  const entries = await preflight(db, planos, { allowIncomplete: true })
  return entries.map(({ plano, mode, readiness, preservedMode, warnings, error }) => ({
    slug: plano.ficha.slug, mode, preservedMode, ...readiness, warnings, error,
  }))
}
