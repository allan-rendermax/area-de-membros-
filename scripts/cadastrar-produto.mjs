import { readFile, readdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseEnv } from 'node:util'
import { lerPastaProduto } from './lib/cadastro-pasta.mjs'
import { avaliarPlanoLocal, executarPlanos, validarLote } from './lib/cadastro-executor.mjs'
import { otimizarPdfsDosPlanos } from './lib/otimizar-pdf.mjs'

function usage() { return 'Uso: node scripts/cadastrar-produto.mjs "<pasta>" [--todos] [--simular] [--sem-otimizar]' }

function options(args) {
  const flags = new Set()
  let folder = null
  for (const arg of args) {
    if (arg === '--todos' || arg === '--simular' || arg === '--sem-otimizar') {
      if (flags.has(arg)) throw new Error(`Flag repetida: ${arg}. ${usage()}`)
      flags.add(arg)
    } else if (arg.startsWith('-')) throw new Error(`Flag desconhecida: ${arg}. ${usage()}`)
    else if (folder) throw new Error(`Informe uma única pasta. ${usage()}`)
    else folder = arg
  }
  if (!folder) throw new Error(usage())
  return { folder: resolve(folder), todos: flags.has('--todos'), simular: flags.has('--simular'), otimizar: !flags.has('--sem-otimizar') }
}

async function env() {
  let local = {}
  try { local = parseEnv(await readFile(resolve('.env.local'), 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw new Error('Falha ao ler .env.local.') }
  return { ...local, ...process.env }
}

const destino = file => file.bucket === 'arquivos-restritos' ? 'privado' : 'público'

function printPlan(plano) {
  const { ficha } = plano
  console.log(`  Complementos: ${ficha.complementos===undefined?'preservar':ficha.complementos.length?ficha.complementos.join(', '):'limpar lista contextual'}; visibilidade: ${ficha.visibilidadeCatalogo ?? 'preservar'}.`)
  console.log(`${ficha.nome} — ${ficha.loja}/${ficha.slug} (${ficha.tag})`)
  const readiness = avaliarPlanoLocal(plano)
  if (!ficha.organizacao || ficha.organizacao === 'auto') {
    console.log(`  Organização para produto novo: ${readiness.mode}; reimportação preserva o modo salvo.`)
  } else console.log(`  Organização: ${readiness.mode}`)
  console.log(`  Materiais utilizáveis na pasta: Básico ${readiness.itemCounts.basic}, Completo ${readiness.itemCounts.complete} (avaliação local como produto novo).`)
  for (const level of readiness.emptyLevels) console.log(`  Atenção: ${level === 'basic' ? 'Básico' : 'Completo'} sem material utilizável para o nível vendido. O preflight real confere também conteúdo e ofertas já salvos antes de publicar.`)
  const ofertas = plano.ofertas ?? [{ codigo: ficha.id, nivel: 'complete', nome: ficha.nome }]
  for (const oferta of ofertas) {
    console.log(`  Payt: ${oferta.codigo} (${oferta.nivel}, ${oferta.nome}); link: /${ficha.loja}/produto/${ficha.slug}`)
    if (oferta.checkoutCode) console.log(`    Referência checkout: ${oferta.checkoutCode}`)
    if (oferta.matchValues?.length) console.log(`    Aliases (${oferta.matchType}): ${oferta.matchValues.join(', ')}`)
  }
  if (ficha.checkoutUpgrade) console.log(`  Checkout upgrade: ${ficha.checkoutUpgrade}`)
  for (const modulo of plano.modulos) {
    console.log(`  Módulo ${modulo.sortOrder}: ${modulo.title} (${modulo.requiredLevel ?? 'basic'})`)
    for (const item of modulo.itens) console.log(`    ${item.sortOrder}. ${item.title} — ${item.arquivo ? `${item.arquivo.size} B (${destino(item.arquivo)})` : item.url}`)
  }
  for (const image of Object.values(plano.imagens).filter(Boolean)) console.log(`  Imagem: ${image.relativePath} — ${image.size} B (${destino(image)})`)
  console.log(`  Arquivos: ${plano.arquivos.length}; total: ${plano.arquivos.reduce((sum, file) => sum + file.size, 0)} B`)
}

async function listarPasta(folder, options) {
  try { return await readdir(folder, options) }
  catch (cause) { throw new Error(`Não foi possível listar a pasta ${folder}.`, { cause }) }
}

export async function main(args = process.argv.slice(2)) {
  const opts = options(args)
  const config = await env()
  let folders = [opts.folder]
  if (opts.todos) {
    const entries = await listarPasta(opts.folder, { withFileTypes: true })
    folders = []
    for (const entry of entries) {
      if (!entry.isDirectory()) { console.log(`Ignorada: ${entry.name}`); continue }
      const folder = join(opts.folder, entry.name)
      const contents = await listarPasta(folder)
      if (contents.includes('produto.txt')) folders.push(folder)
      else console.log(`Ignorada: ${entry.name} (sem produto.txt)`)
    }
    if (!folders.length) throw new Error('Nenhuma pasta com produto.txt encontrada.')
  }
  const planos = []
  for (const folder of folders) planos.push(await lerPastaProduto(folder, { defaultStoreSlug: config.DEFAULT_STORE_SLUG }))
  validarLote(planos)
  // PDFs de entregaveis saem otimizados (150 dpi, JPEG 60). A pasta do produto não muda.
  if (opts.otimizar) await otimizarPdfsDosPlanos(planos)
  else console.log('Otimização de PDF desligada (--sem-otimizar): vão os arquivos originais.')
  for (const plano of planos) printPlan(plano)
  const totals = `${planos.length} produto(s), ${planos.reduce((sum, plano) => sum + plano.modulos.length, 0)} módulo(s), ${planos.reduce((sum, plano) => sum + plano.modulos.reduce((count, item) => count + item.itens.length, 0), 0)} item(ns)`
  if (opts.simular) { console.log(`Simulação concluída: ${totals}.`); return }
  const url = config.SUPABASE_URL || config.NEXT_PUBLIC_SUPABASE_URL
  const key = config.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Configure SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL) e SUPABASE_SECRET_KEY em .env.local.')
  const { createClient } = await import('@supabase/supabase-js')
  const db = createClient(url, key, { auth: { persistSession: false } })
  await executarPlanos(db, planos)
  console.log(`Cadastro concluído: ${totals}.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error instanceof Error ? error.message : 'Falha desconhecida no cadastro.'); process.exitCode = 1 })
}
