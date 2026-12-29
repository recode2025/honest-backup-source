import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import CatalogLoading from '@/components/CatalogLoading';
import { ArrowRight, ArrowUpRight, Newspaper } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getNews } from '@/lib/catalog';
import { getSiteConfig } from '@/lib/config';
import { pageMetadata } from '@/lib/site-metadata';
import { cn } from '@/lib/utils';
import CatalogImage from '@/components/CatalogImage';
import { excerpt, publicationDate, textOf } from '@/components/catalog-content';
import SectionMark from '@/components/SectionMark';
import PageHeader from '@/components/PageHeader';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'News' });
  return pageMetadata(locale, '/news', t('title'), t('subtitle'));
}

export default function NewsPage(props: Props) {
  return <Suspense fallback={<CatalogLoading />}><NewsList {...props} /></Suspense>;
}

async function NewsList({ params }: Props) {
  const { locale } = await params;
  const [t, config, news] = await Promise.all([
    getTranslations({ locale, namespace: 'News' }), getSiteConfig(), getNews(),
  ]);

  return (
    <>
      <PageHeader section="news" title={t('title')} subtitle={t('subtitle')} backgroundImage={config.hero_news_bg} />
      <div className="site-width pb-20 sm:pb-28">
        {!news.length && (
          <div className="flex flex-col items-center gap-4 rounded-[1.375rem] bg-muted px-4 py-20 text-center">
            <Newspaper aria-hidden className="size-8 text-muted-foreground" />
            <p className="text-xl font-semibold">
              {locale === 'zh' ? '暂无公司动态' : locale === 'ja' ? '最新情報はまだありません' : 'No updates yet'}
            </p>
          </div>
        )}
        <ul className="grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:gap-x-8 lg:gap-y-14">
          {news.map((item, i) => {
            const featured = i === 0;
            const summary = excerpt(textOf(item.summary, locale) || textOf(item.content, locale));
            return (
              <li key={item.id} className={cn('min-w-0', featured && 'md:col-span-2')}>
                <Link href={'/news/' + item.id} className={cn(
                  'group flex h-full flex-col overflow-hidden rounded-[1.5rem] wrap-anywhere',
                  featured ? 'bg-[#0a1525] text-white md:flex-row md:items-stretch' : 'bg-muted',
                )}>
                  {item.image && (
                    <div className={cn(
                      'relative aspect-[1.95] w-full shrink-0 overflow-hidden bg-[#eef0f4]',
                      featured && 'md:aspect-auto md:min-h-80 md:w-[52%] lg:min-h-[25rem]',
                    )}>
                      <CatalogImage src={item.image} alt="" width={featured ? 1280 : 940}
                        preload={featured} sizes="(min-width: 768px) 48vw, 100vw"
                        className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.045]" />
                    </div>
                  )}
                  <div className={cn('flex min-w-0 flex-1 flex-col p-6', featured ? 'justify-center sm:p-9 lg:p-12 xl:p-14' : 'sm:p-8')}>
                    {featured && <div className="mb-6"><SectionMark inverse>In Focus</SectionMark></div>}
                    <p className={cn('flex flex-wrap items-center gap-x-3 text-sm tabular-nums', featured ? 'text-[#ccd8ec]' : 'text-muted-foreground')}>
                      {featured && <span className="font-medium">{t('featured')}　·</span>}
                      <time dateTime={item.date.toISOString()}>{publicationDate(item.date, locale)}</time>
                    </p>
                    <h2 className={cn('mt-3 text-balance font-semibold leading-[1.3] tracking-tight transition-colors',
                      featured ? 'text-[1.65rem] group-hover:text-[#aed1ff] sm:text-3xl xl:text-[2.45rem]'
                        : 'text-xl group-hover:text-primary sm:text-2xl lg:text-[1.75rem]')}>
                      {textOf(item.title, locale)}
                    </h2>
                    {summary && <p className={cn('mt-4 line-clamp-3 text-base leading-7',
                      featured ? 'text-[#ccd8ec]' : 'text-muted-foreground')}>{summary}</p>}
                    <div className={cn('flex items-center gap-2 pt-7 font-medium', !featured && 'mt-auto text-primary')}>
                      {featured ? <span className="inline-flex min-h-11 items-center gap-3 rounded-full bg-white px-5 text-sm text-[#101b2f]">
                        {t('readMore')} <ArrowRight className="size-[1.125rem] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden />
                      </span> : <>{t('readMore')} <ArrowUpRight className="size-[1.125rem]" aria-hidden /></>}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
