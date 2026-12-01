'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import type { NicheOption } from '@/lib/membros/niche-preview'
import type { PreviewContext } from '@/lib/membros/preview-context'

export function PreviewControls({ preview, simulationHref, contextual = false, complementScenario, nicheOptions = [], niche }: { preview: PreviewContext; simulationHref?: string; contextual?: boolean; complementScenario?: string; nicheOptions?: NicheOption[]; niche?: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return <div className="flex flex-wrap items-center gap-2">
    <span className="font-semibold">Visualizar como</span>
    <select aria-label="Modo de visualização" disabled={pending} value={preview === true ? 'editorial' : String(preview)} className="min-h-11 rounded border border-borda bg-fundo px-3 text-texto" onChange={(event) => {
      const mode = event.target.value
      const query = new URLSearchParams(window.location.search)
      query.set('previa', '1')
      query.delete('comprar')
      query.delete('bloqueado')
      if (mode === 'editorial') query.delete('simular')
      else query.set('simular', mode)
      if (niche) query.set('nicho', niche)
      const destination = mode !== 'editorial' && simulationHref ? simulationHref : window.location.pathname
      startTransition(() => router.replace(`${destination}?${query}${window.location.hash}`))
    }}>
      <option value="editorial">Prévia editorial (inclui rascunhos)</option>
      <option value="basic">Simulação: Básico</option>
      <option value="complete">Simulação: Completo</option>
      <option value="locked">Simulação: sem compra</option>
    </select>
    {contextual && <label className="flex items-center gap-2">Complementos<select aria-label="Simular compra de complementos" disabled={pending} value={complementScenario ?? (preview===true || preview==='editorial'?'all':'none')} className="min-h-11 rounded border border-borda bg-fundo px-3 text-texto" onChange={event=>{
      const query=new URLSearchParams(window.location.search);query.set('previa','1');query.set('complementos',event.target.value);query.delete('comprar');query.delete('complemento');if(niche)query.set('nicho',niche)
      startTransition(()=>router.replace(`${window.location.pathname}?${query}`))
    }}><option value="none">Nenhum adquirido</option><option value="one">Um por produto</option><option value="all">Todos adquiridos</option><option value="solo">Somente avulsos</option></select></label>}
    {nicheOptions.length > 1 && <label className="flex items-center gap-2">Nicho<select aria-label="Simular nicho ou compra" disabled={pending} value={niche} className="min-h-11 w-56 rounded border border-borda bg-fundo px-3 text-texto" onChange={(event) => {
      const query = new URLSearchParams(window.location.search)
      query.set('previa', '1')
      query.delete('comprar')
      query.delete('complemento')
      query.set('nicho', event.target.value)
      startTransition(() => router.replace(`${window.location.pathname}?${query}`))
    }}>{nicheOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
    <span role="status">{pending ? 'Atualizando…' : 'Nenhum progresso é registrado'}</span>
  </div>
}
