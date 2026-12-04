'use client'

import { useCallback, useState, type ReactNode } from 'react'

export function FileThumb({ url, children }: { url: string; children: ReactNode }) {
  const [failed, setFailed] = useState(false)
  // A imagem pode falhar antes de o React instalar o onError.
  const checkEarlyFailure = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth === 0) setFailed(true)
  }, [])

  if (failed) return children
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={checkEarlyFailure}
      src={url}
      width={56}
      height={76}
      loading="lazy"
      decoding="async"
      alt=""
      data-file-cover
      className="h-[76px] w-[56px] shrink-0 rounded-md border border-borda object-cover object-top"
      style={{ boxShadow: '0 2px 6px -1px rgb(43 20 20 / 0.22), 0 1px 1px rgb(43 20 20 / 0.12)' }}
      onError={() => setFailed(true)}
    />
  )
}
