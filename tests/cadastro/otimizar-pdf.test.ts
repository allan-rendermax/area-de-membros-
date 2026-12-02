/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lerPastaProduto } from '../../scripts/lib/cadastro-pasta.mjs'
import { otimizarPdfsDosPlanos, PythonIndisponivel } from '../../scripts/lib/otimizar-pdf.mjs'

const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true }))) })
async function temp(prefix: string) { const dir = await mkdtemp(join(tmpdir(), prefix)); dirs.push(dir); return dir }

const PDF = '%PDF-1.5\n' + 'x'.repeat(991) // 1000 bytes

async function pasta() {
  const dir = await temp('otimizar-pasta-')
  await writeFile(join(dir, 'produto.txt'), 'nome: Kit\nid: P1\ntag: front\nloja: materiais\norganizacao: sections\narquivos: privados\n')
  await writeFile(join(dir, 'capa.png'), 'img')
  await mkdir(join(dir, 'entregaveis'))
  await writeFile(join(dir, 'entregaveis', '01 Guia.pdf'), PDF)
  await writeFile(join(dir, 'entregaveis', '02 Planilha.txt'), 'abc')
  return dir
}

function fakeExecutar(bytes: number, calls: string[] = []) {
  return vi.fn(async (entrada: string, saida: string) => {
    calls.push(entrada)
    await writeFile(saida, '%PDF-1.5\n' + 'y'.repeat(bytes - 9))
    return { paginas: 1 }
  })
}

describe('otimização de PDF no cadastro', () => {
  it('troca o PDF de entregaveis pelo otimizado e não mexe na pasta do produto', async () => {
    const dir = await pasta()
    const cacheDir = await temp('otimizar-cache-')
    const plano: any = await lerPastaProduto(dir)
    const executar = fakeExecutar(400)
    const resumo = await otimizarPdfsDosPlanos([plano], { cacheDir, executar, log: () => {} })
    const guia = plano.arquivos.find((f: { relativePath: string }) => f.relativePath === 'entregaveis/01 Guia.pdf')
    expect(resumo).toMatchObject({ otimizados: 1, mantidos: 0, falhas: 0 })
    expect(guia.size).toBe(400)
    expect(guia.absolutePath.startsWith(cacheDir)).toBe(true)
    expect(plano.modulos[0].itens[0].arquivo).toBe(guia)
    expect(plano.modulos[0].itens[0].arquivo.size).toBe(400)
    expect(plano.imagens.capa.size).toBe(3)
    expect(plano.arquivos.find((f: { relativePath: string }) => f.relativePath.endsWith('.txt')).size).toBe(3)
    expect(await readFile(join(dir, 'entregaveis', '01 Guia.pdf'), 'utf8')).toBe(PDF)
    expect(executar).toHaveBeenCalledTimes(1)
  })

  it('reaproveita o cache na segunda vez', async () => {
    const dir = await pasta()
    const cacheDir = await temp('otimizar-cache-')
    await otimizarPdfsDosPlanos([await lerPastaProduto(dir)], { cacheDir, executar: fakeExecutar(400), log: () => {} })
    const executar = fakeExecutar(400)
    const plano: any = await lerPastaProduto(dir)
    await otimizarPdfsDosPlanos([plano], { cacheDir, executar, log: () => {} })
    expect(executar).not.toHaveBeenCalled()
    expect(plano.arquivos.find((f: { relativePath: string }) => f.relativePath.endsWith('.pdf')).size).toBe(400)
  })

  it('mantém o original quando o ganho é pequeno', async () => {
    const dir = await pasta()
    const plano: any = await lerPastaProduto(dir)
    const resumo = await otimizarPdfsDosPlanos([plano], { cacheDir: await temp('otimizar-cache-'), executar: fakeExecutar(990), log: () => {} })
    const guia = plano.arquivos.find((f: { relativePath: string }) => f.relativePath.endsWith('.pdf'))
    expect(resumo).toMatchObject({ otimizados: 0, mantidos: 1 })
    expect(guia.size).toBe(1000)
    expect(guia.absolutePath).toBe(join(dir, 'entregaveis', '01 Guia.pdf'))
  })

  it('envia o original e avisa quando um PDF falha', async () => {
    const dir = await pasta()
    const plano: any = await lerPastaProduto(dir)
    const lines: string[] = []
    const executar = vi.fn(async () => { throw new Error('PDF corrompido') })
    const resumo = await otimizarPdfsDosPlanos([plano], { cacheDir: await temp('otimizar-cache-'), executar, log: line => lines.push(line) })
    expect(resumo.falhas).toBe(1)
    expect(plano.arquivos.find((f: { relativePath: string }) => f.relativePath.endsWith('.pdf')).size).toBe(1000)
    expect(lines.join('\n')).toMatch(/não otimizado.*PDF corrompido/)
  })

  it('para tudo quando falta o Python, sugerindo --sem-otimizar', async () => {
    const dir = await pasta()
    const executar = vi.fn(async () => { throw new PythonIndisponivel('Python não encontrado (python).') })
    await expect(otimizarPdfsDosPlanos([await lerPastaProduto(dir)], { cacheDir: await temp('otimizar-cache-'), executar, log: () => {} }))
      .rejects.toThrow(/--sem-otimizar.*Nada foi enviado/)
  })

  it('ignora arquivo .pdf que não é PDF de verdade', async () => {
    const dir = await pasta()
    await writeFile(join(dir, 'entregaveis', '01 Guia.pdf'), 'pdf')
    const executar = fakeExecutar(1)
    await otimizarPdfsDosPlanos([await lerPastaProduto(dir)], { cacheDir: await temp('otimizar-cache-'), executar, log: () => {} })
    expect(executar).not.toHaveBeenCalled()
  })
})
