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
  autoRatio = false,
  className = '',
}: {
  title: string
  imageUrl: string | null
  sizes: string
  fit?: 'contain' | 'cover'
  muted?: boolean
  eager?: boolean
  /** O quadro assume a proporção da própria imagem (capa quadrada não sobra faixa vazia). */
  autoRatio?: boolean
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const [ratio, setRatio] = useState<{ url: string; value: string } | null>(null)
  const measure = useCallback((image: HTMLImageElement) => {
    if (autoRatio && imageUrl && image.naturalWidth > 0 && image.naturalHeight > 0) {
      setRatio({ url: imageUrl, value: `${image.naturalWidth} / ${image.naturalHeight}` })
    }
  }, [autoRatio, imageUrl])
  // A imagem pode carregar ou falhar antes de o React iniciar, e esses eventos não se repetem.
  const checkEarly = useCallback((node: HTMLDivElement | null) => {
    const image = node?.querySelector('img')
    if (!imageUrl || !image?.complete) return
    if (image.naturalWidth === 0) setFailedUrl(imageUrl)
    else measure(image)
  }, [imageUrl, measure])
  const showImage = imageUrl && imageUrl !== failedUrl
  const aspectRatio = showImage && ratio?.url === imageUrl ? ratio.value : undefined
  return (
    <div ref={checkEarly} style={aspectRatio ? { aspectRatio } : undefined} className={`relative overflow-hidden ${showImage ? 'bg-superficie' : 'bg-superficie-2'} ${className}`}>
      {showImage ? (
        <ContentImage
          src={imageUrl}
          sizes={sizes}
          eager={eager}
          onError={() => setFailedUrl(imageUrl)}
          onLoad={autoRatio ? measure : undefined}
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
