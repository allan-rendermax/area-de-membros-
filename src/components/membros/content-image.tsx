import Image from 'next/image'
import { isOptimizableImage } from '@/lib/content/image'

export function ContentImage({
  src,
  sizes,
  eager = false,
  className,
  onError,
  onLoad,
}: {
  src: string
  sizes: string
  eager?: boolean
  className?: string
  onError?: () => void
  onLoad?: (image: HTMLImageElement) => void
}) {
  const handleLoad = onLoad ? (event: React.SyntheticEvent<HTMLImageElement>) => onLoad(event.currentTarget) : undefined
  const loading = eager ? 'eager' : 'lazy'
  const fetchPriority = eager ? 'high' : undefined

  if (isOptimizableImage(src)) {
    return (
      <Image
        onError={onError}
        onLoad={handleLoad}
        src={src}
        alt=""
        fill
        sizes={sizes}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        className={className}
      />
    )
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      onError={onError}
      onLoad={handleLoad}
      src={src}
      alt=""
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      className={className}
    />
  )
}
