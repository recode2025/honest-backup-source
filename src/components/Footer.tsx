import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/routing'
import type { MenuLink, SiteInfo } from '@/lib/site'
import Brand from './Brand'
import { Arrow } from './site/Icons'

export function phoneHref(value: string) {
  const digits = value.replace(/[^0-9+]/g, '')
  return 'tel:' + (digits.startsWith('0') ? '+86' + digits.slice(1) : digits)
}

export default async function Footer({ links, info }: { links: MenuLink[]; info: SiteInfo }) {
  const t = await getTranslations('Site')
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-main">
          <div className="footer-brand">
            <Link href="/"><Brand src={info.logo} name={info.brand} /></Link>
            <p>{info.company}</p>
            {info.profileUrl && <a href={info.profileUrl} download className="plain-arrow">{t('download')} <span>PDF</span> <Arrow /></a>}
          </div>
          <div className="footer-list">
            <h3>{t('navigation')}</h3>
            {links.map(item => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          </div>
          <div className="footer-contacts">
            <h3>{t('contact')}</h3>
            {info.phone && <a href={phoneHref(info.phone)}>{info.phone}</a>}
            {info.email && <a href={'mailto:' + info.email}>{info.email}</a>}
            <p>{info.address}</p>
          </div>
          <a href="#main" aria-label={t('top')} className="to-top press"><Arrow /></a>
        </div>
        <div className="footer-end">
          <span>{info.copyright || '© ' + new Date().getFullYear() + ' ' + info.company}</span>
          {info.icp && <a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">{info.icp}</a>}
        </div>
      </div>
    </footer>
  )
}
