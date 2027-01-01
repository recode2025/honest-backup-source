import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { menuLinks, siteInfo, type LocalePage } from '@/lib/site'
import { getTranslations } from 'next-intl/server'

export default async function SiteLayout({ children, params }: LocalePage & { children: React.ReactNode }) {
  const { locale } = await params
  const [links, info, t] = await Promise.all([menuLinks(locale), siteInfo(locale), getTranslations('Site')])
  return (
    <>
      <a className="skip-link" href="#main">{t('skip')}</a>
      <Navbar links={links} info={info} />
      <main id="main">{children}</main>
      <Footer links={links} info={info} />
    </>
  )
}
