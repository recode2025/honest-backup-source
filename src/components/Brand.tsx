import Image from 'next/image'

export default function Brand({ src = '/media/logo.webp', name = '奥内斯特' }: { src?: string; name?: string }) {
  // The horizontal lockup supplied by Honest has white lettering and a red seal.
  // Keep the seal in its original colour while placing the lettering on a light surface.
  const original = src === '/media/logo.webp'
  return (
    <span className={'honest-logo' + (original ? ' honest-original' : '')}>
      <Image src={src} alt={name} width={155} height={38} unoptimized={!src.startsWith('/media/')} loading="eager" />
      {original && <Image src={src} alt="" width={155} height={38} unoptimized={!src.startsWith('/media/')} loading="eager" aria-hidden />}
    </span>
  )
}
