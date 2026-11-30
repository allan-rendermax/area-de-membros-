'use client'

import { useCallback, useState } from 'react'
import { ContentImage } from '../content-image'

export function AppCover({
  title,
  imageUrl,
  sizes,
  fit = 'contain',
  muted = false,
  eager = false,
  className = '',
}: {
  title: string
  imageUrl: string | null
  sizes: string
  fit?: 'contain' | 'cover'
  muted?: boolean
  eager?: boolean
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  // A imagem pode falhar antes de o React iniciar, e esse erro não se repete.
  const checkEarlyFailure = useCallback((node: HTMLDivElement | null) => {
    const image = node?.querySelector('img')
    if (imageUrl && image?.complete && image.naturalWidth === 0) setFailedUrl(imageUrl)
  }, [imageUrl])
  const showImage = imageUrl && imageUrl !== failedUrl
  return (
    <div ref={checkEarlyFailure} className={`relative overflow-hidden ${showImage ? 'bg-superficie' : 'bg-superficie-2'} ${className}`}>
      {showImage ? (
        <ContentImage
          src={imageUrl}
          sizes={sizes}
          eager={eager}
          onError={() => setFailedUrl(imageUrl)}
          className={`h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${muted ? 'opacity-60 grayscale' : ''}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-3 text-center" aria-hidden>
          <span className="app-title line-clamp-4 text-base leading-tight font-semibold break-words">{title}</span>
        </div>
      )}
    </div>
  )
}
