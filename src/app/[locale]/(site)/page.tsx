import { getLocalizedContent as local } from '@/utils/locale'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import { getSiteConfig } from '@/lib/config'
import { heroSlides, pageMeta, products, stories, type LocalePage } from '@/lib/site'
import Hero from '@/components/site/Hero'
import { factoryScenes } from '@/lib/scenes'
import Photo from '@/components/site/Photo'
import { Chevron } from '@/components/site/Icons'
import { ProductCard } from '@/components/site/ProductCard'
import { SectionTitle, StoryCard, QuoteBanner } from '@/components/site/Shared'

export async function generateMetadata({ params }: LocalePage) {
  const { locale } = await params
  return pageMeta(locale, '', '')
}

export default async function Home({ params }: LocalePage) {
  const { locale } = await params
  const [t, config, slides, featured, news, scenes] = await Promise.all([
    getTranslations('Site'), getSiteConfig(), heroSlides(locale), products(locale, 4), stories(locale, 3), factoryScenes(locale),
  ])

  return (
    <>
      <Hero slides={slides} scenes={scenes} />
      <div id="explore" />
      {featured.length > 0 && <section className="wrap site-section featured-section">
        <SectionTitle title={t('featured')} action={t('viewProducts')} href="/products" />
        <div className="product-grid">{featured.map(p => <ProductCard key={p.id} product={p} />)}</div>
      </section>}
      <section className="wrap factory-panel">
        <div className="factory-copy">
          <p className="eyebrow">INSIDE HONEST</p>
          <h2>{local(config.home_factory_title,locale) || t('production')}</h2>
          <p>{local(config.home_factory_desc,locale) || t('factoryNote')}</p>
          <Link href="/capabilities" className="more-link">{t('moreCapabilities')}<Chevron /></Link>
        </div>
        <div className="factory-image">
          <Photo src={config.home_factory_image} alt={t('production')} sizes="(max-width:760px) 94vw, 52vw" />
        </div>
      </section>
      {news.length > 0 && <section className="wrap site-section stories-section">
        <SectionTitle title={t('news')} action={t('viewNews')} href="/news" />
        <div className="story-grid">{news.map(story => <StoryCard story={story} key={story.id} />)}</div>
      </section>}
      <QuoteBanner />
    </>
  )
}
