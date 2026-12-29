import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, Check, FileUp } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getProduct, getProductNames } from '@/lib/catalog';
import { Button } from '@/components/ui/button';
import ProductTile from '@/components/ProductTile';
import ArticleBody from '@/components/ArticleBody';
import { BackLink } from '@/components/PageHeader';
import DetailSeo, { absoluteImages, detailMetadata } from '@/components/DetailSeo';
import { textOf, excerpt } from '@/components/catalog-content';
import ProductGallery from './ProductDetailClient';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string; id: string }> };

const readProduct = cache(async (id: string, locale: string) => {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) notFound();
  const item = await getProduct(Number(id));
  if (!item) notFound();
  const title = textOf(item.name, locale);
  const summary = textOf(item.summary, locale);
  const description = textOf(item.description, locale);
  const gallery = item.images.filter(Boolean);
  const images = Array.from(new Set(gallery.length ? gallery : item.image ? [item.image] : []));
  const category = textOf(item.categoryRel?.name, locale) || (item.category === 'Uncategorized' ? '' : item.category);
  const specs = Array.isArray(item.specs) ? item.specs.flatMap(spec => {
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) return [];
    const key = textOf(spec.key, locale);
    const value = textOf(spec.value, locale);
    return key && value ? [{ key, value }] : [];
  }) : [];
  const features = Array.isArray(item.features) ? item.features.map(f => textOf(f, locale)).filter(Boolean) : [];
  return { id: item.id, title, description, summary, images, category, specs, features };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const product = await readProduct(id, locale);
  return detailMetadata({
    section: 'products', id: product.id, title: product.title, locale,
    description: excerpt(product.summary || product.description).slice(0, 160),
    image: product.images[0],
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { locale, id } = await params;
  const [product, products, t] = await Promise.all([
    readProduct(id, locale), getProductNames(), getTranslations({ locale, namespace: 'Products' }),
  ]);
  const { title, images, summary, description, category, specs, features } = product;
  const sku = String(product.id).padStart(4, '0');
  const position = products.findIndex(p => p.id === product.id);
  const start = Math.max(0, Math.min(position - 1, products.length - 4));
  const suggestions = products.slice(start, start + 4).filter(p => p.id !== product.id).slice(0, 3);
  const model = locale === 'zh' ? '型号' : locale === 'ja' ? '型番' : 'Model';

  return (
    <div className="site-width pb-16 pt-5 wrap-anywhere sm:pt-9">
      <DetailSeo
        section="products" id={product.id} title={title} locale={locale}
        data={{
          '@type': 'Product',
          name: title,
          description: excerpt(summary || description),
          image: await absoluteImages(images),
          sku,
          category,
          additionalProperty: specs.map(spec => ({ '@type': 'PropertyValue', name: spec.key, value: spec.value })),
        }}
      />
      <BackLink href="/products">{t('backToProducts')}</BackLink>
      <div className="mt-6 grid gap-8 pb-14 lg:mt-9 lg:grid-cols-[1.18fr_1fr] lg:gap-16 lg:pb-20 xl:gap-20">
        <ProductGallery key={product.id} images={images} title={title} />
        <div className="min-w-0 self-center lg:py-4">
          <p className="flex flex-wrap items-center gap-3 text-sm font-medium text-muted-foreground">
            {category && <span className="rounded-full bg-primary/[.075] px-3.5 py-1.5 text-primary">{category}</span>}
            <span className="font-mono text-[.8125rem] tabular-nums">{model} · {sku}</span>
          </p>
          <h1 className="mt-5 mb-5 text-balance text-3xl font-bold leading-[1.18] tracking-[-.035em] sm:text-4xl lg:text-[clamp(2.3rem,3.4vw,3.5rem)]">{title}</h1>
          {summary && <div className="mb-6 text-muted-foreground"><ArticleBody>{summary}</ArticleBody></div>}
          {features.length > 0 && (
            <ul className="mb-6 space-y-2">
              {features.map((feature, i) => (
                <li className="flex items-start gap-3" key={i}>
                  <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden /> {feature}
                </li>
              ))}
            </ul>
          )}
          <Button asChild className="group mt-2 h-auto min-h-13 rounded-full px-7 text-base has-[>svg]:px-7">
            <Link href={{ pathname: '/contact', query: { subject: title }, hash: 'inquiry' }}>
              {t('quoteThis')} <ArrowRight className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden />
            </Link>
          </Button>
          <p className="mt-5 flex items-start gap-2 text-sm leading-6 text-muted-foreground">
            <FileUp className="mt-1 size-4 shrink-0" aria-hidden />{t('drawingTip')}
          </p>
          {specs.length > 0 && (
            <section className="mt-9">
              <h2 className="mb-3 text-lg font-semibold">{t('specifications')}</h2>
              <dl className="divide-y border-y">
                {specs.map((spec, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-5 py-3">
                    <dt className="text-muted-foreground">{spec.key}</dt>
                    <dd className="text-right font-medium tabular-nums">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
      {description && description !== summary && (
        <section className="grid items-start gap-6 border-t py-10 sm:py-14 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('description')}</h2>
          <div className="min-w-0"><ArticleBody>{description}</ArticleBody></div>
        </section>
      )}
      {suggestions.length > 0 && (
        <nav aria-label={t('otherProducts')} className="border-t pt-8 sm:pt-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('otherProducts')}</h2>
            <Link href="/products" className="inline-flex min-h-11 items-center gap-2 font-medium text-primary hover:underline">
              {t('viewAll')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
            {suggestions.map(item => (
              <ProductTile compact key={item.id} product={{ id: item.id, name: textOf(item.name, locale), image: item.image }} />
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
