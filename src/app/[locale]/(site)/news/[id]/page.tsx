import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { pageMeta, stories, storyById, type DetailPage } from '@/lib/site'
import { Breadcrumbs, StoryCard, SectionTitle } from '@/components/site/Shared'
import Markdown from '@/components/site/Markdown'
import Photo from '@/components/site/Photo'

export async function generateMetadata({ params }: DetailPage) {
  const { locale, id } = await params
  const item = await storyById(locale, id)
  return item ? pageMeta(locale, '/news/' + id, item.title, item.summary, item.image) : { robots: { index: false } }
}

export default async function NewsDetail({ params }: DetailPage) {
  const { locale, id } = await params
  const [t, item, recent] = await Promise.all([getTranslations('Site'), storyById(locale, id), stories(locale,4)])
  if (!item) notFound()
  const other = recent.filter(story => story.id !== item.id).slice(0,3)
  return <div className="wrap article-page">
    <Breadcrumbs links={[{ label: t('home'), href: '/' }, { label: t('news'), href: '/news' }]} current={item.title} />
    <article>
      <header className="article-heading">
        <time dateTime={item.date}>{item.date.replaceAll('-', '.')}</time>
        <h1>{item.title}</h1>
        <p>{item.summary}</p>
      </header>
      {item.image && <div className="article-photo"><Photo src={item.image} alt={item.title} sizes="90vw" priority /></div>}
      <Markdown text={item.content} />
    </article>
    {other.length > 0 && <section className="site-section related">
      <SectionTitle title={t('moreStories')} action={t('viewNews')} href="/news" />
      <div className="story-grid">{other.map(story => <StoryCard key={story.id} story={story} />)}</div>
    </section>}
  </div>
}
