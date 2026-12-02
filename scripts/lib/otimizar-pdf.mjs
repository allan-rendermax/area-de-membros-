// Otimiza os PDFs de entregaveis antes do envio (receita do iLovePDF: 150 dpi, JPEG 60).
// A pasta do produto não muda: o PDF otimizado fica num cache fora dela, e o plano passa a
// apontar para ele. O original continua sendo a matriz.
import { createHash } from 'node:crypto'
import { open, readFile, stat, mkdir, writeFile, rename, rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'

export const RECEITA = 'v1-150dpi-q60'
const GANHO_MINIMO = 0.97 // usa o otimizado só se ficar pelo menos 3% menor
const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'otimizar-pdf.py')

export class PythonIndisponivel extends Error {}

async function ehPdf(path) {
  const handle = await open(path, 'r')
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(5), 0, 5, 0)
    return bytesRead === 5 && buffer.toString('latin1') === '%PDF-'
  } finally { await handle.close() }
}

export function executarPython({ python = process.env.PYTHON || 'python' } = {}) {
  return (entrada, saida) => new Promise((resolve, reject) => {
    let out = ''
    let child
    try { child = spawn(python, [SCRIPT, entrada, saida], { stdio: ['ignore', 'pipe', 'pipe'] }) }
    catch (cause) { reject(new PythonIndisponivel(`Python não encontrado (${python}).`, { cause })); return }
    child.stdout.on('data', chunk => { out += chunk })
    child.stderr.on('data', () => {})
    child.on('error', cause => reject(new PythonIndisponivel(`Python não encontrado (${python}).`, { cause })))
    child.on('close', code => {
      let json = {}
      try { json = JSON.parse(out.trim().split('\n').at(-1) || '{}') } catch { /* saída sem JSON */ }
      if (code === 0) resolve(json)
      else if (code === 3 || code === 9009) reject(new PythonIndisponivel(json.erro || `Python indisponível (${python}).`))
      else reject(new Error(json.erro || `o otimizador terminou com código ${code}`))
    })
  })
}

const mb = bytes => `${(bytes / 1e6).toFixed(1).replace('.', ',')} MB`

/**
 * Troca, em cada plano, os PDFs de entregaveis pela versão otimizada.
 * Muda file.absolutePath e file.size no próprio objeto (os itens apontam para ele).
 */
export async function otimizarPdfsDosPlanos(planos, {
  cacheDir = process.env.OTIMIZACAO_PDF_CACHE || join(homedir(), '.cache', 'nexus-otimizacao-pdf'),
  executar = executarPython(),
  log = console.log,
} = {}) {
  const resumo = { otimizados: 0, mantidos: 0, falhas: 0, antes: 0, depois: 0 }
  await mkdir(cacheDir, { recursive: true })
  for (const plano of planos) {
    for (const file of plano.arquivos) {
      if (!file.relativePath.startsWith('entregaveis/') || !/\.pdf$/i.test(file.relativePath)) continue
      if (!(await ehPdf(file.absolutePath))) continue
      const bytes = await readFile(file.absolutePath)
      const sha = createHash('sha256').update(bytes).digest('hex')
      const base = join(cacheDir, `${sha}-${RECEITA}`)
      const pdf = `${base}.pdf`
      const meta = `${base}.json`
      let info = null
      try { info = JSON.parse(await readFile(meta, 'utf8')) } catch { /* sem cache */ }
      if (!info) {
        const temp = `${base}.${process.pid}.tmp.pdf`
        try {
          const r = await executar(file.absolutePath, temp)
          const depois = (await stat(temp)).size
          if (depois <= bytes.length * GANHO_MINIMO) {
            await rename(temp, pdf)
            info = { usar: 'otimizado', antes: bytes.length, depois, paginas: r.paginas ?? null }
          } else {
            await rm(temp, { force: true })
            info = { usar: 'original', antes: bytes.length, depois: bytes.length }
          }
          await writeFile(meta, JSON.stringify(info))
        } catch (error) {
          await rm(temp, { force: true })
          if (error instanceof PythonIndisponivel) {
            throw new Error(`${error.message} Instale com "pip install pymupdf pikepdf pillow" ou rode com --sem-otimizar. Nada foi enviado.`)
          }
          resumo.falhas++
          log(`  PDF não otimizado (vai o original): ${file.relativePath} — ${error.message}`)
          continue
        }
      }
      if (info.usar === 'otimizado') {
        const size = (await stat(pdf).catch(() => null))?.size
        if (size !== info.depois) { // cache incompleto: refaz na próxima vez
          await rm(meta, { force: true })
          resumo.falhas++
          log(`  Cache do PDF otimizado sumiu; vai o original desta vez: ${file.relativePath}`)
          continue
        }
        file.absolutePath = pdf
        file.size = size
        resumo.otimizados++
        resumo.antes += info.antes
        resumo.depois += size
        log(`  PDF otimizado: ${file.relativePath} — ${mb(info.antes)} -> ${mb(size)}`)
      } else {
        resumo.mantidos++
        log(`  PDF já estava leve (vai o original): ${file.relativePath}`)
      }
    }
  }
  if (resumo.otimizados || resumo.mantidos || resumo.falhas) {
    const ganho = resumo.otimizados ? `, ${mb(resumo.antes)} -> ${mb(resumo.depois)}` : ''
    log(`Otimização de PDF: ${resumo.otimizados} otimizado(s)${ganho}; ${resumo.mantidos} já leve(s); ${resumo.falhas} sem otimizar.`)
  }
  return resumo
}
