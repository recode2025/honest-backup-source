import Image from 'next/image'

export default function Photo({ src, alt, sizes = '(max-width: 700px) 94vw, 45vw', priority = false, className = '' }: {
  src?: string | null; alt: string; sizes?: string; priority?: boolean; className?: string
}) {
  return (
    <Image
      src={src || '/media/photo-9416.webp'} alt={alt} fill className={className} sizes={sizes}
      preload={priority} fetchPriority={priority ? undefined : 'low'} quality={priority ? 88 : 75} unoptimized={!!src && !src.startsWith('/media/')}
    />
  )
}
