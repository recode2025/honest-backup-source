import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import { getSiteConfig } from '@/lib/config'
import { sectionMeta, type LocalePage } from '@/lib/site'
import { factoryScenes } from '@/lib/scenes'
import { Arrow, Chevron } from '@/components/site/Icons'
import { QuoteBanner } from '@/components/site/Shared'
import FactoryTour from '@/components/site/FactoryTour'
import Photo from '@/components/site/Photo'

export const generateMetadata = sectionMeta('capabilities')

export default async function Capabilities({ params }: LocalePage) {
  const { locale } = await params
  const [t, config, scenes] = await Promise.all([getTranslations('Site'), getSiteConfig(), factoryScenes(locale)])
  const targets = ['machining', 'structures', 'electrical', '']
  return <>
    <section className="scene-lead manufacturing-lead">
      <div className="scene-background"><Photo src={config.hero_capabilities_bg} priority alt="" sizes="100vw" /></div>
      <div className="wrap">
        <p className="eyebrow">DALIAN · HONEST</p>
        <h1>{t('capabilities')}</h1>
        <p>{t('capabilitiesIntro')}</p>
        <FactoryTour scenes={scenes} />
        <nav className="scene-index" aria-label={t('process')}>
          {scenes.map((scene, i) => <a key={scene.key} href={'#' + scene.key}>
            <small>0{i + 1}</small>{scene.title}<Arrow />
          </a>)}
        </nav>
      </div>
    </section>
    <div className="wrap process-sections">
      {scenes.map((scene,i) => <section key={scene.key} id={scene.key}>
        <div className="scene-photo"><Photo src={scene.image} alt={scene.title} sizes="(max-width:760px) 94vw, 55vw" /></div>
        <div className="text-block">
          <small>0{i + 1}</small>
          <h2>{scene.title}</h2>
          <p>{scene.text}</p>
          <Link className="more-link" href={targets[i] ? '/products?category=' + targets[i] : '/contact'}>
            {targets[i] ? t('explore') : t('contact')}<Chevron />
          </Link>
        </div>
      </section>)}
    </div>
    <QuoteBanner />
  </>
}
