import { Link } from '@/i18n/routing'
import type { ProductView } from '@/lib/site'
import { Arrow } from './Icons'
import Photo from './Photo'

export function ProductCard({ product }: { product: ProductView }) {
  return (
    <Link prefetch={false} href={'/products/' + product.id} className="product-card">
      <div className="card-visual">
        <Photo src={product.image} alt={product.name} sizes="(max-width:680px) 47vw, (max-width:1000px) 31vw, 24vw"
          className={imageFit(product.image)} />
        <span className="card-arrow"><Arrow /></span>
      </div>
      <div className="product-card-text">
        <h3>{product.name}</h3>
        <p>{product.categoryName}</p>
      </div>
    </Link>
  )
}

export function imageFit(src: string) {
  return src.includes('/photo-') || /guide-(68|69|7[0-3]|76|79|9[3-7]|11[23]|13[567])\./.test(src) ? 'photo-cover' : 'photo-contain'
}
