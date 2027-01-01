import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import { getSiteConfig } from '@/lib/config'
import { categories, sectionMeta, siteInfo, type LocalePage } from '@/lib/site'
import { getLocalizedContent as local } from '@/utils/locale'
import { PageIntro, QuoteBanner, SectionTitle } from '@/components/site/Shared'
import { Arrow } from '@/components/site/Icons'
import Photo from '@/components/site/Photo'

export const generateMetadata = sectionMeta('about')

export default async function About({ params }: LocalePage) {
  const { locale } = await params
  const [t, config, groups, info] = await Promise.all([
    getTranslations('Site'), getSiteConfig(), categories(locale), siteInfo(locale),
  ])
  const stats = [1,2,3,4].map(i => [config['about_stat_' + i], local(config['about_stat_' + i + '_label'], locale)])
  return <>
    <PageIntro title={t('about')} intro={info.company} image={config.hero_about_bg} />
    <div className="wrap">
      <section className="company-intro site-section">
        <div>
          <h2>{local(config.about_intro_title,locale)}</h2>
          {info.profileUrl && <a href={info.profileUrl} className="more-link" download>{t('download')} (PDF)<Arrow /></a>}
        </div>
        <div>
          <p>{local(config.about_intro_desc_1,locale)}</p>
          <p>{local(config.about_intro_desc_2,locale)}</p>
        </div>
      </section>
      <section className="company-stats">
        <dl>{stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <p>{local(config.about_stat_source, locale)}</p>
      </section>
      <section className="company-lines site-section">
        <SectionTitle title={t('ourWork')} action={t('viewProducts')} href="/products" />
        <div className="business-grid">
          {groups.filter(group => !group.parentId).map(group => <Link key={group.id} href={'/products?category=' + group.slug}>
            <div className="business-image"><Photo src={group.image} alt={group.name} sizes="(max-width: 680px) 43vw, 18vw" /></div>
            <div><h3>{group.name} <Arrow /></h3><p>{group.description}</p></div>
          </Link>)}
        </div>
      </section>
    </div>
    <QuoteBanner />
  </>
}
