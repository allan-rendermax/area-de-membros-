'use client'

import { useEffect, useRef, useState } from 'react'
import { SEARCH_MIN_FILES, matchesFile, type MiniFile } from '@/lib/membros/mini-library'
import { MiniFileRow } from './mini-file-row'
import { MiniFilter } from './mini-filter'
import { MiniIcon } from './mini-icons'

const ALL = 'Tudo'

export function MiniAcervo({ files }: { files: MiniFile[] }) {
  const [query, setQuery] = useState('')
  const [track, setTrack] = useState(ALL)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (window.location.hash === '#buscar') input.current?.focus() }, [])
  const tracks = [...new Set(files.map((file) => file.track).filter(Boolean))]
  const shown = files.filter((file) => (track === ALL || file.track === track) && matchesFile(file, query))
  const isOnly = (file: MiniFile) => files.filter((other) => other.productId === file.productId).length === 1
  return (
    <div className="space-y-3 px-5 pt-4">
      {files.length >= SEARCH_MIN_FILES && (
        <label className="mini-busca">
          <MiniIcon name="buscar" className="h-5 w-5 shrink-0" />
          <span className="sr-only">Buscar no acervo</span>
          <input ref={input} id="buscar" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar material" autoComplete="off" enterKeyHint="search" />
        </label>
      )}
      {tracks.length > 1 && <MiniFilter label="Filtrar por tipo" options={[ALL, ...tracks]} value={track} onChange={setTrack} />}
      <p role="status" className="sr-only">{shown.length === 1 ? '1 arquivo' : `${shown.length} arquivos`}</p>
      {shown.length > 0 ? <ul className="space-y-2.5 pt-1">{shown.map((file) => <MiniFileRow key={file.id} file={file} lead={isOnly(file) ? 'produto' : 'arquivo'} />)}</ul> : (
        <div className="mini-cartao p-6 text-center">
          <p className="mini-titulo">Nada encontrado</p>
          <p className="mt-1 text-texto-suave">Tente outra palavra ou escolha Tudo.</p>
        </div>
      )}
    </div>
  )
}
