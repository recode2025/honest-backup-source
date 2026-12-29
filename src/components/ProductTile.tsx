import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import CatalogImage from '@/components/CatalogImage';
import { cn } from '@/lib/utils';

export type ProductSummary = {
  id: number;
  name: string;
  image?: string | null;
  summary?: string;
  category?: string;
};

export default function ProductTile({ product, preload = false, compact = false }: {
  product: ProductSummary; preload?: boolean; compact?: boolean;
}) {
  const Heading = compact ? 'h3' : 'h2';
  const studio = product.image?.startsWith('/images/');
  return (
    <Link href={'/products/' + product.id}
      className="group block min-w-0 rounded-[1.25rem] wrap-anywhere">
      <div className={cn('relative isolate aspect-[1.28] overflow-hidden bg-muted',
        compact ? 'rounded-2xl sm:rounded-[1.375rem]' : 'rounded-t-[1.375rem]')}>
        <CatalogImage
          alt=""
          src={product.image}
          width={880}
          preload={preload}
          sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 90vw"
          className={cn('motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover:scale-[1.055]',
            studio ? 'object-contain bg-[#eef0f4] dark:brightness-90' : 'object-cover')}
        />
        <span className={cn('absolute grid place-items-center rounded-full bg-white/90 text-[#15181f] ring-1 ring-black/5 transition-colors group-hover:bg-[#155ed4] group-hover:text-white',
          compact ? 'top-3 right-3 size-8 max-sm:hidden' : 'top-4 right-4 size-9')}>
          <ArrowUpRight className="size-[1.125rem]" aria-hidden />
        </span>
      </div>
      <div className={compact ? 'mt-3 px-0.5 sm:mt-5' : 'p-5 pb-0 lg:px-6'}>
        {product.category && <p className="mb-1.5 text-[.8125rem] text-muted-foreground sm:text-sm">{product.category}</p>}
        <Heading className={cn('text-balance font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary',
          compact ? 'text-[1.0625rem] sm:text-xl' : 'text-xl')}>{product.name}</Heading>
        {product.summary && !compact &&
          <p className="mt-2 line-clamp-2 text-[.9375rem] leading-relaxed text-muted-foreground">{product.summary}</p>}
      </div>
    </Link>
  );
}
