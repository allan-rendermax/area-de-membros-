/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lerFicha, montarPlano } from '../../scripts/lib/cadastro-plano.mjs'
import { executarPlanos, validarLote } from '../../scripts/lib/cadastro-executor.mjs'
import { main } from '../../scripts/cadastrar-produto.mjs'

type Row = Record<string, any>

const PRIVATE = 'https://supabase.example/storage/v1/object/authenticated/arquivos-restritos/kit/'
const PUBLIC = 'https://supabase.example/storage/v1/object/public/arquivos/kit/'

class FakeDb {
  supabaseUrl = 'https://supabase.example'
  rows: Record<string, Row[]> = {
    stores: [{ id: 'store-1', slug: 'loja' }, { id: 'store-2', slug: 'materiais' }],
    products: [], product_complements: [], offers: [], offer_groups: [], offer_products: [], modules: [], items: [],
  }
  uploads: { bucket: string; path: string }[] = []
  writes = 0
  from(table: string) {
    const filters: [string, unknown][] = []
    let operation: 'select' | 'insert' | 'update' = 'select'
    let values: Row = {}
    let page: [number, number] = [0, 999]
    const run = (one: boolean) => {
      const matches = this.rows[table].filter((row) => filters.every(([field, value]) => row[field] === value))
      if (operation === 'select') return { data: one ? matches[0] ?? null : matches.slice(page[0], page[1] + 1), error: null }
      this.writes++
      if (operation === 'insert') {
        const row = { ...values, id: values.id ?? `${table}-${this.rows[table].length + 1}` }
        this.rows[table].push(row)
        return { data: one ? row : null, error: null }
      }
      for (const row of matches) Object.assign(row, values)
      return { data: one ? matches[0] : null, error: null }
    }
    const query: any = {
      select: () => query,
      eq: (field: string, value: unknown) => { filters.push([field, value]); return query },
      order: () => query,
      range: (start: number, end: number) => { page = [start, end]; return query },
      insert: (value: Row) => { operation = 'insert'; values = value; return query },
      update: (value: Row) => { operation = 'update'; values = value; return query },
      single: () => run(true),
      maybeSingle: () => run(true),
      then: (resolve: (value: any) => void, reject?: (reason: any) => void) => Promise.resolve(run(false)).then(resolve, reject),
    }
    return query
  }
  storage = {
    from: (bucket: string) => ({
      upload: async (path: string) => { this.writes++; this.uploads.push({ bucket, path }); return { error: null } },
      getPublicUrl: (path: string) => ({ data: { publicUrl: `https://supabase.example/storage/v1/object/public/${bucket}/${path}` } }),
    }),
  }
}

const dirs: string[] = []
afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

async function tempDir() {
  const dir = await mkdtemp(join(tmpdir(), 'cadastro-privado-'))
  dirs.push(dir)
  return dir
}

const ficha = (extra = '', loja = 'loja') => `nome: Kit\nid: PAYT1\ntag: front\nloja: ${loja}\nslug: kit\norganizacao: sections\n${extra}`

async function plano(extra: string, { loja = 'loja', path = 'entregaveis/Guia.pdf', linksTexto = '' } = {}) {
  const dir = await tempDir()
  const guide = join(dir, 'Guia.pdf')
  const cover = join(dir, 'capa.webp')
  await writeFile(guide, 'pdf')
  await writeFile(cover, 'img')
  return montarPlano({
    ficha: lerFicha(ficha(extra, loja)),
    arquivos: [
      { relativePath: path, absolutePath: guide, size: 3 },
      { relativePath: 'capa.webp', absolutePath: cover, size: 3 },
    ],
    linksTexto,
  })
}

function saved(db: FakeDb, url: string, kind = 'arquivo') {
  db.rows.products.push({ id: 'product-1', store_id: 'store-1', slug: 'kit', content_mode: 'sections', is_published: true })
  db.rows.modules.push({ id: 'module-1', product_id: 'product-1', title: 'Material', required_level: 'basic', is_published: true })
  db.rows.items.push({ id: 'item-1', module_id: 'module-1', title: 'Guia', kind, url, is_published: true })
}

describe('ficha com arquivos privados', () => {
  it('lê o campo e omite a chave quando ele não existe', () => {
    expect(lerFicha(ficha('arquivos: privados')).arquivosPrivados).toBe(true)
    expect(lerFicha(ficha())).not.toHaveProperty('arquivosPrivados')
  })

  it.each(['publicos', 'Privados', ''])('recusa o valor desconhecido "%s"', (value) => {
    expect(() => lerFicha(ficha(`arquivos: ${value}`))).toThrow(/arquivos deve ser privados/)
  })

  it('exige o campo na loja materiais, inclusive quando ela vem da configuração', () => {
    expect(() => lerFicha(ficha('', 'materiais'))).toThrow(/materiais exige arquivos: privados/)
    expect(() => lerFicha('nome: Kit\nid: P\ntag: front', { defaultStoreSlug: 'materiais' })).toThrow(/materiais exige arquivos: privados/)
    expect(lerFicha(ficha('arquivos: privados', 'materiais')).arquivosPrivados).toBe(true)
  })

  it('exige o campo na loja materiais também em fichas com planos', () => {
    const levels = 'nome: Kit\nid_basico: B\nid_completo: C\ncheckout_upgrade: https://payt.site/upgrade\ntag: front\nloja: materiais'
    expect(() => lerFicha(levels)).toThrow(/materiais exige arquivos: privados/)
    expect(lerFicha(`${levels}\narquivos: privados`)).toMatchObject({ arquivosPrivados: true, modoNiveis: true })
  })
})

describe('destino dos arquivos', () => {
  const buckets = (value: { arquivos: { relativePath: string; bucket: string }[] }) =>
    Object.fromEntries(value.arquivos.map((file) => [file.relativePath, file.bucket]))

  it('manda os entregáveis para o bucket privado e mantém a capa pública', async () => {
    expect(buckets(await plano('arquivos: privados'))).toEqual({
      'entregaveis/Guia.pdf': 'arquivos-restritos', 'capa.webp': 'arquivos',
    })
  })

  it('mantém o destino atual sem o campo', async () => {
    expect(buckets(await plano(''))).toEqual({ 'entregaveis/Guia.pdf': 'arquivos', 'capa.webp': 'arquivos' })
  })

  it('recusa entregável público num plano marcado como privado', async () => {
    const value = await plano('arquivos: privados')
    value.arquivos[0].bucket = 'arquivos'
    expect(() => validarLote([value])).toThrow(/deve usar bucket privado/)
  })

  it('recusa entregável público na loja materiais mesmo sem a marca no plano', async () => {
    const value = await plano('arquivos: privados', { loja: 'materiais' })
    delete value.ficha.arquivosPrivados
    value.arquivos[0].bucket = 'arquivos'
    expect(() => validarLote([value])).toThrow(/deve usar bucket privado/)
  })

  it('mostra o destino de cada arquivo na simulação', async () => {
    const dir = await tempDir()
    await mkdir(join(dir, 'entregaveis'))
    await writeFile(join(dir, 'produto.txt'), ficha('arquivos: privados', 'materiais'))
    await writeFile(join(dir, 'capa.webp'), 'img')
    await writeFile(join(dir, 'entregaveis', 'Guia.pdf'), 'pdf')
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line) => { lines.push(String(line)) })
    await main([dir, '--simular'])
    expect(lines).toContain('    1. Guia — 3 B (privado)')
    expect(lines).toContain('  Imagem: capa.webp — 3 B (público)')
  })
})

describe('troca entre privado e público', () => {
  async function expectRefused(db: FakeDb, value: unknown, message: RegExp) {
    await expect(executarPlanos(db, [value], { log: () => {} })).rejects.toThrow(message)
    expect(db.writes).toBe(0)
    expect(db.uploads).toEqual([])
  }

  it.each([
    ['o mesmo item', 'entregaveis/Guia.pdf'],
    ['um item renomeado', 'entregaveis/Guia novo.pdf'],
    ['um módulo renomeado', 'entregaveis/01 Outro módulo/Guia.pdf'],
  ])('recusa privado para público com %s, antes de qualquer envio', async (_case, path) => {
    const db = new FakeDb()
    saved(db, `${PRIVATE}Guia.pdf`)
    await expectRefused(db, await plano('', { path }), /privado.*público/i)
  })

  function mixed(db: FakeDb, extraModule = 'module-1') {
    saved(db, `${PUBLIC}Guia.pdf?download=Guia.pdf`)
    if (extraModule !== 'module-1') db.rows.modules.push({ id: extraModule, product_id: 'product-1', title: 'Extras', required_level: 'basic', is_published: true })
    db.rows.items.push({ id: 'item-2', module_id: extraModule, title: 'Extra do admin', kind: 'arquivo', url: `${PRIVATE}Extra.pdf`, is_published: true })
  }

  it('recadastra um produto misto sem tocar no extra privado enviado pelo admin', async () => {
    const db = new FakeDb()
    mixed(db)
    await executarPlanos(db, [await plano('')], { log: () => {} })
    expect(db.uploads[0].bucket).toBe('arquivos')
    expect(db.rows.items.find((item) => item.id === 'item-2')?.url).toBe(`${PRIVATE}Extra.pdf`)
  })

  it('recusa, num produto misto, o envio público que trocaria um arquivo privado', async () => {
    const db = new FakeDb()
    mixed(db)
    await expectRefused(db, await plano('', { path: 'entregaveis/Extra do admin.pdf' }), /privado.*público/i)
  })

  it('não confunde arquivos de mesmo título em módulos diferentes de um produto misto', async () => {
    const db = new FakeDb()
    mixed(db, 'module-2')
    await executarPlanos(db, [await plano('', { path: 'entregaveis/Extra do admin.pdf' })], { log: () => {} })
    expect(db.rows.items.find((item) => item.id === 'item-2')?.url).toBe(`${PRIVATE}Extra.pdf`)
  })

  it('explica que a cópia pública precisa ser apagada do Storage antes do item', async () => {
    const db = new FakeDb()
    saved(db, `${PUBLIC}Guia.pdf`)
    await expectRefused(db, await plano('arquivos: privados'), /apague o arquivo no Storage.*antes de excluir o item/i)
  })

  it.each(['loja', 'materiais'])('recusa link para o bucket público próprio numa ficha privada da loja %s', async (loja) => {
    const linksTexto = `Cópia pública | ${PUBLIC}Guia.pdf?download=Guia.pdf`
    await expectRefused(new FakeDb(), await plano('arquivos: privados', { loja, linksTexto }), /link.*público/i)
  })

  it('aceita link externo numa ficha privada e link público próprio numa ficha comum', async () => {
    const privateDb = new FakeDb()
    await executarPlanos(privateDb, [await plano('arquivos: privados', { linksTexto: 'Apoio | https://example.com/apoio' })], { log: () => {} })
    expect(privateDb.rows.items.some((item) => item.url === 'https://example.com/apoio')).toBe(true)
    const publicDb = new FakeDb()
    await executarPlanos(publicDb, [await plano('', { linksTexto: `Cópia | ${PUBLIC}Guia.pdf` })], { log: () => {} })
    expect(publicDb.rows.items.some((item) => item.url === `${PUBLIC}Guia.pdf`)).toBe(true)
  })

  it('recusa o lote inteiro antes do primeiro envio quando só o segundo produto tem problema', async () => {
    const db = new FakeDb()
    saved(db, `${PRIVATE}Guia.pdf`)
    const first = await plano('')
    Object.assign(first.ficha, { slug: 'primeiro', id: 'PAYT0' })
    await expect(executarPlanos(db, [first, await plano('')], { log: () => {} })).rejects.toThrow(/privado.*público/i)
    expect(db.writes).toBe(0)
  })

  it('reconhece um caminho privado codificado na URL', async () => {
    const db = new FakeDb()
    saved(db, 'https://supabase.example/storage/v1/object/authenticated/arquivos%2Drestritos/kit/Guia.pdf')
    await expectRefused(db, await plano(''), /privado.*público/i)
  })

  it('recusa público para privado quando a ficha pede arquivos privados', async () => {
    const db = new FakeDb()
    saved(db, `${PUBLIC}Guia.pdf?download=Guia.pdf`)
    await expectRefused(db, await plano('arquivos: privados', { path: 'entregaveis/Guia novo.pdf' }), /público.*privado/i)
  })

  it('permite recadastrar como privado um produto já privado', async () => {
    const db = new FakeDb()
    saved(db, `${PRIVATE}Guia.pdf`)
    await executarPlanos(db, [await plano('arquivos: privados')], { log: () => {} })
    expect(db.uploads.map((upload) => upload.bucket)).toEqual(['arquivos-restritos', 'arquivos'])
    expect(db.rows.items[0].url).toContain('/object/authenticated/arquivos-restritos/')
  })

  it('não trata link externo como arquivo próprio', async () => {
    const external = `https://outro.example/storage/v1/object/authenticated/arquivos-restritos/kit/Guia.pdf`
    const publicFile = new FakeDb()
    saved(publicFile, external, 'link')
    await executarPlanos(publicFile, [await plano('')], { log: () => {} })
    expect(publicFile.uploads[0].bucket).toBe('arquivos')

    const privateFile = new FakeDb()
    saved(privateFile, 'https://aviacao-acesso.vercel.app/arquivos/kit.pdf', 'link')
    await executarPlanos(privateFile, [await plano('arquivos: privados')], { log: () => {} })
    expect(privateFile.uploads[0].bucket).toBe('arquivos-restritos')
  })
})
