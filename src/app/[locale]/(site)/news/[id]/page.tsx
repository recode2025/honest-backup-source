import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { getArticle, getArticleHeadlines } from '@/lib/catalog';
import { excerpt, publicationDate, textOf } from '@/components/catalog-content';
import ArticleBody from '@/components/ArticleBody';
import CatalogImage from '@/components/CatalogImage';
import { BackLink } from '@/components/PageHeader';
import DetailSeo, { absoluteImages, detailMetadata } from '@/components/DetailSeo';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ locale: string; id: string }> };

const readArticle = cache(async (id: string, locale: string) => {
  if (!/^\d+$/.test(id) || Number(id) > 2147483647) notFound();
  const article = await getArticle(Number(id));
  if (!article) notFound();
  const content = textOf(article.content, locale);
  const summary = textOf(article.summary, locale);
  return {
    ...article,
    title: textOf(article.title, locale),
    summary,
    content,
    description: excerpt(summary || content).slice(0, 160),
  };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const article = await readArticle(id, locale);
  return detailMetadata({
    section: 'news', id: article.id, locale, title: article.title, description: article.description,
    image: article.image,
    article: {
      publishedTime: article.date.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      authors: article.author ? [article.author] : undefined,
    },
  });
}

export default async function NewsDetailPage({ params }: Props) {
  const { locale, id } = await params;
  const [article, headlines, t] = await Promise.all([readArticle(id, locale), getArticleHeadlines(), getTranslations({ locale, namespace: 'News' })]);
  const index = headlines.findIndex(item => item.id === article.id);
  const adjacent = index < 0 ? [] : [headlines[index - 1], headlines[index + 1]];
  const { title, date, updatedAt, author, content, image, description, summary } = article;

  return (
    <article className="site-width pb-20 pt-5 wrap-anywhere sm:pb-28 sm:pt-9">
      <DetailSeo
        section="news" id={article.id} locale={locale} title={title}
        data={{
          '@type': 'NewsArticle', headline: title,
          image: await absoluteImages([image]),
          datePublished: date, dateModified: updatedAt,
          author: author ? { '@type': 'Person', name: author } : undefined,
          publisher: { '@type': 'Organization', name: 'HONEST' },
          description, articleBody: content || summary,
        }}
      />
      <div className="mx-auto max-w-5xl">
        <BackLink href="/news">{t('back')}</BackLink>
        <header className="mx-auto mt-8 mb-10 max-w-4xl space-y-5 sm:mt-10 sm:mb-14 sm:text-center">
          <p className="flex flex-wrap items-center gap-x-3 text-sm font-medium tabular-nums text-primary sm:justify-center">
            <time dateTime={date.toISOString()}>{publicationDate(date, locale)}</time>
            {author && <span>· &nbsp;{author}</span>}
          </p>
          <h1 className="text-balance text-[1.875rem] font-bold leading-[1.23] tracking-[-.035em] sm:text-4xl lg:text-[3.25rem]">{title}</h1>
          {summary && content && summary !== content && (
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">{excerpt(summary)}</p>
          )}
        </header>
      </div>
      {image && !content.includes(image) && (
        <div className="relative mx-auto mb-10 aspect-[1.65] max-w-5xl overflow-hidden rounded-[1.5rem] sm:mb-14 sm:aspect-[2.1] bg-muted">
          <CatalogImage src={image} alt={title} width={1800} sizes="(min-width: 1024px) 1024px, 100vw" preload />
        </div>
      )}
      <div className="mx-auto max-w-3xl">
        <ArticleBody>{content || summary}</ArticleBody>
      </div>
      {adjacent.some(Boolean) && (
        <nav className={'mx-auto mt-14 grid max-w-5xl gap-4 border-t pt-8 sm:mt-20 ' + (adjacent.every(Boolean) ? 'sm:grid-cols-2' : '')} aria-label={t('more')}>
          {adjacent.map((entry, i) => entry && (
            <Link key={entry.id} href={'/news/' + entry.id} rel={i ? 'next' : 'prev'}
              className={'group flex min-w-0 items-center gap-4 rounded-2xl bg-muted p-5 sm:p-6 ' +
                (i ? 'flex-row-reverse text-right' : '')}>
              {i ? <ArrowRight className="size-5 shrink-0" aria-hidden /> : <ArrowLeft className="size-5 shrink-0" aria-hidden />}
              <span className="min-w-0 grow">
                <span className="text-sm text-muted-foreground">{t(i ? 'next' : 'previous')}</span>
                <span className="mt-1 line-clamp-2 font-semibold group-hover:text-primary sm:text-lg">{textOf(entry.title, locale)}</span>
              </span>
            </Link>
          ))}
        </nav>
      )}
    </article>
  );
}
