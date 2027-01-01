import { getTranslations } from 'next-intl/server'
import { Empty } from 'antd'
import { Link } from '@/i18n/routing'
import { getSiteConfig } from '@/lib/config'
import { stories, sectionMeta, type LocalePage } from '@/lib/site'
import { PageIntro, QuoteBanner } from '@/components/site/Shared'
import { Arrow } from '@/components/site/Icons'
import Photo from '@/components/site/Photo'

export const generateMetadata = sectionMeta('news')

export default async function News({ params }: LocalePage) {
  const { locale } = await params
  const [t, config, articles] = await Promise.all([getTranslations('Site'), getSiteConfig(), stories(locale)])
  return <>
    <PageIntro title={t('news')} intro={t('newsIntro')} image={config.hero_news_bg} />
    <div className="wrap story-list site-section">
      {articles.length ? articles.map(story =>
        <Link className="story-row" key={story.id} href={'/news/' + story.id}>
          <div className="story-visual"><Photo src={story.image} alt="" sizes="(max-width:760px) 92vw, 32vw" /></div>
          <div>
            <time dateTime={story.date}>{story.date.replaceAll('-', '.')}</time>
            <h2>{story.title}</h2>
            <p>{story.summary}</p>
          </div>
          <span><Arrow /></span>
        </Link>) : <Empty description={t('noNews')} />}
    </div>
    <QuoteBanner />
  </>
}
