import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import type { StoryView } from '@/lib/site'
import { Arrow, Chevron } from './Icons'
import Photo from './Photo'

export function SectionTitle({ title, action, href }: { title: string; action?: string; href?: string }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {action && href && <Link href={href} className="more-link">{action}<Chevron /></Link>}
    </div>
  )
}

export function StoryCard({ story }: { story: StoryView }) {
  return (
    <Link className="story-card" href={'/news/' + story.id}>
      <div className="story-visual"><Photo src={story.image} alt="" sizes="(max-width:680px) 94vw, 31vw" /></div>
      <div className="story-info">
        <time dateTime={story.date}>{story.date.replaceAll('-', '.')}</time>
        <h3>{story.title}</h3>
      </div>
    </Link>
  )
}

export async function QuoteBanner() {
  const t = await getTranslations('Site')
  return (
    <section className="quote-banner">
      <div className="wrap quote-inner">
        <div><h2>{t('cta')}</h2><p>{t('ctaText')}</p></div>
        <Link className="site-action press" href="/contact">{t('quote')}<Arrow /></Link>
      </div>
    </section>
  )
}

export function Breadcrumbs({ links, current }: { links: { label: string; href: string }[]; current: string }) {
  return (
    <nav className="crumbs">
      {links.map(link => <span key={link.href}><Link href={link.href}>{link.label}</Link><Chevron /></span>)}
      <span aria-current="page">{current}</span>
    </nav>
  )
}

export function PageIntro({ title, intro, image }: { title: string; intro: string; image?: string }) {
  return <section className="scene-lead page-intro">
    <div className="page-intro-photo"><Photo src={image} alt="" priority sizes="76vw" /></div>
    <div className="wrap"><h1>{title}</h1><p>{intro}</p></div>
  </section>
}
